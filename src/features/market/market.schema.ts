import z from "zod";
import { listCardsQuerySchema } from "../cards/cards.schema";

export const createListingSchema = z.object({
  cardId: z.string().min(1),
  quantity: z.number().int().min(1).max(99),
  unitPrice: z.number().int().min(1).max(1_000_000),
});

export type CreateListingInput = z.infer<typeof createListingSchema>;

export const MARKET_SORTS = ["time", "price", "qty"] as const;
export type MarketSort = (typeof MARKET_SORTS)[number];

export const listMarketQuerySchema = listCardsQuerySchema.extend({
  sort: z.enum(MARKET_SORTS).default("time"), 
  dir: z.enum(["asc", "desc"]).default("desc"),
  listing: z.string().trim().min(1).max(64).optional(),
  pageSize: z.coerce.number().int().min(1).max(50).default(15), 
});

export type ListMarketQuery = z.infer<typeof listMarketQuerySchema>;

type RawQuery = Record<string, string | string[] | undefined>;

export function parseMarketQuery(input: RawQuery) {
  const cleaned: Record<string, string> = {};
  for (const [key, raw] of Object.entries(input)) {
    const value = (Array.isArray(raw) ? raw[0] : raw)?.trim();
    if (value) cleaned[key] = value;
  }
  return listMarketQuerySchema.safeParse(cleaned);
}
