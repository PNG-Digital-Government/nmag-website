import { NextResponse, type NextRequest } from "next/server";
import { CognitoJwtVerifier } from "aws-jwt-verify";
import { FetchError } from "aws-jwt-verify/error";

/*
 * Server-side gate for the Admin Panel (ported from the GPHA reference's
 * proxy.ts). Before /admin is served, the signed-in user's Cognito ID token
 * (kept in a cookie because Amplify is configured with ssr: true) must
 * verify against the user pool and belong to a staff group. Anyone else is
 * redirected to /admin/login before any Admin Panel code is sent.
 *
 * This is defence in depth: every read and write the Admin Panel makes is
 * still authorised by AppSync against the same token.
 */

type Outputs = { auth?: { user_pool_id?: string; user_pool_client_id?: string } };

const outputs: Outputs | null = (() => {
  try {
    return process.env.AMPLIFY_OUTPUTS ? (JSON.parse(process.env.AMPLIFY_OUTPUTS) as Outputs) : null;
  } catch {
    return null;
  }
})();

const mock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";
const clientId = outputs?.auth?.user_pool_client_id;

const verifier =
  !mock && outputs?.auth?.user_pool_id && clientId
    ? CognitoJwtVerifier.create({
        userPoolId: outputs.auth.user_pool_id,
        clientId,
        tokenUse: "id",
        groups: ["SuperAdministrator", "Administrator", "Editor", "Contributor"],
      })
    : null;

/** Cookie names are URI-encoded by Amplify's cookie storage (e.g. "@" in an email username). */
function cookie(req: NextRequest, name: string) {
  for (const c of req.cookies.getAll()) {
    let decoded = c.name;
    try {
      decoded = decodeURIComponent(c.name);
    } catch {
      // not encoded
    }
    if (decoded === name) {
      try {
        return decodeURIComponent(c.value);
      } catch {
        return c.value;
      }
    }
  }
  return undefined;
}

function toSignIn(req: NextRequest) {
  const url = req.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith("/admin/login")) return NextResponse.next();
  // Mock mode or no backend yet: /admin shows "Backend not connected".
  if (!verifier || !clientId) return NextResponse.next();

  const prefix = `CognitoIdentityServiceProvider.${clientId}`;
  const username = cookie(req, `${prefix}.LastAuthUser`);
  const idToken = username ? cookie(req, `${prefix}.${username}.idToken`) : undefined;
  if (!idToken) return toSignIn(req);

  try {
    await verifier.verify(idToken);
    return NextResponse.next();
  } catch (err) {
    // Cognito's signing keys couldn't be downloaded (a network problem, not a
    // bad token): let the request through rather than lock everyone out;
    // AppSync still rejects any request without a valid token.
    if (err instanceof FetchError) {
      console.error("NMAG middleware: couldn't fetch Cognito signing keys", err);
      return NextResponse.next();
    }
    return toSignIn(req);
  }
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
  runtime: "nodejs",
};
