"use client";

import { useCallback, useEffect, useState } from "react";
import { adminClient, audit, check, listAll, model, refreshSite, stripSystem, type Row } from "@/lib/admin/client";
import { ROLE_LABEL, ROLES, canOpen, isAdmin, type Role, type Screen } from "@/lib/admin/roles";
import css from "@/app/admin/admin.module.css";

/* Dashboard, Users, Trash, Activity and Backup screens. */

const s = (v: unknown) => (v == null ? "" : String(v));
const when = (iso: unknown) => (iso ? new Date(String(iso)).toLocaleString("en-GB") : "");

function Note({ msg }: { msg: { kind: "ok" | "bad"; text: string } | null }) {
  if (!msg) return null;
  return (
    <p className={msg.kind === "ok" ? css.ok : css.error} role={msg.kind === "ok" ? "status" : "alert"}>
      {msg.text}
    </p>
  );
}

// ── Dashboard ────────────────────────────────────────────────────────────

export function Dashboard({ role, email, go }: { role: Role; email: string; go: (s: Screen) => void }) {
  const [counts, setCounts] = useState<{ messages?: number; bookings?: number; drafts?: number }>({});

  useEffect(() => {
    let live = true;
    (async () => {
      const next: typeof counts = {};
      try {
        const [ex, news] = await Promise.all([listAll("Exhibition"), listAll("NewsArticle")]);
        next.drafts = [...ex, ...news].filter((r) => r.status === "draft").length;
        if (canOpen(role, "messages")) next.messages = (await listAll("ContactMessage")).filter((r) => !r.status || r.status === "New").length;
        if (canOpen(role, "bookings")) next.bookings = (await listAll("VisitRequest")).filter((r) => !r.status || r.status === "Requested").length;
      } catch {
        /* counts are a convenience */
      }
      if (live) setCounts(next);
    })();
    return () => {
      live = false;
    };
  }, [role]);

  const card = (label: string, n: number | undefined, screen: Screen) =>
    canOpen(role, screen) && (
      <button type="button" className={css.stat} onClick={() => go(screen)}>
        <span className={css.statN}>{n ?? "–"}</span>
        <span>{label}</span>
      </button>
    );

  return (
    <>
      <section className={css.panel}>
        <h2>Welcome</h2>
        <p>
          Signed in as <b>{email}</b>, {ROLE_LABEL[role]}.
        </p>
        <p className={css.help}>
          {role === "Contributor"
            ? "You can add and edit content. What you add is saved as a draft for an Editor to publish."
            : "Changes you save show on the website straight away."}
        </p>
      </section>
      <div className={css.stats}>
        {card("New messages", counts.messages, "messages")}
        {card("Bookings to confirm", counts.bookings, "bookings")}
        {card("Drafts waiting", counts.drafts, "content")}
      </div>
    </>
  );
}

// ── Users (Administrator) ────────────────────────────────────────────────

interface StaffUser {
  username: string;
  email: string;
  name?: string | null;
  role: string;
  enabled: boolean;
  status: string;
  createdAt: string;
}

