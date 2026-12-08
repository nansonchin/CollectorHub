import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { CARDS } from "./cards-data";
import { PrismaClient } from "@/generated/prisma/client";
import path from "path";
import { readdirSync } from "fs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const DEMO_DIR = path.join(process.cwd(), "public", "cards", "demo");

function loadDemoImages(): string[] {
  try {
    return readdirSync(DEMO_DIR)
      .filter((file) => /\.(webp|png|jpe?g|svg)$/i.test(file))
      .sort()
      .map((file) => `/cards/demo/${encodeURIComponent(file)}`);
  } catch {
    return [];
  }
}

const DEMO_IMAGES = loadDemoImages();

function imageUrlFor(number: number) {
  if (DEMO_IMAGES.length > 0) {
    return DEMO_IMAGES[(number - 1) % DEMO_IMAGES.length];
  }
  return `/cards/${String(number).padStart(3, "0")}.svg`;
}

async function main() {
  for (const card of CARDS) {
    const data = { ...card, imageUrl: imageUrlFor(card.number) };

    await prisma.card.upsert({
      where: { number: card.number },
      update: data,
      create: data,
    });
  }

  const total = await prisma.card.count();
  console.log(`Seed finished. Cards in database: ${total}`);
  console.log(
    DEMO_IMAGES.length > 0
      ? `Card images: ${DEMO_IMAGES.length} demo image(s) from public/cards/demo/ shared across the cards.`
      : "Card images: no demo images found, using /cards/NNN.svg paths.",
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
