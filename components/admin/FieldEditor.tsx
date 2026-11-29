"use client";

import { useId } from "react";
import type { FieldDef } from "@/lib/admin/fields";
import css from "@/app/admin/admin.module.css";
import { ImageField } from "./ImageField";

type Obj = Record<string, unknown>;

const str = (v: unknown) => (v == null ? "" : String(v));
const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

/**
 * Renders one field of a generic edit form. `values` is the whole object the
 * field belongs to (so image fields can also set their alt text key).
 */
export function FieldEditor({
  def,
  values,
  onChange,
  canDelete,
  disabled,
}: {
  def: FieldDef;
  values: Obj;
  onChange: (patch: Obj) => void;
  canDelete: boolean;
  disabled?: boolean;
}) {
  const value = values[def.key];
  const ro = disabled || def.readOnly;
  const id = useId();
  const label = (
    <>
      {def.label}
      {def.required && <span aria-hidden="true"> *</span>}
    </>
  );
  const help = def.help ? <small className={css.help}>{def.help}</small> : null;

  switch (def.type) {
    case "text":
    case "email":
    case "url":
    case "date":
    case "number":
      return (
        <label className={css.field} htmlFor={id}>
          {label}
          <input
            id={id}
            type={def.type}
            value={str(value)}
            readOnly={ro}
            required={def.required}
            placeholder={def.placeholder}
            onChange={(e) => onChange({ [def.key]: def.type === "number" ? (e.target.value === "" ? null : Number(e.target.value)) : e.target.value })}
          />
          {help}
        </label>
      );
    case "datetime":
      return (
        <label className={css.field} htmlFor={id}>
          {label}
          <input id={id} type="datetime-local" value={str(value).slice(0, 16)} readOnly={ro} onChange={(e) => onChange({ [def.key]: e.target.value })} />
          {help}
        </label>
      );
    case "textarea":
      return (
        <label className={css.field} htmlFor={id}>
          {label}
          <textarea id={id} rows={4} value={str(value)} readOnly={ro} required={def.required} onChange={(e) => onChange({ [def.key]: e.target.value })} />
          {help}
        </label>
      );
    case "select":
      return (
        <label className={css.field} htmlFor={id}>
          {label}
          <select id={id} value={str(value)} disabled={ro} onChange={(e) => onChange({ [def.key]: def.numeric ? Number(e.target.value) : e.target.value })}>
            {def.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {help}
        </label>
      );
    case "checkbox":
      return (
        <label className={css.check}>
          <input type="checkbox" checked={Boolean(value)} disabled={ro} onChange={(e) => onChange({ [def.key]: e.target.checked })} />
          {def.label}
          {help}
        </label>
      );
    case "paragraphs":
      return (
        <label className={css.field} htmlFor={id}>
          {label}
          <textarea
            id={id}
            rows={8}
            value={arr<string>(value).join("\n\n")}
            readOnly={ro}
            onChange={(e) => onChange({ [def.key]: e.target.value.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) })}
          />
          <small className={css.help}>{def.help ?? "Leave a blank line between paragraphs."}</small>
        </label>
      );
    case "tags":
      return (
        <label className={css.field} htmlFor={id}>
          {label}
          <input
            id={id}
            value={arr<string>(value).join(", ")}
            readOnly={ro}
            onChange={(e) => onChange({ [def.key]: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })}
          />
          <small className={css.help}>{def.help ?? "Separate with commas."}</small>
        </label>
      );
    case "lines":
      return (
        <label className={css.field} htmlFor={id}>
          {label}
          <textarea
            id={id}
            rows={3}
            value={arr<string>(value).join("\n")}
            readOnly={ro}
            onChange={(e) => onChange({ [def.key]: e.target.value.split("\n").map((t) => t.trim()).filter(Boolean) })}
          />
          <small className={css.help}>{def.help ?? "One per line."}</small>
        </label>
      );
    case "image":
      return (
        <ImageField
          label={def.label}
          folder={def.folder}
          shape={def.shape}
          path={str(value)}
          alt={str(values[def.altKey])}
          canDelete={canDelete}
          onChange={({ path, alt }) => onChange({ [def.key]: path, [def.altKey]: alt })}
        />
      );
    case "pairs": {
      const rows = arr<[string, string]>(value);
      const set = (next: [string, string][]) => onChange({ [def.key]: next });
      return (
        <fieldset className={css.fieldset}>
          <legend>{def.label}</legend>
          {help}
          {rows.map((r, i) => (
            <div className={css.pair} key={i}>
              <input aria-label={`${def.headers[0]} ${i + 1}`} placeholder={def.headers[0]} value={r[0]} readOnly={ro} onChange={(e) => set(rows.map((x, j) => (j === i ? [e.target.value, x[1]] : x)))} />
              <input aria-label={`${def.headers[1]} ${i + 1}`} placeholder={def.headers[1]} value={r[1]} readOnly={ro} onChange={(e) => set(rows.map((x, j) => (j === i ? [x[0], e.target.value] : x)))} />
              {!ro && (
                <button type="button" className="btn btn-outline btn-sm" aria-label={`Remove row ${i + 1}`} onClick={() => set(rows.filter((_, j) => j !== i))}>
                  ×
                </button>
              )}
            </div>
          ))}
          {!ro && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => set([...rows, ["", ""]])}>
              + Add row
            </button>
          )}
        </fieldset>
      );
    }
    case "group": {
      const obj = (value && typeof value === "object" ? value : {}) as Obj;
      return (
        <fieldset className={css.fieldset}>
          <legend>{def.label}</legend>
          {help}
          <div className={css.fields}>
            {def.fields.map((f) => (
              <FieldEditor key={f.key} def={f} values={obj} canDelete={canDelete} disabled={ro} onChange={(patch) => onChange({ [def.key]: { ...obj, ...patch } })} />
            ))}
          </div>
        </fieldset>
      );
    }
    case "list": {
      const items = arr<Obj>(value);
      const set = (next: Obj[]) => onChange({ [def.key]: next });
      const move = (i: number, d: -1 | 1) => {
        const j = i + d;
        if (j < 0 || j >= items.length) return;
        const next = [...items];
        [next[i], next[j]] = [next[j], next[i]];
        set(next);
      };
      return (
        <fieldset className={css.fieldset}>
          <legend>{def.label}</legend>
          {help}
          {items.map((item, i) => (
            <div className={css.listItem} key={i}>
              <div className={css.listHead}>
                <b>{def.itemLabel(item) || `Item ${i + 1}`}</b>
                {!ro && (
                  <span className={css.actions}>
                    <button type="button" className="btn btn-outline btn-sm" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                      ↑
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}>
                      ↓
                    </button>
                    {!def.fixed && (
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => set(items.filter((_, j) => j !== i))}>
                        Remove
                      </button>
                    )}
                  </span>
                )}
              </div>
              <div className={css.fields}>
                {def.fields.map((f) => (
                  <FieldEditor
                    key={f.key}
                    def={f}
                    values={item}
                    canDelete={canDelete}
                    disabled={ro}
                    onChange={(patch) => set(items.map((x, j) => (j === i ? { ...x, ...patch } : x)))}
                  />
                ))}
              </div>
            </div>
          ))}
          {!ro && !def.fixed && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => set([...items, def.newItem()])}>
              + Add
            </button>
          )}
        </fieldset>
      );
    }
  }
}
