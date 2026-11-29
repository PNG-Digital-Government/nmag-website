/**
 * Seeds a newly deployed NMAG backend with the sample content in lib/seed.ts,
 * so the site isn't empty on first run.
 *
 *   npm run seed            # only fills tables that are empty
 *   npm run seed -- --force # adds the sample rows even if tables have data
 *
 * It writes straight to the DynamoDB tables using YOUR AWS credentials (the
 * same ones `npx ampx sandbox` uses), so it needs no staff sign-in or MFA.
 * It finds the tables from amplify_outputs.json: AppSync URL → API id →
 * tables named "<Model>-<apiId>-…".
 */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { AppSyncClient, ListGraphqlApisCommand, type GraphqlApi } from "@aws-sdk/client-appsync";
import { DynamoDBClient, ListTablesCommand } from "@aws-sdk/client-dynamodb";
import { BatchWriteCommand, DynamoDBDocumentClient, ScanCommand } from "@aws-sdk/lib-dynamodb";
import {
  SEED_COLLECTIONS,
  SEED_DESIGN,
  SEED_EXHIBITIONS,
  SEED_HERO,
  SEED_LEARNING,
  SEED_NEWS,
  SEED_PAGES,
  SEED_VALUES,
} from "../lib/seed";

const force = process.argv.includes("--force");

function readOutputs(): { url: string; region: string } {
  let raw: string;
  try {
    raw = readFileSync("amplify_outputs.json", "utf8");
  } catch {
    console.error("amplify_outputs.json not found. Run `npx ampx sandbox` (or download it from the Amplify console) first.");
    process.exit(1);
  }
  const outputs = JSON.parse(raw) as { data?: { url?: string; aws_region?: string } };
  if (!outputs.data?.url || !outputs.data.aws_region) {
    console.error("amplify_outputs.json has no data API. Is the backend deployed?");
    process.exit(1);
  }
  return { url: outputs.data.url, region: outputs.data.aws_region };
}

async function findApiId(appsync: AppSyncClient, url: string): Promise<string> {
  let nextToken: string | undefined;
  do {
    const res = await appsync.send(new ListGraphqlApisCommand({ nextToken }));
    const api = (res.graphqlApis ?? []).find((a: GraphqlApi) => a.uris?.GRAPHQL === url);
    if (api?.apiId) return api.apiId;
    nextToken = res.nextToken;
  } while (nextToken);
  throw new Error(`No AppSync API found for ${url}. Check your AWS profile and region.`);
}

async function findTables(ddb: DynamoDBClient, apiId: string): Promise<Record<string, string>> {
  const tables: Record<string, string> = {};
  let start: string | undefined;
  do {
    const res = await ddb.send(new ListTablesCommand({ ExclusiveStartTableName: start }));
    for (const name of res.TableNames ?? []) {
      const [model, id] = name.split("-");
      if (id === apiId) tables[model] = name;
    }
    start = res.LastEvaluatedTableName;
  } while (start);
  return tables;
}

function row(typename: string, fields: Record<string, unknown>) {
  const now = new Date().toISOString();
  const clean = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  return { id: randomUUID(), __typename: typename, createdAt: now, updatedAt: now, ...clean };
}

const PHASE = { "On now": "ON_NOW", "Opening soon": "OPENING_SOON", Past: "PAST" } as const;
const json = (v: unknown) => JSON.stringify(v);

function sampleRows(): Record<string, Record<string, unknown>[]> {
  return {
    SiteSettings: [
      {
        ...row("SiteSettings", {
          identity: json(SEED_DESIGN.identity),
          header: json(SEED_DESIGN.header),
          footer: json(SEED_DESIGN.footer),
          siteMode: json(SEED_DESIGN.siteMode),
        }),
        id: "singleton",
      },
    ],
    PageSettings: [
      {
        ...row("PageSettings", {
          welcome: json(SEED_PAGES.welcome),
          keyFacts: json(SEED_PAGES.keyFacts),
          sections: json(SEED_PAGES.sections),
          visit: json(SEED_PAGES.visit),
          about: json(SEED_PAGES.about),
          legal: json(SEED_PAGES.legal),
          widgets: json(SEED_PAGES.widgets),
          chat: json(SEED_PAGES.chat),
        }),
        id: "singleton",
      },
    ],
    HeroSlide: SEED_HERO.map((s, order) =>
      row("HeroSlide", { order, tag: s.tag, title: s.title, text: s.text, cta: s.cta, ctaLink: s.ctaLink, status: "published" })
    ),
    Exhibition: SEED_EXHIBITIONS.map((e, order) =>
      row("Exhibition", {
        order,
        slug: e.slug,
        title: e.title,
        region: e.region,
        phase: PHASE[e.status],
        dates: e.dates,
        gallery: e.gallery,
        summary: e.summary,
        body: json(e.body),
        pattern: e.pattern,
        status: "published",
      })
    ),
    CollectionArea: SEED_COLLECTIONS.map((c, order) =>
      row("CollectionArea", { order, name: c.name, type: c.type, note: c.note, text: c.text, status: "published" })
    ),
    LearningItem: SEED_LEARNING.map((l, order) => row("LearningItem", { order, title: l.title, text: l.text, status: "published" })),
    NewsArticle: SEED_NEWS.map((n) =>
      row("NewsArticle", {
        slug: n.slug,
        title: n.title,
        category: n.category,
        date: n.date,
        author: n.author,
        excerpt: n.excerpt,
        body: json(n.body),
        tags: n.tags,
        status: "published",
      })
    ),
    CoreValue: SEED_VALUES.map((v, order) => row("CoreValue", { order, title: v.title, text: v.text })),
  };
}

async function isEmpty(doc: DynamoDBDocumentClient, table: string) {
  const res = await doc.send(new ScanCommand({ TableName: table, Limit: 1, ProjectionExpression: "id" }));
  return !res.Items?.length;
}

async function writeAll(doc: DynamoDBDocumentClient, table: string, items: Record<string, unknown>[]) {
  for (let i = 0; i < items.length; i += 25) {
    let requests = items.slice(i, i + 25).map((Item) => ({ PutRequest: { Item } }));
    for (let attempt = 0; requests.length && attempt < 5; attempt++) {
      const res = await doc.send(new BatchWriteCommand({ RequestItems: { [table]: requests } }));
      requests = (res.UnprocessedItems?.[table] ?? []) as typeof requests;
      if (requests.length) await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
    }
  }
}

async function main() {
  const { url, region } = readOutputs();
  const appsync = new AppSyncClient({ region });
  const ddb = new DynamoDBClient({ region });
  const doc = DynamoDBDocumentClient.from(ddb);

  const apiId = await findApiId(appsync, url);
  const tables = await findTables(ddb, apiId);
  console.log(`Seeding backend ${apiId} in ${region}${force ? " (--force)" : ""}`);

  for (const [model, items] of Object.entries(sampleRows())) {
    const table = tables[model];
    if (!table) {
      console.warn(`  ${model}: table not found, skipped (has the backend finished deploying?)`);
      continue;
    }
    if (!force && !(await isEmpty(doc, table))) {
      console.log(`  ${model}: already has data, skipped`);
      continue;
    }
    await writeAll(doc, table, items);
    console.log(`  ${model}: added ${items.length}`);
  }
  console.log("Done. Reload the site (pages refresh within 5 minutes, or save anything in Admin to refresh now).");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
