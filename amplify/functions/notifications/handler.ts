import type { DynamoDBStreamEvent } from "aws-lambda";
import type { AttributeValue } from "@aws-sdk/client-dynamodb";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";
import { unmarshall } from "@aws-sdk/util-dynamodb";
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";

/*
 * NMAG email (ported from GPHA's notifications function). Two entry points:
 *  1. DynamoDB stream INSERTs on ContactMessage and VisitRequest → alert
 *     staff, and (when receipts are on) send the sender a receipt.
 *  2. The notifyRequester mutation (Administrator/Editor) → email a
 *     booking's contact its current status. Only the booking id comes from
 *     the caller; the address is read from the table.
 * Sender and recipients come from the NotificationSettings row
 * (Admin → Email alerts). Nothing is sent until it's switched on there.
 */

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const ses = new SESv2Client({});

const SETTINGS_TABLE = process.env.NOTIFICATION_SETTINGS_TABLE as string;
const VISIT_TABLE = process.env.VISIT_REQUEST_TABLE as string;
const MUSEUM = "National Museum & Art Gallery of Papua New Guinea";

interface Settings {
  enabled?: boolean;
  fromAddress?: string;
  enquiryEmails?: string[];
  bookingEmails?: string[];
  sendReceipts?: boolean;
  siteUrl?: string;
}

async function loadSettings(): Promise<Settings | null> {
  const { Item } = await ddb.send(new GetCommand({ TableName: SETTINGS_TABLE, Key: { id: "singleton" } }));
  return (Item as Settings | undefined) ?? null;
}

function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string
  );
}

/** Plain-text + simple HTML email from a heading, key/value rows and paragraphs. */
function compose(heading: string, rows: [string, unknown][], paragraphs: string[], footer?: string) {
  const shown = rows.filter(([, v]) => v);
  const text = [heading, "", ...shown.map(([k, v]) => `${k}: ${v}`), "", ...paragraphs, ...(footer ? ["", footer] : [])].join("\n");
  const html = `<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#2A1F17;line-height:1.5">
<h2 style="font-size:18px;margin:0 0 12px;color:#8E1F17">${escapeHtml(heading)}</h2>
${shown.length ? `<table style="border-collapse:collapse;margin-bottom:12px">${shown
    .map(
      ([k, v]) =>
        `<tr><td style="padding:4px 12px 4px 0;color:#6B5C4E;vertical-align:top">${escapeHtml(k)}</td><td style="padding:4px 0;white-space:pre-wrap">${escapeHtml(v)}</td></tr>`
    )
    .join("")}</table>` : ""}
${paragraphs.map((p) => `<p style="margin:0 0 10px;white-space:pre-wrap">${escapeHtml(p)}</p>`).join("")}
${footer ? `<p style="margin-top:16px;color:#6B5C4E;font-size:12px">${escapeHtml(footer)}</p>` : ""}
</div>`;
  return { text, html };
}

async function send(from: string, to: string[], subject: string, body: { text: string; html: string }, replyTo?: string) {
  const recipients = to.map((t) => t.trim()).filter(Boolean);
  if (!recipients.length) return;
  await ses.send(
    new SendEmailCommand({
      FromEmailAddress: from,
      Destination: { ToAddresses: recipients },
      ReplyToAddresses: replyTo ? [replyTo] : undefined,
      Content: {
        Simple: {
          Subject: { Data: subject, Charset: "UTF-8" },
          Body: { Text: { Data: body.text, Charset: "UTF-8" }, Html: { Data: body.html, Charset: "UTF-8" } },
        },
      },
    })
  );
}

const base = (s: Settings) => s.siteUrl?.replace(/\/$/, "");
const adminLink = (s: Settings) => (base(s) ? `Open it in the Admin Panel: ${base(s)}/admin` : undefined);
const trackLine = (s: Settings, reference: unknown) =>
  `You can check your booking at any time on ${base(s) ? `${base(s)}/track?ref=${reference}` : "the Track a booking page on our website"}.`;

