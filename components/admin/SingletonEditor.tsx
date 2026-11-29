"use client";

import { useCallback, useEffect, useState } from "react";
import { audit, check, model, refreshSite } from "@/lib/admin/client";
import type { FieldDef } from "@/lib/admin/fields";
import css from "@/app/admin/admin.module.css";
import { FieldEditor } from "./FieldEditor";

type Obj = Record<string, unknown>;

const parse = (v: unknown) => {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
};

/**
 * Edits some columns of a single-row settings model (id "singleton"):
 * SiteSettings, PageSettings or NotificationSettings. Only the columns this
 * screen shows are written, so screens never overwrite each other.
 */
export function SingletonEditor({
  modelName,
  title,
  description,
  fields,
  defaults,
  json,
  canDelete,
  publicContent = true,
}: {
  modelName: "SiteSettings" | "PageSettings" | "NotificationSettings";
  title: string;
  description?: string;
  fields: FieldDef[];
  defaults: Obj;
  /** Columns are a.json() (true for SiteSettings and PageSettings). */
  json: boolean;
  canDelete: boolean;
  publicContent?: boolean;
}) {
  const [values, setValues] = useState<Obj | null>(null);
  const [exists, setExists] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);
  const keys = fields.map((f) => f.key).join(",");

  const load = useCallback(async () => {
    setMessage(null);
    try {
      const row = check(await model(modelName).get({ id: "singleton" }), "Loading settings");
      setExists(Boolean(row));
      const next: Obj = {};
      for (const k of keys.split(",")) {
        const stored = json ? parse(row?.[k]) : row?.[k];
        const fallback = defaults[k];
        next[k] =
          stored == null
            ? fallback
            : fallback && typeof fallback === "object" && !Array.isArray(fallback) && typeof stored === "object" && !Array.isArray(stored)
              ? { ...(fallback as Obj), ...(stored as Obj) }
              : stored;
      }
      setValues(next);
      setDirty(false);
    } catch (err) {
      setMessage({ kind: "bad", text: err instanceof Error ? err.message : "Couldn't load settings." });
      setValues({ ...defaults });
    }
    // defaults are constants from lib/seed.ts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelName, keys, json]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    if (!values) return;
    setBusy(true);
    setMessage(null);
    try {
      const payload: Obj = {};
      for (const k of keys.split(",")) payload[k] = json ? JSON.stringify(values[k] ?? null) : (values[k] ?? null);
      const api = model(modelName);
      const res = exists ? await api.update({ id: "singleton", ...payload }) : await api.create({ id: "singleton", ...payload });
      check(res, "Saving settings");
      setExists(true);
      setDirty(false);
      void audit("settings", { modelName, itemId: "singleton", label: title });
      if (publicContent) void refreshSite();
      setMessage({ kind: "ok", text: publicContent ? "Saved. The website is updating now." : "Saved." });
    } catch (err) {
      setMessage({ kind: "bad", text: err instanceof Error ? err.message : "Couldn't save." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={css.panel}>
      <div className={css.panelHead}>
        <div>
          <h2>{title}</h2>
          {description && <p className={css.help}>{description}</p>}
        </div>
      </div>
      {values === null ? (
        <p className={css.help} aria-busy="true">
          Loading…
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <div className={css.fields}>
            {fields.map((f) => (
              <FieldEditor
                key={f.key}
                def={f}
                values={values}
                canDelete={canDelete}
                onChange={(patch) => {
                  setValues({ ...values, ...patch });
                  setDirty(true);
                }}
              />
            ))}
          </div>
          {message && (
            <p className={message.kind === "ok" ? css.ok : css.error} role={message.kind === "ok" ? "status" : "alert"}>
              {message.text}
            </p>
          )}
          <div className={css.actions}>
            <button className="btn btn-primary btn-sm" type="submit" disabled={busy || !dirty}>
              {busy ? "Saving…" : "Save"}
            </button>
            <button className="btn btn-outline btn-sm" type="button" disabled={busy || !dirty} onClick={() => void load()}>
              Discard changes
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
