import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "./session";

// Shared bits for the admin API routes: the same { success, data | error } envelope every
// existing route returns, and a session gate. Plan-based feature gating was removed along with
// the shared Neon/catalog identity layer this app used to depend on — every module is available
// to any signed-in user now.

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const PHONE_RE = /^\+?[0-9\s-]{7,15}$/;

export const ok = <T>(data?: T) => NextResponse.json({ success: true, ...(data === undefined ? {} : { data }) });
export const fail = (status: number, code: string, message: string) => NextResponse.json({ success: false, error: { code, message } }, { status });

type Gate = { user: SessionUser; error?: never } | { error: NextResponse; user?: never };

/** Session gate used by every admin API route. */
export async function requireUser(): Promise<Gate> {
  const user = await getSessionUser();
  if (!user) return { error: fail(401, "UNAUTHORIZED", "Please sign in.") };
  return { user };
}
