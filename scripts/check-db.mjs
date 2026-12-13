import { readFileSync } from "node:fs";

import { PrismaClient } from "@prisma/client";

/**
 * Read-only connectivity check for both database URLs.
 *
 * Verifies that the pooled runtime URL (DATABASE_URL) and the direct
 * schema URL (DIRECT_URL) can reach PostgreSQL. Prints no connection
 * details, so it is safe to run before deploying.
 */

function readEnvFile(path) {
  const out = {};
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const match = /^([A-Za-z_]+)=(.*)$/.exec(line.trim());
    if (!match) continue;
    out[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

async function canConnect(label, url) {
  if (!url) {
    console.log(`MISSING ${label}`);
    return false;
  }
  const db = new PrismaClient({ datasources: { db: { url } } });
  try {
    await db.$queryRaw`SELECT 1`;
    console.log(`OK ${label}`);
    return true;
  } catch (error) {
    const code = error?.code ?? "UNKNOWN";
    console.log(`FAIL ${label} (${code})`);
    return false;
  } finally {
    await db.$disconnect();
  }
}

const env = readEnvFile(".env");
const runtimeOk = await canConnect("DATABASE_URL", env.DATABASE_URL);
const directOk = await canConnect("DIRECT_URL", env.DIRECT_URL);

if (!runtimeOk || !directOk) process.exitCode = 1;
