import { Pagination } from "@/src/components/ui/Pagination";
import { SubTabs } from "@/src/components/ui/SubTabs"; // CHANGED
import { marketHref } from "@/src/features/cards/cards.url";
import { CollectionFilters } from "@/src/features/cards/components/CollectionFilters";
import { getWalletBalance } from "@/src/features/economy/economy.service";
import { BuyDialog } from "@/src/features/market/components/BuyDialog";
import { MarketListingPanel } from "@/src/features/market/components/MarketListingPanel"; // CHANGED
import { MarketTable } from "@/src/features/market/components/MarketTable"; // CHANGED
import { ReleaseButton } from "@/src/features/market/components/ReleaseButton";
import { ReserveButton } from "@/src/features/market/components/ReserveButton";
import { listMarketQuerySchema, parseMarketQuery } from "@/src/features/market/market.schema";
import {
  listMarketListings,
  tryExpireStaleReservation,
} from "@/src/features/market/market.service";

import { ReportDialog } from "@/src/features/moderation/components/ReportDialog";
import { getSession } from "@/src/lib/session";
import { formatTimeLeft } from "@/src/lib/time";
import Link from "next/link";

export const metadata = { title: "Market · CollectorHub" };

type SearchParams = Record<string, string | string[] | undefined>;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export default async function MarketPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const parsed = parseMarketQuery(await searchParams);
  const query = parsed.success ? parsed.data : listMarketQuerySchema.parse({});
  const { q, element, rarity, sort, dir } = query;

  await tryExpireStaleReservation();

  const session = await getSession();

  const [list, balance] = await Promise.all([
    listMarketListings(query),
    session ? getWalletBalance(session.user.id) : Promise.resolve(null),
  ]);

  const { items, total, page, pageSize, totalPages } = list;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  const selected = items.find((l) => l.id === query.listing) ?? items[0];

  function renderAction(listing: (typeof items)[number]) {
    const total = listing.quantity * listing.unitPrice;
    const isMine = session?.user.id === listing.sellerId;
    const reservation = listing.reservations[0];
    const reservedByMe =
      reservation !== undefined && reservation.buyerId === session?.user.id;

    if (isMine) {
      return (
        <p className="flex h-10 items-center justify-center rounded-full bg-paper text-sm font-semibold text-mute">
          {reservation ? "Your listing · reserved" : "Your listing"}
        </p>
      );
    }
    if (!session || balance === null) {
      return (
        <Link
          href="/sign-in"
          className={`flex h-10 items-center justify-center rounded-full bg-paper text-sm font-semibold hover:bg-brand-100 ${focusRing}`}
        >
          Sign in to buy
        </Link>
      );
    }
    if (reservation && reservedByMe) {
      return (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-coin-700">
            Reserved for you · {formatTimeLeft(reservation.expiresAt)} left
          </p>
          <div className="grid grid-cols-2 gap-2">
            <BuyDialog
              listingId={listing.id}
              cardName={listing.card.name}
              quantity={listing.quantity}
              total={total}
              balance={balance}
            />
            <ReleaseButton reservationId={reservation.id} />
          </div>
        </div>
      );
    }
    if (reservation) {
      return (
        <p className="flex h-10 items-center justify-center rounded-full bg-paper text-sm font-semibold text-mute">
          Reserved · {formatTimeLeft(reservation.expiresAt)} left
        </p>
      );
    }
    return (
      <div className="grid grid-cols-2 gap-2">
        <ReserveButton listingId={listing.id} />
        <BuyDialog
          listingId={listing.id}
          cardName={listing.card.name}
          quantity={listing.quantity}
          total={total}
          balance={balance}
        />
      </div>
    );
  }

  return (
    <div>
      <header className="mb-6">
        <h1 className="font-display text-4xl font-extrabold">Market</h1>
        <SubTabs
          items={[
            { href: "/market", label: "Players" },
            { href: "/orders", label: "Orders" },
          ]}
        />
        <p className="mt-3 text-mute">
          {items.length > 0
            ? `Showing ${from}–${to} of ${total} ${total === 1 ? "listing" : "listings"}`
            : "No listings to show"}
        </p>
      </header>

      <CollectionFilters q={q} element={element} rarity={rarity} basePath="/market" />

      <div className="mt-8">
        {items.length > 0 && selected ? (
          <>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
              <MarketTable
                items={items}
                selectedId={selected.id}
                query={{ q, element, rarity, sort, dir, page }}
              />
              <MarketListingPanel
                listing={selected}
                action={renderAction(selected)}
                footer={
                  session && session.user.id !== selected.sellerId ? (
                    <ReportDialog
                      targetType="LISTING"
                      targetId={selected.id}
                      subject="this listing"
                    />
                  ) : null
                }
              />
            </div>

            <div className="mt-10">
              <Pagination
                page={page}
                totalPages={totalPages}
                hrefFor={(p) => marketHref({ q, element, rarity, sort, dir, page: p })}
              />
            </div>
          </>
        ) : (
          <div className="surface p-10 text-center">
            <h2 className="font-display text-xl font-bold">
              {total === 0 ? "Nothing for sale here" : "That page doesn't exist"}
            </h2>
            <p className="mt-1 text-mute">
              {total === 0
                ? "Try a different name, remove a filter, or list a card of your own."
                : `This list only has ${totalPages} ${totalPages === 1 ? "page" : "pages"}.`}
            </p>
            <Link
              href={total === 0 ? "/market" : marketHref({ q, element, rarity })}
              className={`mt-5 inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white ${focusRing}`}
            >
              {total === 0 ? "Clear filters" : "Go to page 1"}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}