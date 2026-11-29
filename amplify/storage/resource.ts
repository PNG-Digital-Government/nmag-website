import { defineStorage } from "@aws-amplify/backend";

/**
 * NMAG media storage (S3). The bucket is private; visitors see pictures
 * through the CloudFront distribution defined in amplify/backend.ts, so
 * every image URL is a plain https://<cdn>/<path> link.
 *
 * Folders follow the GPHA reference backend:
 *   site-assets/     hero slides and the Director's portrait
 *                    (Homepage screen: Administrator and Editor)
 *   content-images/  exhibitions, collections, learning cards and news
 *                    (Contributors can upload but not delete)
 */
export const storage = defineStorage({
  name: "nmagMedia",
  access: (allow) => ({
    "site-assets/*": [
      allow.guest.to(["read"]),
      allow.authenticated.to(["read"]),
      allow.groups(["SuperAdministrator", "Administrator", "Editor"]).to(["read", "write", "delete"]),
    ],
    "content-images/*": [
      allow.guest.to(["read"]),
      allow.authenticated.to(["read"]),
      allow.groups(["SuperAdministrator", "Administrator", "Editor"]).to(["read", "write", "delete"]),
      allow.groups(["Contributor"]).to(["read", "write"]),
    ],
  }),
});
