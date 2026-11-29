import {
  CognitoIdentityProviderClient,
  AdminCreateUserCommand,
  AdminAddUserToGroupCommand,
  AdminRemoveUserFromGroupCommand,
  AdminDeleteUserCommand,
  AdminDisableUserCommand,
  AdminEnableUserCommand,
  AdminListGroupsForUserCommand,
  ListUsersInGroupCommand,
  type UserType,
} from "@aws-sdk/client-cognito-identity-provider";
import { randomInt } from "node:crypto";

/**
 * Backs the Admin Panel's "Users" screen — one Lambda shared by 4 custom
 * AppSync operations (see amplify/data/resource.ts), dispatched by
 * `event.fieldName` since a single a.handler.function() is wired to each.
 * Only the SuperAdministrator and Administrator groups can invoke any of
 * them (enforced by each operation's own .authorization() rule, checked by
 * AppSync before this function ever runs). On top of that, only a Super
 * Administrator can create, re-role, delete or restore a Super
 * Administrator — so an Administrator can't promote themselves or remove
 * the people above them — and the last active Super Administrator can't be
 * demoted or deleted.
 */

const client = new CognitoIdentityProviderClient();
const USER_POOL_ID = process.env.USER_POOL_ID as string;

// Highest first: a user in several groups is listed under the highest one.
const ROLES = ["SuperAdministrator", "Administrator", "Editor", "Contributor"] as const;
type Role = (typeof ROLES)[number];
const SUPER: Role = "SuperAdministrator";

interface StaffAdminEvent {
  fieldName: string;
  arguments: Record<string, unknown>;
  identity?: { claims?: Record<string, unknown> } | null;
}

function attr(user: UserType, name: string): string | undefined {
  return user.Attributes?.find((a) => a.Name === name)?.Value;
}

function parseRole(value: unknown): Role {
  if (typeof value === "string" && (ROLES as readonly string[]).includes(value)) {
    return value as Role;
  }
  throw new Error(`Invalid role: ${String(value)}. Must be one of ${ROLES.join(", ")}.`);
}

/** The caller's groups, from the token claims AppSync passes through. */
function callerGroups(event: StaffAdminEvent): string[] {
  const raw = event.identity?.claims?.["cognito:groups"];
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === "string") return raw.split(",").map((g) => g.trim());
  return [];
}

function callerIsSuper(event: StaffAdminEvent) {
  return callerGroups(event).includes(SUPER);
}

async function userIsSuper(username: string) {
  const res = await client.send(new AdminListGroupsForUserCommand({ UserPoolId: USER_POOL_ID, Username: username }));
  return (res.Groups ?? []).some((g) => g.GroupName === SUPER);
}

/** Only a Super Administrator may act on (or create) a Super Administrator. */
function requireSuper(event: StaffAdminEvent) {
  if (!callerIsSuper(event)) {
    throw new Error("Only a Super Administrator can manage Super Administrator accounts.");
  }
}

/** Refuses to leave the site without an active Super Administrator. */
async function requireAnotherSuper(username: string) {
  let others = 0;
  let nextToken: string | undefined;
  do {
    const res = await client.send(
      new ListUsersInGroupCommand({ UserPoolId: USER_POOL_ID, GroupName: SUPER, NextToken: nextToken })
    );
    others += (res.Users ?? []).filter((u) => u.Username !== username && u.Enabled !== false).length;
    nextToken = res.NextToken;
  } while (nextToken);
  if (others === 0) {
    throw new Error("This is the only active Super Administrator. Make someone else a Super Administrator first.");
  }
}

/**
 * A random temp password meeting (and exceeding) Cognito's default complexity
 * policy. Uses the crypto RNG (not Math.random) and a Fisher-Yates shuffle, so
 * the result is neither predictable nor biased toward its required-character
 * positions.
 */
function genTempPassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnpqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%^&*";
  const pick = (s: string) => s[randomInt(s.length)];
  const required = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  const all = upper + lower + digits + symbols;
  const chars = [...required, ...Array.from({ length: 12 }, () => pick(all))];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

async function listStaffUsers() {
  const users = new Map<
    string,
    { username: string; email: string; name: string | null; role: Role; enabled: boolean; status: string; createdAt: string }
  >();
  for (const role of ROLES) {
    let nextToken: string | undefined;
    do {
      const res = await client.send(
        new ListUsersInGroupCommand({ UserPoolId: USER_POOL_ID, GroupName: role, NextToken: nextToken })
      );
      for (const u of res.Users ?? []) {
        // Disabled accounts are in the disabled list, not active users.
        if (!u.Username || users.has(u.Username) || u.Enabled === false) continue;
        users.set(u.Username, {
          username: u.Username,
          email: attr(u, "email") ?? u.Username,
          name: attr(u, "name") ?? null,
          role,
          enabled: u.Enabled ?? true,
          status: u.UserStatus ?? "UNKNOWN",
          createdAt: u.UserCreateDate?.toISOString() ?? "",
        });
      }
      nextToken = res.NextToken;
    } while (nextToken);
  }
  return Array.from(users.values());
}

