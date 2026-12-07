"use client"
import { Shield } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Conversation = {
  id: string;
  title: string;
  isGuild: boolean;
  unreadCount: number;
  preview: string;
  lastMessageAt: string;
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function ConversationList({
  conversations,
}: {
  conversations: Conversation[];
}) {
  const pathname = usePathname();
  const activeId = pathname.startsWith("/messages/")
    ? pathname.split("/")[2]
    : null;

  if (conversations.length === 0) {
    return (
      <div className="surface p-8 text-center">
        <h2 className="font-display text-xl font-bold">No conversations yet</h2>
        <p className="mt-1 text-sm text-mute">
          Find a player from the market or an order, then press
          &ldquo;Message&rdquo; on their profile.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {conversations.map((c) => {
        const active = c.id === activeId;
        const unread = c.unreadCount > 0;
        return (
          <Link
            href={`/messages/${c.id}`}
            aria-current={active ? "page" : undefined}
            className={`
                        surface flex items-start gap-3 px-4 py-3.5 ${focusRing} ${active ? "ring-2 ring-brand-500" : unread ? "bg-gradient-to-r from-brand-100 to-white/80" : "hover:bg-brand-100/50"}
                    `}
          >
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-full bg-ink  font-bold text-white"
            >
              {c.isGuild ? (
                <Shield size={18} />
              ) : (
                c.title.trim().charAt(0).toUpperCase() || "?"
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-semibold">
                <span className="truncate">{c.title}</span>
                {c.isGuild && (
                  <span className="shrink-0 rounded-md bg-brand-100 px-1.5 py-0.5 text-[11px] font-bold text-brand-700">
                    Guild
                  </span>
                )}
              </p>
              <p
                className={`mt-0.5 truncate text-sm ${unread ? "font-semibold text-ink" : "text-mute"}`}
              >
                {c.preview}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <p className="text-sm text-mute">{c.lastMessageAt}</p>
              {unread && (
                <span className="rounded-full bg-fresh-pink  px-2  py-0.5 text-xs font-bold text-white">
                  {c.unreadCount}
                  <span className="sr-only">unread</span>
                </span>
              )}
            </div>
          </Link>
        );
      })}
    </ul>
  );
}
