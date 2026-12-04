import Link from "next/link";
import { MAX_GUILD_MEMBERS } from "../guilds.config";
import { listGuilds } from "../guilds.service";
import { GuildActions } from "./GuildActions";
import { ChevronDown } from "lucide-react";

type Guild = Awaited<ReturnType<typeof listGuilds>>["items"][number];

type Props = {
  guilds: Guild[];
  startIndex: number;
  viewerId: string | null;
  myGuildId: string | null;
  pendingIds: string[];
};

const ROLE_STYLE = {
  OWNER: "bg-brand-500 text-white",
  MODERATOR: "bg-brand-100 text-brand-700",
  MEMBER: "bg-paper text-mute",
} as const;

const ROLE_LABEL = {
  OWNER: "Owner",
  MODERATOR: "Moderator",
  MEMBER: "Member",
} as const;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function GuildTable({
  guilds,
  startIndex,
  viewerId,
  myGuildId,
  pendingIds,
}: Props) {
  const pending = new Set(pendingIds);

  function renderJoin(guild: Guild) {
    const full = guild._count.members >= MAX_GUILD_MEMBERS;

    if (!viewerId) {
      return (
        <Link
          href="/sign-in"
          className={`inline-flex h-9 items-center rounded-full bg-paper px-4 text-sm font-semibold hover:bg-brand-100 ${focusRing}`}
        >
          Sign In to Join
        </Link>
      );
    }
    if (myGuildId === guild.id) {
      return (
        <Link
          href={`/guilds/${guild.id}`}
          className={`inline-flex h-9 items-center rounded-full bg-fresh-lime px-4 text-sm font-bold text-ink ${focusRing}`}
        >
          Open my guild
        </Link>
      );
    }
    if (myGuildId) {
      return <span className="text-sm text-mute">You are in a guild</span>;
    }
    if (pending.has(guild.id)) {
      return (
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-brand-100 px-2.5 py-1 text-xs font-bold text-brrand-700">
            Requested
          </span>
          <GuildActions
            guildId={guild.id}
            guildName={guild.name}
            mode="cancel-request"
            compact
          />
        </div>
      );
    }
    if (full) {
      return (
        <span className="rounded-md bg-paper px-2.5 py-1 text-xs font-bold text-mute">
          Full
        </span>
      );
    }

    return (
      <GuildActions
        guildId={guild.id}
        guildName={guild.name}
        mode="request"
        compact
      />
    );
  }

  return (
    <div className="surface overflow-x-auto">
      <table className="w-full  min-w-[820px] text-sm">
        <caption className="sr-only"> Guilds</caption>
        <thead className="border-b border-ink/10 text-xs text-mute">
          <tr>
            <th scope="col" className="w-14 px-4 py-3 text-left font-bold">
              #
            </th>
            <th scope="col" className="px-4 py-3 text-left font-bold">
              Guild
            </th>
            <th scope="col" className="px-4 py-3 text-left font-bold">
              Owner
            </th>
            <th scope="col" className="px-4 py-3 text-left font-bold">
              Members
            </th>
            <th scope="col" className="px-4 py-3 text-left font-bold">
              Description
            </th>
            <th scope="col" className="px-4 py-3 text-left font-bold">
              Join
            </th>
          </tr>
        </thead>
        <tbody>
          {guilds.map((guild, i) => {
            const owner = guild.members[0]?.user;
            const count = guild._count.members;
            const mine = guild.id === myGuildId;

            const openUp = guilds.length > 4 && i >= guilds.length - 3;

            return (
              <tr
                key={guild.id}
                className={`border-b border-ink/5 last:border-0 ${mine ? "bg-brand-100/60" : "hover:bg-brand-100/30"}`}
              >
                <td className={`px-4 py-3.5 tabular-nums text-mute`}>
                  {startIndex + i + 1}
                </td>
                <td className="px-4 py-3.5">
                  <span className="font-display text-base font-bold">
                    {guild.name}
                  </span>
                  {mine && (
                    <span className="ml-2 rounded-md bg-fresh-lime px-2 py-0.5 text-[11px]">
                      Your guild
                    </span>
                  )}
                </td>
                <td className="px-4 py-3.5">
                  {owner ? (
                    <Link
                      href={`/player/${owner.id}`}
                      className="font-semibold underline underline-offset-2 hover:text-ink"
                    >
                      {owner.name}
                    </Link>
                  ) : (
                    <span className="text-mute">-</span>
                  )}
                </td>
                <td className="px-4 py-3.5 ">
                  <details className="group relative">
                    <summary
                      className={`inline-flex cursor-pointer list-none items-center gap-1.5 rounded-lg bg-paper 
                        px-3 py-1.5 font-bold tabular-nums hover:bg-brand-100 [&::-webkit-details-marker]:hidden  ${focusRing}
                    `}
                    >
                      {count}/{MAX_GUILD_MEMBERS}
                      <ChevronDown
                        size={14}
                        className="transition group-open:rotate-180"
                        aria-hidden
                      />
                      <span className="sr-only">Show Member List</span>
                    </summary>
                    <div>
                      <p className="mb-2 text-xs font-bold text-mute">
                        Members
                      </p>
                      <ul className="max-h-56 space-y-1.5 overflow-y-auto">
                        {guild.memberList.map((m) => (
                          <li key={m.id} className="flex items-center justify-between gap-3">
                            <Link
                              className="truncate font-semibold hover:underline"
                              href={`/players/${m.id}`}
                            >
                              {m.name}
                            </Link>
                            <span className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-bold ${ROLE_STYLE[m.role]}`}>{ROLE_LABEL[m.role]}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </details>
                  
                </td>
                <td className="max-w-xs px-4 py-3.5 text-mute">
                    <p className="line-clamp-2">{guild.description || "No description"}</p>
                  </td>
                  <td className="px-4 py-3.5">
                        {renderJoin(guild)}
                  </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
