import bcrypt from "bcryptjs";

const BCRYPT_COST = 12;

/** A real bcrypt hash used to keep login timing constant for unknown emails. */
export const DUMMY_PASSWORD_HASH =
  "$2a$12$MSdX2IL5c8wNdGsUsLNxle157MWymjdZrcHwkM7At1gvoV2r5YVN.";

export async function hashPassword(password: string) {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}
