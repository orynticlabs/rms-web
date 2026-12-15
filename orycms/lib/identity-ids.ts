import { randomInt } from "node:crypto";

// Restaurant ID (business_profile.restaurant_id, 8 chars) and User ID (users.user_id, 5 digits) —
// short, human-facing identifiers shown in the account profile (Profile page "Role and access"
// card), distinct from the internal uuid primary keys.

// Excludes 0/O and 1/I: these are read aloud and typed by restaurant staff (e.g. over a support
// call), and that pair is the most commonly mis-keyed in ambiguous alphanumeric codes.
const ALPHANUMERIC_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
// User ID is numeric-only by design (not alphanumeric) — leading zeros are kept, since this is a
// displayed string identifier, not a numeric value.
const DIGIT_CHARSET = "0123456789";

export const RESTAURANT_ID_LENGTH = 8;
export const USER_ID_LENGTH = 5;

function generateFromCharset(charset: string, length: number): string {
  let id = "";
  for (let i = 0; i < length; i++) id += charset[randomInt(charset.length)];
  return id;
}

export function generateAlphanumericId(length: number): string {
  return generateFromCharset(ALPHANUMERIC_CHARSET, length);
}

export function generateNumericId(length: number): string {
  return generateFromCharset(DIGIT_CHARSET, length);
}
