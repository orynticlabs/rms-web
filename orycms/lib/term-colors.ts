// Shared ANSI helpers for terminal output (startup DB banner in instrumentation.ts, per-request
// timing logs in request-log.ts). Falls back to plain text when stdout isn't a TTY (e.g. when
// logs are piped to a file) so output never fills with escape codes there.

export const RESET = "\x1b[0m";
export const DIM = "\x1b[2m";
export const BOLD = "\x1b[1m";
export const GREEN = "\x1b[32m";
export const RED = "\x1b[31m";
export const YELLOW = "\x1b[33m";
export const CYAN = "\x1b[36m";

export const color = (code: string, s: string) => (process.stdout.isTTY ? `${code}${s}${RESET}` : s);
