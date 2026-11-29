"use client";

import { useState } from "react";
import { adminClient, audit } from "@/lib/admin/client";
import { opt, type FieldDef } from "@/lib/admin/fields";
import { canDelete, type Role } from "@/lib/admin/roles";
import { SEED_DESIGN, SEED_PAGES } from "@/lib/seed";
import { formatDate, stripEm } from "@/lib/text";
import css from "@/app/admin/admin.module.css";
import { ModelManager } from "./ModelManager";
import { SingletonEditor } from "./SingletonEditor";

/* Admin screens, matching the approved demo's Admin Panel sections. */

type Obj = Record<string, unknown>;
const s = (v: unknown) => (v == null ? "" : String(v));

const STATUS: FieldDef = {
  key: "status",
  label: "Status",
  type: "select",
  options: [
    { value: "published", label: "Published (on the site)" },
    { value: "draft", label: "Draft (staff only)" },
    { value: "archived", label: "Archived (hidden from lists, link still works)" },
  ],
};

const PATTERNS = ["Red stripes", "Gold sun", "Red diamonds", "Woven band", "Gold dots", "Checks"].map((label, i) => ({ value: String(i), label }));

// ── Homepage ─────────────────────────────────────────────────────────────

export function HomepageScreen({ role }: { role: Role }) {
  return (
    <>
      <SingletonEditor
        modelName="PageSettings"
        title="Homepage sections"
        description="Turn sections on or off and change their order. Key facts and the Director's welcome are edited here too."
        json
        canDelete={canDelete(role)}
        defaults={SEED_PAGES as unknown as Obj}
        fields={[
          {
            key: "sections",
            label: "Sections below the hero",
            type: "list",
            fixed: true,
            itemLabel: (i) => s(i.label),
            newItem: () => ({}),
            fields: [{ key: "on", label: "Show this section", type: "checkbox" }],
          },
          {
            key: "keyFacts",
            label: "Key facts (4 work best)",
            type: "list",
            itemLabel: (i) => `${s(i.n)} ${s(i.l)}`.trim(),
            newItem: () => ({ n: "", l: "" }),
            fields: [
              { key: "n", label: "Number", type: "text" },
              { key: "l", label: "Label", type: "text" },
            ],
          },
          {
            key: "welcome",
            label: "Director's welcome",
            type: "group",
            fields: [
              { key: "name", label: "Name", type: "text" },
              { key: "role", label: "Role", type: "text" },
              { key: "initials", label: "Initials (shown when there's no portrait)", type: "text" },
              { key: "text", label: "Message", type: "textarea" },
              { key: "imagePath", label: "Director's portrait", type: "image", folder: "site-assets", altKey: "imageAlt", shape: "oval" },
            ],
          },
        ]}
      />
      <ModelManager
        model="HeroSlide"
        title="Hero slides"
        description="Slides change every 7 seconds. Wrap one word of the headline in <em>…</em> to highlight it in red."
        role={role}
        sort="order"
        publicContent
        itemLabel={(r) => stripEm(s(r.title))}
        itemMeta={(r) => s(r.tag)}
        newItem={() => ({ ctaLink: "/exhibitions" })}
        fields={[
          { key: "tag", label: "Small label", type: "text" },
          { key: "title", label: "Headline", type: "text", required: true, placeholder: "Voices of the <em>Sepik</em>" },
          { key: "text", label: "Text", type: "textarea" },
          { key: "cta", label: "Button text", type: "text" },
          { key: "ctaLink", label: "Button link", type: "text", placeholder: "/exhibitions" },
          { key: "imagePath", label: "Slide photo (shown in the gold ring)", type: "image", folder: "site-assets", altKey: "imageAlt", shape: "round" },
          STATUS,
        ]}
      />
    </>
  );
}

// ── Content ──────────────────────────────────────────────────────────────

const CONTENT_TABS = ["Exhibitions", "Collections", "Learning", "News", "Values"] as const;

