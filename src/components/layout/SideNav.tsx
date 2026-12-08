"use client";

import {
  ArrowLeftRight,
  LayoutGrid,
  ListSortDescending,
  MessageSquare,
  ScrollText,
  Shield,
  ShieldCheck,
  Store,
} from "lucide-react";
import { LucideIcon } from "lucide-react/types";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = {
  label: string;
  href: string;
  match: string[]; // path prefixes that make this item "active"
  icon: LucideIcon;
  badge?: "trades" | "messages";
};

const ITEMS: Item[] = [
  {
    label: "Cards",
    href: "/collection",
    match: ["/collection", "/inventory"],
    icon: LayoutGrid,
  },
  {
    label: "Market",
    href: "/market",
    match: ["/market", "/orders"],
    icon: Store,
  },
  {
    label: "Trade",
    href: "/trades",
    match: ["/trades"],
    icon: ArrowLeftRight,
    badge: "trades",
  },
  { label: "Quests", href: "/quests", match: ["/quests"], icon: ScrollText },
  {
    label: "Messages",
    href: "/messages",
    match: ["/messages"],
    icon: MessageSquare,
    badge: "messages",
  },
  { label: "Guilds", href: "/guilds", match: ["/guilds"], icon: Shield },
];

type Props = {
  user: {
    role: "PLAYER" | "MODERATOR" | "ADMIN";
    incomingTrades: number;
    unreadMessages: number;
  } | null;
};

export function SideNav({ user }: Props) {
  const pathname = usePathname();

  const countFor = (badge?: Item["badge"]) =>
    badge === "trades"
      ? (user?.incomingTrades ?? 0)
      : badge === "messages"
        ? (user?.unreadMessages ?? 0)
        : 0;

  const NavLink = ({
    href,
    label,
    Icon,
    active,
    count = 0,
  }: {
    href: string;
    label: string;
    Icon: LucideIcon;
    active: boolean;
    count?: number;
  }) => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
       className={`relative flex w-16 flex-col items-center gap-1 rounded-2xl py-2 text-[11px] font-semibold ${
        active ? "bg-fresh-lime text-ink" : "text-white/60 hover:text-white"}`}
    >
      <Icon size={22} aria-hidden />
      {label}
      {count > 0 && (
        <span className="absolute right-2 top-1 grid min-w-4 place-items-center rounded-full bg-fresh-pink px-1 text-[10px] font-bold leading-4 text-white">
          {" "}
          {count > 99 ? "99+" : count}
          <span className="sr-only">unread</span>
        </span>
      )}
    </Link>
  );
  return (
    <nav
      aria-label="Main"
       className="rail-stripe fixed inset-x-0 bottom-0 z-30 flex justify-around p-1.5 lg:sticky lg:top-0 lg:h-screen lg:flex-col lg:items-center lg:justify-start lg:gap-1.5 lg:py-5 lg:pr-3"
    >
      <Link
        href="/"
        className="mb-3 text-fresh-lime lg:block font-extrabold text-xl font-display hidden"
      >
        CH
      </Link>
      {ITEMS.map((item) => (
        <NavLink
          key={item.href}
          href={item.href}
          label={item.label}
          Icon={item.icon}
          active={item.match.some((m) => pathname.startsWith(m))}
          count={countFor(item.badge)}
        />
      ))}

      {user && user.role!== "PLAYER" && (
        <div className="lg:mt-auto">
            <NavLink
                href="/admin"
                label="Admin"
                Icon={ListSortDescending}
                active={pathname.startsWith("/admin")}
            />
        </div>
      )}
    </nav>
  );
}
