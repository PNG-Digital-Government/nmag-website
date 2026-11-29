import { cache } from "react";
import { mediaUrl } from "@/lib/amplify-config";
import { SEED_LEARNING } from "@/lib/seed";
import type { LearningItem } from "@/lib/types";
import { byOrder, isPublic, listAll, serverClient } from "./core";
import { getSettings } from "./settings";

/** Published learning and school-visit cards, in order. */
export const getLearning = cache(async (): Promise<LearningItem[]> => {
  const { sample } = await getSettings();
  if (sample || !serverClient) return SEED_LEARNING;
  const client = serverClient;
  const rows = await listAll((ctx, nextToken) => client.models.LearningItem.list(ctx, { authMode: "apiKey", limit: 500, nextToken }));
  return rows
    .filter(isPublic)
    .sort(byOrder)
    .map((r) => ({
      id: r.id,
      title: r.title,
      text: r.text ?? "",
      imagePath: r.imagePath,
      imageAlt: r.imageAlt,
      imageUrl: mediaUrl(r.imagePath),
    }));
});
