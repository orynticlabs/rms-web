import ImageKit, { toFile } from "@imagekit/nodejs";
import type { File as ImageKitFile } from "@imagekit/nodejs/resources/files/files";

// Replaces the former Cloudinary adapter for user avatars — IMAGEKIT_PRIVATE_KEY/PUBLIC_KEY/
// URL_ENDPOINT/ROOT_FOLDER are this app's own ImageKit account (not shared with any OryCMS-derived
// product). Minimal slice — just upload/delete for one purpose (user avatars) — not a full
// storage-provider abstraction, since this app has no other media upload feature yet.

let client: ImageKit | null = null;

export function isImageKitConfigured(): boolean {
  return Boolean(process.env.IMAGEKIT_PRIVATE_KEY && process.env.IMAGEKIT_PUBLIC_KEY);
}

function getRootFolder(): string {
  const folder = process.env.IMAGEKIT_ROOT_FOLDER?.trim();
  return (folder || "RMS").replace(/^\/+|\/+$/g, "");
}

/** Deterministic per-user folder + file name — lets us overwrite/delete a user's avatar without storing a separate ImageKit ref. */
function avatarFolder(): string {
  return `/${getRootFolder()}/restaurant-cafe-os/avatars`;
}

function avatarFileName(userId: string): string {
  return userId;
}

function getClient(): ImageKit {
  if (client) return client;
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("ImageKit is not configured (IMAGEKIT_PRIVATE_KEY / IMAGEKIT_PUBLIC_KEY).");
  }
  client = new ImageKit({ privateKey });
  return client;
}

/** Uploads a user's profile photo and returns its CDN URL — overwrites any previous avatar at the same deterministic path. */
export async function uploadAvatar(userId: string, buffer: Buffer): Promise<{ url: string }> {
  const imagekit = getClient();

  const result = await imagekit.files.upload({
    file: await toFile(buffer, avatarFileName(userId)),
    fileName: avatarFileName(userId),
    folder: avatarFolder(),
    useUniqueFileName: false,
    overwriteFile: true,
    // Keeps avatars small/consistent and crops to a square around the face.
    transformation: { pre: "w-512,h-512,fo-face" },
  });

  if (!result.url) throw new Error("ImageKit upload returned no URL.");
  return { url: result.url };
}

/** Removes a user's uploaded avatar (no-op if they never uploaded one). */
export async function deleteAvatar(userId: string): Promise<void> {
  await deleteByDeterministicName(avatarFolder(), avatarFileName(userId));
}

// --- Business logo (Owner Settings) — same account, same pattern as avatars above: a
// deterministic per-tenant path so re-uploading overwrites instead of accumulating files, and a
// plain CDN URL is all business-profile.ts stores (never a blob in Postgres). ---

function logoFolder(): string {
  return `/${getRootFolder()}/restaurant-cafe-os/logos`;
}

function logoFileName(tenantId: string): string {
  return tenantId;
}

/** Uploads a tenant's business logo and returns its CDN URL — overwrites any previous logo at the
 * same deterministic path. No face-crop transform (that's avatar-specific); just capped to a
 * sane max size so an uploaded 8000px photo doesn't ship at full resolution on every bill/receipt. */
export async function uploadBusinessLogo(tenantId: string, buffer: Buffer): Promise<{ url: string }> {
  const imagekit = getClient();

  const result = await imagekit.files.upload({
    file: await toFile(buffer, logoFileName(tenantId)),
    fileName: logoFileName(tenantId),
    folder: logoFolder(),
    useUniqueFileName: false,
    overwriteFile: true,
    transformation: { pre: "w-800,h-800,c-at_max" },
  });

  if (!result.url) throw new Error("ImageKit upload returned no URL.");
  return { url: result.url };
}

/** Removes a tenant's uploaded business logo (no-op if they never uploaded one). */
export async function deleteBusinessLogo(tenantId: string): Promise<void> {
  await deleteByDeterministicName(logoFolder(), logoFileName(tenantId));
}

// --- Menu item photos (Menu Items editor) — up to 6 per item. Unlike avatars/logos, a menu item
// can hold several images that get added/removed/reordered independently, so there's no single
// deterministic slot to overwrite; each upload gets its own unique file instead. Plain CDN URLs
// are all orycms/lib/menu.ts stores (never base64 blobs in Postgres). ---

function menuImageFolder(tenantId: string): string {
  return `/${getRootFolder()}/restaurant-cafe-os/menu-images/${tenantId}`;
}

/** Uploads one menu item photo and returns its CDN URL + ImageKit fileId. Capped to a sane max
 * size, same reasoning as the business logo. The fileId lets the editor delete this exact file
 * instantly (no name-search needed) the moment it's removed in the same session — ImageKit's
 * search/list API can lag a newly uploaded file by a few seconds, but `files.delete(fileId)`
 * doesn't go through that index at all. */
export async function uploadMenuItemImage(tenantId: string, buffer: Buffer, originalName: string): Promise<{ url: string; fileId: string }> {
  const imagekit = getClient();

  const result = await imagekit.files.upload({
    file: await toFile(buffer, originalName),
    fileName: originalName,
    folder: menuImageFolder(tenantId),
    useUniqueFileName: true,
    transformation: { pre: "w-1600,h-1600,c-at_max" },
  });

  if (!result.url || !result.fileId) throw new Error("ImageKit upload returned no URL/fileId.");
  return { url: result.url, fileId: result.fileId };
}

/** Removes one menu item photo by its ImageKit fileId (the common case — the browser still has
 * it from the upload response) — verifies the file actually belongs to this tenant's own
 * menu-images folder first, since a fileId alone proves nothing about ownership. */
export async function deleteMenuItemImageById(tenantId: string, fileId: string): Promise<void> {
  const imagekit = getClient();
  const file = await imagekit.files.get(fileId).catch(() => null);
  if (!file || !file.filePath?.startsWith(menuImageFolder(tenantId))) return;
  await imagekit.files.delete(fileId).catch(() => {});
}

/** Removes one menu item photo by its stored CDN URL — fallback for an image from an earlier
 * save, where the browser never had a fileId (only reachable once ImageKit's search index has
 * caught up on that file, which it has by the time anyone revisits a previously-saved item). */
export async function deleteMenuItemImage(tenantId: string, url: string): Promise<void> {
  const folder = menuImageFolder(tenantId);
  if (!url.includes(folder)) return;
  const fileName = decodeURIComponent(url.split("/").pop()?.split("?")[0] ?? "");
  if (!fileName) return;
  await deleteByDeterministicName(folder, fileName);
}

async function deleteByDeterministicName(folder: string, fileName: string): Promise<void> {
  const imagekit = getClient();

  let matches: Awaited<ReturnType<typeof imagekit.assets.list>>;
  try {
    matches = await imagekit.assets.list({ path: folder, searchQuery: `name="${fileName}"` });
  } catch {
    return;
  }
  const file = matches.find(
    (asset): asset is ImageKitFile => asset.type === "file" && asset.name === fileName,
  );
  if (file?.fileId) {
    await imagekit.files.delete(file.fileId).catch(() => {});
  }
}
