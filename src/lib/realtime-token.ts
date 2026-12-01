import { createHmac, timingSafeEqual } from "node:crypto";

const TOKEN_TTL_MS = 60_000;

export function getSecret() {
  const secret = process.env.REALTIME_SECRET;

  if (!secret || secret.length < 16) {
    throw new Error("REALTIME_SECRET is missing or too short");
  }

  return secret;
}

export function sign(payload: string) {
  return createHmac("sha256", getSecret()).update(payload).digest();
}

export function signRealtimeToken(userId: string, now: number = Date.now()) {
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, exp: now + TOKEN_TTL_MS }),
  ).toString("base64url");
  return `${payload}.${sign(payload).toString("base64url")}`;
}

export function verifyRealtimeToken(
  token: string,
  now: number = Date.now(),
): string | null {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) {
    return null;
  }

  const expected = sign(payload);
  const given = Buffer.from(signature, "base64url");

  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof data.sub !== "string" || typeof data.exp !== "number")
      return null;
    if (data.exp < now) return null;
    return data.sub;
  } catch {
    return null;
  }
}
