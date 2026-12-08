import Link from "next/link";
import { ElementName, RARITY_META, RarityName } from "../cards.meta";
import { CardArt } from "./CardArt";

const RARITY_BAR: Record<RarityName, string> = {
  COMMON: "bg-[#b9b5c7]",
  RARE: "bg-[#79a8ff]",
  EPIC: "bg-[#b48cff]",
  LEGENDARY: "bg-[#f2b632]",
  MYTHIC: "bg-[#f08fb8]",
};

type Props = {
  href: string;
  selected: boolean;
  quantity: number;
  reservedQuantity: number;
  card: {
    number: number;
    name: string;
    imageUrl: string;
    element: ElementName;
    rarity: RarityName;
  };
};

export function InventorySlot({
  href,
  selected,
  quantity,
  reservedQuantity,
  card,
}: Props) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={selected ? "true" : undefined}
      aria-label={`${card.name}, ${RARITY_META[card.rarity].label}, you own ${quantity}${
        reservedQuantity > 0 ? `, ${reservedQuantity} listed` : ""
      }`}
      className={`relative grid aspect-square place-items-center overflow-hidden rounded-2xl border border-ink/10 bg-paper transition-transform duration-200 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:transform-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
        selected ? "outline-3 outline-offset-2 outline-brand-500" : ""
      }`}
    >
      <div>
        <CardArt
          src={card.imageUrl}
          alt=""
          number={card.number}
          element={card.element}
          fit="cover"
        />
      </div>
      {quantity > 1 && (
        <span className="absolute bottom-2 right-2 rounded-full bg-ink px-2 py-0.5 text-xs font-extrabold text-white">
          x{quantity}
        </span>
      )}
      {reservedQuantity > 0 && (
        <span className="absolute left-2 top-2 rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
          Listed
        </span>
      )}
      <span
        aria-hidden
        className={`absolute inset-x-4 bottom-0 h-[3px] rounded-t ${RARITY_BAR[card.rarity]}`}
      />
    </Link>
  );
}
