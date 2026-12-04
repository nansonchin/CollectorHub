import { ReportReason } from "@/generated/prisma/enums";
import {
  REPORT_REASON_LABELS,
  ReportReasonId,
  ResolveActionId,
} from "@/src/features/moderation/moderation.config";
import {
  listBannedUsers,
  listOpenReports,
  listRecentActions,
  TargetSummary,
} from "@/src/features/moderation/moderation.service";
import { Stars } from "@/src/features/reviews/components/Stars";
import { isAdmin, isStaff } from "@/src/lib/authz";
import { getSession } from "@/src/lib/session";
import { formatTimeAgo } from "@/src/lib/time";
import { SearchParams } from "next/dist/server/request/search-params";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

export const metadata = { title: "Moderation · CollectorHub" };

type Tab = "reports" | "banned" | "log";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

const adminHref = (tab: Tab, report?: string) => {
  const params = new URLSearchParams();
  if (tab !== "reports") params.set("tab", tab);
  if (report) params.set("report", report);
  const qs = params.toString();

  return qs ? `/admin?${qs}` : "/admin";
};
const ACTION_TAG: Record<string, { label: string; style: string }> = {
  DISMISS_REPORT: { label: "Dismissed", style: "bg-paper text-mute" },
  REMOVE_LISTING: {
    label: "Listing removed",
    style: "bg-brand-100 text-brand-700",
  },
  HIDE_REVIEW: { label: "Review hidden", style: "bg-brand-100 text-brand-700" },
  WARN_USER: { label: "Warning sent", style: "bg-coin-100 text-coin-700" },
  BAN_USER: { label: "User banned", style: "bg-[#FFE3D6] text-[#B8441A]" },
  UNBAN_USER: {
    label: "User unbanned",
    style: "bg-emerald-100 text-emerald-700",
  },
};

const KIND_LABEL: Record<string, string> = {
  LISTING: "Listing",
  REVIEW: "Review",
  MESSAGE: "Message",
  USER: "PLAYER",
};

function targetLine(target: TargetSummary) {
  if (target.kind === "LISTING") {
    return `${target.cardName}${target.quantity > 1 ? ` ×${target.quantity}` : ""} at ${target.unitPrice.toLocaleString("en-US")} Gold each`;
  }
  if (target.kind === "REVIEW") {
    return target.comment
      ? `${target.rating}★ “${target.comment}”`
      : `${target.rating}★ review`;
  }
  if (target.kind === "MESSAGE") {
    return (
      target.body ?? `(${target.type.toLowerCase().replace("_", " ")} message)`
    );
  }
  if (target.kind === "USER") return "Player profile";
  return "The reported item no longer exists";
}

