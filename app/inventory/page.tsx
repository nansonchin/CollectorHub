import { GoldPill } from "@/src/components/ui/GoldPill";
import { SubTabs } from "@/src/components/ui/SubTabs";
import {
  ELEMENT_META,
  formatCardNumber,
  RARITY_META,
} from "@/src/features/cards/cards.meta";
import { collectionHref } from "@/src/features/cards/cards.url";
import { CardArt } from "@/src/features/cards/components/CardArt";
import { CardTile } from "@/src/features/cards/components/CardTile";
import { InventorySlot } from "@/src/features/cards/components/InventorySlot";
import { TiltCard } from "@/src/features/cards/components/TiltCard";
import {
  getInventoryOverview,
  getWalletBalance,
} from "@/src/features/economy/economy.service";
import { BuyDialog } from "@/src/features/market/components/BuyDialog";
import { CancelListingButton } from "@/src/features/market/components/CancelListingButton";
import { ReleaseButton } from "@/src/features/market/components/ReleaseButton";
import { SellDialog } from "@/src/features/market/components/SellDialog";
import {
  listMyListings,
  listMyReservations,
  tryExpireStaleReservation,
} from "@/src/features/market/market.service";
import { getSession } from "@/src/lib/session";
import { formatTimeLeft } from "@/src/lib/time";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata = { title: "Inventory · CollectorHub" };

type SearchParams = Record<string, string | string[] | undefined>;

type Tab = "cards" | "listings" | "reservations";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

