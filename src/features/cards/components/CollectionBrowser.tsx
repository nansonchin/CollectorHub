"use client";
import { ReactNode, useEffect, useState } from "react";
import { ElementName, RarityName } from "../cards.meta";
import { collectionHref } from "../cards.url";
import { CardTile } from "./CardTile";
import { CardDetailPanel } from "./CardDetailPanel";

export type BrowserCard = {
  id: string;
  number: number;
  name: string;
  description: string;
  element: ElementName;
  rarity: RarityName;
  attack: number;
  defense: number;
  imageUrl: string;
};

type Neighbor = { name: string; number?: number; href?: string } | null;

type Props = {
  header: ReactNode;
  filters: ReactNode;
  pagination: ReactNode;
  empty: ReactNode;
  cards: BrowserCard[];
  owned: Record<string, number> | null;
  initialNumber: number | null;
  fallback: { card: BrowserCard; previous: Neighbor; next: Neighbor } | null;
  query: {
    q?: string;
    element?: string;
    rarity?: string;
    page: number;
  };
  totalPages: number;
};
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function CollectionBrowser({
  header,
  filters,
  pagination,
  empty,
  cards,
  owned,
  initialNumber,
  fallback,
  query,
  totalPages,
}: Props) {
  const [selected, setSelected] = useState<number | null>(initialNumber);

  const select = (number: number | null) => {
    setSelected(number);
    window.history.replaceState(
      null,
      "",
      collectionHref({ ...query, card: number ?? undefined }),
    );
  };

  useEffect(() => {
    if (selected === null) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelected(null);
        window.history.replaceState(null, "", collectionHref(query));
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, query]);

  const index = cards.findIndex((c) => c.number === selected);

  const card =
    index >= 0
      ? cards[index]
      : fallback && fallback.card.number == selected
        ? fallback.card
        : null;

  let previous: Neighbor = null;
  let next: Neighbor = null;

  if (index >= 0) {
    const before = cards[index - 1];
    const after = cards[index + 1];

    previous = before
      ? { name: before.name, number: before.number }
      : query.page > 1
        ? {
            name: "Previous page",
            href: collectionHref({ ...query, page: query.page - 1 }),
          }
        : null;
    next = after
      ? { name: after.name, number: after.number }
      : query.page < totalPages
        ? {
            name: "Next page",
            href: collectionHref({ ...query, page: query.page + 1 }),
          }
        : null;
  } else if (card && fallback) {
    previous = fallback.previous;
    next = fallback.next;
  }

  return (
    <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section>
        {header}
        {filters}
        <div className="mt-8">
          {cards.length > 0 ? (
            <>
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {cards.map((c) => {
                  const isSelected = c.number === selected;
                  return (
                    <li key={c.id}>
                      <a
                        href={`/cards/${c.number}`}
                        onClick={(e) => {
                          if (
                            e.metaKey ||
                            e.ctrlKey ||
                            e.shiftKey ||
                            e.button !== 0
                          )
                            return;
                            // prevent go to /cards page but keep href for seo google bots crawl
                          e.preventDefault();
                          select(c.number);
                        }}
                        aria-current={isSelected ? "true" : undefined}
                        className={`block w-full rounded-[28px] text-left ${focusRing}`}
                      >
                        <CardTile
                          card={c}
                          selected={isSelected}
                          owned={owned ? owned[c.id ?? 0] : null}
                        />
                      </a>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-10">{pagination}</div>
            </>
          ) : (
            empty
          )}
        </div>
      </section>
      <aside
        aria-live="polite"
        className={`
            lg:sticky lg:top-6 lg:self-start ${
              card
                ? "fixed inset-x-0 bottom-0 z-30 max-h-[85vh] overflow-y-auto lg:inset-x-auto lg:bottom-auto lg:z-auto lg:max-h-none lg:overflow-visible"
                : "hidden lg:block"
            }    
        `}
      >
        {card ? (
          <CardDetailPanel
            card={card}
            previous={previous}
            next={next}
            onSelect={select}
            onClose={() => select(null)}
            owned={owned ? (owned[card.id] ?? 0) : null}
          />
        ) : (
          <div className="surface p-6">
            <div className="relative h-56 overflow-hidden rounded-2xl bg-linear-to-b from-[#f8f8fa] to-[#ecedf2]">
              <span
                aria-hidden
                className="ruler absolute inset-y-4 left-3 w-2"
              />
              <div
                aria-hidden
                className="absolute left-1/2 top-4 flex -translate-x-1/2 gap-1.5"
              >
                <span className="block h-48 w-14 -skew-x-12 bg-[#f9cde1]" />
                <span className="block h-48 w-5 -skew-x-12 bg-[#f09fc6]" />
              </div>
            </div>
            <h2 className="mt-5 font-display text-xl font-bold">
              Card details
            </h2>
            <p className="mt-1 text-sm text-mute">
              Choose a card from the grid to see its stats here.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
