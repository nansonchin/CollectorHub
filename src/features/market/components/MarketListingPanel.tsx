import { ReactNode } from "react";
import { listMarketListings } from "../market.service"
import { ELEMENT_META, RARITY_META } from "../../cards/cards.meta";
import { TiltCard } from "../../cards/components/TiltCard";
import { CardArt } from "../../cards/components/CardArt";
import Link from "next/link";
import { Coins } from "lucide-react";

type Listing = Awaited<ReturnType<typeof listMarketListings>>["items"][number]

export function MarketListingPanel({
    listing,
    action,
    footer,
}:{
    listing:Listing;
    action:ReactNode;
    footer?:ReactNode
}){
    const {card} = listing;
    const el = ELEMENT_META[card.element]
    const rar = RARITY_META[card.rarity]
    const total = listing.quantity * listing.unitPrice

    return(
        <aside aria-label="Listing details" className="surface p-3 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
              <div className="grid place-items-center rounded-2xl bg-[radial-gradient(80%_60%_at_50%_38%,#1b8c97,#08181b_72%)] py-8">
                <TiltCard
                    finish={card.rarity}
                    className="aspect-[5/7] w-48 overflow-hidden rounded-[14px] shadow-2xl"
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
              <div className="p-3">
        <h2 className="font-display text-2xl font-extrabold">{card.name}</h2>
        <p className="mt-2 flex gap-2">
          <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${el.chip}`}>{el.label}</span>
          <span className="rounded-md bg-brand-100 px-2.5 py-1 text-xs font-bold text-brand-700">{rar.label}</span>
        </p>

        <div className="my-4 flex items-center justify-between gap-3 rounded-2xl bg-coin-100 px-4 py-3 text-coin-700">
          <div>
            <p className="text-xs opacity-80">Price each</p>
            <p className="flex items-center gap-2 font-display text-3xl font-extrabold">
              <Coins size={26} className="text-coin-400" aria-hidden />
              {listing.unitPrice.toLocaleString("en-US")}
              <span className="text-sm font-semibold opacity-75">Gold</span>
            </p>
          </div>
          <div className="text-right text-xs opacity-80">
            <p>×{listing.quantity} available</p>
            {listing.quantity > 1 && <p>Total {total.toLocaleString("en-US")} Gold</p>}
          </div>
        </div>

        {action}

        <p className="mt-4 text-sm text-mute">
          Sold by{" "}
          <Link
            href={`/players/${listing.seller.id}`}
            className="font-semibold text-ink underline underline-offset-2"
          >
            {listing.seller.name}
          </Link>
          {" · "}
          {listing.sellerRating
            ? `★ ${listing.sellerRating.avg.toFixed(1)} (${listing.sellerRating.count})`
            : "New seller"}
        </p>

        {footer && <div className="mt-2 text-right">{footer}</div>}
      </div>
    </aside>
  );
}
