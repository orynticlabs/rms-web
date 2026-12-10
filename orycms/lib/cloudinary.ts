import { Readable } from "node:stream";

// Same Cloudinary account/convention as ../orynticlabs-web (orycms/media/storage/cloudinary.adapter.ts)
// — CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET/ROOT_FOLDER are copied from that app's .env so every
// OryCMS-derived product shares one account. This file is a minimal slice of that same adapter —
// just upload/delete for one purpose (user avatars) — not the full storage-provider abstraction,
// since this app has no other media upload feature yet.

type CloudinaryModule = {
  v2: {
    config(opts: { cloud_name?: string; api_key?: string; api_secret?: string }): void;
    uploader: {
      upload_stream(
        opts: Record<string, unknown>,
        cb: (err: unknown, result: { secure_url: string; public_id: string } | undefined) => void,
      ): NodeJS.WritableStream;
      destroy(publicId: string, opts: { resource_type: "image" }): Promise<unknown>;
    };
  };
};

let client: CloudinaryModule["v2"] | null = null;

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET,
  );
}

function getRootFolder(): string {
  const folder = process.env.CLOUDINARY_ROOT_FOLDER?.trim();
  return (folder || "orynticlabs/orycms").replace(/^\/+|\/+$/g, "");
}

/** Deterministic per-user public_id — lets us delete/overwrite a user's avatar without storing a separate Cloudinary ref. */
export function avatarPublicId(userId: string): string {
  return `${getRootFolder()}/restaurant-cafe-os/avatars/${userId}`;
}

async function getClient(): Promise<CloudinaryModule["v2"]> {
  if (client) return client;
  const mod = (await import("cloudinary")) as unknown as CloudinaryModule;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary is not configured (CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET).");
  }

  mod.v2.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
  client = mod.v2;
  return client;
}

/** Uploads a user's profile photo and returns its CDN URL + a public_id for later deletion. */
export async function uploadAvatar(userId: string, buffer: Buffer): Promise<{ url: string }> {
  const cloudinary = await getClient();

  const result = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        public_id: avatarPublicId(userId),
        resource_type: "image",
        overwrite: true,
        invalidate: true, // bust the CDN cache so a re-upload under the same public_id shows immediately
        // Keeps avatars small/consistent and crops to a square around the face.
        transformation: [{ width: 512, height: 512, crop: "fill", gravity: "face" }],
      },
      (err, res) => {
        if (err || !res) reject(err ?? new Error("Cloudinary upload returned no result."));
        else resolve(res);
      },
    );
    Readable.from(buffer).pipe(stream);
  });

  return { url: result.secure_url };
}

/** Removes a user's uploaded avatar (no-op if they never uploaded one — Cloudinary 404s silently). */
export async function deleteAvatar(userId: string): Promise<void> {
  const cloudinary = await getClient();
  await cloudinary.uploader.destroy(avatarPublicId(userId), { resource_type: "image" }).catch(() => {});
}
