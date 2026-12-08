import { Bell, Coins } from "lucide-react";
import Link from "next/link";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

type Props = {
  user: {
    name: string;
    gold: number;
    unreadNotifications: number;
  } | null;
};

export function TopBar({ user }: Props) {
  return (
    <header className="relative z-20 flex items-center justify-end gap-1">
      {user ? (
        <>
          <Link
            href="/wallet"
            title="Wallet"
            className={`mr-1 flex h-10 items-center gap-1.5 rounded-full bg-coin-100 px-3 text-sm font-bold text-coin-700 hover:brightness-95 ${focusRing}`}
          >
            <Coins size={16} aria-hidden />
            <span className="sr-only">Gold:</span>
            {user.gold.toLocaleString("en-US")}
            <span className="text-xs font-semibold opacity-75">Gold</span>
          </Link>
          <Link
            href="/notifications"
            aria-label={
              user.unreadNotifications > 0
                ? `Notifications, ${user.unreadNotifications} unread`
                : `Notifications`
            }
              className={`relative grid size-10 place-items-center rounded-full bg-white/80 hover:bg-brand-100 ${focusRing}`}
          >
            <Bell size={18} aria-hidden />
            <span
              aria-hidden
              className=" bg-fresh-pink px-1 text-[10px] font-bold leading-4 text-white  rounded-full absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center"
            >
              {user.unreadNotifications > 9 ? "9+" : user.unreadNotifications}
            </span>
          </Link>
            <Link
            href="/account"
            aria-label={`Account: ${user.name}`}
            className={`flex h-10 items-center gap-2 rounded-full bg-white/80 pl-1 pr-1 text-sm font-semibold hover:bg-brand-100 sm:pr-4 ${focusRing}`}
          >
            <span
              aria-hidden
              className="grid size-8 place-items-center rounded-full bg-ink text-xs font-bold text-white"
            >
              {user.name.trim().charAt(0).toUpperCase() || "?"}
            </span>
            <span className="hidden max-w-28 truncate sm:inline">{user.name}</span>
          </Link>
        </>
      ) : (
        <Link
          href="/sign-in"
          className={`flex h-10 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-ink/90 ${focusRing}`}
        ></Link>
      )}
    </header>
  );
}
