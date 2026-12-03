import { timingSafeEqual } from "node:crypto";
import { IncomingMessage } from "node:http";
import { Duplex } from "node:stream";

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

async function readBody(request:IncomingMessage,limit:number){
    const chunks:Buffer[]=[]
}
