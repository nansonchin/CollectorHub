import Link from "next/link";
import { Pagination } from "@/src/components/ui/Pagination";
import {
  listCardsQuerySchema,
  parseListCardsQuery,
} from "@/src/features/cards/cards.schema";
import { formatCardNumber } from "@/src/features/cards/cards.meta";
import { filtersHref } from "@/src/features/cards/cards.url";
import { CardTile } from "@/src/features/cards/components/CardTile";
import { CollectionFilters } from "@/src/features/cards/components/CollectionFilters";
import {
  getOwnedQuantities,
  getWalletBalance,
} from "@/src/features/economy/economy.service";
import { PostQuestDialog } from "@/src/features/quests/components/PostQuestDialog";
import { QuestActions } from "@/src/features/quests/components/QuestActions";
import {
  listMyQuests,
  listQuestBoard,
  listQuestableCards,
  listReadyQuestIds,
  tryExpireStaleQuests,
} from "@/src/features/quests/Quests.service";
import { getSession } from "@/src/lib/session";
import { formatTimeLeft } from "@/src/lib/time";
import { Check, Coins } from "lucide-react";

export const metadata = { title: "Quests · CollectorHub" };

type SearchParams = Record<string, string | string[] | undefined>;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

function Reward({
  amount,
  prefix = "",
  suffix = "Gold",
}: {
  amount: number;
  prefix?: string;
  suffix?: string;
}) {
  return(
    <span className="inline-flex items-center gap-1.5 rounded-full bg-coin-100 px-3 py-1 font-display text-lg font-bold text-coin-700">
      <Coins size={16} className="text-coin-400"/>
      {prefix}
      {amount.toLocaleString("en-US")}
      <span className="text-xs font-semibold  opacity-75">
        {suffix}
      </span>
    </span>
  )
}

function ReadyBadge({children}:{
  children:React.ReactNode
}){
  return(
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
      <Check
        size={12} aria-hidden
      />
      {children}
    </span>
  )
}

