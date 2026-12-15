import bcrypt from "bcryptjs";
import { getTenantPool } from "./tenant-db";
import { generateNumericId, USER_ID_LENGTH } from "./identity-ids";
import { isStaffRole, type StaffRole } from "./roles";

// Staff accounts for one restaurant — see scripts/migrations/015_staff_roles.sql for the
// tenant_id design this all rests on. Every function here takes the OWNER's tenantId (i.e.
// SessionUser.tenantId of whoever is calling), never a staff member's own `id`, and every row
// this reads/writes is scoped to `tenant_id = $ownerTenantId OR id = $ownerTenantId` — a
// restaurant's staff list is itself and everyone whose tenant_id points at it.
//
// Deliberately NOT behind withTenant()/RLS: `users` has no RLS (see migration 009's header — it
// IS the identity layer, a login has to find its row before any tenant_id is known), so these
// queries filter tenant membership explicitly instead, same pattern as session.ts.

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  userId: string;
  role: StaffRole;
  isOwner: boolean;
  isActive: boolean;
  /** Same uploaded photo as the Profile page (orycms/lib/imagekit.ts) — null until that staff
   * member uploads one, same as any other account. */
  avatarUrl: string | null;
  createdAt: string;
}

const SELECT_MEMBER = `
  SELECT id, name, email, user_id AS "userId", role, (tenant_id IS NULL) AS "isOwner", is_active AS "isActive",
         avatar_url AS "avatarUrl", created_at AS "createdAt"
    FROM restaurant_cafe_management_os.users
`;

export async function listStaff(ownerTenantId: string): Promise<StaffMember[]> {
  const res = await getTenantPool().query(
    `${SELECT_MEMBER} WHERE id = $1 OR tenant_id = $1 ORDER BY (tenant_id IS NULL) DESC, created_at ASC`,
    [ownerTenantId],
  );
  return res.rows;
}

export interface CreateStaffInput {
  name: string;
  email: string;
  password: string;
  role: StaffRole;
}

async function generateUniqueUserId(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = generateNumericId(USER_ID_LENGTH);
    const existing = await getTenantPool().query(`SELECT 1 FROM restaurant_cafe_management_os.users WHERE user_id = $1`, [candidate]);
    if (existing.rowCount === 0) return candidate;
  }
  throw new Error("Could not generate a unique user_id after 10 attempts.");
}

export async function createStaffMember(ownerTenantId: string, input: CreateStaffInput): Promise<StaffMember> {
  if (input.role === "owner") throw new Error("Cannot create a second Owner account this way.");
  if (!isStaffRole(input.role)) throw new Error("Invalid role.");

  const passwordHash = await bcrypt.hash(input.password, 10);
  const userId = await generateUniqueUserId();

  const res = await getTenantPool().query(
    `INSERT INTO restaurant_cafe_management_os.users (name, email, password_hash, user_id, tenant_id, role)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, name, email, user_id AS "userId", role, (tenant_id IS NULL) AS "isOwner", is_active AS "isActive", avatar_url AS "avatarUrl", created_at AS "createdAt"`,
    [input.name.trim(), input.email.trim().toLowerCase(), passwordHash, userId, ownerTenantId, input.role],
  );
  return res.rows[0];
}

/** `staffId` must already belong to this tenant (checked here) — an owner/administrator can only
 * edit/remove their own staff, never reach across to another restaurant's account by guessing an
 * id. Excludes the owner's own row (tenant_id IS NULL there, so it never matches) — these
 * functions are for managing STAFF, not the owner account itself. */
async function assertBelongsToTenant(ownerTenantId: string, staffId: string): Promise<void> {
  const res = await getTenantPool().query(
    `SELECT 1 FROM restaurant_cafe_management_os.users WHERE id = $1 AND tenant_id = $2`,
    [staffId, ownerTenantId],
  );
  if (res.rowCount === 0) throw new Error("Staff member not found.");
}

export interface UpdateStaffInput {
  name?: string;
  role?: StaffRole;
  isActive?: boolean;
}

/** Single entry point for everything the Staff & Roles side panel can edit. Each field is
 * optional so the panel can save just the one thing that changed. */
export async function updateStaffMember(ownerTenantId: string, staffId: string, input: UpdateStaffInput): Promise<StaffMember> {
  if (input.role !== undefined) {
    if (input.role === "owner") throw new Error("Cannot change a staff member's role to Owner.");
    if (!isStaffRole(input.role)) throw new Error("Invalid role.");
  }
  await assertBelongsToTenant(ownerTenantId, staffId);

  const sets: string[] = [];
  const values: unknown[] = [staffId];
  if (input.name !== undefined) {
    sets.push(`name = $${values.length + 1}`);
    values.push(input.name.trim());
  }
  if (input.role !== undefined) {
    sets.push(`role = $${values.length + 1}`);
    values.push(input.role);
  }
  if (input.isActive !== undefined) {
    sets.push(`is_active = $${values.length + 1}`);
    values.push(input.isActive);
  }
  if (sets.length === 0) throw new Error("Nothing to update.");

  const res = await getTenantPool().query(
    `UPDATE restaurant_cafe_management_os.users SET ${sets.join(", ")}, updated_at = now() WHERE id = $1
     RETURNING id, name, email, user_id AS "userId", role, (tenant_id IS NULL) AS "isOwner", is_active AS "isActive", avatar_url AS "avatarUrl", created_at AS "createdAt"`,
    values,
  );

  // Deactivating ends their current session immediately — see session.ts's own is_active check
  // for the matching belt-and-suspenders read-side guard (this covers the common case directly;
  // that one covers a session already cached/in-flight at the exact moment of the update).
  if (input.isActive === false) {
    await getTenantPool().query(
      `UPDATE restaurant_cafe_management_os.sessions SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL`,
      [staffId],
    );
  }

  return res.rows[0];
}

export async function removeStaffMember(ownerTenantId: string, staffId: string): Promise<void> {
  await assertBelongsToTenant(ownerTenantId, staffId);
  // Cascades to that user's own sessions/password_reset_otps (ON DELETE CASCADE) — see
  // scripts/migrations/009_local_identity.sql / 012_password_reset_otp.sql. Never touches any
  // data *created by* that staff member elsewhere (orders, menu edits, etc.) — those are tenant-
  // scoped to the owner's tenantId, not the staff member's own id, so removing the account
  // doesn't orphan anything.
  await getTenantPool().query(`DELETE FROM restaurant_cafe_management_os.users WHERE id = $1`, [staffId]);
}
