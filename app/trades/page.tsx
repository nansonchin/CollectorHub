import Link from "next/link";
import { redirect } from "next/navigation";
import { TradeCard } from "@/src/features/trades/components/TradeCard";
import { listMyTrades, tryExpireStaleTime } from "@/src/features/trades/trades.service";
import { getSession } from "@/src/lib/session";

export const metadata = { title: "Trades · CollectorHub" };

type SearchParams = Record<string, string | string[] | undefined>;
type Tab = "incoming" | "outgoing" | "history" | "new";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default async function TradePages({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  await tryExpireStaleTime();

  const viewerId = session.user.id;
  const { incoming, outgoing, history } = await listMyTrades(viewerId);

  const requested = first((await searchParams).tab);
  const tab: Tab =
    requested === "incoming" || requested === "outgoing" || requested === "history" || requested === "new"
      ? requested
      : incoming.length === 0 && outgoing.length > 0
        ? "outgoing"
        : "incoming";

  const tabs: { id: Tab; label: string; count?: number; urgent?: boolean }[] = [
    { id: "incoming", label: "Offers for you", count: incoming.length, urgent: incoming.length > 0 },
    { id: "outgoing", label: "Sent offers", count: outgoing.length },
    { id: "history", label: "History", count: history.length },
    { id: "new", label: "New offer" },
  ];

  const lists = { incoming, outgoing, history } as const;
  const emptyText = {
    incoming: "No one is waiting for your answer.",
    outgoing: "You have no open offers.",
    history: "Finished trades will show up here.",
  } as const;

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-6">
        <h1 className="font-display text-4xl font-extrabold">Trades</h1>
        <p className="mt-1 text-mute">Swap cards and Gold with other players.</p>
      </header>

      <nav aria-label="Trade sections" className="mb-6 flex flex-wrap gap-2">
        {tabs.map((t) => {
          const active = t.id === tab;
          return (
            <Link
              key={t.id}
              href={t.id === "incoming" ? "/trades" : `/trades?tab=${t.id}`}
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

      {tab === "new" ? (
        <section className="surface p-8">
          <h2 className="font-display text-2xl font-bold">Start a trade</h2>
          <p className="mt-2 max-w-prose text-mute">
            Open a player&apos;s profile and press &ldquo;Propose a trade&rdquo;. Then pick what you give and what you
            want in return. They have a limited time to answer.
          </p>
          <p className="mt-6 text-sm font-semibold text-mute">Where to find players</p>
          <ul className="mt-3 grid gap-3 sm:grid-cols-3">
            {[
              { href: "/market", title: "Market sellers", text: "Open a listing and tap the seller's name." },
              { href: "/guilds", title: "Guild members", text: "Open the member list of your guild." },
              { href: "/messages", title: "Your messages", text: "Open a conversation and tap the name." },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`block rounded-2xl bg-paper p-4 hover:bg-brand-100 ${focusRing}`}
                >
                  <p className="font-display font-bold">{item.title}</p>
                  <p className="mt-1 text-sm text-mute">{item.text}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : lists[tab].length > 0 ? (
        <ul className="space-y-4">
          {lists[tab].map((trade) => (
            <TradeCard key={trade.id} trade={trade} viewerId={viewerId} />
          ))}
        </ul>
      ) : (
        <p className="surface p-10 text-center text-mute">{emptyText[tab]}</p>
      )}
    </div>
  );
}