import { type ClientSchema, a, defineData } from "@aws-amplify/backend";
import { notifications, publicRequests, userAdmin } from "../functions/resources.js";

/**
 * NMAG data schema (AppSync + DynamoDB), modelled on the GPHA reference
 * backend.
 *
 * Visitors read published content through the public API key. Staff groups
 * (amplify/auth/resource.ts) gate every write, at the API layer:
 *   - SuperAdministrator / Administrator: everything
 *   - Editor: all content incl. delete; page settings; inbox
 *   - Contributor: content create/read/update only (no delete; the Admin
 *     Panel also stops Contributors publishing, as in GPHA)
 *
 * Notes
 *  - `a.enum()` fields can't be `.required()` (Amplify Data limitation), so
 *    the data layer (lib/data) falls back to a default for missing values.
 *  - Images are stored as an S3 path (`imagePath`), served through the
 *    CloudFront media CDN (see amplify/backend.ts).
 *  - Long-form text (`body`) is an array of paragraphs stored as JSON.
 */

const ADMINS = ["SuperAdministrator", "Administrator"];
const STAFF_FULL = ["SuperAdministrator", "Administrator", "Editor"];

const schema = a.schema({
  // ── Shared enums ────────────────────────────────────────────────────────
  // draft = only staff see it; published = on the site; archived = hidden
  // from lists but still reachable by link (like GPHA's archived news).
  PublishStatus: a.enum(["draft", "published", "archived"]),
  ExhibitionPhase: a.enum(["ON_NOW", "OPENING_SOON", "PAST"]),

  // ── Homepage hero slides ────────────────────────────────────────────────
  HeroSlide: a
    .model({
      order: a.integer().default(0),
      tag: a.string(),
      // One word may be wrapped in <em>…</em> to highlight it in red.
      title: a.string().required(),
      text: a.string(),
      cta: a.string(),
      ctaLink: a.string(),
      imagePath: a.string(),
      imageAlt: a.string(),
      status: a.ref("PublishStatus"),
    })
    .authorization((allow) => [
      allow.publicApiKey().to(["read"]),
      allow.groups(STAFF_FULL).to(["create", "read", "update", "delete"]),
    ]),

  // ── Exhibitions (GPHA: Health Programs) ─────────────────────────────────
  Exhibition: a
    .model({
      slug: a.string().required(),
      order: a.integer().default(0),
      title: a.string().required(),
      region: a.string(),
      phase: a.ref("ExhibitionPhase"),
      // Optional real dates; the daily exhibition-status job uses them to
      // move exhibitions between "Opening soon", "On now" and "Past".
      startDate: a.date(),
      endDate: a.date(),
      // Display text, e.g. "Until 28 Feb 2027" or "Permanent".
      dates: a.string(),
      gallery: a.string(),
      summary: a.string(),
      body: a.json(), // string[] paragraphs
      pattern: a.integer().default(0),
      imagePath: a.string(),
      imageAlt: a.string(),
      status: a.ref("PublishStatus"),
    })
    .secondaryIndexes((index) => [index("slug").queryField("exhibitionBySlug")])
    .authorization((allow) => [
      allow.publicApiKey().to(["read"]),
      allow.groups(STAFF_FULL).to(["create", "read", "update", "delete"]),
      allow.groups(["Contributor"]).to(["create", "read", "update"]),
    ]),

  // ── Collection areas (GPHA: Facilities explorer) ────────────────────────
  CollectionArea: a
    .model({
      order: a.integer().default(0),
      name: a.string().required(),
      type: a.string(),
      note: a.string(),
      text: a.string(),
      imagePath: a.string(),
      imageAlt: a.string(),
      status: a.ref("PublishStatus"),
    })
    .authorization((allow) => [
      allow.publicApiKey().to(["read"]),
      allow.groups(STAFF_FULL).to(["create", "read", "update", "delete"]),
      allow.groups(["Contributor"]).to(["create", "read", "update"]),
    ]),

  // ── Learning & school visits (GPHA: Health Guides) ──────────────────────
  LearningItem: a
    .model({
      order: a.integer().default(0),
      title: a.string().required(),
      text: a.string(),
      imagePath: a.string(),
      imageAlt: a.string(),
      status: a.ref("PublishStatus"),
    })
    .authorization((allow) => [
      allow.publicApiKey().to(["read"]),
      allow.groups(STAFF_FULL).to(["create", "read", "update", "delete"]),
      allow.groups(["Contributor"]).to(["create", "read", "update"]),
    ]),

  // ── News (GPHA: NewsArticle) ────────────────────────────────────────────
  NewsArticle: a
    .model({
      slug: a.string().required(),
      title: a.string().required(),
      // Plain string: labels contain spaces ("Art Gallery").
      category: a.string(),
      date: a.date().required(),
      author: a.string(),
      excerpt: a.string().required(),
      body: a.json(), // string[] paragraphs
      tags: a.string().array(),
      imagePath: a.string(),
      imageAlt: a.string(),
      status: a.ref("PublishStatus"),
      // Optional: the article stops showing in lists after this day.
      expiresAt: a.date(),
    })
    .secondaryIndexes((index) => [index("slug").queryField("newsBySlug")])
    .authorization((allow) => [
      allow.publicApiKey().to(["read"]),
      allow.groups(STAFF_FULL).to(["create", "read", "update", "delete"]),
      allow.groups(["Contributor"]).to(["create", "read", "update"]),
    ]),

  // ── About page "What we value" (GPHA: CoreValue) ────────────────────────
  CoreValue: a
    .model({
      order: a.integer().default(0),
      title: a.string().required(), // e.g. "Kastom"
      text: a.string().required(), // e.g. "Respect for custom owners"
    })
    .authorization((allow) => [
      allow.publicApiKey().to(["read"]),
      allow.groups(STAFF_FULL).to(["create", "read", "update", "delete"]),
    ]),

  // ── Design settings (singleton, id "singleton") ─────────────────────────
  // Identity, header & menu, footer and Site Mode. Administrator-only at the
  // API level, matching the approved demo's role access.
  SiteSettings: a
    .model({
      identity: a.json(),
      header: a.json(),
      footer: a.json(),
      siteMode: a.json(),
    })
    .authorization((allow) => [
      allow.publicApiKey().to(["read"]),
      allow.groups(ADMINS).to(["create", "read", "update", "delete"]),
      allow.groups(["Editor", "Contributor"]).to(["read"]),
    ]),

  // ── Page settings (singleton, id "singleton") ───────────────────────────
  // Homepage (welcome, key facts, section order), Pages & Visit Info,
  // About, legal pages, widgets and the help chat. Editors can change these.
  // GPHA keeps these in one SiteSettings row; NMAG splits them so Editors
  // can edit page content without being able to switch Site Mode.
  PageSettings: a
    .model({
      welcome: a.json(),
      keyFacts: a.json(),
      sections: a.json(),
      visit: a.json(),
      about: a.json(),
      legal: a.json(),
      widgets: a.json(),
      chat: a.json(),
    })
    .authorization((allow) => [
      allow.publicApiKey().to(["read"]),
      allow.groups(STAFF_FULL).to(["create", "read", "update", "delete"]),
      allow.groups(["Contributor"]).to(["read"]),
    ]),

  // ── Contact page messages (as GPHA) ─────────────────────────────────────
  // Visitors can only create; they can never read messages back.
  ContactMessage: a
    .model({
      fullName: a.string().required(),
      email: a.email().required(),
      phone: a.string(),
      topic: a.string(),
      message: a.string().required(),
      // New | Read | Replied | Closed
      status: a.string(),
      notes: a.string(),
    })
    .authorization((allow) => [
      allow.publicApiKey().to(["create"]),
      allow.groups(STAFF_FULL).to(["create", "read", "update", "delete"]),
    ]),

  // ── School & group visit bookings (GPHA: AppointmentRequest) ────────────
  // Created only by submitVisitRequest (below), tracked by trackRequest,
  // managed by staff.
  VisitRequest: a
    .model({
      // e.g. "SV-7K3M9Q", shown to the visitor and used to track the booking.
      reference: a.string().required(),
      organisation: a.string().required(), // school or group name
      contactName: a.string().required(),
      phone: a.string().required(),
      email: a.string(),
      // "School" | "University" | "Community group" | "Tour group" | "Other"
      groupType: a.string().required(),
      groupSize: a.integer().required(),
      gradeLevel: a.string(),
      preferredDate: a.date().required(),
      // "Morning" | "Afternoon"
      preferredTime: a.string(),
      interests: a.string(),
      // Requested | Confirmed | Rescheduled | Declined | Attended | Cancelled
      status: a.string(),
      confirmedDate: a.date(),
      confirmedTime: a.string(),
      // Shown to the visitor on the tracking page.
      publicResponse: a.string(),
      // Staff-only.
      notes: a.string(),
    })
    .secondaryIndexes((index) => [index("reference").name("byReference").queryField("visitRequestByReference")])
    .authorization((allow) => [allow.groups(STAFF_FULL).to(["create", "read", "update", "delete"])]),

  // ── Email alert settings (singleton, id "singleton") ────────────────────
  // Kept out of the public settings: holds staff email addresses.
  NotificationSettings: a
    .model({
      enabled: a.boolean(),
      // Must be an address or domain verified in Amazon SES.
      fromAddress: a.string(),
      enquiryEmails: a.string().array(),
      bookingEmails: a.string().array(),
      // Email an acknowledgement to people who send a message or booking.
      sendReceipts: a.boolean(),
      // Public site address, used for links in emails.
      siteUrl: a.string(),
    })
    .authorization((allow) => [allow.groups(ADMINS).to(["create", "read", "update", "delete"])]),

  // ── Activity log (as GPHA): append-only ─────────────────────────────────
  AuditEvent: a
    .model({
      // create | update | delete | restore | purge | settings | user | backup | upload
      action: a.string().required(),
      modelName: a.string(),
      itemId: a.string(),
      label: a.string(),
      actor: a.string().required(),
      details: a.string(),
      expiresAt: a.integer(),
    })
    .authorization((allow) => [
      allow.groups(ADMINS).to(["create", "read"]),
      allow.groups(["Editor", "Contributor"]).to(["create"]),
    ]),

  // ── Trash (as GPHA): deleted items, restorable for 30 days ──────────────
  DeletedItem: a
    .model({
      modelName: a.string().required(),
      itemId: a.string().required(),
      label: a.string().required(),
      data: a.string(), // the row as it was, JSON
      deletedBy: a.string(),
    })
    .authorization((allow) => [allow.groups(STAFF_FULL).to(["create", "read", "update", "delete"])]),

  // ── Staff accounts (Admin → Users), via the userAdmin function ──────────
  StaffUserSummary: a.customType({
    username: a.string().required(),
    email: a.string().required(),
    name: a.string(),
    role: a.string().required(),
    enabled: a.boolean().required(),
    status: a.string().required(),
    createdAt: a.string().required(),
  }),
  CreateStaffUserResult: a.customType({
    username: a.string().required(),
    tempPassword: a.string().required(),
  }),
  OkResult: a.customType({
    ok: a.boolean().required(),
  }),
  listStaffUsers: a
    .query()
    .returns(a.ref("StaffUserSummary").array())
    .authorization((allow) => [allow.groups(ADMINS)])
    .handler(a.handler.function(userAdmin)),
  createStaffUser: a
    .mutation()
    .arguments({ email: a.string().required(), name: a.string(), role: a.string().required() })
    .returns(a.ref("CreateStaffUserResult"))
    .authorization((allow) => [allow.groups(ADMINS)])
    .handler(a.handler.function(userAdmin)),
  changeStaffUserRole: a
    .mutation()
    .arguments({ username: a.string().required(), role: a.string().required() })
    .returns(a.ref("OkResult"))
    .authorization((allow) => [allow.groups(ADMINS)])
    .handler(a.handler.function(userAdmin)),
  // Disables the account (can be re-enabled); deleteStaffUser removes it for good.
  disableStaffUser: a
    .mutation()
    .arguments({ username: a.string().required() })
    .returns(a.ref("OkResult"))
    .authorization((allow) => [allow.groups(ADMINS)])
    .handler(a.handler.function(userAdmin)),
  enableStaffUser: a
    .mutation()
    .arguments({ username: a.string().required() })
    .returns(a.ref("OkResult"))
    .authorization((allow) => [allow.groups(ADMINS)])
    .handler(a.handler.function(userAdmin)),
  deleteStaffUser: a
    .mutation()
    .arguments({ username: a.string().required() })
    .returns(a.ref("OkResult"))
    .authorization((allow) => [allow.groups(ADMINS)])
    .handler(a.handler.function(userAdmin)),

  // ── Email a booking's contact its current status (as GPHA) ──────────────
  // Only the booking id is taken from the caller; the address comes from
  // the record, so this can't be used to email arbitrary people.
  notifyRequester: a
    .mutation()
    .arguments({ id: a.string().required() })
    .returns(a.ref("OkResult"))
    .authorization((allow) => [allow.groups(STAFF_FULL)])
    .handler(a.handler.function(notifications)),

  // ── Public visit bookings and tracking (publicRequests function) ────────
  PublicRequestReceipt: a.customType({
    reference: a.string().required(),
  }),
  PublicRequestStatus: a.customType({
    reference: a.string().required(),
    status: a.string().required(),
    submittedAt: a.string().required(),
    updatedAt: a.string().required(),
    organisation: a.string(),
    groupSize: a.integer(),
    preferredDate: a.string(),
    confirmedDate: a.string(),
    confirmedTime: a.string(),
    publicResponse: a.string(),
  }),
  submitVisitRequest: a
    .mutation()
    .arguments({
      organisation: a.string().required(),
      contactName: a.string().required(),
      phone: a.string().required(),
      email: a.string(),
      groupType: a.string().required(),
      groupSize: a.integer().required(),
      gradeLevel: a.string(),
      preferredDate: a.string().required(),
      preferredTime: a.string(),
      interests: a.string(),
    })
    .returns(a.ref("PublicRequestReceipt"))
    .authorization((allow) => [allow.publicApiKey()])
    .handler(a.handler.function(publicRequests)),
  trackRequest: a
    .query()
    .arguments({ reference: a.string().required() })
    .returns(a.ref("PublicRequestStatus"))
    .authorization((allow) => [allow.publicApiKey()])
    .handler(a.handler.function(publicRequests)),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: "userPool",
    // Powers every public page's read access for visitors. API keys last at
    // most 365 days: redeploying the backend before then renews it.
    apiKeyAuthorizationMode: { expiresInDays: 365 },
  },
});
