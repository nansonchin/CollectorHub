import {
  ArrowLeftRight,
  ScrollText,
  Shield,
  Star,
  Store,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { MarkAllReadButton } from "@/src/features/notifications/components/MarkAllReadButton";
import { describeNotification } from "@/src/features/notifications/notifications.render";
import { listNotifications } from "@/src/features/notifications/notifications.service";
import { getSession } from "@/src/lib/session";
import { formatTimeAgo } from "@/src/lib/time";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata = { title: "Notifications · CollectorHub" };

type SearchParams = Record<string, string | string[] | undefined>;
type Category = "trades" | "quests" | "market" | "reviews" | "guild" | "moderation" | "other";

const CATEGORIES: { id: Exclude<Category, "other">; label: string; icon: LucideIcon }[] = [
  { id: "trades", label: "Trades", icon: ArrowLeftRight },
  { id: "quests", label: "Quests", icon: ScrollText },
  { id: "market", label: "Market", icon: Store },
  { id: "reviews", label: "Reviews", icon: Star },
  { id: "guild", label: "Guild", icon: Shield },
  { id: "moderation", label: "Moderation", icon: TriangleAlert },
];

function categoryOf(type: string): Category {
  if (type.startsWith("TRADE_")) return "trades";
  if (type.startsWith("QUEST_")) return "quests";
  if (type === "LISTING_SOLD" || type === "LISTING_RESERVED" || type === "RESERVATION_EXPIRED") {
    return "market";
  }
  if (type === "REVIEW_RECEIVED") return "reviews";
  if (type.startsWith("GUILD_")) return "guild";
  if (type === "MODERATION_WARNING") return "moderation";
  return "other";
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();

  if (!session) {
    redirect("/sign-in");
  }

  const userId = session.user.id;
  const all = await listNotifications(userId);
  const unread = all.filter((n) => n.readAt === null).length;

  const requested = first((await searchParams).type);
  const filter = CATEGORIES.find((c) => c.id === requested)?.id ?? null;

  const notifications = filter ? all.filter((n) => categoryOf(n.type) === filter) : all;

  const chipClass = (active: boolean) =>
    `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${focusRing} ${
      active ? "bg-fresh-lime text-ink" : "bg-white/80 hover:bg-brand-100"
    }`;

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold">Notifications</h1>
          <p className="mt-1 text-mute">
            {unread > 0 ? `${unread} unread` : "You're all caught up."}
          </p>
        </div>
        <div className="text-end w-full">
        {unread > 0 && <MarkAllReadButton />}

        </div>
      </header>

      <nav aria-label="Notification categories" className="mb-6 flex flex-wrap gap-2">
        <Link
          href="/notifications"
          aria-current={filter === null ? "page" : undefined}
          className={chipClass(filter === null)}
        >
          All
        </Link>
        {CATEGORIES.map((c) => {
          const count = all.filter((n) => categoryOf(n.type) === c.id && n.readAt === null).length;
          return (
            <Link
              key={c.id}
              href={`/notifications?type=${c.id}`}
              aria-current={filter === c.id ? "page" : undefined}
              className={chipClass(filter === c.id)}
            >
              {c.label}
              {count > 0 && (
                <span className="grid min-w-5 place-items-center rounded-full bg-fresh-pink px-1.5 text-xs font-bold leading-5 text-white">
                  {count}
                  <span className="sr-only"> unread</span>
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {notifications.length > 0 ? (
        <ul className="space-y-3">
          {notifications.map((notification) => {
            const { title, body, href } = describeNotification(
              notification.type,
              notification.data,
              userId,
            );
            const isUnread = notification.readAt === null;
            const category = categoryOf(notification.type);
            const Icon = CATEGORIES.find((c) => c.id === category)?.icon ?? Star;
            const isWarning = category === "moderation";

            return (
              <li key={notification.id}>
                <Link
                  href={href}
                  className={`surface flex items-start gap-4 px-5 py-4 ${focusRing} ${
                    isUnread ? "bg-gradient-to-r from-brand-100 to-white/80" : ""
                  } ${isWarning ? "border-l-4 border-[#E8825A]" : ""} ${
                    isUnread ? "" : "opacity-90 hover:opacity-100"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`grid size-10 shrink-0 place-items-center rounded-full ${
                      isWarning ? "bg-[#FFE3D6] text-[#B8441A]" : "bg-brand-100 text-brand-700"
                    }`}
                  >
                    <Icon size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-semibold">
                      {title}
                      {isUnread && (
                        <span
                          aria-label="New"
                          className="size-2.5 shrink-0 rounded-full bg-fresh-pink"
                        />
                      )}
                    </p>
                    <p className="mt-0.5 text-sm text-ink/80">{body}</p>
                  </div>
                  <p className="shrink-0 text-xs text-mute">{formatTimeAgo(notification.createdAt)}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="surface p-10 text-center">
          <h2 className="font-display text-xl font-bold">
            {filter ? "Nothing in this category" : "Nothing here yet"}
          </h2>
          <p className="mt-1 text-mute">
            {filter
              ? "Try another category, or look at All."
              : "Trade offers, quest updates, sales and reviews will show up here."}
          </p>
          {filter && (
            <Link
              href="/notifications"
              className={`mt-5 inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white ${focusRing}`}
            >
              Show all
            </Link>
          )}
        </div>
      )}
    </div>
  );
}