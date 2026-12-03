import { ensureGuildConversation } from "@/src/features/guilds/guilds.chat";
import { getSession } from "@/src/lib/session";
import { notFound, redirect } from "next/navigation";

export default async function GuildChatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/sign-in");
  }

  const { id } = await params;
  const conversationId = await ensureGuildConversation(session.user.id, id);

  if (!conversationId) notFound();

  redirect(`/messages/${conversationId}`);
}
