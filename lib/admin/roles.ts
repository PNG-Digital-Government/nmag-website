/** Staff roles (Cognito groups), highest first, and what each can open in the Admin Panel. */
export const ROLES = ["SuperAdministrator", "Administrator", "Editor", "Contributor"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  SuperAdministrator: "Super Administrator",
  Administrator: "Administrator",
  Editor: "Editor",
  Contributor: "Contributor",
};

export type Screen =
  | "dashboard"
  | "homepage"
  | "content"
  | "pages"
  | "messages"
  | "bookings"
  | "identity"
  | "header"
  | "footer"
  | "widgets"
  | "mode"
  | "users"
  | "alerts"
  | "trash"
  | "activity"
  | "backup";

const ADMIN_ONLY: Screen[] = ["identity", "header", "footer", "mode", "users", "alerts", "activity", "backup"];
const EDITOR: Screen[] = ["dashboard", "homepage", "content", "pages", "widgets", "messages", "bookings", "trash"];
const CONTRIBUTOR: Screen[] = ["dashboard", "content"];

/** The highest role among a user's groups, or null if they have none. */
export function topRole(groups: string[]): Role | null {
  return ROLES.find((r) => groups.includes(r)) ?? null;
}

export function canOpen(role: Role | null, screen: Screen): boolean {
  if (!role) return false;
  if (role === "SuperAdministrator" || role === "Administrator") return true;
  if (role === "Editor") return EDITOR.includes(screen);
  return CONTRIBUTOR.includes(screen);
}

/** Matches the API rules: only Contributors can't delete content or publish it. */
export const canDelete = (role: Role | null) => role !== null && role !== "Contributor";
export const canPublish = canDelete;
export const isAdmin = (role: Role | null) => role === "SuperAdministrator" || role === "Administrator";

export { ADMIN_ONLY };
