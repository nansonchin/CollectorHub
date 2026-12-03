// realtime/smoke-test.ts
import "dotenv/config";
import WebSocket from "ws";
import { signRealtimeToken } from "../src/lib/realtime-token";

// 实时服务器的冒烟测试。不需要数据库，也不需要 Next.js 在运行，
// 只需要先启动实时服务器（npm run realtime），然后运行：
//   npx tsx realtime/smoke-test.ts
//
// 它验证服务器最重要的几条规矩：
//   1. 没有令牌 / 令牌是伪造的 / 来源不对的连接，在握手阶段就被拒绝
//   2. 发布事件必须带密钥
//   3. 事件只会送给指定的人，别人收不到
//   4. "断开"事件会让连接被关闭，并带上不要重连的关闭码

const HTTP_URL = process.env.REALTIME_URL ?? "http://localhost:4000";
const WS_URL = process.env.REALTIME_PUBLIC_URL ?? "ws://localhost:4000";
const PUBLISH_SECRET = process.env.REALTIME_PUBLISH_SECRET ?? "";
const ORIGIN = (process.env.REALTIME_ALLOWED_ORIGINS ?? "http://localhost:3000").split(",")[0].trim();

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` (${detail})` : ""}`);
  if (!ok) failures += 1;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// 尝试连接，成功返回 socket，被拒绝返回 HTTP 状态码
function connect(token: string, origin: string = ORIGIN): Promise<WebSocket | number> {
  return new Promise((resolve) => {
    const ws = new WebSocket(`${WS_URL}?token=${encodeURIComponent(token)}`, {
      headers: { Origin: origin },
    });
    ws.once("open", () => resolve(ws));
    ws.once("unexpected-response", (_request, response) => resolve(response.statusCode ?? 0));
    ws.once("error", () => resolve(0));
  });
}

// 记录一个 socket 收到的"业务事件"（忽略 ready 和 ping）
function listen(ws: WebSocket) {
  const received: { type: string }[] = [];
  ws.on("message", (data) => {
    const event = JSON.parse(data.toString());
    if (event.type !== "ready" && event.type !== "ping") received.push(event);
  });
  return received;
}

async function publish(recipients: string[], event: object, secret = PUBLISH_SECRET) {
  const response = await fetch(`${HTTP_URL}/publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
    body: JSON.stringify({ recipients, event }),
  });
  return response.status;
}

async function main() {
  // 1. 握手阶段的拒绝
  check("rejects a connection with no token", (await connect("")) === 401);
  check("rejects a forged token", (await connect("abc.def")) === 401);
  check(
    "rejects an expired token",
    (await connect(signRealtimeToken("user-x", Date.now() - 120_000))) === 401,
  );
  check(
    "rejects a connection from the wrong origin",
    (await connect(signRealtimeToken("user-x"), "https://evil.example")) === 403,
  );

  // 2. 发布必须带密钥
  check("rejects publishing without the secret", (await publish(["user-a"], { type: "test" }, "wrong-secret-value")) === 401);

  // 3. 事件只送给指定的人
  const a = await connect(signRealtimeToken("user-a"));
  const b = await connect(signRealtimeToken("user-b"));
  if (typeof a === "number" || typeof b === "number") {
    check("two valid users can connect", false, `statuses: ${a}, ${b}`);
    process.exit(1);
  }
  check("two valid users can connect", true);

  const receivedA = listen(a);
  const receivedB = listen(b);
  await wait(200);

  const status = await publish(["user-a"], { type: "test.hello", n: 1 });
  await wait(400);
  check("publish with the secret is accepted", status === 200);
  check("the addressed user receives the event", receivedA.some((e) => e.type === "test.hello"));
  check("another connected user does NOT receive it", receivedB.length === 0);

  // 4. 断开事件
  const closed = new Promise<number>((resolve) => a.once("close", (code) => resolve(code)));
  await publish(["user-a"], { type: "disconnect", reason: "test" });
  const code = await Promise.race([closed, wait(1500).then(() => -1)]);
  check("a disconnect event closes the socket with code 4003", code === 4003, `code ${code}`);

  b.close();
  console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  console.error("Is the realtime server running? Start it with: npm run realtime");
  process.exit(1);
});