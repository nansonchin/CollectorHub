export const SITE_NAME = "CollectorHub";

export const SITE_DESCRIPTION =
  "Collect, trade and complete your card collection. Browse every card, swap with other players and join guilds.";

const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");

export const HAS_PUBLIC_SITE_URL = Boolean(configured);

export const SITE_URL = configured || "http://localhost:3000";

export function absoluteUrl(path: string) {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
