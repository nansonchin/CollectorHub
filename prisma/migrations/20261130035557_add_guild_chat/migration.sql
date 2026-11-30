/*
  Warnings:

  - A unique constraint covering the columns `[guildId]` on the table `Conversation` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN     "guildId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_guildId_key" ON "Conversation"("guildId");

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_guildId_fkey" FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
