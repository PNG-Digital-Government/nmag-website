import { existsSync, readFileSync } from "node:fs";
import type { NextConfig } from "next";

/*
 * amplify_outputs.json is written by `npx ampx sandbox` locally, and by the
 * backend phase of the Amplify Hosting build. Its contents are passed to the
 * app as AMPLIFY_OUTPUTS (they are public: API URL, public API key, user
 * pool ids). Without the file — or with NEXT_PUBLIC_USE_MOCK_DATA=true —
 * the site runs in mock mode on the sample content.
 */
const outputsFile = "./amplify_outputs.json";
const amplifyOutputs = existsSync(outputsFile) ? readFileSync(outputsFile, "utf8") : "";

const isDev = process.env.NODE_ENV !== "production";

// Content-Security-Policy, as in the GPHA reference site.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.amazonaws.com wss://*.amazonaws.com https://*.amazoncognito.com https://*.cloudfront.net",
  "frame-src 'none'",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  env: {
    AMPLIFY_OUTPUTS: amplifyOutputs,
  },
  poweredByHeader: false,
  images: {
    // Uploaded pictures come from the CloudFront media CDN (amplify/backend.ts).
    remotePatterns: [{ protocol: "https", hostname: "*.cloudfront.net" }],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/admin", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
