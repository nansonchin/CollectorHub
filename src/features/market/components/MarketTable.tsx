
import Link from "next/link";
import { ArrowDown, ArrowUp, Coins } from "lucide-react";
import { CardArt } from "@/src/features/cards/components/CardArt";
import { ELEMENT_META, RARITY_META } from "@/src/features/cards/cards.meta";
import { marketHref } from "@/src/features/cards/cards.url";
import { formatTimeAgo } from "@/src/lib/time";
import type { listMarketListings } from "../market.service";

type Listing = Awaited<ReturnType<typeof listMarketListings>>["items"][number];

type Query = {
  q?: string;
  element?: string;
  rarity?: string;
  sort: string;
  dir: string;
  page: number;
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

function SortHead({
  field,
  label,
  query,
  className = "",
}: {
  field: "time" | "qty" | "price";
  label: string;
  query: Query;
  className?: string;
}) {
  const active = query.sort === field;
  const nextDir = active
    ? query.dir === "asc" ? "desc" : "asc"
    : field === "price" ? "asc" : "desc";
  return (
    <th
      scope="col"
      aria-sort={active ? (query.dir === "asc" ? "ascending" : "descending") : "none"}
      className={`px-4 py-3 text-left ${className}`}
    >
      <Link
        href={marketHref({ q: query.q, element: query.element, rarity: query.rarity, sort: field, dir: nextDir })}
        className={`inline-flex items-center gap-1 font-bold hover:text-ink ${active ? "text-ink" : ""} ${focusRing}`}
      >
        {label}
        {active && (query.dir === "asc" ? <ArrowUp size={14} aria-hidden /> : <ArrowDown size={14} aria-hidden />)}
      </Link>
    </th>
  );
}

export function MarketTable({
  items,
  selectedId,
  query,
}: {
  items: Listing[];
  selectedId: string;
  query: Query;
}) {
  const rowHref = (id: string) =>
    marketHref({
      q: query.q,
      element: query.element,
      rarity: query.rarity,
      sort: query.sort,
      dir: query.dir,
      page: query.page,
      listing: id,
    });

  return (
    <div className="surface overflow-hidden">
      <table className="w-full text-sm">
        <caption className="sr-only">Cards for sale. Select a row to see details.</caption>
        <thead className="border-b border-ink/10 text-xs text-mute">
          <tr>
            <th scope="col" className="px-4 py-3 text-left font-bold">Card</th>
            <SortHead field="time" label="Listed" query={query} className="hidden sm:table-cell" />
            <SortHead field="qty" label="Quantity" query={query} />
            <SortHead field="price" label="Price" query={query} />
          </tr>
        </thead>
        <tbody>
          {items.map((l) => {
            const selected = l.id === selectedId;
            const el = ELEMENT_META[l.card.element];
            const rar = RARITY_META[l.card.rarity];
            const reserved = l.reservations.length > 0;
            return (
              <tr
                key={l.id}
                className={`relative border-b border-ink/5 last:border-0 ${
                  selected ? "bg-brand-100/70" : "hover:bg-brand-100/40"
                }`}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="aspect-[5/7] w-11 shrink-0 overflow-hidden rounded-md bg-paper">
                      <CardArt
                        src={l.card.imageUrl}
                        alt=""
                        number={l.card.number}
                        element={l.card.element}
                        fit="cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={rowHref(l.id)}
                        scroll={false}
                        aria-current={selected ? "true" : undefined}
                        // makes the WHOLE row clickable
                        className={`block truncate font-display text-base font-bold after:absolute after:inset-0 ${focusRing}`}
                      >
                        {l.card.name}
                      </Link>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${el.chip}`}>{el.label}</span>
                        <span className="text-xs text-mute">{rar.label}</span>
                        {reserved && (
                          <span className="rounded bg-paper px-1.5 py-0.5 text-[11px] font-bold text-mute">Reserved</span>
                        )}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="hidden whitespace-nowrap px-4 py-3 text-mute sm:table-cell">
                  {formatTimeAgo(l.createdAt)}
                </td>
                <td className="px-4 py-3 font-semibold">×{l.quantity}</td>
                <td className="px-4 py-3">
                  {/* money gets its own colour (coin-*) so it never looks like a button */}
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-coin-100 px-3 py-1 font-display font-bold text-coin-700">
                    <Coins size={14} className="text-coin-400" aria-hidden />
                    {l.unitPrice.toLocaleString("en-US")}
                    <span className="text-[11px] font-semibold opacity-75">Gold</span>
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}