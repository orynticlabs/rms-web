"use client";

// Interactive crop + compress flow for Catalog item photos (Add Item page). Two stages in one
// dialog: crop (zoom/reposition/aspect/reset, via react-easy-crop) → preview (shows the final
// cropped+compressed result and its size before handing a File back to the caller). The caller
// still owns the actual upload (uploadCatalogImage) — this component's only job is to turn a
// picked file into a ready-to-upload one.

import { useCallback, useEffect, useMemo, useState } from "react";
import Cropper, { type Area, type Point } from "react-easy-crop";
import { Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { cropAndCompress, getImageDimensions, type PixelCrop } from "@/lib/image-processing";

const MIN_DIMENSION = 100;

const ASPECTS = [
  { label: "Square", value: 1 },
  { label: "Portrait", value: 3 / 4 },
  { label: "Landscape", value: 16 / 9 },
  { label: "Original", value: null as number | null },
];

export function ImageCropDialog({
  file,
  maxBytes,
  onCancel,
  onConfirm,
}: {
  file: File | null;
  maxBytes: number;
  onCancel: () => void;
  onConfirm: (result: File) => void;
}) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [naturalAspect, setNaturalAspect] = useState(1);
  const [aspect, setAspect] = useState<number | null>(null);
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [stage, setStage] = useState<"crop" | "processing" | "preview">("crop");
  const [result, setResult] = useState<{ blob: Blob; previewUrl: string; width: number; height: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Guards "Use this photo" against a double-click/double-fire — the actual upload happens in the
  // PARENT (onConfirm), asynchronously, after this component has already handed the file off, so
  // this dialog stays open and the button would otherwise stay clickable for the whole upload.
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!file) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    setStage("crop");
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setAspect(null);
    setResult(null);
    setError(null);
    setConfirming(false);

    getImageDimensions(url)
      .then(({ width, height }) => {
        if (width < MIN_DIMENSION || height < MIN_DIMENSION) {
          setError(`This image is too small (${width}×${height}px) — use at least ${MIN_DIMENSION}×${MIN_DIMENSION}px.`);
        }
        setNaturalAspect(width / height);
      })
      .catch(() => setError("Couldn't read that image."));

    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    return () => {
      if (result) URL.revokeObjectURL(result.previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result?.previewUrl]);

  const effectiveAspect = aspect ?? naturalAspect;

  const handleReset = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setAspect(null);
  };

  const handleCropComplete = useCallback((_area: Area, areaPixels: Area) => {
    setCroppedAreaPixels(areaPixels);
  }, []);

  const handleProcess = async () => {
    if (!file || !objectUrl || !croppedAreaPixels) return;
    setStage("processing");
    try {
      const pixelCrop: PixelCrop = croppedAreaPixels;
      const { blob, width, height } = await cropAndCompress(objectUrl, pixelCrop, file.type, maxBytes);
      if (blob.size > maxBytes) {
        setError(`Couldn't bring this image under ${(maxBytes / (1024 * 1024)).toFixed(0)}MB even at the lowest quality — try a smaller crop.`);
        setStage("crop");
        return;
      }
      setResult({ blob, previewUrl: URL.createObjectURL(blob), width, height });
      setStage("preview");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't process that image.");
      setStage("crop");
    }
  };

  const handleConfirm = () => {
    if (!result || !file || confirming) return;
    setConfirming(true);
    const ext = result.blob.type === "image/png" ? "png" : result.blob.type === "image/webp" ? "webp" : "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "");
    onConfirm(new File([result.blob], `${baseName}.${ext}`, { type: result.blob.type }));
  };

  const sizeLabel = useMemo(() => (result ? `${(result.blob.size / (1024 * 1024)).toFixed(2)}MB` : ""), [result]);

  return (
    <Dialog open={Boolean(file)} onOpenChange={(open) => !open && !confirming && onCancel()}>
      <DialogContent className="max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{stage === "preview" ? "Preview" : "Crop photo"}</DialogTitle>
          <DialogDescription>
            {stage === "preview" ? "This is exactly what will be uploaded." : "Zoom and drag to frame the photo, then pick an aspect ratio."}
          </DialogDescription>
        </DialogHeader>

        {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{error}</p>}

        {stage === "crop" && objectUrl && (
          <div className="space-y-4">
            <div className="relative h-[320px] w-full overflow-hidden rounded-lg bg-black/5">
              <Cropper
                image={objectUrl}
                crop={crop}
                zoom={zoom}
                aspect={effectiveAspect || 1}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={handleCropComplete}
                restrictPosition
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {ASPECTS.map((a) => (
                <button
                  key={a.label}
                  onClick={() => setAspect(a.value)}
                  className={cn(
                    "h-7 rounded-full px-2.5 text-[11.5px] font-medium",
                    (a.value === aspect || (a.value === null && aspect === null)) ? "bg-foreground text-background" : "border border-border bg-surface text-muted-foreground hover:text-foreground",
                  )}
                >
                  {a.label}
                </button>
              ))}
              <button onClick={handleReset} className="ml-auto inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-medium text-muted-foreground hover:text-foreground">
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="w-10 text-[11px] text-muted-foreground">Zoom</span>
              <Slider value={[zoom]} min={1} max={4} step={0.05} onValueChange={([v]) => setZoom(v)} className="flex-1" />
            </div>
          </div>
        )}

        {stage === "processing" && (
          <div className="flex h-[320px] items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        )}

        {stage === "preview" && result && (
          <div className="space-y-3">
            <div className="flex h-[320px] items-center justify-center overflow-hidden rounded-lg border border-border bg-black/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={result.previewUrl} alt="" className="max-h-full max-w-full object-contain" />
            </div>
            <p className="text-[11.5px] text-muted-foreground">
              {result.width}×{result.height}px · {sizeLabel}
            </p>
          </div>
        )}

        <DialogFooter>
          {stage === "preview" ? (
            <>
              <Button variant="outline" onClick={() => setStage("crop")} disabled={confirming}>
                Back to crop
              </Button>
              <Button onClick={handleConfirm} disabled={confirming}>
                {confirming ? "Uploading…" : "Use this photo"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={onCancel}>
                Cancel
              </Button>
              <Button onClick={handleProcess} disabled={stage === "processing" || !croppedAreaPixels}>
                {stage === "processing" ? "Processing…" : "Next"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
