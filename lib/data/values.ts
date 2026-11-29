import { cache } from "react";
import { SEED_VALUES } from "@/lib/seed";
import type { CoreValue } from "@/lib/types";
import { byOrder, listAll, serverClient } from "./core";
import { getSettings } from "./settings";

/** The About page's "What we value" list. */
export const getValues = cache(async (): Promise<CoreValue[]> => {
  const { sample } = await getSettings();
  if (sample || !serverClient) return SEED_VALUES;
  const client = serverClient;
  const rows = await listAll((ctx, nextToken) => client.models.CoreValue.list(ctx, { authMode: "apiKey", limit: 500, nextToken }));
  return rows.sort(byOrder).map((r) => ({ id: r.id, title: r.title, text: r.text }));
});
