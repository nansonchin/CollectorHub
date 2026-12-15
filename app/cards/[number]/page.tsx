import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ELEMENT_META, RARITY_META, formatCardNumber } from "@/src/features/cards/cards.meta";
import { parseCardNumber } from "@/src/features/cards/cards.schema";
import { getCardDetail } from "@/src/features/cards/cards.service";
import { marketHref } from "@/src/features/cards/cards.url";
import { CardArt } from "@/src/features/cards/components/CardArt";
import { TiltCard } from "@/src/features/cards/components/TiltCard";
import { SITE_NAME, absoluteUrl } from "@/src/lib/site";

type Props = { params: Promise<{ number: string }> };

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

async function load(raw: string) {
  const number = parseCardNumber(raw);
  if (!number) {
    return null;
  }
  return getCardDetail(number, {}, 12);
}

const clamp = (text: string, max = 155) =>
  text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const detail = await load((await params).number);
  if (!detail) return { title: "Card not found", robots: { index: false } };
  const { card } = detail;
  const element = ELEMENT_META[card.element].label;
  const rarity = RARITY_META[card.rarity].label;

  const title = `${card.name} · ${element} ${rarity} card · ${SITE_NAME}`;
  const description = clamp(
    `${card.description} Attack ${card.attack}, defense ${card.defense}. ${rarity} ${element} card N°${formatCardNumber(card.number)}.`,
  );

  const url = `/cards/${card.number}`;
  const image = absoluteUrl(card.imageUrl);

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title,
      description,
      url,
      images: [{ url: image, alt: card.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function CardPage({ params }: Props) {
  const detail = await load((await params).number);
  if (!detail) notFound();

  const { card, previous, next } = detail;
  const element = ELEMENT_META[card.element];
  const rarity = RARITY_META[card.rarity];

  // structured data: a breadcrumb trail  Collection > this card
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Collection", item: absoluteUrl("/collection") },
      { "@type": "ListItem", position: 2, name: card.name, item: absoluteUrl(`/cards/${card.number}`) },
    ],
  };

  return (
    <div className="mx-auto max-w-4xl">
      {/* "<" is escaped so card text can never close the script tag */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-mute">
        <Link href="/collection" className={`font-semibold underline underline-offset-4 hover:text-ink ${focusRing}`}>
          Collection
        </Link>
        <span aria-hidden> / </span>
        <span aria-current="page">{card.name}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-[320px_minmax(0,1fr)] md:items-start">
        <div className="grid place-items-center rounded-3xl bg-[radial-gradient(80%_60%_at_50%_38%,#1b8c97,#08181b_72%)] py-10">
          <TiltCard finish={card.rarity} className="aspect-[5/7] w-56 overflow-hidden rounded-[14px] shadow-2xl">
            <CardArt
              src={card.imageUrl}
              alt={`${card.name}, ${element.label} ${rarity.label} card`}
              number={card.number}
              element={card.element}
              fit="cover"
            />
          </TiltCard>
        </div>

        <article className="surface p-6 sm:p-8">
          {/* ONE <h1> per page, and it contains the thing people search for */}
          <h1 className="font-display text-4xl font-extrabold">{card.name}</h1>
          <p className="mt-3 flex flex-wrap gap-2">
            <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${element.chip}`}>{element.label}</span>
            <span className="rounded-md bg-brand-100 px-2.5 py-1 text-xs font-bold text-brand-700">{rarity.label}</span>
            <span className="rounded-md bg-paper px-2.5 py-1 text-xs font-bold text-mute">
              N°{formatCardNumber(card.number)}
            </span>
          </p>

          <p className="mt-5 text-ink/80">{card.description}</p>

          <dl className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-paper px-4 py-3">
              <dt className="text-xs font-semibold text-mute">Attack</dt>
              <dd className="font-display text-2xl font-extrabold">{card.attack}</dd>
            </div>
            <div className="rounded-xl bg-paper px-4 py-3">
              <dt className="text-xs font-semibold text-mute">Defense</dt>
              <dd className="font-display text-2xl font-extrabold">{card.defense}</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={marketHref({ q: card.name })}
              className={`inline-flex h-11 items-center rounded-full bg-brand-500 px-6 text-sm font-semibold text-white hover:bg-brand-700 ${focusRing}`}
            >
              Find it on the Market
            </Link>
            <Link
              href={`/collection?card=${card.number}`}
              className={`inline-flex h-11 items-center rounded-full bg-paper px-6 text-sm font-semibold hover:bg-brand-100 ${focusRing}`}
            >
              See it in the collection
            </Link>
          </div>

          <nav aria-label="More cards" className="mt-8 flex items-center justify-between gap-3 border-t border-ink/10 pt-5 text-sm">
            {previous ? (
              <Link href={`/cards/${previous.number}`} className={`font-semibold hover:text-brand-500 ${focusRing}`}>
                ← {previous.name}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/cards/${next.number}`} className={`font-semibold hover:text-brand-500 ${focusRing}`}>
                {next.name} →
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </article>
      </div>
    </div>
  );
}
