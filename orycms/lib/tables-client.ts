import type { DiningTable } from "./tables";

/** GET /api/tables response — shared by the Floor Plan and QR Ordering pages. */
export interface TablesResponse {
  tables: DiningTable[];
  limit: number | null;
  floorPlan: "basic" | "full";
  qrTableOrdering: boolean;
  menuPath: string;
}

export const TABLE_STATUS_STYLE: Record<DiningTable["status"], { label: string; tile: string; dot: string }> = {
  free: { label: "Free", tile: "border-border bg-surface", dot: "bg-success" },
  occupied: { label: "Occupied", tile: "border-warning/40 bg-warning/10", dot: "bg-warning" },
  reserved: { label: "Reserved", tile: "border-info/40 bg-info/10", dot: "bg-info" },
  cleaning: { label: "Cleaning", tile: "border-dashed border-border bg-surface-muted", dot: "bg-muted-foreground" },
};
