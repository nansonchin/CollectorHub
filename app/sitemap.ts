import { prisma } from "@/src/lib/prisma";
import { absoluteUrl } from "@/src/lib/site";
import { MetadataRoute } from "next";

export const revalidate = 3600;

export default async function  sitemap():Promise<MetadataRoute.Sitemap>{
    const cards =await prisma.card.findMany({
        select:{number:true,},
        orderBy:{number:"asc"}
    })
     return [
    { url: absoluteUrl("/collection"), changeFrequency: "weekly", priority: 0.8 },
    ...cards.map((card) => ({
      url: absoluteUrl(`/cards/${card.number}`),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}