function formatDate(value: unknown) {
  const s = String(value ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  return new Date(`${s}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Which table a stream record came from (table names are "<Model>-<apiId>-<env>"). */
function modelOf(eventSourceArn: string | undefined) {
  const table = eventSourceArn?.split(":table/")[1]?.split("/")[0] ?? "";
  return table.split("-")[0];
}

async function handleInsert(model: string, item: Record<string, unknown>, settings: Settings) {
  const from = settings.fromAddress!;
  const link = adminLink(settings);
  const receipts = settings.sendReceipts === true;
  const email = String(item.email ?? "");

  if (model === "ContactMessage") {
    await send(
      from,
      settings.enquiryEmails ?? [],
      `New website message${item.topic ? `: ${item.topic}` : ""}`,
      compose("New message from the website", [
        ["From", item.fullName],
        ["Email", email],
        ["Phone", item.phone],
        ["Topic", item.topic],
      ], [String(item.message ?? "")], link),
      email || undefined
    );
    if (receipts && email) {
      await send(
        from,
        [email],
        "We received your message",
        compose(`Thank you, ${item.fullName}`, [], [
          `Your message to the ${MUSEUM} has been received. We'll reply as soon as we can.`,
          "You don't need to reply to this email.",
        ])
      );
    }
  } else if (model === "VisitRequest") {
    await send(
      from,
      settings.bookingEmails?.length ? settings.bookingEmails : settings.enquiryEmails ?? [],
      `Visit booking ${item.reference}: ${item.organisation} on ${item.preferredDate}`,
      compose("New school or group visit booking", [
        ["Reference", item.reference],
        ["Group", `${item.organisation} (${item.groupType})`],
        ["Group size", item.groupSize],
        ["Grade or level", item.gradeLevel],
        ["Contact", item.contactName],
        ["Phone", item.phone],
        ["Email", email],
        ["Preferred date", `${formatDate(item.preferredDate)}${item.preferredTime ? ` (${item.preferredTime})` : ""}`],
      ], item.interests ? [String(item.interests)] : [], link),
      email || undefined
    );
    if (receipts && email) {
      await send(
        from,
        [email],
        `We received your visit booking — reference ${item.reference}`,
        compose(`Thank you, ${item.contactName}`, [
          ["Reference", item.reference],
          ["Group", item.organisation],
          ["Preferred date", formatDate(item.preferredDate)],
        ], [
          "This is a request, not yet a confirmed booking. Our education team will confirm a date and time with you by phone or email.",
          trackLine(settings, item.reference),
        ])
      );
    }
  }
}

async function handleStream(event: DynamoDBStreamEvent) {
  const settings = await loadSettings();
  if (!settings?.enabled || !settings.fromAddress) return;
  for (const record of event.Records) {
    if (record.eventName !== "INSERT" || !record.dynamodb?.NewImage) continue;
    const item = unmarshall(record.dynamodb.NewImage as Record<string, AttributeValue>);
    try {
      await handleInsert(modelOf(record.eventSourceARN), item, settings);
    } catch (err) {
      // Log and carry on: a failed email must not block (or endlessly retry) the batch.
      console.error("NMAG notifications: failed to send for", record.eventSourceARN, err);
    }
  }
}

const VISIT_MESSAGES: Record<string, (item: Record<string, unknown>) => string> = {
  Confirmed: (i) =>
    `Your visit is confirmed for ${formatDate(i.confirmedDate ?? i.preferredDate)}${i.confirmedTime ? ` at ${i.confirmedTime}` : ""}. Please arrive 15 minutes early and report to the front desk.`,
  Rescheduled: (i) =>
    `Your visit has been moved to ${formatDate(i.confirmedDate)}${i.confirmedTime ? ` at ${i.confirmedTime}` : ""}. If this doesn't suit you, please call the museum.`,
  Declined: () => "We're unable to book this visit. Please see the note below, or call the museum for other dates.",
  Cancelled: () => "Your visit booking has been cancelled.",
};

async function notifyRequester(args: { id?: string }) {
  const settings = await loadSettings();
  if (!settings?.enabled || !settings.fromAddress) {
    throw new Error("Email alerts aren't set up yet. An Administrator can set them up in Admin → Email alerts.");
  }
  const { Item } = await ddb.send(new GetCommand({ TableName: VISIT_TABLE, Key: { id: String(args.id) } }));
  if (!Item) throw new Error("Booking not found.");
  if (!Item.email) throw new Error("This booking has no email address. Contact them by phone instead.");
  const status = String(Item.status ?? "");
  const message = VISIT_MESSAGES[status];
  if (!message) throw new Error(`Bookings can only be emailed about: ${Object.keys(VISIT_MESSAGES).join(", ")}.`);
  const paragraphs = [message(Item)];
  if (Item.publicResponse) paragraphs.push(String(Item.publicResponse));
  paragraphs.push(trackLine(settings, Item.reference));
  await send(
    settings.fromAddress,
    [String(Item.email)],
    `Your visit booking ${Item.reference}: ${status}`,
    compose(`Dear ${Item.contactName ?? "visitor"}`, [["Reference", Item.reference], ["Group", Item.organisation]], paragraphs, MUSEUM),
    settings.bookingEmails?.[0] ?? settings.enquiryEmails?.[0]
  );
  return { ok: true };
}

export const handler = async (event: DynamoDBStreamEvent | { fieldName?: string; arguments?: Record<string, unknown> }) => {
  if ("Records" in event) return handleStream(event);
  if (event.fieldName === "notifyRequester") return notifyRequester(event.arguments ?? {});
  throw new Error(`Unsupported event: ${JSON.stringify(event).slice(0, 200)}`);
};
