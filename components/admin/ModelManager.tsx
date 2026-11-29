"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { audit, check, listAll, model, refreshSite, stripSystem, whoAmI, type Row } from "@/lib/admin/client";
import type { FieldDef } from "@/lib/admin/fields";
import { canDelete as roleCanDelete, canPublish, type Role } from "@/lib/admin/roles";
import { slugify } from "@/lib/text";
import css from "@/app/admin/admin.module.css";
import { FieldEditor } from "./FieldEditor";

type Obj = Record<string, unknown>;

export interface ModelManagerProps {
  model: string;
  title: string;
  description?: string;
  fields: FieldDef[];
  /** Fields stored as a.json() (sent as JSON strings). */
  jsonKeys?: string[];
  itemLabel: (row: Obj) => string;
  itemMeta?: (row: Obj) => string;
  sort: "order" | "dateDesc" | "createdDesc";
  newItem?: () => Obj;
  role: Role;
  allowCreate?: boolean;
  /** Fill this key from another field when left empty (web addresses). */
  slug?: { key: string; from: string };
  /** Visitor-facing content: refresh the public site after changes. */
  publicContent?: boolean;
  extraActions?: (row: Obj, reload: () => void) => ReactNode;
  editLabel?: string;
}

const parse = (v: unknown) => {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
};

/** All keys a form writes (image fields also write their alt-text key). */
function writtenKeys(fields: FieldDef[]): string[] {
  return fields.flatMap((f) => (f.type === "image" ? [f.key, f.altKey] : [f.key]));
}

/**
 * Generic list + edit screen for one content model: create, edit, reorder,
 * delete to Trash. Role rules match the API: Contributors can't delete, and
 * what they create is saved as a draft for an Editor to publish.
 */
