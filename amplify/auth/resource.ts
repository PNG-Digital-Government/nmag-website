import { defineAuth } from "@aws-amplify/backend";

/**
 * NMAG staff sign-in (Amazon Cognito). Mirrors the GPHA reference backend.
 *
 * Groups (who can do what is enforced per model in amplify/data/resource.ts
 * and per folder in amplify/storage/resource.ts, not only in the Admin UI):
 *   - SuperAdministrator: everything an Administrator can do, plus managing
 *                         other Super Administrators
 *   - Administrator: all content, all design settings (identity, header,
 *                    footer, Site Mode), staff accounts, email alerts
 *   - Editor:        all content incl. delete, homepage, pages & visit info,
 *                    widgets, messages and visit bookings
 *   - Contributor:   content only: create and edit, never delete or publish
 *
 * Sign-up is invite-only: accounts are created from Admin → Users (or the
 * AWS CLI for the very first Super Administrator — see README.md). The
 * sign-in screen hides "Create account".
 */
export const auth = defineAuth({
  loginWith: {
    email: {
      verificationEmailStyle: "CODE",
      verificationEmailSubject: "Your NMAG Admin verification code",
      verificationEmailBody: (createCode) =>
        `Your verification code for the National Museum & Art Gallery Admin is ${createCode()}. It expires in 24 hours.`,
      userInvitation: {
        emailSubject: "You've been invited to the NMAG website Admin",
        emailBody: (user, code) =>
          `You've been added as staff on the National Museum & Art Gallery website.\n\n` +
          `Sign in at the website's /admin page with:\n` +
          `Email: ${user()}\n` +
          `Temporary password: ${code()}\n\n` +
          `You'll be asked to choose a new password, then to set up two-step sign-in with an authenticator app on your phone. ` +
          `The temporary password expires in 3 days.`,
      },
    },
  },
  // Two-step sign-in is mandatory for every staff account, using an
  // authenticator app (TOTP). The first sign-in shows a QR code to set it up.
  // Password policy and session lengths are set in amplify/backend.ts.
  multifactor: {
    mode: "REQUIRED",
    totp: true,
  },
  accountRecovery: "EMAIL_ONLY",
  groups: ["SuperAdministrator", "Administrator", "Editor", "Contributor"],
});
