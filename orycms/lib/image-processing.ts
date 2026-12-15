// Client-side crop + compress for Catalog item photos — runs entirely in the browser (canvas),
// before the file ever reaches uploadCatalogImage/the ImageKit upload route. Keeps the existing
// 5MB server-side limit as a hard ceiling; this just makes sure a file gets under it instead of
// being rejected outright.

export interface PixelCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

const MAX_OUTPUT_DIMENSION = 2400; // sane cap before compression even starts
const QUALITY_STEPS = [0.92, 0.85, 0.78, 0.7, 0.6, 0.5];
const MAX_DOWNSCALE_PASSES = 4;
const DOWNSCALE_FACTOR = 0.85;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Couldn't read that image."));
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn't encode that image."))), type, quality);
  });
}

/** Draws the cropped region (in source-image pixel coordinates, as react-easy-crop reports them)
 * onto a canvas at its natural crop size, capped to MAX_OUTPUT_DIMENSION on the long edge. PNG
 * sources are re-encoded as JPEG when compression is needed — canvas.toBlob's `quality` argument
 * is a no-op for image/png (it's lossless), so a PNG that's actually over 5MB has no lossy knob to
 * turn except changing format. JPEG/WebP sources keep their original format. */
export async function cropAndCompress(
  imageSrc: string,
  crop: PixelCrop,
  sourceMimeType: string,
  maxBytes: number,
): Promise<{ blob: Blob; width: number; height: number; mimeType: string }> {
  const img = await loadImage(imageSrc);

  let targetWidth = crop.width;
  let targetHeight = crop.height;
  if (targetWidth > MAX_OUTPUT_DIMENSION || targetHeight > MAX_OUTPUT_DIMENSION) {
    const scale = MAX_OUTPUT_DIMENSION / Math.max(targetWidth, targetHeight);
    targetWidth = Math.round(targetWidth * scale);
    targetHeight = Math.round(targetHeight * scale);
  }

  const outputMime = sourceMimeType === "image/png" ? "image/png" : sourceMimeType;
  const canvas = document.createElement("canvas");

  const drawAt = (w: number, h: number) => {
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas isn't supported in this browser.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, crop.x, crop.y, crop.width, crop.height, 0, 0, w, h);
  };

  drawAt(targetWidth, targetHeight);

  // Lossless formats (PNG) can't be quality-compressed — try as-is first; if still too big,
  // fall through to the JPEG re-encode loop below rather than giving up.
  if (outputMime === "image/png") {
    const blob = await canvasToBlob(canvas, "image/png");
    if (blob.size <= maxBytes) return { blob, width: targetWidth, height: targetHeight, mimeType: "image/png" };
  }

  const lossyMime = outputMime === "image/png" ? "image/jpeg" : outputMime;
  let width = targetWidth;
  let height = targetHeight;

  for (let pass = 0; pass <= MAX_DOWNSCALE_PASSES; pass++) {
    if (pass > 0) {
      width = Math.round(width * DOWNSCALE_FACTOR);
      height = Math.round(height * DOWNSCALE_FACTOR);
      drawAt(width, height);
    }
    for (const quality of QUALITY_STEPS) {
      const blob = await canvasToBlob(canvas, lossyMime, quality);
      if (blob.size <= maxBytes) return { blob, width, height, mimeType: lossyMime };
    }
  }

  // Exhausted every pass — hand back the smallest attempt (lowest quality, most downscaled) so the
  // caller can decide what to do, rather than silently succeeding with an oversized file.
  const finalBlob = await canvasToBlob(canvas, lossyMime, QUALITY_STEPS[QUALITY_STEPS.length - 1]);
  return { blob: finalBlob, width, height, mimeType: lossyMime };
}

/** Natural (unscaled) pixel dimensions of an image file, for pre-crop validation. */
export function getImageDimensions(src: string): Promise<{ width: number; height: number }> {
  return loadImage(src).then((img) => ({ width: img.naturalWidth, height: img.naturalHeight }));
}