export function ModelManager(p: ModelManagerProps) {
  const [rows, setRows] = useState<Obj[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [draft, setDraft] = useState<Obj | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);

  const deletable = roleCanDelete(p.role);
  const publisher = canPublish(p.role);
  const allowCreate = p.allowCreate ?? true;
  const hasStatus = p.fields.some((f) => f.key === "status");

  // A string, so a new array literal from the parent doesn't re-trigger loading.
  const jsonKeysKey = (p.jsonKeys ?? []).join(",");

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const data = await listAll(p.model);
      const parsed = data.map((r) => {
        const o: Obj = { ...r };
        for (const k of jsonKeysKey.split(",").filter(Boolean)) o[k] = parse(o[k]);
        return o;
      });
      parsed.sort((a, b) => {
        if (p.sort === "order") return Number(a.order ?? 0) - Number(b.order ?? 0);
        if (p.sort === "dateDesc") return String(b.date ?? "").localeCompare(String(a.date ?? ""));
        return String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""));
      });
      setRows(parsed);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Couldn't load the list.");
      setRows([]);
    }
  }, [p.model, jsonKeysKey, p.sort]);

  useEffect(() => {
    void load();
  }, [load]);

  const fieldsForRole = useMemo(
    () => p.fields.map((f) => (f.key === "status" && !publisher ? { ...f, readOnly: true, help: "An Editor or Administrator publishes what Contributors write." } : f)),
    [p.fields, publisher]
  );

  function startNew() {
    const base = p.newItem?.() ?? {};
    if (p.sort === "order") base.order = rows?.length ?? 0;
    if (hasStatus) base.status = publisher ? (base.status ?? "published") : "draft";
    setDraft(base);
    setIsNew(true);
    setMessage(null);
  }

  function payloadFrom(d: Obj): Obj {
    const keys = new Set([...writtenKeys(p.fields), ...(p.sort === "order" ? ["order"] : [])]);
    const out: Obj = {};
    for (const k of keys) {
      let v = d[k];
      if (v === "" || v === undefined) v = null;
      if ((p.jsonKeys ?? []).includes(k) && v !== null) v = JSON.stringify(v);
      out[k] = v;
    }
    // Contributors can't publish: new items are drafts, and they never change status.
    if (hasStatus && !publisher) {
      if (isNew) out.status = "draft";
      else delete out.status;
    }
    // Read-only fields (e.g. what a visitor sent) are never written back.
    for (const f of p.fields) if (f.readOnly) delete out[f.key];
    return out;
  }

  async function save() {
    if (!draft) return;
    const missing = p.fields.filter((f) => f.required && !f.readOnly && (draft[f.key] === "" || draft[f.key] == null));
    if (missing.length) return setMessage({ kind: "bad", text: `Please fill in: ${missing.map((f) => f.label).join(", ")}.` });

    const d = { ...draft };
    if (p.slug && !d[p.slug.key]) {
      const base = slugify(String(d[p.slug.from] ?? "")) || "item";
      const taken = new Set((rows ?? []).filter((r) => r.id !== d.id).map((r) => String(r[p.slug!.key] ?? "")));
      let s = base;
      for (let n = 2; taken.has(s); n++) s = `${base}-${n}`;
      d[p.slug.key] = s;
    }

    setBusy(true);
    setMessage(null);
    try {
      const payload = payloadFrom(d);
      const api = model(p.model);
      const res = isNew ? await api.create(payload) : await api.update({ id: d.id, ...payload });
      const saved = check(res, "Saving");
      void audit(isNew ? "create" : "update", { modelName: p.model, itemId: saved?.id ?? String(d.id ?? ""), label: p.itemLabel(d) });
      if (p.publicContent) void refreshSite();
      setMessage({ kind: "ok", text: isNew && hasStatus && !publisher ? "Saved as a draft. An Editor will review and publish it." : "Saved." });
      setDraft(null);
      setIsNew(false);
      await load();
    } catch (err) {
      setMessage({ kind: "bad", text: err instanceof Error ? err.message : "Couldn't save." });
    } finally {
      setBusy(false);
    }
  }

  async function remove(row: Obj) {
    const label = p.itemLabel(row);
    if (!window.confirm(`Move “${label}” to the Trash? It can be restored for 30 days.`)) return;
    setBusy(true);
    try {
      const { email } = await whoAmI();
      const snapshot: Obj = stripSystem(rows?.find((r) => r.id === row.id) ?? row);
      for (const k of p.jsonKeys ?? []) if (snapshot[k] != null && typeof snapshot[k] !== "string") snapshot[k] = JSON.stringify(snapshot[k]);
      check(await model("DeletedItem").create({ modelName: p.model, itemId: String(row.id), label, data: JSON.stringify(snapshot), deletedBy: email }), "Moving to Trash");
      check(await model(p.model).delete({ id: String(row.id) }), "Deleting");
      void audit("delete", { modelName: p.model, itemId: String(row.id), label });
      if (p.publicContent) void refreshSite();
      setMessage({ kind: "ok", text: `Moved “${label}” to the Trash.` });
      if (draft?.id === row.id) setDraft(null);
      await load();
    } catch (err) {
      setMessage({ kind: "bad", text: err instanceof Error ? err.message : "Couldn't delete." });
    } finally {
      setBusy(false);
    }
  }

  async function move(index: number, dir: -1 | 1) {
    if (!rows) return;
    const j = index + dir;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[index], next[j]] = [next[j], next[index]];
    setRows(next);
    setBusy(true);
    try {
      // Renumber everything so orders stay tidy.
      await Promise.all(
        next.map((r, i) => (Number(r.order) === i ? null : model(p.model).update({ id: r.id as string, order: i }).then((res) => check(res, "Reordering"))))
      );
      if (p.publicContent) void refreshSite();
      await load();
    } catch (err) {
      setMessage({ kind: "bad", text: err instanceof Error ? err.message : "Couldn't reorder." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={css.panel} aria-labelledby={`h-${p.model}`}>
      <div className={css.panelHead}>
        <div>
          <h2 id={`h-${p.model}`}>{p.title}</h2>
          {p.description && <p className={css.help}>{p.description}</p>}
        </div>
        {allowCreate && !draft && (
          <button type="button" className="btn btn-primary btn-sm" onClick={startNew}>
            + Add
          </button>
        )}
      </div>

      {message && (
        <p className={message.kind === "ok" ? css.ok : css.error} role={message.kind === "ok" ? "status" : "alert"}>
          {message.text}
        </p>
      )}

      {draft && (
        <form
          className={css.editor}
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <h3>{isNew ? "New" : `Editing: ${p.itemLabel(draft)}`}</h3>
          <div className={css.fields}>
            {fieldsForRole.map((f) => (
              <FieldEditor key={f.key} def={f} values={draft} canDelete={deletable} onChange={(patch) => setDraft({ ...draft, ...patch })} />
            ))}
          </div>
          <div className={css.actions}>
            <button className="btn btn-primary btn-sm" type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save"}
            </button>
            <button
              className="btn btn-outline btn-sm"
              type="button"
              onClick={() => {
                setDraft(null);
                setIsNew(false);
              }}
            >
              Discard changes
            </button>
          </div>
        </form>
      )}

      {loadError && <p className={css.error}>{loadError}</p>}
      {rows === null ? (
        <p className={css.help} aria-busy="true">
          Loading…
        </p>
      ) : rows.length === 0 ? (
        <p className={css.empty}>Nothing here yet.</p>
      ) : (
        <ul className={css.rows}>
          {rows.map((r, i) => (
            <li key={String(r.id)} aria-current={draft?.id === r.id ? "true" : undefined}>
              <div className={css.rowText}>
                <b>{p.itemLabel(r)}</b>
                <small>
                  {hasStatus && <span className={`${css.badge} ${css[String(r.status ?? "published")] ?? ""}`}>{String(r.status ?? "published")}</span>}
                  {p.itemMeta?.(r)}
                </small>
              </div>
              <span className={css.actions}>
                {p.sort === "order" && (
                  <>
                    <button type="button" className="btn btn-outline btn-sm" aria-label={`Move ${p.itemLabel(r)} up`} disabled={busy || i === 0} onClick={() => void move(i, -1)}>
                      ↑
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" aria-label={`Move ${p.itemLabel(r)} down`} disabled={busy || i === rows.length - 1} onClick={() => void move(i, 1)}>
                      ↓
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setDraft({ ...r });
                    setIsNew(false);
                    setMessage(null);
                  }}
                >
                  {p.editLabel ?? "Edit"}
                </button>
                {p.extraActions?.(r, () => void load())}
                {deletable && (
                  <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => void remove(r)}>
                    Delete
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export type { Row };
