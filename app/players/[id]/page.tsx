import { SignOutButton } from "@/src/features/auth/components/SignOutButton";
import { MessageButton } from "@/src/features/messages/components/MessageButton";
import { ReportDialog } from "@/src/features/moderation/components/ReportDialog";
import { listNoticesForUser } from "@/src/features/moderation/moderation.service";
import { getPlayerProfile } from "@/src/features/players/players.service";
import { Stars } from "@/src/features/reviews/components/Stars";
import {
  REVIEW_TAG_LABELS,
  ReviewTagId,
} from "@/src/features/reviews/reviews.config";
import { formatDateML } from "@/src/lib/date";
import { getSession } from "@/src/lib/session";
import Link from "next/link";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ id: string }> };

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const profile = await getPlayerProfile(id);
  return {
    title: profile ? `${profile.user.name} · CollectorHub` : "Player not found",
  };
}

export default async function PlayerPage({ params }: Props) {
  const { id } = await params;
  const profile = await getPlayerProfile(id);

  if (!profile) notFound();

  const { user, tradeCount, ratingAverage, ratingCount, reviews } = profile;

  const session = await getSession();
  const viewerId = session?.user.id ?? null;
  const isOwner = viewerId === user.id;

  const notices = isOwner ? await listNoticesForUser(user.id) : [];

  return (
    <div className={`mx-auto ${isOwner ? "max-w-5xl" : "max-w-3xl"}`}>
      <header className="banner mb-6 p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-5">
          <span
            aria-hidden
            className="grid size-16 shrink-0 place-items-center rounded-full bg-white/90 font-display text-2xl font-extrabold text-ink"
          >
            {user.name.trim().charAt(0).toUpperCase() || "?"}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-4xl font-extrabold">{user.name}</h1>
            <p className="mt-1 text-white/80">Member since {formatDateML(user.createdAt)}</p>
          </div>
          <dl className="flex gap-8">
            <div>
              <dt className="text-xs font-semibold text-white/75">Trades</dt>
              <dd className="font-display text-3xl font-extrabold leading-tight">{tradeCount}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-white/75">Rating</dt>
              <dd className="font-display text-3xl font-extrabold leading-tight">
                {ratingAverage !== null ? ratingAverage.toFixed(1) : "-"}
                {ratingCount > 0 && (
                  <span className="ml-1 text-sm font-semibold text-white/80">({ratingCount})</span>
                )}
              </dd>
            </div>
          </dl>
        </div>

        {viewerId && (
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-white/90 p-3 text-ink">
            {isOwner ? (
              <SignOutButton />
            ) : (
              <>
                <Link
                  href={`/trades/new?to=${user.id}`}
                  className={`rounded-full bg-brand-500 px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-700 ${focusRing}`}
                >
                  Propose a trade
                </Link>
                <MessageButton userId={user.id} />
                <ReportDialog targetType="USER" targetId={user.id} subject={user.name} />
              </>
            )}
          </div>
        )}
      </header>

      <div className={isOwner ? "grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start" : ""}>
        <section aria-labelledby="reviews-heading">
          <h2 id="reviews-heading" className="font-display text-2xl font-bold">
            Reviews
          </h2>

          {reviews.length > 0 ? (
            <ul className="mt-5 space-y-3">
              {reviews.map((review) => (
                <li key={review.id} className="surface px-6 py-5">
                  <div className="flex items-center justify-between gap-3">
                    <Stars value={review.rating} />
                    <div className="flex items-center gap-3">
                      <p className="text-sm text-mute">
                        {review.reviewer.name} · {formatDateML(review.createdAt)}
                      </p>
                      {viewerId && review.reviewer.id !== viewerId && (
                        <ReportDialog
                          targetType="REVIEW"
                          targetId={review.id}
                          subject="this review"
                        />
                      )}
                    </div>
                  </div>

                  {review.tags.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {review.tags.map((tag) => (
                        <li
                          key={tag}
                          className="rounded-md bg-brand-100 px-2.5 py-1 text-xs font-bold text-brand-700"
                        >
                          {REVIEW_TAG_LABELS[tag as ReviewTagId] ?? tag}
                        </li>
                      ))}
                    </ul>
                  )}

                  {review.comment && (
                    <p className="mt-3 whitespace-pre-line text-ink/80">{review.comment}</p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="surface mt-5 p-8 text-center text-mute">
              {isOwner
                ? "You have not received any reviews yet."
                : "This player has not received any reviews yet."}
            </p>
          )}
        </section>

        {isOwner && session && (
          <aside aria-label="Your account" className="space-y-6 lg:sticky lg:top-4">
            <section className="surface p-6">
              <h2 className="font-display text-xl font-bold">Account</h2>
              <dl className="mt-4 space-y-4">
                <div className="rounded-xl bg-paper px-4 py-3">
                  <dt className="text-xs font-semibold text-mute">Name</dt>
                  <dd className="font-semibold">{session.user.name}</dd>
                </div>
                <div className="rounded-xl bg-paper px-4 py-3">
                  <dt className="text-xs font-semibold text-mute">Email</dt>
                  <dd className="break-all font-semibold">{session.user.email}</dd>
                </div>
              </dl>
            </section>

            <section id="notices" aria-labelledby="notices-heading" className="surface p-6">
              <h2 id="notices-heading" className="font-display text-xl font-bold">
                Notices from moderators
              </h2>
              {notices.length > 0 ? (
                <ul className="mt-4 space-y-3">
                  {notices.map((notice) => (
                    <li
                      key={notice.id}
                      className="rounded-2xl border-l-4 border-[#E8825A] bg-[#FFE3D6] px-4 py-3"
                    >
                      <p className="text-sm font-bold text-[#B8441A]">Warning</p>
                      <p className="mt-1 text-ink/80">{notice.message}</p>
                      <p className="mt-1 text-xs text-mute">
                        {notice.createdAt.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-mute">No notices. Keep it up.</p>
              )}
            </section>
          </aside>
        )}
      </div>
    </div>
  );
}