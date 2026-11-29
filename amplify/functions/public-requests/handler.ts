import { randomInt, randomUUID } from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";

/*
 * Public side of school and group visit bookings (ported from GPHA's
 * public-requests function):
 *  - submitVisitRequest validates the visitor's input, creates the row with
 *    a server-generated reference ("SV-7K3M9Q") and status "Requested", and
 *    returns the reference. The notifications function then emails staff
 *    (and, if switched on, the visitor) from the table's stream.
 *  - trackRequest looks a reference up and returns only its public fields:
 *    never names, phone numbers, emails or staff notes.
 */

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const VISIT_TABLE = process.env.VISIT_REQUEST_TABLE as string;
const INDEX = "byReference";

// No 0/O, 1/I: references are read out over the phone.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const REFERENCE_RE = /^SV-[23456789A-HJ-NP-Z]{6}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const GROUP_TYPES = ["School", "University", "Community group", "Tour group", "Other"];
const MIN_DAYS_AHEAD = 3;
const MAX_DAYS_AHEAD = 180;
const MAX_GROUP = 200;

type Args = Record<string, unknown>;

class InputError extends Error {}

const LABELS: Record<string, string> = {
  organisation: "the school or group name",
  contactName: "your name",
  phone: "your phone number",
  email: "your email",
  groupType: "the type of group",
  gradeLevel: "the grade or level",
  preferredDate: "the date",
  preferredTime: "the time",
  interests: "what you'd like to see",
};

function text(args: Args, key: string, max: number, required = false): string | undefined {
  const raw = args[key];
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value) {
    if (required) throw new InputError(`Please fill in ${LABELS[key] ?? key}.`);
    return undefined;
  }
  if (value.length > max) {
    throw new InputError(`${LABELS[key] ?? key} is too long (max ${max} characters).`.replace(/^./, (c) => c.toUpperCase()));
  }
  return value;
}

function pngDate(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Port_Moresby" }).format(d);
}

function newReference() {
  let code = "";
  for (let i = 0; i < 6; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return `SV-${code}`;
}

async function findByReference(reference: string) {
  const { Items } = await ddb.send(
    new QueryCommand({
      TableName: VISIT_TABLE,
      IndexName: INDEX,
      KeyConditionExpression: "#r = :r",
      ExpressionAttributeNames: { "#r": "reference" },
      ExpressionAttributeValues: { ":r": reference },
      Limit: 1,
    })
  );
  return Items?.[0];
}

async function uniqueReference() {
  for (let attempt = 0; attempt < 5; attempt++) {
    const reference = newReference();
    if (!(await findByReference(reference))) return reference;
  }
  throw new Error("Couldn't allocate a reference number");
}

/** A new row with the fields Amplify Data itself maintains. */
function row(typename: string, fields: Record<string, unknown>) {
  const now = new Date().toISOString();
  const clean = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
  return { id: randomUUID(), __typename: typename, createdAt: now, updatedAt: now, ...clean };
}

async function submitVisitRequest(args: Args) {
  const email = text(args, "email", 200);
  if (email && !EMAIL_RE.test(email)) throw new InputError("Please enter a valid email address.");
  const groupType = text(args, "groupType", 40, true)!;
  if (!GROUP_TYPES.includes(groupType)) throw new InputError("Please choose the type of group.");
  const groupSize = Number(args.groupSize);
  if (!Number.isInteger(groupSize) || groupSize < 1 || groupSize > MAX_GROUP) {
    throw new InputError(`Please enter a group size between 1 and ${MAX_GROUP}.`);
  }
  const preferredDate = text(args, "preferredDate", 10, true)!;
  if (!DATE_RE.test(preferredDate)) throw new InputError("Please choose a date.");
  if (preferredDate < pngDate(MIN_DAYS_AHEAD) || preferredDate > pngDate(MAX_DAYS_AHEAD)) {
    throw new InputError(`Please choose a date between ${MIN_DAYS_AHEAD} and ${MAX_DAYS_AHEAD} days from today.`);
  }
  const preferredTime = text(args, "preferredTime", 20);
  if (preferredTime && !["Morning", "Afternoon"].includes(preferredTime)) throw new InputError("Please choose morning or afternoon.");

  const reference = await uniqueReference();
  await ddb.send(
    new PutCommand({
      TableName: VISIT_TABLE,
      Item: row("VisitRequest", {
        reference,
        organisation: text(args, "organisation", 200, true),
        contactName: text(args, "contactName", 120, true),
        phone: text(args, "phone", 40, true),
        email,
        groupType,
        groupSize,
        gradeLevel: text(args, "gradeLevel", 80),
        preferredDate,
        preferredTime,
        interests: text(args, "interests", 2000),
        status: "Requested",
      }),
    })
  );
  return { reference };
}

async function trackRequest(args: Args) {
  const reference = String(args.reference ?? "").trim().toUpperCase().replace(/\s+/g, "");
  if (!REFERENCE_RE.test(reference)) return null;
  const item = await findByReference(reference);
  if (!item) return null;
  return {
    reference,
    status: item.status ?? "Requested",
    submittedAt: item.createdAt,
    updatedAt: item.updatedAt,
    organisation: item.organisation ?? null,
    groupSize: item.groupSize ?? null,
    preferredDate: item.preferredDate ?? null,
    confirmedDate: item.confirmedDate ?? null,
    confirmedTime: item.confirmedTime ?? null,
    publicResponse: item.publicResponse ?? null,
  };
}

export const handler = async (event: { fieldName?: string; arguments?: Args }) => {
  const args = event.arguments ?? {};
  try {
    switch (event.fieldName) {
      case "submitVisitRequest":
        return await submitVisitRequest(args);
      case "trackRequest":
        return await trackRequest(args);
      default:
        throw new Error(`Unsupported operation: ${event.fieldName}`);
    }
  } catch (err) {
    // Validation messages are safe to show the visitor; anything else is logged and generic.
    if (err instanceof InputError) throw err;
    console.error("NMAG public-requests:", event.fieldName, err);
    throw new Error("Something went wrong. Please try again, or call the museum.");
  }
};
