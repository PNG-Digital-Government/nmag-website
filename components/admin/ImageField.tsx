"use client";

import { remove, uploadData } from "aws-amplify/storage";
import { useState } from "react";
import { mediaUrl } from "@/lib/amplify-config";
import { audit } from "@/lib/admin/client";
import css from "@/app/admin/admin.module.css";

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Picture upload for any content item. Stores the file under the given S3
 * folder and saves its path; visitors see it through the CloudFront CDN.
 */
export function ImageField({
  label,
  folder,
  path,
  alt,
  shape = "wide",
  canDelete,
  onChange,
}: {
  label: string;
  folder: "site-assets" | "content-images";
  path: string;
  alt: string;
  shape?: "wide" | "round" | "oval";
  canDelete: boolean;
  onChange: (next: { path: string; alt: string }) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const url = mediaUrl(path);

  async function upload(file: File) {
    setError("");
    if (!file.type.startsWith("image/")) return setError("Please choose a JPG, PNG or WebP picture.");
    if (file.size > MAX_BYTES) return setError("That picture is over 5 MB. Please make it smaller first.");
    setBusy(true);
    try {
      const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-60);
      const key = `${folder}/${crypto.randomUUID()}-${safe}`;
      await uploadData({ path: key, data: file, options: { contentType: file.type } }).result;
      onChange({ path: key, alt });
      void audit("upload", { label: file.name, details: key });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function clear() {
    // The file itself is kept if the user can't delete (Contributors); versioning keeps it 30 days anyway.
    if (canDelete && path && !path.startsWith("/")) {
      try {
        await remove({ path });
      } catch {
        /* already gone, or no permission: just unlink it */
      }
    }
    onChange({ path: "", alt: "" });
  }

  return (
    <div className={css.image}>
      <div className={`${css.preview} ${css[shape]}`}>
        {/* Plain <img>: admin previews of just-uploaded files, no optimisation needed. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url ? <img src={url} alt="" /> : <span>No picture</span>}
      </div>
      <div>
        <strong>{label}</strong>
        <small className={css.help}>
          {url ? "Shown on the site." : "No picture yet, so a pattern or initials are shown."} JPG, PNG or WebP, up to 5 MB.
        </small>
        <div className={css.actions}>
          <label className="btn btn-primary btn-sm" style={{ position: "relative" }}>
            {busy ? "Uploading…" : url ? "Change picture" : "Upload picture"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              className={css.file}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(f);
                e.target.value = "";
              }}
            />
          </label>
          {url && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => void clear()}>
              Remove picture
            </button>
          )}
        </div>
        {error && <p className={css.error}>{error}</p>}
        {url && (
          <label className={css.field}>
            Picture description (for screen readers)
            <input value={alt} onChange={(e) => onChange({ path, alt: e.target.value })} maxLength={200} />
          </label>
        )}
      </div>
    </div>
  );
}