async function createStaffUser(args: Record<string, unknown>, event: StaffAdminEvent) {
  const email = String(args.email);
  const name = args.name ? String(args.name) : undefined;
  const role = parseRole(args.role);
  if (role === SUPER) requireSuper(event);
  const tempPassword = genTempPassword();

  await client.send(
    new AdminCreateUserCommand({
      UserPoolId: USER_POOL_ID,
      Username: email,
      UserAttributes: [
        { Name: "email", Value: email },
        { Name: "email_verified", Value: "true" },
        ...(name ? [{ Name: "name", Value: name }] : []),
      ],
      TemporaryPassword: tempPassword,
      // No email/SMS delivery is configured for this site — the temp
      // password is returned to the Administrator to relay directly, not
      // sent by Cognito.
      MessageAction: "SUPPRESS",
    })
  );
  await client.send(new AdminAddUserToGroupCommand({ UserPoolId: USER_POOL_ID, Username: email, GroupName: role }));

  return { username: email, tempPassword };
}

async function changeStaffUserRole(args: Record<string, unknown>, event: StaffAdminEvent) {
  const username = String(args.username);
  const role = parseRole(args.role);
  // Stops an Administrator demoting themselves and losing access to the
  // Users tab — possibly leaving no Administrator to undo it.
  const callerEmail = event.identity?.claims?.email;
  if (callerEmail && callerEmail === username) {
    throw new Error("You can't change your own role.");
  }
  const targetIsSuper = await userIsSuper(username);
  if (role === SUPER || targetIsSuper) requireSuper(event);
  if (targetIsSuper && role !== SUPER) await requireAnotherSuper(username);

  for (const r of ROLES) {
    if (r === role) continue;
    try {
      await client.send(new AdminRemoveUserFromGroupCommand({ UserPoolId: USER_POOL_ID, Username: username, GroupName: r }));
    } catch {
      // User wasn't in that group — nothing to remove.
    }
  }
  await client.send(new AdminAddUserToGroupCommand({ UserPoolId: USER_POOL_ID, Username: username, GroupName: role }));

  return { ok: true };
}

/**
 * Disables rather than deletes, so the account can be restored from the
 * Users screen with its role intact. A disabled account can't sign in.
 */
async function disableStaffUser(args: Record<string, unknown>, event: StaffAdminEvent) {
  const username = String(args.username);
  const callerEmail = event.identity?.claims?.email;
  if (callerEmail && callerEmail === username) {
    throw new Error("You can't delete your own account.");
  }
  if (await userIsSuper(username)) {
    requireSuper(event);
    await requireAnotherSuper(username);
  }
  await client.send(new AdminDisableUserCommand({ UserPoolId: USER_POOL_ID, Username: username }));
  return { ok: true };
}

async function enableStaffUser(args: Record<string, unknown>, event: StaffAdminEvent) {
  const username = String(args.username);
  if (await userIsSuper(username)) requireSuper(event);
  await client.send(new AdminEnableUserCommand({ UserPoolId: USER_POOL_ID, Username: username }));
  return { ok: true };
}

async function deleteStaffUser(args: Record<string, unknown>, event: StaffAdminEvent) {
  const username = String(args.username);
  const callerEmail = event.identity?.claims?.email;
  if (callerEmail && callerEmail === username) {
    throw new Error("You can't delete your own account.");
  }
  if (await userIsSuper(username)) requireSuper(event);
  await client.send(new AdminDeleteUserCommand({ UserPoolId: USER_POOL_ID, Username: username }));
  return { ok: true };
}

export const handler = async (event: StaffAdminEvent) => {
  switch (event.fieldName) {
    case "listStaffUsers":
      return listStaffUsers();
    case "createStaffUser":
      return createStaffUser(event.arguments, event);
    case "changeStaffUserRole":
      return changeStaffUserRole(event.arguments, event);
    case "disableStaffUser":
      return disableStaffUser(event.arguments, event);
    case "enableStaffUser":
      return enableStaffUser(event.arguments, event);
    case "deleteStaffUser":
      return deleteStaffUser(event.arguments, event);
    default:
      throw new Error(`Unknown operation: ${event.fieldName}`);
  }
};
