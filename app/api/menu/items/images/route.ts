import { requirePermission, fail, ok } from "@/lib/api";
import { deleteMenuItemImage, deleteMenuItemImageById, isImageKitConfigured, uploadMenuItemImage } from "@/lib/imagekit";
import { StepTimer } from "@/lib/request-log";

// Uploads one menu item photo to ImageKit and returns its CDN URL — the Menu Items editor
// (app/admin/menu/[itemId]/page.tsx) adds that URL to its own `images` array in memory and the
// item save (POST/PATCH /api/menu/items) persists the array as a whole, so this route never
// touches the DB itself. Up to 6 images/item is enforced client-side (MAX_IMAGES) and again on
// save (app/api/menu/items/route.ts's own MAX_IMAGES slice).

const ROUTE = "POST /api/menu/items/images";
const MAX_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: Request) {
  const timer = new StepTimer();
  const gate = await requirePermission("menu", "write");
  if (gate.error) return gate.error;

  if (!isImageKitConfigured()) {
    timer.log(ROUTE, 503);
    return fail(503, "STORAGE_NOT_CONFIGURED", "Photo storage isn't configured.");
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    timer.log(ROUTE, 400);
    return fail(400, "NO_FILE", "No file was uploaded.");
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    timer.log(ROUTE, 400);
    return fail(400, "INVALID_TYPE", "Please upload a JPG, PNG or WEBP image.");
  }
  if (file.size > MAX_BYTES) {
    timer.log(ROUTE, 400);
    return fail(400, "TOO_LARGE", "Image must be 5MB or smaller.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    const { url, fileId } = await uploadMenuItemImage(gate.user.tenantId, buffer, file.name);
    timer.mark("upload");
    timer.log(ROUTE, 200);
    return ok({ url, fileId });
  } catch (err) {
    console.error("Menu item image upload failed:", err);
    timer.log(ROUTE, 502);
    return fail(502, "UPLOAD_FAILED", "Couldn't upload that photo. Please try again.");
  }
}

const DELETE_ROUTE = "DELETE /api/menu/items/images";

// Removing a photo in the editor (app/admin/menu/[itemId]/page.tsx's removeImage) calls this so
// the file is actually deleted from storage, not just dropped from the item's `images` array —
// otherwise every removed photo stays an orphaned file forever.
export async function DELETE(request: Request) {
  const timer = new StepTimer();
  const gate = await requirePermission("menu", "write");
  if (gate.error) return gate.error;

  const body = await request.json().catch(() => null);
  const fileId = typeof body?.fileId === "string" ? body.fileId : "";
  const url = typeof body?.url === "string" ? body.url : "";
  if (!fileId && !url) {
    timer.log(DELETE_ROUTE, 400);
    return fail(400, "NO_URL", "No image reference given.");
  }

  if (isImageKitConfigured()) {
    if (fileId) {
      await deleteMenuItemImageById(gate.user.tenantId, fileId).catch(() => {});
    } else {
      await deleteMenuItemImage(gate.user.tenantId, url).catch(() => {});
    }
  }
  timer.mark("delete");
  timer.log(DELETE_ROUTE, 200);
  return ok();
}