function TargetBlock({ target }: { target: TargetSummary }) {
  if (target.kind === "LISTING") {
    return (
      <p>
        <span className="font-semibold">Listing: </span>
        {target.cardName}
        {target.quantity > 1 && ` ×${target.quantity}`} at{" "}
        {target.unitPrice.toLocaleString("en-US")} Gold each{" "}
        <span className="rounded-md bg-paper px-2 py-0.5 text-xs font-bold">
          {target.status}
        </span>
      </p>
    );
  }
  if (target.kind === "REVIEW") {
    return (
      <div className="space-y-1">
        <p className="flex items-center gap-2">
          <span className="font-semibold">Review:</span>{" "}
          <Stars value={target.rating} />
          {target.hidden && (
            <span className="rounded-md bg-paper px-2 py-0.5 text-xs font-bold">
              HIDDEN
            </span>
          )}
        </p>
        {target.comment && (
          <p className="whitespace-pre-line rounded-xl bg-paper px-4 py-3 text-ink/80">
            {target.comment}
          </p>
        )}
      </div>
    );
  }
  if (target.kind === "MESSAGE") {
    return (
      <div className="space-y-1">
        <p className="font-semibold">Private message</p>
        <p className="whitespace-pre-line rounded-xl bg-paper px-4 py-3 text-ink/80">
          {target.body ??
            `(${target.type.toLowerCase().replace("_", " ")} message)`}
        </p>
      </div>
    );
  }
  if (target.kind === "USER")
    return <p className="font-semibold">Player profile</p>;
  return <p className="text-mute">The reported item no longer exists.</p>;
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  if (!isStaff(session.user.role)) notFound();

  const viewer = session.user;
  const viewerIsAdmin = isAdmin(viewer.role);

  const sp = await searchParams;

  const requestedTab = first(sp.tab);

  const tab: Tab =
    requestedTab === "log"
      ? "log"
      : requestedTab === "banned" && viewerIsAdmin
        ? "banned"
        : "reports";

  const [reports, banned, actions] = await Promise.all([
    listOpenReports(),
    viewerIsAdmin ? listBannedUsers() : Promise.resolve([]),
    listRecentActions(),
  ]);

  const selected = reports.find((r) => r.id === first(sp.report)) ?? reports[0];

  const tabs: { id: Tab; label: string; count?: number }[] = [
    {
      id: "reports",
      label: "Open reports",
      count: reports.length,
    },
    ...(viewerIsAdmin
      ? [{ id: "banned" as const, label: "Banned", count: banned.length }]
      : []),
    { id: "log", label: "Recent actions" },
  ];

  return (
    <div>
      <header className="mb-6">
        <h1 className="font-display text-4xl font-extrabold">Moderations</h1>
        <p className="mt-1 text-mute">
          Signed in as {viewer.role === "ADMIN" ? "an admin" : "a moderator"}.{" "}
          {reports.length} open {reports.length === 1 ? "report" : "reports"}
        </p>
      </header>
      <nav
        aria-label="Moderation sections"
        className="mb-6 flex flex-wrap gap-2"
      >
        {tabs.map((t) => {
          const active = t.id === tab;
          return (
            <Link
              key={t.id}
              href={adminHref(t.id)}
              aria-current={active ? "page" : undefined}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${focusRing} ${
                active ? "bg-ink text-white" : "bg-white/80 hover:bg-brand-100"
              }`}
            >
              {t.label}
              {t.count !== undefined && (
                <span
                  className={`grid min-w-5 place-items-center rounded-full text-xs font-bold leading-5 ${active ? "bg-white/25 text-white" : "bg-paper text-mute"}`}
                >
                  {t.count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      {tab === "reports" &&
        (selected ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:items-start">
            <ul className="space-y-3">
              {reports.map((report) => {
                const active = report.id === selected.id;
                return (
                  <li key={report.id}>
                    <Link
                      href={adminHref("reports", report.id)}
                      scroll={false}
                      aria-current={active ? "true" : undefined}
                      className={`surface block px-5 py-4 ${focusRing} ${active ? "ring-2 ring-brand-500" : "hover:bg-white"}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-md bg-[#FFE3D6] px-2.5 py-1 text-xs font-bold text-[#B8441A]">
                          {
                            REPORT_REASON_LABELS[
                              report.reason as ReportReasonId
                            ]
                          }
                        </span>
                         <span className="rounded-md bg-paper px-2 py-0.5 text-xs font-bold text-mute">
                          {KIND_LABEL[report.target.kind] ?? "Item"}
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm">{targetLine(report.target)}</p>
                      <p className="mt-1.5 text-xs text-mute">
                        {report.targetUser.name} · reported by {report.reporter.name},{" "}
                        {formatTimeAgo(report.createdAt)}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {(()=>{
                const { target, targetUser } = selected;
              const canActOnUser = targetUser.role !== "ADMIN" && targetUser.id !== viewer.id;

              const resolveActions: ResolveActionId[] = ["DISMISS"];
              if (
                target.kind === "LISTING" &&
                (target.status === "AVAILABLE" || target.status === "RESERVED")
              ) {
                resolveActions.push("REMOVE_LISTING");
              }
              if (target.kind === "REVIEW" && !target.hidden) resolveActions.push("HIDE_REVIEW");
              if (canActOnUser) resolveActions.push("WARN_USER");
              if (canActOnUser && viewerIsAdmin && !targetUser.bannedAt) {
                resolveActions.push("BAN_USER");
              }

              return(
                <aside>
                  
                </aside>
              )
            })()}
            
          </div>
        ) : (
          <p className="surface p-10 text-center text-mute">The queue is empty. Nice work</p>
        ))}
    </div>
  );
}