export default async function QuestsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams
  const parsed = parseListCardsQuery(sp);
  const query = parsed.success ? parsed.data : listCardsQuerySchema.parse({});
  const { q, element, rarity } = query;
  const readyParam = Array.isArray(sp.ready)?sp.ready[0]:sp.ready;


  await tryExpireStaleQuests();

  const session = await getSession();
  const viewerId = session?.user.id ?? null;

  const readyIds = viewerId? await listReadyQuestIds(viewerId):[]
  const readySet = new Set(readyIds)
  const readyOnly = Boolean(viewerId) && readyParam==="1"

  const [board, mine, gold, questableCards] = await Promise.all([
    listQuestBoard(query, readyOnly ? readyIds : undefined),
    viewerId ? listMyQuests(viewerId) : Promise.resolve(null),
    viewerId ? getWalletBalance(viewerId) : Promise.resolve(0),
    viewerId ? listQuestableCards() : Promise.resolve([]),
  ]);

  const { items, total, page, pageSize, totalPages } = board;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  const ownedByCardId = viewerId
    ? await getOwnedQuantities(
        viewerId,
        items.map((quest) => quest.cardId),
      )
    : null;
  
  const accepted = mine ?[...mine.accepted].sort((a,b)=>Number(b.available>=b.quantity)- Number(a.available>=a.quantity)):[]

  const acceptedReady = accepted.filter((quest)=>quest.available >= quest.quantity).length

 const tabClass = (active: boolean) =>
    `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${focusRing} ${
      active ? "bg-ink text-white" : "bg-white/80 hover:bg-brand-100"
    }`;

   return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold">Quests</h1>
          <p className="mt-1 text-mute">
            {items.length > 0
              ? readyOnly
                ? `${total} open ${total === 1 ? "quest" : "quests"} you can deliver right now.`
                : `Showing ${from}–${to} of ${total} open ${total === 1 ? "quest" : "quests"}. Cards you own appear in color.`
              : readyOnly
                ? "You don't have the cards for any open quest yet"
                : "No open quests"}
          </p>
        </div>
        {viewerId ? (
          <PostQuestDialog cards={questableCards} gold={gold} />
        ) : (
          <Link
            href="/sign-in"
            className={`flex h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white ${focusRing}`}
          >
            Sign in to post or accept quests
          </Link>
        )}
      </header>

      {accepted.length > 0 && (
        <section aria-labelledby="accepted-heading" className="mb-10">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="accepted-heading" className="font-display text-2xl font-bold">
              Quests you accepted
            </h2>
            {/* CHANGED: how many are ready, visible before reading the list */}
            {acceptedReady > 0 && <ReadyBadge>{acceptedReady} ready to deliver</ReadyBadge>}
          </div>
          <ul className="mt-5 space-y-3">
            {accepted.map((quest) => {
              const enough = quest.available >= quest.quantity;
              return (
                <li
                  key={quest.id}
                  className={`surface flex flex-wrap items-center gap-x-6 gap-y-3 px-6 py-4 ${
                    enough ? "ring-2 ring-emerald-500/70" : ""
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {enough && (
                      <div className="mb-1.5">
                        <ReadyBadge>Ready to deliver</ReadyBadge>
                      </div>
                    )}
                    <p className="font-display text-lg font-bold">
                      {quest.quantity}× {quest.card.name}
                    </p>
                    <p className="text-sm text-mute">
                      N°{formatCardNumber(quest.card.number)} · for{" "}
                      <Link
                        href={`/players/${quest.creator.id}`}
                        className="font-semibold underline underline-offset-2 hover:text-ink"
                      >
                        {quest.creator.name}
                      </Link>
                    </p>
                    <p
                      className={`mt-0.5 text-sm font-semibold ${
                        enough ? "text-[#55701F]" : "text-[#B8441A]"
                      }`}
                    >
                      {enough
                        ? "You have enough to deliver"
                        : `You have ${quest.available} of ${quest.quantity} available`}
                      {quest.acceptExpiresAt &&
                        ` · ${formatTimeLeft(quest.acceptExpiresAt)} left to deliver`}
                    </p>
                  </div>
                  <Reward amount={quest.rewardGold} prefix="+" />
                  <QuestActions questId={quest.id} mode="accepter" canDeliver={enough} />
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {mine && mine.created.length > 0 && (
        <section aria-labelledby="created-heading" className="mb-10">
          <h2 id="created-heading" className="font-display text-2xl font-bold">
            Your quests
          </h2>
          <ul className="mt-5 space-y-3">
            {mine.created.map((quest) => (
              <li
                key={quest.id}
                className="surface flex flex-wrap items-center gap-x-6 gap-y-3 px-6 py-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-bold">
                    {quest.quantity}× {quest.card.name}
                  </p>
                  <p className="text-sm text-mute">
                    N°{formatCardNumber(quest.card.number)} ·{" "}
                    {quest.status === "ACCEPTED" && quest.accepter ? (
                      <>
                        accepted by{" "}
                        <Link
                          href={`/players/${quest.accepter.id}`}
                          className="font-semibold underline underline-offset-2 hover:text-ink"
                        >
                          {quest.accepter.name}
                        </Link>
                        {quest.acceptExpiresAt &&
                          `, ${formatTimeLeft(quest.acceptExpiresAt)} left to deliver`}
                      </>
                    ) : (
                      `open for ${formatTimeLeft(quest.expiresAt)}`
                    )}
                  </p>
                </div>
                <Reward amount={quest.rewardGold} suffix="Gold frozen" />
                {quest.status === "OPEN" ? (
                  <QuestActions questId={quest.id} mode="creator" />
                ) : (
                  // 已经有人接单：发布人不能撤销，接单人正在为它准备
                  <p className="text-sm font-semibold text-coin-700">In progress</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* CHANGED: tabs. "I have the cards" = open quests I could accept and deliver now. */}
      {viewerId && (
        <nav aria-label="Quest board" className="mb-4 flex flex-wrap gap-2">
          <Link
            href={filtersHref("/quests", { q, element, rarity })}
            aria-current={!readyOnly ? "page" : undefined}
            className={tabClass(!readyOnly)}
          >
            All open quests
          </Link>
          <Link
            href={filtersHref("/quests", { q, element, rarity, ready: true })}
            aria-current={readyOnly ? "page" : undefined}
            className={tabClass(readyOnly)}
          >
            I have the cards
            <span
              className={`grid min-w-5 place-items-center rounded-full px-1.5 text-xs font-bold leading-5 ${
                readyOnly ? "bg-white/25 text-white" : "bg-emerald-600 text-white"
              }`}
            >
              {readyIds.length}
            </span>
          </Link>
        </nav>
      )}

      <CollectionFilters q={q} element={element} rarity={rarity} basePath="/quests" />

      <div className="mt-8">
        {items.length > 0 ? (
          <>
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((quest) => {
                const isMine = quest.creatorId === viewerId;
                const ready = readySet.has(quest.id); // CHANGED
                return (
                  <li key={quest.id} className="relative">
                    {/* CHANGED: green ring + badge on quests you can already deliver */}
                    <div className={ready ? "rounded-[28px] ring-2 ring-emerald-500" : ""}>
                      <CardTile
                        card={quest.card}
                        owned={ownedByCardId ? (ownedByCardId.get(quest.cardId) ?? 0) : null}
                      />
                    </div>
                    {ready && (
                      <span className="absolute right-3 top-3 z-10">
                        <ReadyBadge>You have it</ReadyBadge>
                      </span>
                    )}

                    <div className="mt-3 px-1">
                      <div className="flex items-center justify-between gap-2">
                        <Reward amount={quest.rewardGold} />
                        <p className="text-sm font-semibold">Wants ×{quest.quantity}</p>
                      </div>
                      <p className="mt-1.5 flex items-center gap-1 text-xs text-mute">
                        <span className="shrink-0">by</span>
                        <Link
                          href={`/players/${quest.creator.id}`}
                          className="truncate font-semibold underline underline-offset-2 hover:text-ink"
                        >
                          {quest.creator.name}
                        </Link>
                        <span className="shrink-0">· {formatTimeLeft(quest.expiresAt)} left</span>
                      </p>

                      <div className="mt-3">
                        {isMine ? (
                          <p className="flex h-10 items-center justify-center rounded-full bg-paper text-sm font-semibold text-mute">
                            Your quest
                          </p>
                        ) : viewerId ? (
                          <QuestActions questId={quest.id} mode="accept" />
                        ) : (
                          <Link
                            href="/sign-in"
                            className={`flex h-10 items-center justify-center rounded-full bg-paper text-sm font-semibold hover:bg-brand-100 ${focusRing}`}
                          >
                            Sign in to accept
                          </Link>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-10">
              <Pagination
                page={page}
                totalPages={totalPages}
                hrefFor={(p) =>
                  filtersHref("/quests", { q, element, rarity, ready: readyOnly, page: p })
                }
              />
            </div>
          </>
        ) : (
          <div className="surface p-10 text-center">
            <h2 className="font-display text-xl font-bold">
              {total === 0
                ? readyOnly
                  ? "No quest matches the cards you own"
                  : "No open quests here"
                : "That page doesn't exist"}
            </h2>
            <p className="mt-1 text-mute">
              {total === 0
                ? readyOnly
                  ? "Cards that are listed on the Market don't count. Open the full board to see every quest."
                  : "Try a different name, remove a filter, or post a quest of your own."
                : `This list only has ${totalPages} ${totalPages === 1 ? "page" : "pages"}.`}
            </p>
            <Link
              href={total === 0 ? "/quests" : filtersHref("/quests", { q, element, rarity, ready: readyOnly })}
              className={`mt-5 inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white ${focusRing}`}
            >
              {total === 0 ? (readyOnly ? "Show all open quests" : "Clear filters") : "Go to page 1"}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
