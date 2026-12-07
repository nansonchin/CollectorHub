"use client"; 

import Link from "next/link";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  ELEMENT_META,
  RARITY_META,
  formatCardNumber,
  type ElementName,
  type RarityName,
} from "../cards.meta";
import { CardArt } from "./CardArt";
import { TiltCard } from "./TiltCard";

const MAX_STAT = 400;

type Neighbor = { number?: number; name: string; href?: string } | null;

type Props = {
  card: {
    number: number;
    name: string;
    description: string;
    element: ElementName;
    rarity: RarityName;
    attack: number;
    defense: number;
    imageUrl: string;
  };
  previous: Neighbor;
  next: Neighbor;
  closeHref?: string; 
  onSelect?: (number: number) => void; 
  onClose?: () => void;
  owned?:number | null;
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

function Stat({ label, value }: { label: string; value: number }) {
  const ratio = Math.min(value / MAX_STAT, 1);

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-semibold text-mute">{label}</span>
        <span className="font-display text-xl font-bold">{value}</span>
      </div>
      <div
        role="img"
        aria-label={`${label} ${value} out of ${MAX_STAT}`}
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper"
      >
        <div
          className="h-full rounded-full bg-brand-500"
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}

function NeighborControl({
  side,
  item,
  onSelect,
}: {
  side: "previous" | "next";
  item: NonNullable<Neighbor>;
  onSelect?: (number: number) => void;
}) {
  const content =
    side === "previous" ? (
      <>
        <ChevronLeft size={16} aria-hidden className="shrink-0" />
        <span className="truncate">{item.name}</span>
        {item.number !== undefined && (
          <span className="shrink-0 font-normal text-mute">#{formatCardNumber(item.number)}</span>
        )}
      </>
    ) : (
      <>
        {item.number !== undefined && (
          <span className="shrink-0 font-normal text-mute">#{formatCardNumber(item.number)}</span>
        )}
        <span className="truncate">{item.name}</span>
        <ChevronRight size={16} aria-hidden className="shrink-0" />
      </>
    );
  const className = `flex min-w-0 items-center gap-1 rounded-lg py-1 ${
    side === "previous" ? "pr-2" : "pl-2"
  } font-semibold hover:text-brand-500 ${focusRing}`;

  if (item.href) {
    return (
      <Link href={item.href} scroll={false} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={() => item.number !== undefined && onSelect?.(item.number)}
      className={className}
    >
      {content}
    </button>
  );
}

export function CardDetailPanel({ card, previous, next, closeHref, onSelect, onClose, owned=null }: Props) {
  const element = ELEMENT_META[card.element];
  const rarity = RARITY_META[card.rarity];

  return (
    <section
      aria-label={`${card.name} details`}
      className="relative rounded-t-[32px] bg-white p-6 shadow-soft lg:rounded-[32px]"
    >
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className={`absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full bg-white/90 text-ink shadow-soft hover:bg-brand-100 ${focusRing}`}
        >
          <X size={18} aria-hidden />
        </button>
      ) : (
        <Link
          href={closeHref ?? "/collection"}
          scroll={false}
          aria-label="Close details"
          className={`absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full bg-white/90 text-ink shadow-soft hover:bg-brand-100 ${focusRing}`}
        >
          <X size={18} aria-hidden />
        </Link>
      )}
      <div className="grid place-items-center rounded-2xl bg-[radial-gradient(80%_60%_at_50%_38%,#1b8c97,#08181b_72%)] py-8">
        <TiltCard
          finish={card.rarity}
          className="aspect-[5/7] w-52 overflow-hidden rounded-[14px] shadow-2xl"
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

      <p className="mt-5 text-xs font-semibold text-mute">
        N°{formatCardNumber(card.number)}
      </p>
      <h2 className="mt-0.5 font-display text-2xl font-extrabold leading-tight">
        {card.name}
      </h2>

      <div className="mt-3 flex flex-wrap gap-2">
        <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${element.chip}`}>
          {element.label}
        </span>
        <span className="rounded-md bg-brand-100 px-2.5 py-1 text-xs font-bold text-brand-700">
          {rarity.label}
        </span>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-ink/80">{card.description}</p>

      <div className="mt-6 space-y-4">
        <Stat label="Attack" value={card.attack} />
        <Stat label="Defense" value={card.defense} />
      </div>

      {owned != null && (
        <p
          className={`mt-5 rounded-2xl px-4 py-3 text-sm font-semibold ${
            owned > 0 ? "bg-brand-100 text-brand-700" : "bg-paper text-mute"
          }`}
        >
          {owned > 0
            ? `You own ${owned} ${owned === 1 ? "copy" : "copies"}`
            : "Not in your collection yet"}
        </p>
      )}

      <nav
        aria-label="Browse cards"
        className="mt-6 flex items-center justify-between gap-2 rounded-2xl bg-paper px-3 py-2 text-sm"
      >
        {previous ? (
          <NeighborControl side="previous" item={previous} onSelect={onSelect} />
        ) : (
          <span />
        )}
        {next ? (
          <NeighborControl side="next" item={next} onSelect={onSelect} />
        ) : (
          <span />
        )}
      </nav>
    </section>
  );
}