import { prisma } from "@/src/lib/prisma";
import { Tx } from "../economy/wallet.service";

export async function addToGuildChat(tx: Tx, guildId: string, userId: string) {
  const conversation = await tx.conversation.findUnique({
    where: { guildId },
    select: { id: true },
  });

  if (!conversation) {
    return;
  }

  await tx.conversationMember.createMany({
    data: [{ conversationId: conversation.id, userId }],
    skipDuplicates: true,
  });
}

export async function removeFromGuildChat(
  tx: Tx,
  guildId: string,
  userId: string,
) {
  const conversation = await tx.conversation.findUnique({
    where: { guildId },
    select: { id: true },
  });

  if (!conversation) {
    return;
  }

  await tx.conversationMember.deleteMany({
    where: { conversationId: conversation.id, userId },
  });
}

export async function ensureGuildConversation(userId: string, guildId: string) {
  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ id: string }[]>`
            SELECT "id" FROM "Guild" WHERE "id" = ${guildId} FOR UPDATE
        `;

    if (rows.length === 0) {
      return null;
    }

    const membership = await tx.guildMember.findUnique({
      where: { guildId_userId: { guildId, userId } },
    });

    if (!membership) {
      return null;
    }

    const existing = await tx.conversation.findUnique({
      where: { guildId },
      select: { id: true },
    });

    if (existing) {
      await tx.conversationMember.createMany({
        data: [{ conversationId: existing.id, userId }],
        skipDuplicates: true,
      });
      return existing.id;
    }

    const members = await tx.guildMember.findMany({
      where: { guildId },
      select: { userId: true },
    });
    const conversation = await tx.conversation.create({
      data: {
        type: "GUILD",
        guildId,
        members: {
          create: members.map((member) => ({ userId: member.userId })),
        },
      },
      select: { id: true },
    });
    return conversation.id;
  });
}
