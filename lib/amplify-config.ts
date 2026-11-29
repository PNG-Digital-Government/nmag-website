import type { ResourcesConfig } from "aws-amplify";

/**
 * Backend settings, shared by server and browser code.
 *
 * next.config.ts reads amplify_outputs.json (written by `npx ampx sandbox`
 * or the Amplify Hosting build) and passes it in as AMPLIFY_OUTPUTS. When
 * the file doesn't exist yet, or NEXT_PUBLIC_USE_MOCK_DATA=true, the site
 * runs in mock mode on the sample content in lib/seed.ts.
 */

/** The parts of amplify_outputs.json this app reads directly. */
export interface RawOutputs {
  auth?: { user_pool_id?: string; user_pool_client_id?: string };
  data?: { url?: string; api_key?: string };
  custom?: { mediaCdnDomain?: string };
}

export const rawOutputs: RawOutputs | null = (() => {
  const raw = process.env.AMPLIFY_OUTPUTS;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as RawOutputs;
  } catch {
    return null;
  }
})();

/** The same file, in the shape Amplify.configure / createServerRunner accept. */
export const amplifyOutputs = rawOutputs as unknown as ResourcesConfig | null;

export const isMock: boolean = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true" || !rawOutputs;

const cdn = rawOutputs?.custom?.mediaCdnDomain;

/**
 * A viewable URL for an uploaded picture. Uploads are stored as an S3 path
 * (e.g. "content-images/abc-photo.jpg") and served through the CloudFront
 * media CDN; site files ("/images/…") and full URLs pass through unchanged.
 */
export function mediaUrl(path?: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("/") || /^https?:\/\//.test(path)) return path;
  return cdn ? `https://${cdn}/${path}` : null;
}
