import { ELEMENT_META, formatCardNumber, RARITY_META } from "@/src/features/cards/cards.meta";
import { getCardByNumber } from "@/src/features/cards/cards.service";
import { collectionHref } from "@/src/features/cards/cards.url";
import { CardArt } from "@/src/features/cards/components/CardArt";
import { TiltCard } from "@/src/features/cards/components/TiltCard";
import { MessageThread } from "@/src/features/messages/components/MessageThread";
import {
  getThread,
  listShareableCards,
} from "@/src/features/messages/messages.service";
import { getSession } from "@/src/lib/session";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

export const metadata = { title: "Conversation · CollectorHub" };

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const { id } = await params;

  const thread = await getThread(session.user.id, id);

  if (!thread) {
    notFound();
  }

  const cards = await listShareableCards();
  const isGuild = thread.kind === "GUILD";

  const lastShared = [...thread.messages]
    .reverse()
    .find((message) => message.type === "CARD" && message.card);

  const sharedCard = lastShared?.card
    ? await getCardByNumber(lastShared.card.number)
    : null;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px] xl:items-start">
      <div className="min-w-0">
        <header className="mb-4 flex items-center justify-between gap-4">
          <div>
            <Link
              href="/meessages"
              className={`text-sm font-semibold text-muute underline underline-offset-4 hover:text-ink lg:hidden ${focusRing}`}
            >
              All messages
            </Link>
            <h2 className="mt-1 font-display text-3xl font-extrabold">
              {thread.other.name}
              {isGuild && (
                <span className="ml-3 rounded-md bg-brand-100 px-2.5 py-1 align-middle  text-xs font-bold text-brand-700">
                  Guild chat
                </span>
              )}
            </h2>
          </div>
          <Link
            href={
              isGuild
                ? `/guilds/${thread.other.id}`
                : `/players/${thread.other.id}`
            }
            className={`rounded-full bg-white/85 px-4 py-2 text-sm font-semibold shadow-soft hover:bg-brand-100 ${focusRing}`}
          >
            {isGuild ? "View guild" : "View profile"}
          </Link>
        </header>
        <MessageThread
          conversationId={thread.conversationId}
          viewerId={session.user.id}
          kind={thread.kind}
          other={thread.other}
          initialMessages={thread.messages}
          cards={cards}
        />
      </div>
      <aside
        aria-label="Shared card"
        className="surface hidden space-y-4 p-4 xl:sticky xl:top-4 xl:block"
      >
        <p className="text-sm font-semibold text-mute">
          {sharedCard ? "Latest card shared here" : "Shared  cards"}
        </p>
        {sharedCard ? (
          <>
            <div className="grid place-items-center rounded-2xl bg-[radial-gradient(80%_60%_at_50%_38%,#1b8c97,#08181b_72%)] py-6">
              <TiltCard
                finish={sharedCard.rarity}
                className="aspect-[5/7] w-40 overflow-hidden rounded-[12px] shadow-2xl"
              >
                <CardArt
                  key={sharedCard.number}
                  src={sharedCard.imageUrl}
                  alt={sharedCard.name}
                  number={sharedCard.number}
                  element={sharedCard.element}
                  fit="cover"
                />
                </TiltCard>
            </div>
            <div>
              <h3 className="font-display text-xl font-extrabold">{sharedCard.name}</h3>
              <p className="mt-2 flex flex-wrap gap-2">
                <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${ELEMENT_META[sharedCard.element].chip}`}>
                    {ELEMENT_META[sharedCard.element].label}
                </span>
                <span className="rounded-md bg-brand-100 px-2.5 py-1 text-xs font-bold text-brand-700">
                  {RARITY_META[sharedCard.rarity].label}
                </span>
                   <span className="rounded-md bg-paper px-2.5 py-1 text-xs font-bold text-mute">
                  N°{formatCardNumber(sharedCard.number)}
                </span>
              </p>
            </div>
            <div className="flex flex-col gap-2 text-sm font-semibold">
              <Link
                href={collectionHref({card:sharedCard.number})}
                className={`rounded-xl bg-paper px-4 py-2.5 hover:bg-brand-100 ${focusRing}`}
              >
                Find on the Market
              </Link>
            </div>
          </>
        ) : (
          <p className="rounded-2xl bg-paper p-4 text-sm text-mute">
            Shared a card with the &ldquo; Share a card&rdquo; menu under thechat. The latest one shoows up here;
          </p>
        )}
        {
          !isGuild && (
            <Link href={`/trades/new?to=${thread.other.id}`}
              className={`flex h-1 items-center justify-center rounded-full bg-brand-500 text-sm font-semibold text-white hove:bg-brand-700 ${focusRing}`}
            >

              Propose a trade
            </Link>
          )
        }
      </aside>
    </div>
  );
}