export function ContentScreen({ role }: { role: Role }) {
  const tabs = CONTENT_TABS.filter((t) => t !== "Values" || role !== "Contributor");
  const [tab, setTab] = useState<(typeof CONTENT_TABS)[number]>("Exhibitions");
  return (
    <>
      <div className={css.tabs} role="group" aria-label="Content type">
        {tabs.map((t) => (
          <button key={t} type="button" className="chip" aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === "Exhibitions" && (
        <ModelManager
          model="Exhibition"
          title="Exhibitions"
          description="Changes show on the Exhibitions page and the homepage. With start and end dates, exhibitions move to On now and Past by themselves each night."
          role={role}
          sort="order"
          publicContent
          jsonKeys={["body"]}
          slug={{ key: "slug", from: "title" }}
          itemLabel={(r) => s(r.title)}
          itemMeta={(r) => [{ ON_NOW: "On now", OPENING_SOON: "Opening soon", PAST: "Past" }[s(r.phase)] ?? "", s(r.dates)].filter(Boolean).join(" · ")}
          newItem={() => ({ phase: "OPENING_SOON", pattern: 0, body: [] })}
          fields={[
            { key: "title", label: "Title", type: "text", required: true },
            { key: "slug", label: "Web address", type: "text", help: "Letters, numbers and dashes. Left empty, it's made from the title." },
            { key: "phase", label: "Showing", type: "select", options: [{ value: "ON_NOW", label: "On now" }, { value: "OPENING_SOON", label: "Opening soon" }, { value: "PAST", label: "Past" }] },
            { key: "region", label: "Region / province", type: "text" },
            { key: "gallery", label: "Gallery / location", type: "text" },
            { key: "dates", label: "Dates as shown on the site", type: "text", placeholder: "Until 28 Feb 2027" },
            { key: "startDate", label: "Opens on (optional)", type: "date" },
            { key: "endDate", label: "Closes on (optional)", type: "date" },
            { key: "summary", label: "Short description", type: "textarea" },
            { key: "body", label: "Full description", type: "paragraphs" },
            { key: "pattern", label: "Pattern when there's no picture", type: "select", options: PATTERNS, numeric: true },
            { key: "imagePath", label: "Exhibition picture (wide photos fit best)", type: "image", folder: "content-images", altKey: "imageAlt" },
            STATUS,
          ]}
        />
      )}
      {tab === "Collections" && (
        <ModelManager
          model="CollectionArea"
          title="Collection areas"
          role={role}
          sort="order"
          publicContent
          itemLabel={(r) => s(r.name)}
          itemMeta={(r) => s(r.type)}
          fields={[
            { key: "name", label: "Name", type: "text", required: true },
            { key: "type", label: "Type (used by the filter)", type: "text", placeholder: "Cultural" },
            { key: "note", label: "Note", type: "text" },
            { key: "text", label: "Description", type: "textarea" },
            { key: "imagePath", label: "Picture", type: "image", folder: "content-images", altKey: "imageAlt" },
            STATUS,
          ]}
        />
      )}
      {tab === "Learning" && (
        <ModelManager
          model="LearningItem"
          title="Learning & school visits"
          role={role}
          sort="order"
          publicContent
          itemLabel={(r) => s(r.title)}
          fields={[
            { key: "title", label: "Title", type: "text", required: true },
            { key: "text", label: "Text", type: "textarea" },
            { key: "imagePath", label: "Picture", type: "image", folder: "content-images", altKey: "imageAlt" },
            STATUS,
          ]}
        />
      )}
      {tab === "News" && (
        <ModelManager
          model="NewsArticle"
          title="News"
          description="Articles dated in the future appear on that day. Archived articles leave the lists but their links keep working."
          role={role}
          sort="dateDesc"
          publicContent
          jsonKeys={["body"]}
          slug={{ key: "slug", from: "title" }}
          itemLabel={(r) => s(r.title)}
          itemMeta={(r) => [formatDate(s(r.date)), s(r.category)].filter(Boolean).join(" · ")}
          newItem={() => ({ date: new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Port_Moresby" }).format(new Date()), body: [], tags: [] })}
          fields={[
            { key: "title", label: "Title", type: "text", required: true },
            { key: "slug", label: "Web address", type: "text", help: "Left empty, it's made from the title." },
            { key: "date", label: "Date", type: "date", required: true },
            { key: "category", label: "Category", type: "text", placeholder: "Collections" },
            { key: "author", label: "Author", type: "text" },
            { key: "excerpt", label: "Summary (shown on cards)", type: "textarea", required: true },
            { key: "body", label: "Article", type: "paragraphs" },
            { key: "tags", label: "Tags", type: "tags" },
            { key: "imagePath", label: "Picture", type: "image", folder: "content-images", altKey: "imageAlt" },
            STATUS,
            { key: "expiresAt", label: "Take down after (optional)", type: "date" },
          ]}
        />
      )}
      {tab === "Values" && (
        <ModelManager
          model="CoreValue"
          title="What we value (About page)"
          role={role}
          sort="order"
          publicContent
          itemLabel={(r) => `${s(r.title)}: ${s(r.text)}`}
          fields={[
            { key: "title", label: "Value", type: "text", required: true, placeholder: "Kastom" },
            { key: "text", label: "Meaning", type: "text", required: true, placeholder: "Respect for custom owners" },
          ]}
        />
      )}
    </>
  );
}

// ── Pages & Visit Info ───────────────────────────────────────────────────

const legalGroup = (key: string, label: string): FieldDef => ({
  key,
  label,
  type: "group",
  fields: [
    { key: "title", label: "Page title", type: "text" },
    { key: "body", label: "Text", type: "paragraphs" },
  ],
});

export function PagesScreen({ role }: { role: Role }) {
  return (
    <SingletonEditor
      modelName="PageSettings"
      title="Pages & Visit Info"
      description="Opening hours and fees also feed the homepage, the help chat and the maintenance screen."
      json
      canDelete={canDelete(role)}
      defaults={SEED_PAGES as unknown as Obj}
      fields={[
        {
          key: "visit",
          label: "Visit information",
          type: "group",
          fields: [
            { key: "address", label: "Address", type: "text" },
            { key: "phone", label: "Phone", type: "text" },
            { key: "email", label: "Email", type: "email" },
            { key: "hours", label: "Opening hours", type: "pairs", headers: ["Days", "Hours"] },
            { key: "fees", label: "Entry fees", type: "pairs", headers: ["Who", "Fee"] },
            { key: "gettingHere", label: "Getting here", type: "textarea" },
          ],
        },
        {
          key: "about",
          label: "About page",
          type: "group",
          fields: [
            { key: "title", label: "Title", type: "text" },
            { key: "intro", label: "Introduction", type: "text" },
            { key: "mandate", label: "Our mandate", type: "paragraphs" },
            { key: "valuesTitle", label: "Values heading", type: "text" },
          ],
        },
        {
          key: "legal",
          label: "Footer pages",
          type: "group",
          fields: [legalGroup("privacy", "Privacy"), legalGroup("disclaimer", "Disclaimer"), legalGroup("copyright", "Copyright"), legalGroup("accessibility", "Accessibility")],
        },
      ]}
    />
  );
}

// ── Widgets ──────────────────────────────────────────────────────────────

export function WidgetsScreen({ role }: { role: Role }) {
  return (
    <SingletonEditor
      modelName="PageSettings"
      title="Widgets & help chat"
      json
      canDelete={canDelete(role)}
      defaults={SEED_PAGES as unknown as Obj}
      fields={[
        {
          key: "widgets",
          label: "Widgets",
          type: "group",
          fields: [
            { key: "announce", label: "Show the announcement bar", type: "checkbox" },
            { key: "announceText", label: "Announcement", type: "textarea" },
            { key: "backToTop", label: "Show the back-to-top button", type: "checkbox" },
            { key: "chat", label: "Show the help chat", type: "checkbox" },
          ],
        },
        {
          key: "chat",
          label: "Help chat",
          type: "group",
          fields: [
            { key: "title", label: "Title", type: "text" },
            { key: "greeting", label: "Greeting", type: "text" },
            {
              key: "items",
              label: "Quick questions",
              type: "list",
              itemLabel: (i) => s(i.label),
              newItem: () => ({ label: "", icon: "info", src: "text", answer: "" }),
              fields: [
                { key: "label", label: "Button", type: "text" },
                { key: "icon", label: "Icon", type: "select", options: opt("clock", "ticket", "cap", "pin", "phone", "info", "camera") },
                {
                  key: "src",
                  label: "Answer",
                  type: "select",
                  options: [
                    { value: "text", label: "The text below" },
                    { value: "hours", label: "Opening hours (live from Visit info)" },
                    { value: "fees", label: "Entry fees (live from Visit info)" },
                  ],
                },
                { key: "answer", label: "Answer text", type: "textarea" },
                { key: "note", label: "Small note under the answer (optional)", type: "text" },
              ],
            },
          ],
        },
      ]}
    />
  );
}

// ── Design: Identity, Header & Menu, Footer, Site Mode (Administrator) ──

const design = SEED_DESIGN as unknown as Obj;

export function IdentityScreen({ role }: { role: Role }) {
  return (
    <SingletonEditor
      modelName="SiteSettings"
      title="Identity"
      description="The site title shows in the masthead. An “&” in the title is shown in white."
      json
      canDelete={canDelete(role)}
      defaults={design}
      fields={[
        {
          key: "identity",
          label: "Identity",
          type: "group",
          fields: [
            { key: "title", label: "Site title", type: "text" },
            { key: "short", label: "Short name", type: "text" },
            { key: "tagline", label: "Tagline", type: "text" },
          ],
        },
      ]}
    />
  );
}

export function HeaderScreen({ role }: { role: Role }) {
  return (
    <SingletonEditor
      modelName="SiteSettings"
      title="Header & Menu"
      json
      canDelete={canDelete(role)}
      defaults={design}
      fields={[
        {
          key: "header",
          label: "Header",
          type: "group",
          fields: [
            { key: "banner", label: "Official banner text", type: "text" },
            {
              key: "nav",
              label: "Menu (use the arrows to change the order)",
              type: "list",
              fixed: true,
              itemLabel: (i) => s(i.label),
              newItem: () => ({}),
              fields: [
                { key: "label", label: "English", type: "text" },
                { key: "tp", label: "Tok Pisin", type: "text" },
                { key: "on", label: "Show in the menu", type: "checkbox" },
              ],
            },
          ],
        },
      ]}
    />
  );
}

export function FooterScreen({ role }: { role: Role }) {
  return (
    <SingletonEditor
      modelName="SiteSettings"
      title="Footer"
      description="Address, phone and email in the footer come from Pages & Visit Info."
      json
      canDelete={canDelete(role)}
      defaults={design}
      fields={[
        {
          key: "footer",
          label: "Footer",
          type: "group",
          fields: [
            { key: "about", label: "About text", type: "textarea" },
            { key: "copy", label: "Copyright line", type: "text" },
          ],
        },
      ]}
    />
  );
}

export function SiteModeScreen({ role }: { role: Role }) {
  return (
    <SingletonEditor
      modelName="SiteSettings"
      title="Site Mode"
      description="Maintenance and Coming Soon replace the whole public site with the “Closed for Rehanging” screen. The Admin Panel stays open."
      json
      canDelete={canDelete(role)}
      defaults={design}
      fields={[
        {
          key: "siteMode",
          label: "Site Mode",
          type: "group",
          fields: [
            {
              key: "value",
              label: "Mode",
              type: "select",
              options: [
                { value: "live", label: "Live: everyone sees the site" },
                { value: "maintenance", label: "Maintenance: visitors see the maintenance screen" },
                { value: "soon", label: "Coming Soon: visitors see a launch countdown" },
              ],
            },
            { key: "title", label: "Maintenance heading", type: "text" },
            { key: "back", label: "Back online (e.g. Today, 2:00 pm)", type: "text" },
            { key: "msg", label: "Maintenance message", type: "textarea" },
            { key: "tp", label: "Maintenance Tok Pisin line", type: "textarea" },
            { key: "soonTitle", label: "Coming Soon heading", type: "text" },
            { key: "launch", label: "Launch date and time", type: "datetime" },
            { key: "soonMsg", label: "Coming Soon message", type: "textarea" },
            { key: "soonTp", label: "Coming Soon Tok Pisin line", type: "textarea" },
          ],
        },
      ]}
    />
  );
}

// ── Inbox: messages and visit bookings ───────────────────────────────────

const ro = (key: string, label: string, type: "text" | "textarea" | "number" | "date" = "text"): FieldDef => ({ key, label, type, readOnly: true });

export function MessagesScreen({ role }: { role: Role }) {
  return (
    <ModelManager
      model="ContactMessage"
      title="Messages"
      description="Messages sent from the Contact page. Staff get an email for each one when Email alerts are on."
      role={role}
      sort="createdDesc"
      allowCreate={false}
      editLabel="Open"
      itemLabel={(r) => `${s(r.fullName)}${r.topic ? ` · ${s(r.topic)}` : ""}`}
      itemMeta={(r) => `${s(r.status) || "New"} · ${new Date(s(r.createdAt)).toLocaleString("en-GB")}`}
      extraActions={(r) => (
        <a className="btn btn-outline btn-sm" href={`mailto:${s(r.email)}?subject=${encodeURIComponent(`Re: ${s(r.topic) || "your message"}`)}`}>
          Reply
        </a>
      )}
      fields={[
        ro("fullName", "From"),
        ro("email", "Email"),
        ro("phone", "Phone"),
        ro("topic", "Topic"),
        ro("message", "Message", "textarea"),
        { key: "status", label: "Progress", type: "select", options: opt("New", "Read", "Replied", "Closed") },
        { key: "notes", label: "Staff notes", type: "textarea" },
      ]}
    />
  );
}

function NotifyButton({ id }: { id: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | string>("idle");
  return (
    <button
      type="button"
      className="btn btn-outline btn-sm"
      disabled={state === "busy"}
      title={state !== "idle" && state !== "busy" && state !== "done" ? state : undefined}
      onClick={async () => {
        setState("busy");
        const { errors } = await adminClient().mutations.notifyRequester({ id });
        if (errors?.length) {
          setState(errors[0].message);
          window.alert(errors[0].message);
        } else {
          setState("done");
          void audit("update", { modelName: "VisitRequest", itemId: id, label: "Emailed booking status" });
        }
      }}
    >
      {state === "busy" ? "Sending…" : state === "done" ? "Emailed ✓" : "Email status"}
    </button>
  );
}

export function BookingsScreen({ role }: { role: Role }) {
  return (
    <ModelManager
      model="VisitRequest"
      title="Visit bookings"
      description="School and group visit requests from the Learning page. Set the status, then use “Email status” to let the group know. Visitors can see the status and public note on the Check your booking page."
      role={role}
      sort="createdDesc"
      allowCreate={false}
      editLabel="Open"
      itemLabel={(r) => `${s(r.reference)} · ${s(r.organisation)}`}
      itemMeta={(r) => `${s(r.status) || "Requested"} · ${s(r.groupSize)} people · ${formatDate(s(r.confirmedDate || r.preferredDate))}`}
      extraActions={(r) => <NotifyButton id={s(r.id)} />}
      fields={[
        ro("reference", "Reference"),
        ro("organisation", "School or group"),
        ro("groupType", "Type"),
        ro("groupSize", "People", "number"),
        ro("gradeLevel", "Grade or level"),
        ro("contactName", "Contact"),
        ro("phone", "Phone"),
        ro("email", "Email"),
        ro("preferredDate", "Preferred date", "date"),
        ro("preferredTime", "Preferred time"),
        ro("interests", "Interests", "textarea"),
        { key: "status", label: "Status", type: "select", options: opt("Requested", "Confirmed", "Rescheduled", "Declined", "Attended", "Cancelled") },
        { key: "confirmedDate", label: "Confirmed date", type: "date" },
        { key: "confirmedTime", label: "Confirmed time", type: "text", placeholder: "10:00 am" },
        { key: "publicResponse", label: "Note to the group (they can see this)", type: "textarea" },
        { key: "notes", label: "Staff notes (private)", type: "textarea" },
      ]}
    />
  );
}

// ── Email alerts (Administrator) ─────────────────────────────────────────

export function AlertsScreen({ role }: { role: Role }) {
  return (
    <SingletonEditor
      modelName="NotificationSettings"
      title="Email alerts"
      description="Emails are sent through Amazon SES. The sender address (or its domain) must be verified in SES first, and new SES accounts can only send to verified addresses until AWS moves them out of the sandbox."
      json={false}
      publicContent={false}
      canDelete={canDelete(role)}
      defaults={{ enabled: false, fromAddress: "", enquiryEmails: [], bookingEmails: [], sendReceipts: true, siteUrl: "" }}
      fields={[
        { key: "enabled", label: "Send email alerts", type: "checkbox" },
        { key: "fromAddress", label: "Send from", type: "email", placeholder: "no-reply@museum.gov.pg" },
        { key: "enquiryEmails", label: "Who gets contact messages", type: "lines" },
        { key: "bookingEmails", label: "Who gets visit bookings (empty = same as messages)", type: "lines" },
        { key: "sendReceipts", label: "Send a receipt to the person who wrote in", type: "checkbox" },
        { key: "siteUrl", label: "Website address (for links in emails)", type: "url", placeholder: "https://www.museum.gov.pg" },
      ]}
    />
  );
}
