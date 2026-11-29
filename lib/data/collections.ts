import { cache } from "react";
import { mediaUrl } from "@/lib/amplify-config";
import { SEED_COLLECTIONS } from "@/lib/seed";
import type { CollectionArea } from "@/lib/types";
import { byOrder, isPublic, listAll, serverClient } from "./core";
import { getSettings } from "./settings";

/** Published collection areas, in order. */
export const getCollections = cache(async (): Promise<CollectionArea[]> => {
  const { sample } = await getSettings();
  if (sample || !serverClient) return SEED_COLLECTIONS;
  const client = serverClient;
  const rows = await listAll((ctx, nextToken) => client.models.CollectionArea.list(ctx, { authMode: "apiKey", limit: 500, nextToken }));
  return rows
    .filter(isPublic)
    .sort(byOrder)
    .map((r) => ({
      id: r.id,
      name: r.name,
      type: r.type ?? "",
      note: r.note ?? "",
      text: r.text ?? "",
      imagePath: r.imagePath,
      imageAlt: r.imageAlt,
      imageUrl: mediaUrl(r.imagePath),
    }));
});
