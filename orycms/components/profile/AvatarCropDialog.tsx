"use client";

// Lets a user pan/zoom a square crop over their picked photo before it uploads — no crop library
// dependency; it's a fixed-size canvas, a CSS-transformed <img> for the live preview, and pointer
// events for drag, which covers everything this needs (square-only, one image at a time).
// Server-side (orycms/lib/imagekit.ts) still applies `fo-face` face-detection cropping on top of
// whatever square the user picks, so a slightly off-center crop here isn't a hard failure mode.

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

const FRAME_SIZE = 280; // on-screen crop circle, px
const OUTPUT_SIZE = 512; // exported image, px — matches imagekit.ts's upload transform target

interface AvatarCropDialogProps {
  open: boolean;
  file: File | null;
  onCancel: () => void;
  onCropped: (blob: Blob) => void;
}

export function AvatarCropDialog({ open, file, onCancel, onCropped }: AvatarCropDialogProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 }); // image center offset from frame center, px
  const [exporting, setExporting] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; startOffset: { x: number; y: number } } | null>(null);

  useEffect(() => {
    if (!file) {
      setImageUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Minimum zoom that still fully covers the circular frame (the shorter side fills FRAME_SIZE).
  const minZoomFor = (w: number, h: number) => FRAME_SIZE / Math.min(w, h);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    setNaturalSize({ width: naturalWidth, height: naturalHeight });
    setZoom(minZoomFor(naturalWidth, naturalHeight));
    setOffset({ x: 0, y: 0 });
  };

  const clampOffset = useCallback(
    (next: { x: number; y: number }, z: number) => {
      const displayedW = naturalSize.width * z;
      const displayedH = naturalSize.height * z;
      const maxX = Math.max(0, (displayedW - FRAME_SIZE) / 2);
      const maxY = Math.max(0, (displayedH - FRAME_SIZE) / 2);
      return { x: Math.min(maxX, Math.max(-maxX, next.x)), y: Math.min(maxY, Math.max(-maxY, next.y)) };
    },
    [naturalSize],
  );

  const handlePointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, startOffset: offset };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(clampOffset({ x: dragRef.current.startOffset.x + dx, y: dragRef.current.startOffset.y + dy }, zoom));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleZoomChange = ([z]: number[]) => {
    setZoom(z);
    setOffset((prev) => clampOffset(prev, z));
  };

  const handleReset = () => {
    const z = minZoomFor(naturalSize.width, naturalSize.height);
    setZoom(z);
    setOffset({ x: 0, y: 0 });
  };

  const handleSave = () => {
    if (!imageUrl || naturalSize.width === 0) return;
    setExporting(true);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setExporting(false);
        return;
      }
      // Map the on-screen frame (FRAME_SIZE, with `zoom`/`offset`) to the OUTPUT_SIZE canvas.
      const scale = OUTPUT_SIZE / FRAME_SIZE;
      const drawW = naturalSize.width * zoom * scale;
      const drawH = naturalSize.height * zoom * scale;
      const drawX = OUTPUT_SIZE / 2 - drawW / 2 + offset.x * scale;
      const drawY = OUTPUT_SIZE / 2 - drawH / 2 + offset.y * scale;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      canvas.toBlob(
        (blob) => {
          setExporting(false);
          if (blob) onCropped(blob);
        },
        "image/jpeg",
        0.92,
      );
    };
    img.src = imageUrl;
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Crop your photo</DialogTitle>
        </DialogHeader>

        <div
          className="relative mx-auto select-none overflow-hidden rounded-full border border-border bg-surface-muted"
          style={{ width: FRAME_SIZE, height: FRAME_SIZE, cursor: dragRef.current ? "grabbing" : "grab", touchAction: "none" }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          {imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- live crop preview, not a rendered page image
            <img
              src={imageUrl}
              alt=""
              draggable={false}
              onLoad={handleImageLoad}
              className="pointer-events-none absolute left-1/2 top-1/2"
              style={{
                width: naturalSize.width * zoom,
                height: naturalSize.height * zoom,
                transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px)`,
              }}
            />
          )}
        </div>

        <div className="flex items-center gap-3 px-1">
          <ZoomIn className="h-4 w-4 shrink-0 text-muted-foreground" />
          <Slider
            value={[zoom]}
            min={naturalSize.width ? minZoomFor(naturalSize.width, naturalSize.height) : 1}
            max={naturalSize.width ? minZoomFor(naturalSize.width, naturalSize.height) * 4 : 4}
            step={0.01}
            onValueChange={handleZoomChange}
          />
          <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={handleReset} title="Reset">
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
        <p className="px-1 text-[11.5px] text-muted-foreground">Drag to reposition, use the slider to zoom.</p>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={exporting}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSave} disabled={exporting || !imageUrl}>
            {exporting ? "Saving…" : "Save photo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
