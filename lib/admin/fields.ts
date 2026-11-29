/** Field definitions that drive the Admin Panel's generic edit forms. */

interface Base {
  key: string;
  label: string;
  help?: string;
  required?: boolean;
  readOnly?: boolean;
}

export type FieldDef =
  | (Base & { type: "text" | "textarea" | "number" | "date" | "datetime" | "email" | "url"; placeholder?: string })
  | (Base & { type: "select"; options: { value: string; label: string }[]; numeric?: boolean })
  | (Base & { type: "checkbox" })
  | (Base & { type: "image"; folder: "site-assets" | "content-images"; altKey: string; shape?: "wide" | "round" | "oval" })
  | (Base & { type: "paragraphs" }) // string[] <-> blank-line separated text
  | (Base & { type: "tags" }) // string[] <-> comma separated
  | (Base & { type: "lines" }) // string[] <-> one per line (e.g. email lists)
  | (Base & { type: "pairs"; headers: [string, string] }) // [string, string][]
  | (Base & { type: "group"; fields: FieldDef[] }) // nested object
  | (Base & { type: "list"; fields: FieldDef[]; newItem: () => Record<string, unknown>; itemLabel: (item: Record<string, unknown>) => string; fixed?: boolean });

export const opt = (...values: string[]) => values.map((v) => ({ value: v, label: v }));
