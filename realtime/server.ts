import { timingSafeEqual } from "node:crypto";
import { IncomingMessage } from "node:http";
import { Duplex } from "node:stream";
import http from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import { verifyRealtimeToken } from "@/src/lib/realtime-token";
import "dotenv/config";

const PORT = Number(process.env.REALTIME_PORT ?? 4000);
const PUBLISH_SECRET = process.env.REALTIME_PUBLISH_SECRET ?? "";
const ALLOWED_ORIGINS = (
  process.env.REALTIME_ALLOWED_ORIGINS ?? "http://localhost:3000"
)
  .split(",")
  .map((origin) => origin.trim());

const MAX_SOCKETS_PER_USER = 5;
const MAX_PUBLISH_BODY = 64 * 1024;
const MAX_RECIPIENTS = 500;
const HEARTBEAT_MS = 25_000;

if (PUBLISH_SECRET.length < 16) {
  console.error(
    "REALTIME_PUBLISH_SECRET is missing or too short (use at least 16 characters).",
  );
  process.exit(1);
}

type Client = WebSocket & { isAlive: boolean; userId: string };

const socketsByUser = new Map<string, Set<Client>>();

// prevent timing attack
function safeEqual(a: string, b: string) {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  return bufferA.length === bufferB.length && timingSafeEqual(bufferA, bufferB);
}

function reject(socket: Duplex, status: number, text: string) {
  socket.write(`HTTP/1.1 ${status} ${text}\r\nConnection: close\r\n\r\n`);
  socket.destroy();
}

async function readBody(request: IncomingMessage, limit: number) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += (chunk as Buffer).length;
    if (size > limit) throw new Error("Body too large");
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function deliver(userId: string, event: { type: string }) {
  const sockets = socketsByUser.get(userId);
  if (!sockets) {
    return 0;
  }

  const payload = JSON.stringify(event);
  let delivered = 0;
  for (const socket of sockets) {
    if (socket.readyState !== WebSocket.OPEN) continue;
    socket.send(payload);
    delivered += 1;
    if (event.type === "disconnect") socket.close(4003, "disconnect");
  }
  return delivered;
}

const server = http.createServer(async (request, response) => {
  const send = (status: number, body: unknown) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  };
  if (request.method === "GET" && request.url === "/health") {
    return send(200, { ok: true, users: socketsByUser.size });
  }
  if (request.method === "POST" && request.url === "/publish") {
    const auth = request.headers.authorization ?? "";
    if (!safeEqual(auth, `Bearer ${PUBLISH_SECRET}`))
      return send(401, { error: "UNAUTHORIZED" });
    try {
      const body = JSON.parse(await readBody(request, MAX_PUBLISH_BODY));
      const { recipients, event } = body ?? {};
      const valid =
        Array.isArray(recipients) &&
        recipients.length <= MAX_RECIPIENTS &&
        recipients.every((id: unknown) => typeof id === "string") &&
        event &&
        typeof event === "object" &&
        typeof event.type === "string";
      if (!valid) return send(400, { error: "INVALID_BODY" });
      let delivered = 0;

      for (const userId of recipients as string[]) {
        delivered += deliver(userId, event);
      }
      return send(200, { delivered });
    } catch {
      return send(400, { error: "INVALID_BODY" });
    }
  }
  send(404, { error: "NOT_FOUND" });
});

// noServer = self decided to upgrade or not
const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });

server.on("upgrade", (request, socket, head) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  if (url.pathname !== "/") return reject(socket, 404, "Not Found");

  const origin = request.headers.origin;
  if (origin && !ALLOWED_ORIGINS.includes(origin))
    return reject(socket, 403, "Forbidden");

  const userId = verifyRealtimeToken(url.searchParams.get("token") ?? "");
  if (!userId) return reject(socket, 401, "Unauthorized");
  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit("connection", ws, request, userId);
  });
});

wss.on(
  "connection",
  (ws: WebSocket, _request: IncomingMessage, userId: string) => {
    const client = ws as Client;
    client.isAlive = true;
    client.userId = userId;

    let sockets = socketsByUser.get(userId);

    if (!sockets) {
      sockets = new Set();
      socketsByUser.set(userId, sockets);
    }

    sockets.add(client);

    if (sockets.size > MAX_SOCKETS_PER_USER) {
      const oldest = sockets.values().next().value as Client;
      oldest.close(4000, "too many connections");
    }

    // wait for front end auto pong
    client.on("pong", () => {
      client.isAlive = true;
    });

    client.on("message", () => {});

    client.on("close", () => {
      sockets.delete(client);
      if (sockets.size === 0) socketsByUser.delete(userId);
    });

    client.on("error", () => client.terminate());

    client.send(JSON.stringify({ type: "ready" }));
  },
);

const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    const client = ws as Client;
    if (!client.isAlive) {
      client.terminate();
      continue;
    }
    client.isAlive = false;
    client.ping();
    client.send(JSON.stringify({ type: "ping" }));
  }
}, HEARTBEAT_MS);

server.listen(PORT, () => {
  console.log(`Realtime server listening on port ${PORT}`);
  console.log(`  allowed origins: ${ALLOWED_ORIGINS.join(", ")}`);
});

function shutdown() {
  console.log("Shutting down realtime server...");
  clearInterval(heartbeat);
  for (const ws of wss.clients) ws.close(1001, "server shutting down");
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
