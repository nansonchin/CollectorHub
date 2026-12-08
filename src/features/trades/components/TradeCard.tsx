import { GoldPill } from "@/src/components/ui/GoldPill";
import { CardArt } from "../../cards/components/CardArt";
import { listMyTrades } from "../trades.service";
import { TradeActions } from "./TradeActions";
import { formatTimeLeft } from "@/src/lib/time";
import { formatDateMD } from "@/src/lib/date";
import Link from "next/link";

export type TradeRow = Awaited<
  ReturnType<typeof listMyTrades>
>["incoming"][number];

const STATUS_STYLE = {
  PENDING: { label: "Pending", className: "bg-brand-100 text-brand-700" },
  COMPLETED: { label: "Completed", className: "bg-[#E4EDCB] text-[#55701F]" },
  REJECTED: { label: "Declined", className: "bg-[#FFE3D6] text-[#B8441A]" },
  CANCELLED: { label: "Cancelled", className: "bg-paper text-mute" },
  EXPIRED: { label: "Expired", className: "bg-paper text-mute" },
} as const;

function Side({
  label,
  items,
  gold,
}: {
  label: string;
  items: TradeRow["items"];
  gold: number;
}) {
  return (
    <div className="rounded-2xl bg-paper p-4">
      <p className="text-xs font-semibold text-mute">{label}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {items.map((item, i) => (
          <div className="relative" key={`${item.cardId}-${i}`}>
            <div className="aspect-[5/7] w-14 overflow-hidden rounded-lg bg-white shadow-sm">
              <CardArt
                src={item.card.imageUrl}
                alt=""
                number={item.card.number}
                element={item.card.element}
                fit="cover"
              />
            </div>
            {item.quantity > 1 && (
              <span className="absolute -bottom-1 -right-1 rounded-full bg-ink px-1.5 text-[10px] font-extrabold text-white">
                x {item.quantity}
              </span>
            )}
          </div>
        ))}
        {gold > 0 && <GoldPill amount={gold} />}
        {items.length === 0 && gold === 0 && (
          <p className="text-sm text-mute">Nothing</p>
        )}
      </div>
      {items.length > 0 && (
        <p className="mt-3 text-xs  text-mute">
          {items
            .map((item) => `${item.quantity} x ${item.card.name}`)
            .join(", ")}
        </p>
      )}
    </div>
  );
}

export function TradeCard({
  trade,
  viewerId,
}: {
  trade: TradeRow;
  viewerId: string;
}) {
  const iAmProposer = trade.proposerId === viewerId;
  const counterpart = iAmProposer ? trade.recipient : trade.proposer;

  const offered = trade.items.filter((item) => item.side === "OFFER");
  const requested = trade.items.filter((item) => item.side === "REQUEST");

  const giveItems = iAmProposer ? offered : requested;
  const giveGold = iAmProposer ? trade.offeredGold : trade.requestedGold;
  const getItems = iAmProposer ? requested : offered;
  const getGold = iAmProposer ? trade.requestedGold : trade.offeredGold;

   const status = STATUS_STYLE[trade.status];

    return (
    <li className="surface space-y-4 p-6">
      <div className="flex flex-wrap items-center gap-3">
        <span
          aria-hidden
          className="grid size-10 place-items-center rounded-full bg-ink font-bold text-white"
        >
          {counterpart.name.trim().charAt(0).toUpperCase() || "?"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {iAmProposer ? "You offered to " : "Offer from "}
            <Link
              href={`/players/${counterpart.id}`}
              className="underline underline-offset-2 hover:text-brand-700"
            >
              {counterpart.name}
            </Link>
          </p>
          <p className="text-xs text-mute">{formatDateMD(trade.createdAt)}</p>
        </div>
        {trade.status === "PENDING" && (
          <p className="text-sm font-semibold text-brand-700">
            {formatTimeLeft(trade.expiresAt)} left
          </p>
        )}
        <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${status.className}`}>
          {status.label}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Side label="You give" items={giveItems} gold={giveGold} />
        <Side label="You get" items={getItems} gold={getGold} />
      </div>

      {trade.message && (
        <p className="whitespace-pre-line text-sm text-ink/80">&ldquo;{trade.message}&rdquo;</p>
      )}

      {trade.status === "PENDING" && (
        <div className="flex justify-end">
          <TradeActions tradeId={trade.id} mode={iAmProposer ? "outgoing" : "incoming"} />
        </div>
      )}
    </li>
  );
}
