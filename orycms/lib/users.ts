import { getTenantPool } from "./tenant-db";

// Local identity — restaurant_cafe_management_os.users on the local Postgres server (see
// scripts/migrations/009_local_identity.sql). Replaces the old catalog_users lookup against the
// shared Neon DB; accounts are created with scripts/create-admin-user.mjs, there being no public
// signup here (same as before — account creation used to happen on the catalog site instead).

export interface LocalUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  /** Deactivated by the Owner/Administrator from Staff & Roles (scripts/migrations/016_staff_active_flag.sql)
   * — checked at login so a suspended account can't sign in without deleting it. */
  isActive: boolean;
}

export async function findUserByEmail(email: string): Promise<LocalUser | null> {
  const res = await getTenantPool().query(
    `SELECT id, name, email, password_hash AS "passwordHash", is_active AS "isActive"
       FROM restaurant_cafe_management_os.users
      WHERE LOWER(email) = LOWER($1)
      LIMIT 1`,
    [email.trim()],
  );
  return res.rows[0] ?? null;
}

/** The Waiter Panel's login (app/waiter/login) uses this instead of email — the same 5-digit
 * numeric Employee ID already shown on every account's own Profile page (user_id, see
 * orycms/lib/identity-ids.ts), not a second identifier system. */
export async function findUserByEmployeeId(employeeId: string): Promise<LocalUser | null> {
  const res = await getTenantPool().query(
    `SELECT id, name, email, password_hash AS "passwordHash", is_active AS "isActive"
       FROM restaurant_cafe_management_os.users
      WHERE user_id = $1
      LIMIT 1`,
    [employeeId.trim()],
  );
  return res.rows[0] ?? null;
}

export async function updateUserPassword(email: string, passwordHash: string): Promise<void> {
  await getTenantPool().query(
    `UPDATE restaurant_cafe_management_os.users SET password_hash = $1, updated_at = NOW() WHERE LOWER(email) = LOWER($2)`,
    [passwordHash, email.trim()],
  );
}
