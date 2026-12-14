import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

/**
 * Safe production bootstrap.
 *
 * Unlike prisma/seed.ts, this script never deletes data. It creates (or
 * updates) the professor account and the single project group, then exits.
 *
 * Required environment variables:
 *   PROFESSOR_EMAIL
 *   PROFESSOR_PASSWORD
 * Optional:
 *   PROFESSOR_NAME  (default: "Professor")
 *   GROUP_NAME      (default: "IMO dz")
 */

const db = new PrismaClient();

async function main() {
  const email = process.env.PROFESSOR_EMAIL?.trim().toLowerCase();
  const password = process.env.PROFESSOR_PASSWORD;
  const fullName = process.env.PROFESSOR_NAME?.trim() || "Professor";
  const groupName = process.env.GROUP_NAME?.trim() || "IMO dz";
  const timezone = "Africa/Algiers";

  if (!email || !password) {
    throw new Error("PROFESSOR_EMAIL and PROFESSOR_PASSWORD must be set.");
  }
  if (password.length < 8) {
    throw new Error("PROFESSOR_PASSWORD must contain at least 8 characters.");
  }
  if (Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("PROFESSOR_PASSWORD must not exceed 72 bytes.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const professor = await db.user.upsert({
    where: { email },
    update: {
      passwordHash,
      fullName,
      role: "PROFESSOR",
      failedLoginCount: 0,
      lockedUntil: null,
    },
    create: {
      email,
      passwordHash,
      fullName,
      role: "PROFESSOR",
      locale: "fr",
      timezone,
    },
  });

  let group = await db.group.findFirst({ where: { professorId: professor.id } });
  if (group) {
    group = await db.group.update({
      where: { id: group.id },
      data: { name: groupName, timezone, defaultLocale: "fr" },
    });
  } else {
    group = await db.group.create({
      data: {
        name: groupName,
        professorId: professor.id,
        timezone,
        defaultLocale: "fr",
      },
    });
  }

  // Give a brand-new group a sensible starting taxonomy so students can
  // create tasks immediately after the professor's first sign-in.
  const groupId = group.id;
  const categoryCount = await db.category.count({ where: { groupId } });
  if (categoryCount === 0) {
    const defaults = [
      { name: "DB", color: "#9e412c" },
      { name: "Frontend", color: "#5d766f" },
      { name: "Backend", color: "#6c2c1c" },
      { name: "Documentation", color: "#c9822c" },
      { name: "Design", color: "#bb4f38" },
    ];
    await db.category.createMany({
      data: defaults.map((category, index) => ({
        groupId,
        name: category.name,
        color: category.color,
        orderIndex: index,
      })),
    });
    console.log(`Starter categories created: ${defaults.map((category) => category.name).join(", ")}`);
  }

  console.log("Bootstrap complete.");
  console.log(`Professor: ${professor.email}`);
  console.log(`Group:     ${group.name} (${group.id})`);
  console.log("Next: sign in, open Members, and invite the three students.");
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
