/** Escapes text, then allows only <em> and </em> back (used in hero headlines). */
export function emOnly(input: string): string {
  const escaped = input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
  return escaped.replace(/&lt;(\/?)em&gt;/g, "<$1em>");
}

/** Removes the <em> markers, for places that show plain text. */
export const stripEm = (input: string) => input.replace(/<\/?em>/g, "");

/** "home" -> "/", "about" -> "/about" */
export const routeFor = (id: string) => (id === "home" ? "/" : `/${id}`);

/** Cover pattern class for cards without a picture. */
export const coverClass = (n: number) => `cv${((n % 6) + 6) % 6}`;

/** "2026-10-14" -> "14 Oct 2026" (other text passes through). */
export function formatDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

/** "Voices of the Sepik!" -> "voices-of-the-sepik" */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
