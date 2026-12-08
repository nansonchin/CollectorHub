"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string };

const focusRing =
  " focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ";

export function SubTabs({ items }: { items: Item[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Sections" className="mt-3 flex flex-wrap gap-2">
      {items.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 text-md font-semibold
                ${focusRing}
            ${active ? "bg-ink text-white" : "bg-white/80 hover:bg-brand-100"}`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
