import { BOLD, DIM, GREEN, RED, RESET, YELLOW, color } from "./term-colors";

/**
 * End-to-end timing for one request, broken into labeled steps (rate-limit check, DB lookup,
 * password verify, entitlement check, …). Used by the auth routes so a slow/failing login shows
 * exactly which phase cost the time, instead of Next's default single "200 in 1534ms" line.
 */
export class StepTimer {
  private readonly startedAt = performance.now();
  private last = this.startedAt;
  private readonly steps: [string, number][] = [];

  /** Records the time since the previous mark (or since construction) under `label`. */
  mark(label: string): void {
    const now = performance.now();
    this.steps.push([label, Math.round(now - this.last)]);
    this.last = now;
  }

  /** Prints one aligned, color-coded line and returns the total elapsed ms. */
  log(route: string, status: number): number {
    const total = Math.round(performance.now() - this.startedAt);
    const statusColor = status < 300 ? GREEN : status < 500 ? YELLOW : RED;
    const breakdown = this.steps.map(([label, ms]) => `${label} ${ms}ms`).join(` ${DIM}·${RESET} `);
    const arrow = color(DIM, "→");
    const statusLabel = color(statusColor, String(status));
    const suffix = breakdown ? `  ${DIM}[${breakdown}]${RESET}` : "";
    console.log(`${arrow} ${color(BOLD, route)} ${statusLabel} ${color(DIM, `${total}ms`)}${suffix}`);
    return total;
  }
}
