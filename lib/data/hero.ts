import { cache } from "react";
import { mediaUrl } from "@/lib/amplify-config";
import { SEED_HERO } from "@/lib/seed";
import type { HeroSlide } from "@/lib/types";
import { byOrder, isPublic, listAll, serverClient } from "./core";
import { getSettings } from "./settings";

/** Homepage hero slides, in order. */
export const getHeroSlides = cache(async (): Promise<HeroSlide[]> => {
  const { sample } = await getSettings();
  if (sample || !serverClient) return SEED_HERO;
  const client = serverClient;
  const rows = await listAll((ctx, nextToken) => client.models.HeroSlide.list(ctx, { authMode: "apiKey", limit: 500, nextToken }));
  return rows
    .filter(isPublic)
    .sort(byOrder)
    .map((r) => ({
      id: r.id,
      tag: r.tag ?? "",
      title: r.title,
      text: r.text ?? "",
      cta: r.cta ?? "",
      ctaLink: r.ctaLink ?? "/exhibitions",
      imagePath: r.imagePath,
      imageAlt: r.imageAlt,
      imageUrl: mediaUrl(r.imagePath),
    }));
});
