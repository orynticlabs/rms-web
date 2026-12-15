import { createHash, randomInt } from "node:crypto";
import { getTenantPool } from "./tenant-db";

// OTP-based password reset — restaurant_cafe_management_os.password_reset_otps (see
// scripts/migrations/012_password_reset_otp.sql). The OTP itself is never stored, only its
// sha256, same pattern as session tokens (session.ts).

const OTP_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;

const hash = (otp: string) => createHash("sha256").update(otp).digest("hex");

/** A random 6-digit code, zero-padded (e.g. "042013"). */
export function generateOtp(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

/** Creates a fresh OTP for this user and returns the plaintext code to email. */
export async function createPasswordResetOtp(userId: string): Promise<string> {
  const otp = generateOtp();
  await getTenantPool().query(
    `INSERT INTO restaurant_cafe_management_os.password_reset_otps (user_id, otp_hash, expires_at)
     VALUES ($1, $2, NOW() + INTERVAL '${OTP_TTL_MINUTES} minutes')`,
    [userId, hash(otp)],
  );
  return otp;
}

type VerifyResult = { ok: true; otpId: string } | { ok: false; reason: string };

/** Checks the most recent unconsumed OTP for this user. Does NOT consume it — call `consumePasswordResetOtp` after the password is actually changed. */
export async function verifyPasswordResetOtp(userId: string, otp: string): Promise<VerifyResult> {
  const pool = getTenantPool();
  const res = await pool.query(
    `SELECT id, otp_hash, attempts, expires_at
       FROM restaurant_cafe_management_os.password_reset_otps
      WHERE user_id = $1 AND consumed_at IS NULL
      ORDER BY created_at DESC
      LIMIT 1`,
    [userId],
  );
  const row = res.rows[0];
  if (!row) return { ok: false, reason: "No active code. Request a new one." };
  if (new Date(row.expires_at) < new Date()) return { ok: false, reason: "That code expired. Request a new one." };
  if (row.attempts >= MAX_ATTEMPTS) return { ok: false, reason: "Too many attempts. Request a new one." };

  if (row.otp_hash !== hash(otp)) {
    await pool.query(
      `UPDATE restaurant_cafe_management_os.password_reset_otps SET attempts = attempts + 1 WHERE id = $1`,
      [row.id],
    );
    return { ok: false, reason: "Incorrect code." };
  }
  return { ok: true, otpId: row.id };
}

export async function consumePasswordResetOtp(otpId: string): Promise<void> {
  await getTenantPool().query(
    `UPDATE restaurant_cafe_management_os.password_reset_otps SET consumed_at = NOW() WHERE id = $1`,
    [otpId],
  );
}
