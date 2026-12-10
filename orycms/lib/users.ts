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
}

export async function findUserByEmail(email: string): Promise<LocalUser | null> {
  const res = await getTenantPool().query(
    `SELECT id, name, email, password_hash AS "passwordHash"
       FROM restaurant_cafe_management_os.users
      WHERE LOWER(email) = LOWER($1)
      LIMIT 1`,
    [email.trim()],
  );
  return res.rows[0] ?? null;
}

export async function updateUserPassword(email: string, passwordHash: string): Promise<void> {
  await getTenantPool().query(
    `UPDATE restaurant_cafe_management_os.users SET password_hash = $1, updated_at = NOW() WHERE LOWER(email) = LOWER($2)`,
    [passwordHash, email.trim()],
  );
}
