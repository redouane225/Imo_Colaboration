import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

/**
 * Emergency password reset.
 *
 * Usage (PowerShell):
 *   $env:RESET_EMAIL="student@example.com"; $env:RESET_PASSWORD="a-strong-new-password"; npm run reset:password
 *
 * Usage (bash):
 *   RESET_EMAIL="student@example.com" RESET_PASSWORD="a-strong-new-password" npm run reset:password
 *
 * This never deletes data and also clears any login lockout.
 */

const db = new PrismaClient();

async function main() {
  const email = process.env.RESET_EMAIL?.trim().toLowerCase();
  const password = process.env.RESET_PASSWORD;

  if (!email || !password) {
    throw new Error("RESET_EMAIL and RESET_PASSWORD must be set.");
  }
  if (password.length < 8) {
    throw new Error("RESET_PASSWORD must contain at least 8 characters.");
  }
  if (Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("RESET_PASSWORD must not exceed 72 bytes.");
  }

  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    throw new Error(`No account found for ${email}.`);
  }

  await db.user.update({
    where: { email },
    data: {
      passwordHash: await bcrypt.hash(password, 12),
      failedLoginCount: 0,
      lockedUntil: null,
    },
  });

  console.log(`Password updated for ${email}.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
