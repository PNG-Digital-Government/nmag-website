import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { CognitoJwtVerifier } from "aws-jwt-verify";
import { isMock, rawOutputs } from "@/lib/amplify-config";

/*
 * Called by the Admin Panel after a save, so visitors see changes at once
 * instead of within 5 minutes. Only signed-in staff can trigger it: the
 * request must carry a valid Cognito ID token for a staff group.
 */

const poolId = rawOutputs?.auth?.user_pool_id;
const clientId = rawOutputs?.auth?.user_pool_client_id;

const verifier =
  !isMock && poolId && clientId
    ? CognitoJwtVerifier.create({
        userPoolId: poolId,
        clientId,
        tokenUse: "id",
        groups: ["SuperAdministrator", "Administrator", "Editor", "Contributor"],
      })
    : null;

export async function POST(req: NextRequest) {
  if (!verifier) return NextResponse.json({ ok: false, reason: "No backend configured" }, { status: 404 });
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ ok: false }, { status: 401 });
  try {
    await verifier.verify(token);
  } catch {
    return NextResponse.json({ ok: false }, { status: 403 });
  }
  // Every public page reads settings in the shared layout, so refresh them all.
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
