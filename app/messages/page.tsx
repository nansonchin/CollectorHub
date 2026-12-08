import { AutoRefresh } from "@/src/components/ui/AutoRefresh";
import { listConversations } from "@/src/features/messages/messages.service";
import { getSession } from "@/src/lib/session";
import { formatTimeAgo } from "@/src/lib/time";
import { Shield } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata = { title: "Messages · CollectorHub" };

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export default async function MessagesPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const conversations = await listConversations(session.user.id);
  return (
    <div className="mx-auto max-w-3xl">
      <AutoRefresh intervalMs={10_000} />
      <header className="mb-6">
        <h1 className="font-display text-4xl font-extrabold">Messages</h1>
        <p className="mt-1 text-mute">
          To start a conversation, open a player &apos;s profile andpress
          &ldquo; Message&rdquo;
        </p>
      </header>
      {conversations.length > 0 ? (
        <ul className="space-y-3">
          {conversations.map((conversation) => {
            const unread = conversation.unreadCount > 0;
            return (
              <li key={conversation.id}>
                <Link
                  href={`/messages/${conversation.id}`}
                  className={`surface flex items-start gap-4 px-5 py-4 ${focusRing} ${
                    unread
                      ? "bg-gradient-to-r from-brand-100 to-white/80"
                      : "hover:bg-brand-100/50"
                  }`}
                >
                  <span
                    aria-hidden
                    className="grid size-11 shrink-0 place-items-center rounded-full bg-ink font-bold text-white"
                  >
                    {conversation.isGuild ? (
                      <Shield size={18} />
                    ) : (
                      conversation.title.trim().charAt(0).toUpperCase() || "?"
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex item-center gap-2 font-semibold">
                      <span className="truncate">{conversation.title}</span>
                      {conversation.isGuild && (
                        <span className="shrink-0 rounded-md bg-brand-100 px-2 py-0.5 text-xs font-bold">Guild</span>
                      )}
                    </p>
                    <p className={`mt-0.5 truncate text-sm ${unread?"font-semibold text-ink":"text-mute"}`}>
                      {conversation.preview}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <p className="rounded-full bg-fresh-pink px-2 py-0.5 text-xs font-bold text-white">{formatTimeAgo(conversation.lastMessageAt)}</p>
                      {
                        unread && (
                          <span className="rounded-full bg-fresh-pink px-2 py-0.5 text-xs  font-bold text-white">{conversation.unreadCount}<span className="sr-only">unread</span></span>
                          
                        )
                      }
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="surfcae p-10 text-ceter">
          <h2 className="font-display text-xl font-bold">
            No conversations yet
          </h2>
          <p className="mt-1 text-mute">
            Find a player from the market or an order, then press &ldquo;
            Message &rdquo; on their profile.
          </p>
        </div>
      )}
    </div>
  );
}
