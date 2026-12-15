import { SubTabs } from "@/src/components/ui/SubTabs";
import { Pagination } from "@/src/components/ui/Pagination";
import {
  listCardsQuerySchema,
  parseCardNumber,
  parseListCardsQuery,
} from "@/src/features/cards/cards.schema";
import { getCardDetail, listCards } from "@/src/features/cards/cards.service";
import { collectionHref } from "@/src/features/cards/cards.url";
import {
  CollectionBrowser,
  type BrowserCard,
} from "@/src/features/cards/components/CollectionBrowser"; // CHANGED
import { CollectionFilters } from "@/src/features/cards/components/CollectionFilters";
import { getOwnedQuantities } from "@/src/features/economy/economy.service";
import { getSession } from "@/src/lib/session";
import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Card collection · CollectorHub",
  description:
    "Browse every CollectorHub card. Filter by element and rarity, and see attack, defense and art for each card.",
  alternates: { canonical: "/collection" },
};


type SearchParams = Record<string, string | string[] | undefined>;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const toBrowserCard = (c: BrowserCard): BrowserCard => ({
  id: c.id,
  number: c.number,
  name: c.name,
  description: c.description,
  element: c.element,
  rarity: c.rarity,
  attack: c.attack,
  defense: c.defense,
  imageUrl: c.imageUrl,
});

export default async function CollectionPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  const parsed = parseListCardsQuery(params);
  const query = parsed.success ? parsed.data : listCardsQuerySchema.parse({});
  const { q, element, rarity } = query;

  const selectedNumber = parseCardNumber(params.card);

  const [list, detail] = await Promise.all([
    listCards(query),
    selectedNumber
      ? getCardDetail(selectedNumber, { q, element, rarity }, query.pageSize)
      : Promise.resolve(null),
  ]);

  const { items, total, page, pageSize, totalPages } = list;
  const session = await getSession();

  const detailOnThisPage = detail ? items.some((c) => c.number === detail.card.number) : true;

  const ownedByCardId = session
    ? await getOwnedQuantities(session.user.id, [
        ...items.map((card) => card.id),
        ...(detail ? [detail.card.id] : []),
      ])
    : null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  const linkTo = (overrides: { page?: number; card?: number } = {}) =>
    collectionHref({ q, element, rarity, page, ...overrides });

  return (
    <div className="relative overflow-x-clip">
      <CollectionBrowser
        key={`${page}|${q ?? ""}|${element ?? ""}|${rarity ?? ""}`}
        cards={items.map(toBrowserCard)}
        owned={ownedByCardId ? Object.fromEntries(ownedByCardId) : null}
        initialNumber={detail ? detail.card.number : null}
        fallback={
          detail && !detailOnThisPage
            ? {
                card: toBrowserCard(detail.card),
                previous: detail.previous && {
                  number: detail.previous.number,
                  name: detail.previous.name,
                  href: linkTo({ page: detail.previous.page, card: detail.previous.number }),
                },
                next: detail.next && {
                  number: detail.next.number,
                  name: detail.next.name,
                  href: linkTo({ page: detail.next.page, card: detail.next.number }),
                },
              }
            : null
        }
        query={{ q, element, rarity, page }}
        totalPages={totalPages}
        header={
          <header className="mb-6">
            <h1 className="font-display text-4xl font-extrabold">Collection</h1>
            <SubTabs
              items={[
                { href: "/collection", label: "All cards" },
                { href: "/inventory", label: "My cards" },
              ]}
            />
            <p className="mt-1 text-mute">
              {items.length > 0 ? `Showing ${from}–${to} of ${total} cards` : "No cards to show"}
            </p>
          </header>
        }
        filters={<CollectionFilters q={q} element={element} rarity={rarity} />}
        pagination={
          <Pagination page={page} totalPages={totalPages} hrefFor={(p) => linkTo({ page: p })} />
        }
        empty={
          <div className="surface p-10 text-center">
            <h2 className="font-display text-xl font-bold">
              {total === 0 ? "No cards match these filters" : "That page doesn't exist"}
            </h2>
            <p className="mt-1 text-mute">
              {total === 0
                ? "Try a different name, or remove a filter."
                : `This list only has ${totalPages} ${totalPages === 1 ? "page" : "pages"}.`}
            </p>
            <Link
              href={total === 0 ? "/collection" : collectionHref({ q, element, rarity })}
              className={`mt-5 inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white ${focusRing}`}
            >
              {total === 0 ? "Clear filters" : "Go to page 1"}
            </Link>
          </div>
        }
      />
    </div>
  );
}