import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getTenantPool } from "./tenant-db";
import type { StaffRole } from "./roles";

// Standalone local sessions — rows live in restaurant_cafe_management_os.users/.sessions on the
// local Postgres server (see scripts/migrations/009_local_identity.sql), not the shared Neon DB
// this app used to borrow from ../catalog. The httpOnly cookie holds a random token; the
// database stores only its sha256. Every request re-checks the session (not revoked, not
// expired), so logout/password changes/revocation take effect immediately.

export interface SessionUser {
  /** THIS login's own row id — use for "who did this" (profile edits, avatar, own sessions),
   * never for scoping a tenant-wide query. See `tenantId` below. */
  id: string;
  /** The restaurant this login belongs to, for every tenant-scoped query (withTenant(), etc.).
   * Equal to `id` for an owner account (tenant_id IS NULL in the DB — "I scope by myself"); for
   * a staff account, this is the owner's id instead, so a Waiter/Chef/etc. sees and writes the
   * SAME restaurant's data as its owner — see scripts/migrations/015_staff_roles.sql. */
  tenantId: string;
  role: StaffRole;
  /** 5-char alphanumeric, shown in the account profile — see orycms/lib/identity-ids.ts. */
  userId: string;
  name: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  bio: string | null;
  avatarUrl: string | null;
  country: string;
}

export const SESSION_COOKIE = "restro_session";
export const SESSION_MAX_AGE_S = 60 * 60 * 24 * 30; // 30 days

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Starts a session for this local user and returns the cookie value. */
export async function createSession(userId: string, userAgent?: string | null): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await getTenantPool().query(
    `INSERT INTO restaurant_cafe_management_os.sessions (token_hash, user_id, expires_at, user_agent)
     VALUES ($1, $2, NOW() + make_interval(secs => $3), $4)`,
    [hash(token), userId, SESSION_MAX_AGE_S, userAgent ? userAgent.slice(0, 255) : null],
  );
  return token;
}

/** Cookie settings for the session token. */
export function sessionCookie(token: string) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_S,
    sameSite: "lax" as const,
  };
}

/** The signed-in user (fresh from the database), or null if the session is missing, revoked, or expired. */
export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token || token.length > 128 || !/^[A-Za-z0-9_-]+$/.test(token)) return null;

    const res = await getTenantPool().query(
      `SELECT u.id, u.tenant_id, u.role, u.user_id, u.name, u.email, u.phone, u.job_title, u.bio, u.avatar_url, u.country,
              u.is_active, s.id AS session_id, s.last_seen_at
         FROM restaurant_cafe_management_os.sessions s
         JOIN restaurant_cafe_management_os.users u ON u.id = s.user_id
        WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > NOW()`,
      [hash(token)],
    );
    const row = res.rows[0];
    // A deactivated account's existing session stops working immediately, not just future
    // logins — same effect as revokeAllSessionsForUser, so deactivate doesn't leave someone
    // signed in for up to 30 more days after being suspended.
    if (!row || !row.is_active) return null;

    if (Date.now() - new Date(row.last_seen_at).getTime() > 10 * 60 * 1000) {
      void getTenantPool()
        .query(`UPDATE restaurant_cafe_management_os.sessions SET last_seen_at = NOW() WHERE id = $1`, [row.session_id])
        .catch(() => {});
    }
    return {
      id: row.id,
      tenantId: row.tenant_id ?? row.id,
      role: row.role as StaffRole,
      userId: row.user_id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      jobTitle: row.job_title,
      bio: row.bio,
      avatarUrl: row.avatar_url,
      country: row.country,
    };
  } catch {
    return null;
  }
}

/** Ends the session for this cookie (logout). */
export async function revokeSession(token: string | undefined): Promise<void> {
  if (!token) return;
  await getTenantPool().query(
    `UPDATE restaurant_cafe_management_os.sessions SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL`,
    [hash(token)],
  );
}

/** Ends every active session for this user (e.g. after a password reset). */
export async function revokeAllSessionsForUser(userId: string): Promise<void> {
  await getTenantPool().query(
    `UPDATE restaurant_cafe_management_os.sessions SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL`,
    [userId],
  );
}