const inventoryHref = (tab: Tab, card?: number) => {
  const params = new URLSearchParams();
  if (tab !== "cards") params.set("tab", tab);
  if (card) params.set("card", String(card));
  const qs = params.toString();
  return qs ? `/inventory?${qs}` : `/inventory`;
};

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-paper px-2 py-2.5">
      <p className="font-display text-xl font-extrabold leading-none">
        {value}
      </p>
      <p className="mt-1 text-xs text-mute">{label}</p>
    </div>
  );
}

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  await tryExpireStaleReservation();

  const sp = await searchParams;
  const requestedTab = first(sp.tab);

  const tab: Tab =
    requestedTab === "listings" || requestedTab === "reservations"
      ? requestedTab
      : "cards";

  const cardNumber = Number(first(sp.card));

  const [overview, listings, reservations, balance] = await Promise.all([
    getInventoryOverview(session.user.id),
    listMyListings(session.user.id),
    listMyReservations(session.user.id),
    getWalletBalance(session.user.id),
  ]);

  const { items, ownedCards, totalCards, copies, byRarity } = overview;
  const percent =
    totalCards === 0 ? 0 : Math.round((ownedCards / totalCards) * 100);

  // card show in the detail panels

  const selected =
    items.find((item) => item.card.number === cardNumber) ?? items[0];
  const emptySlots = Math.max(0, totalCards - ownedCards);

  const tabs: { id: Tab; label: string; count?: number; urgent?: boolean }[] = [
    { id: "cards", label: "Cards", count: ownedCards },
    { id: "listings", label: "Listings", count: listings.length },
    {
      id: "reservations",
      label: "Reservations",
      count: reservations.length,
      urgent: reservations.length > 0,
    },
  ];

  return (
    <div>
      <header className="mb-6">
        <h1 className="font-display text-4xl font-extrabold">Inventory</h1>
        <SubTabs
          items={[
            { href: "/collection", label: "All cards" },
            { href: "/inventory", label: "My cards" },
          ]}
        />
        <p className="mt-1 text-mute">
          {copies} {copies === 1 ? "card" : "cards"} in total, {ownedCards}{" "}
          different
        </p>
      </header>
      <section
        aria-label="Collection progress"
        className="surface mb-6 flex flex-wrap items-center gap-6 p-6 sm:p-8"
      >
        <div
          role="img"
          aria-label={`${ownedCards} of ${totalCards} cards collected`}
          className="grid size-28 shrink-0 place-items-center rounded-full"
          style={{
            background: `conic-gradient(#0e9aa7 ${percent}%, #d9f3f3 0)`,
          }}
        >
          <div className="grid size-[88px] place-items-center rounded-full bg-white font-display text-2xl font-extrabold">
            {percent}%
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-2xl font-extrabold">
            {ownedCards}{" "}
            <span className="text-mute">of {totalCards} cards collected</span>
          </p>
          <p className="mt-0.5 text-sm text-mute">
            {copies} {copies === 1 ? "card" : "cards"} in total
          </p>
          <ul className="mt-4 space-y-1.5">
            {byRarity.map(({ rarity, owned, total }) => (
              <li
                key={rarity}
                className="grid grid-cols-[88px_1fr_56px] items-center gap-3 text-sm"
              >
                <span className="text-mute">{RARITY_META[rarity].label}</span>
                <div className="h-1.5 overflow-hidden rounded-full bg-paper">
                  <div
                    className="h-full rounded-full bg-brand-500"
                    style={{
                      width: `${total === 0 ? 0 : (owned / total) * 100}%`,
                      background:
                        "linear-gradient(90deg, #9be82a 0%, #0e9aa7 100%)",
                    }}
                  />
                </div>
                <b className="text-right tabular-nums">
                  {owned}/{total}
                </b>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <nav
        aria-label="Inventory sections"
        className="mb-6 flex flex-wrap gap-2"
      >
        {tabs.map((t) => {
          const active = t.id === tab;
          return (
            <Link
              key={t.id}
              href={inventoryHref(t.id)}
              aria-current={active ? "page" : undefined}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${focusRing} ${
                active ? "bg-ink text-white" : "bg-white/80 hover:bg-brand-100"
              }`}
            >
              {t.label}
              {t.count !== undefined && (
                <span
                  className={`grid min-w-5 place-items-center rounded-full px-1.5 text-xs font-bold leading-5 ${
                    active
                      ? "bg-white/25 text-white"
                      : t.urgent
                        ? "bg-fresh-pink text-white"
                        : "bg-paper text-mute"
                  }`}
                >
                  {t.count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      {tab === "cards" &&
        (items.length > 0 && selected ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
            <div>
              <p className="mb-3 text-sm text-mute">
                {ownedCards} of {totalCards} slots filled. Dashed slots are
                cards you have not found yet
              </p>
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-5">
                {items.map((item) => (
                  <li key={item.id}>
                    <InventorySlot
                      href={inventoryHref("cards", item.card.number)}
                      selected={item.id === selected.id}
                      quantity={item.quantity}
                      reservedQuantity={item.reservedQuantity}
                      card={item.card}
                    />
                  </li>
                ))}
                {Array.from({ length: emptySlots }, (_, i) => (
                  <li key={`empty-${i}`}>
                    <div
                      role="img"
                      aria-label="Not collected yet"
                      className="grid aspect-square place-items-center rounded-2xl border-2 border-dashed border-ink/15 text-2xl font-bold text-ink/20"
                    >
                      ?
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            {(() => {
              const { card } = selected;
              const available = selected.quantity - selected.reservedQuantity;
              const el = ELEMENT_META[card.element];
              return (
                <aside
                  aria-label="Selected card"
                  className="surface p-3 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto"
                >
                  <div className="grid place-items-center rounded-2xl bg-[radial-gradient(80%_60%_at_50%_38%,#1b8c97,#08181b_72%)] py-8">
                    <TiltCard
                      finish={card.rarity}
                      className="aspect-[5/7] w-48 overflow-hidden rounded-[14px] shadow-2xl"
                    >
                      <CardArt
                        key={card.number}
                        src={card.imageUrl}
                        alt={card.name}
                        number={card.number}
                        element={card.element}
                        fit="cover"
                      />
                    </TiltCard>
                  </div>
                  <div className="p-3">
                    <h2 className="font-display text-2xl font-extrabold">
                      {card.name}
                    </h2>
                    <p className="mt-2 flex flex-wrap gap-2">
                      <span
                        className={`rounded-md px-2.5 py-1 text-xs font-bold ${el.chip}`}
                      >
                        {el.label}
                      </span>
                      <span className="rounded-md bg-brand-100 px-2.5 py-1 text-xs font-bold text-brand-700">
                        {RARITY_META[card.rarity].label}
                      </span>
                      <span className="rounded-md bg-paper px-2.5 py-1 text-xs font-bold text-mute">
                        N°{formatCardNumber(card.number)}
                      </span>
                    </p>

                    <div className="my-4 grid grid-cols-3 gap-2 text-center">
                      <Stat label="Owned" value={selected.quantity} />
                      <Stat label="Available" value={available} />
                      <Stat label="Listed" value={selected.reservedQuantity} />
                    </div>

                    {available > 0 ? (
                      <SellDialog
                        cardId={card.id}
                        cardName={card.name}
                        available={available}
                      />
                    ) : (
                      <p className="rounded-xl bg-paper px-4 py-3 text-sm text-mute">
                        Every copy is listed. Cancel a listing to free one up.
                      </p>
                    )}

                    <Link
                      href={collectionHref({ card: card.number })}
                      className={`mt-4 inline-block text-sm font-semibold underline underline-offset-4 ${focusRing}`}
                    >
                      View in Collection
                    </Link>
                  </div>
                </aside>
              );
            })()}
          </div>
        ) : (
          <div className="surface p-10 text-center">
            <h3 className="font-display text-xl font-bold">
              Your inventory is empty
            </h3>
            <p className="mt-1 text-mute">
              Browse the collection to see which cards are out there.
            </p>
            <Link
              href="/collection"
              className={`mt-5 inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white ${focusRing}`}
            >
              Open collection
            </Link>
          </div>
        ))}{" "}
      {tab === "listings" &&
        (listings.length > 0 ? (
          <ul className="space-y-3">
            {listings.map((listing) => (
              <li
                key={listing.id}
                className="surface flex flex-wrap items-center gap-x-6 gap-y-3 px-6 py-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-bold">
                    {listing.card.name}
                  </p>
                  <p className="text-sm text-mute">
                    N°{formatCardNumber(listing.card.number)} · ×
                    {listing.quantity} at{" "}
                    {listing.unitPrice.toLocaleString("en-US")} Gold each
                  </p>
                </div>
                <GoldPill amount={listing.quantity * listing.unitPrice} />
                {listing.status === "AVAILABLE" ? (
                  <CancelListingButton listingId={listing.id} />
                ) : (
                  <p className="text-sm font-semibold text-brand-700">
                    Reserved
                    {listing.reservations[0] &&
                      ` · ${formatTimeLeft(listing.reservations[0].expiresAt)} left`}
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="surface p-10 text-center">
            <h3 className="font-display text-xl font-bold">Nothing listed</h3>
            <p className="mt-1 text-mute">
              Pick a card on the Cards tab and press List for sale.
            </p>
          </div>
        ))}
      {/* ---------- TAB: Reservations ---------- */}
      {tab === "reservations" &&
        (reservations.length > 0 ? (
          <ul className="space-y-3">
            {reservations.map((reservation) => {
              const { listing } = reservation;
              const total = listing.quantity * listing.unitPrice;
              return (
                <li
                  key={reservation.id}
                  className="surface flex flex-wrap items-center gap-x-6 gap-y-3 px-6 py-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-lg font-bold">
                      {listing.card.name}
                    </p>
                    <p className="text-sm text-mute">
                      N°{formatCardNumber(listing.card.number)}
                      {listing.quantity > 1 && ` · ×${listing.quantity}`} · by{" "}
                      {listing.seller.name}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-brand-700">
                      {formatTimeLeft(reservation.expiresAt)} left
                    </p>
                  </div>
                  <GoldPill amount={total} />
                  <div className="grid w-52 grid-cols-2 gap-2">
                    <BuyDialog
                      listingId={listing.id}
                      cardName={listing.card.name}
                      quantity={listing.quantity}
                      total={total}
                      balance={balance}
                    />
                    <ReleaseButton reservationId={reservation.id} />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="surface p-10 text-center">
            <h3 className="font-display text-xl font-bold">No reservations</h3>
            <p className="mt-1 text-mute">
              Reserve a card on the Market to hold it for a short time.
            </p>
            <Link
              href="/market"
              className={`mt-5 inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white ${focusRing}`}
            >
              Open Market
            </Link>
          </div>
        ))}
    </div>
  );
}