export function UsersScreen({ role, email: me }: { role: Role; email: string }) {
  const [users, setUsers] = useState<StaffUser[] | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const roles = ROLES.filter((r) => r !== "SuperAdministrator" || role === "SuperAdministrator");

  const load = useCallback(async () => {
    try {
      const { data, errors } = await adminClient().queries.listStaffUsers();
      if (errors?.length) throw new Error(errors[0].message);
      setUsers(((data ?? []) as StaffUser[]).filter(Boolean).sort((a, b) => a.email.localeCompare(b.email)));
    } catch (err) {
      setMsg({ kind: "bad", text: err instanceof Error ? err.message : "Couldn't load staff accounts." });
      setUsers([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(label: string, fn: () => Promise<{ errors?: { message: string }[] }>) {
    setBusy(true);
    setMsg(null);
    try {
      const { errors } = await fn();
      if (errors?.length) throw new Error(errors[0].message);
      setMsg({ kind: "ok", text: label });
      void audit("user", { label });
      await load();
    } catch (err) {
      setMsg({ kind: "bad", text: err instanceof Error ? err.message : "That didn't work." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className={css.panel}>
        <h2>Invite a staff member</h2>
        <p className={css.help}>
          They get a temporary password (valid 3 days) to give them in person or by phone. On first sign-in they choose their own password and set
          up an authenticator app.
        </p>
        <form
          className={css.inline}
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const f = new FormData(form);
            const email = String(f.get("email") ?? "").trim().toLowerCase();
            const name = String(f.get("name") ?? "").trim();
            const newRole = String(f.get("role"));
            setBusy(true);
            setMsg(null);
            setCreated(null);
            const { data, errors } = await adminClient().mutations.createStaffUser({ email, name: name || undefined, role: newRole });
            setBusy(false);
            if (errors?.length || !data) return setMsg({ kind: "bad", text: errors?.[0]?.message ?? "Couldn't create the account." });
            setCreated({ email, password: data.tempPassword });
            void audit("user", { label: `Invited ${email} as ${newRole}` });
            form.reset();
            await load();
          }}
        >
          <label className={css.field}>
            Email
            <input name="email" type="email" required />
          </label>
          <label className={css.field}>
            Name
            <input name="name" />
          </label>
          <label className={css.field}>
            Role
            <select name="role" defaultValue="Editor">
              {roles.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </select>
          </label>
          <button className="btn btn-primary btn-sm" type="submit" disabled={busy}>
            Create account
          </button>
        </form>
        {created && (
          <div className={css.okBox} role="status">
            Account created for <b>{created.email}</b>. Temporary password: <code>{created.password}</code>
            <br />
            <small>This is shown once. Give it to them directly; don&apos;t send it by email.</small>
          </div>
        )}
        <Note msg={msg} />
      </section>
      <section className={css.panel}>
        <h2>Staff accounts</h2>
        {users === null ? (
          <p className={css.help}>Loading…</p>
        ) : (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const self = u.email === me;
                  return (
                    <tr key={u.username}>
                      <td>
                        {u.email}
                        {u.name && <small className={css.help}>{u.name}</small>}
                      </td>
                      <td>
                        <select
                          aria-label={`Role for ${u.email}`}
                          value={u.role}
                          disabled={busy || self || (u.role === "SuperAdministrator" && role !== "SuperAdministrator")}
                          onChange={(e) => void run(`Changed ${u.email} to ${e.target.value}`, () => adminClient().mutations.changeStaffUserRole({ username: u.username, role: e.target.value }))}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r} disabled={r === "SuperAdministrator" && role !== "SuperAdministrator"}>
                              {ROLE_LABEL[r]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>{u.status === "FORCE_CHANGE_PASSWORD" ? "Invited" : u.status === "CONFIRMED" ? "Active" : u.status}</td>
                      <td className={css.actions}>
                        {!self && (
                          <>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              disabled={busy}
                              onClick={() =>
                                window.confirm(`Disable ${u.email}? They won't be able to sign in until re-enabled.`) &&
                                void run(`Disabled ${u.email}`, () => adminClient().mutations.disableStaffUser({ username: u.username }))
                              }
                            >
                              Disable
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <DisabledUsers busy={busy} run={run} />
    </>
  );
}

/** Disabled accounts aren't returned by listStaffUsers; staff re-enable them by email address. */
function DisabledUsers({ busy, run }: { busy: boolean; run: (label: string, fn: () => Promise<{ errors?: { message: string }[] }>) => Promise<void> }) {
  const [email, setEmail] = useState("");
  return (
    <section className={css.panel}>
      <h2>Disabled accounts</h2>
      <p className={css.help}>Re-enable a disabled account, or delete it for good, by its email address.</p>
      <div className={css.inline}>
        <label className={css.field}>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value.trim().toLowerCase())} />
        </label>
        <button type="button" className="btn btn-outline btn-sm" disabled={busy || !email} onClick={() => void run(`Re-enabled ${email}`, () => adminClient().mutations.enableStaffUser({ username: email }))}>
          Re-enable
        </button>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={busy || !email}
          onClick={() =>
            window.confirm(`Delete ${email} permanently? This can't be undone.`) &&
            void run(`Deleted ${email}`, () => adminClient().mutations.deleteStaffUser({ username: email }))
          }
        >
          Delete permanently
        </button>
      </div>
    </section>
  );
}

// ── Trash ────────────────────────────────────────────────────────────────

const TRASH_DAYS = 30;

export function TrashScreen() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const all = await listAll("DeletedItem");
      const cutoff = Date.now() - TRASH_DAYS * 86_400_000;
      // Items older than 30 days are removed for good.
      const old = all.filter((r) => new Date(s(r.createdAt)).getTime() < cutoff);
      await Promise.all(old.map((r) => model("DeletedItem").delete({ id: r.id })));
      setRows(all.filter((r) => !old.includes(r)).sort((a, b) => s(b.createdAt).localeCompare(s(a.createdAt))));
    } catch (err) {
      setMsg({ kind: "bad", text: err instanceof Error ? err.message : "Couldn't load the Trash." });
      setRows([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function restore(r: Row) {
    setBusy(true);
    setMsg(null);
    try {
      const data = stripSystem(JSON.parse(s(r.data)) as Record<string, unknown>);
      check(await model(s(r.modelName)).create(data), "Restoring");
      check(await model("DeletedItem").delete({ id: r.id }), "Emptying from Trash");
      void audit("restore", { modelName: s(r.modelName), itemId: s(r.itemId), label: s(r.label) });
      void refreshSite();
      setMsg({ kind: "ok", text: `Restored “${s(r.label)}”.` });
      await load();
    } catch (err) {
      setMsg({ kind: "bad", text: err instanceof Error ? err.message : "Couldn't restore." });
    } finally {
      setBusy(false);
    }
  }

  async function purge(r: Row) {
    if (!window.confirm(`Delete “${s(r.label)}” permanently? This can't be undone.`)) return;
    setBusy(true);
    try {
      check(await model("DeletedItem").delete({ id: r.id }), "Deleting");
      void audit("purge", { modelName: s(r.modelName), itemId: s(r.itemId), label: s(r.label) });
      await load();
    } catch (err) {
      setMsg({ kind: "bad", text: err instanceof Error ? err.message : "Couldn't delete." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={css.panel}>
      <h2>Trash</h2>
      <p className={css.help}>Deleted items stay here for {TRASH_DAYS} days.</p>
      <Note msg={msg} />
      {rows === null ? (
        <p className={css.help}>Loading…</p>
      ) : rows.length === 0 ? (
        <p className={css.empty}>The Trash is empty.</p>
      ) : (
        <ul className={css.rows}>
          {rows.map((r) => (
            <li key={r.id}>
              <div className={css.rowText}>
                <b>{s(r.label)}</b>
                <small>
                  {s(r.modelName)} · deleted {when(r.createdAt)}
                  {r.deletedBy ? ` by ${s(r.deletedBy)}` : ""}
                </small>
              </div>
              <span className={css.actions}>
                <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => void restore(r)}>
                  Restore
                </button>
                <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => void purge(r)}>
                  Delete permanently
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ── Activity (Administrator) ─────────────────────────────────────────────

export function ActivityScreen() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    listAll("AuditEvent")
      .then((all) => setRows(all.sort((a, b) => s(b.createdAt).localeCompare(s(a.createdAt))).slice(0, 300)))
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Couldn't load the activity log.");
        setRows([]);
      });
  }, []);
  return (
    <section className={css.panel}>
      <h2>Activity</h2>
      <p className={css.help}>Who changed what in the Admin Panel. Entries are kept for a year; the latest 300 are shown.</p>
      {error && <p className={css.error}>{error}</p>}
      {rows === null ? (
        <p className={css.help}>Loading…</p>
      ) : rows.length === 0 ? (
        <p className={css.empty}>No activity yet.</p>
      ) : (
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>What</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{when(r.createdAt)}</td>
                  <td>{s(r.actor)}</td>
                  <td>
                    {s(r.action)} {s(r.modelName)} {r.label ? `“${s(r.label)}”` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// ── Backup (Administrator) ───────────────────────────────────────────────

const BACKUP_MODELS = ["SiteSettings", "PageSettings", "HeroSlide", "Exhibition", "CollectionArea", "LearningItem", "NewsArticle", "CoreValue"];

export function BackupScreen({ role }: { role: Role }) {
  const [msg, setMsg] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    setMsg(null);
    try {
      const models: Record<string, Record<string, unknown>[]> = {};
      for (const m of BACKUP_MODELS) models[m] = (await listAll(m)).map(stripSystem);
      const blob = new Blob([JSON.stringify({ app: "nmag-website", version: 1, exportedAt: new Date().toISOString(), models }, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `nmag-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      void audit("backup", { label: "Downloaded a backup" });
      setMsg({ kind: "ok", text: "Backup downloaded. Pictures are kept in storage and aren't part of the file." });
    } catch (err) {
      setMsg({ kind: "bad", text: err instanceof Error ? err.message : "Couldn't make the backup." });
    } finally {
      setBusy(false);
    }
  }

  async function restore(file: File) {
    setBusy(true);
    setMsg(null);
    try {
      const parsed = JSON.parse(await file.text()) as { app?: string; models?: Record<string, Record<string, unknown>[]> };
      if (parsed.app !== "nmag-website" || !parsed.models) throw new Error("That file isn't an NMAG backup.");
      const total = Object.values(parsed.models).reduce((n, rows) => n + rows.length, 0);
      if (!window.confirm(`Restore ${total} items from this backup? Items with the same id are overwritten; nothing is deleted.`)) return;
      let done = 0;
      for (const m of BACKUP_MODELS) {
        for (const row of parsed.models[m] ?? []) {
          const id = s(row.id);
          if (!id) continue;
          const api = model(m);
          const existing = check(await api.get({ id }), `Checking ${m}`);
          check(existing ? await api.update(row) : await api.create(row), `Restoring ${m}`);
          done++;
        }
      }
      void audit("backup", { label: `Restored ${done} items from a backup` });
      void refreshSite();
      setMsg({ kind: "ok", text: `Restored ${done} items.` });
    } catch (err) {
      setMsg({ kind: "bad", text: err instanceof Error ? err.message : "Couldn't restore that file." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={css.panel}>
      <h2>Backup</h2>
      <p className={css.help}>
        Download all settings and content as a file, or restore from one. Every table also has point-in-time recovery for 35 days in AWS.
      </p>
      <div className={css.actions}>
        <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => void download()}>
          Download backup
        </button>
        {isAdmin(role) && (
          <label className="btn btn-outline btn-sm" style={{ position: "relative" }}>
            Restore from a file
            <input
              type="file"
              accept="application/json,.json"
              className={css.file}
              disabled={busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void restore(f);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>
      <Note msg={msg} />
    </section>
  );
}
