import { PrismaClient } from "@prisma/client";
import { SignJWT } from "jose";

process.env.DATABASE_URL = process.env.DATABASE_URL || "file:./dev.db";

const db = new PrismaClient();
const base = "http://localhost:3000";
const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET || "imo-dz-dev-secret-change-me-in-production-2026",
);

async function tokenFor(userId) {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(secret);
}

async function waitForServer() {
  for (let i = 0; i < 30; i += 1) {
    try {
      const response = await fetch(`${base}/login`);
      if (response.ok) return;
    } catch {
      // not ready yet
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error("Server did not start");
}

function check(name, response, body) {
  const bad = /Application error|Unhandled Runtime Error|Internal Server Error/i.test(body);
  console.log(`${response.status} ${bad ? "BAD" : "OK "} ${name}`);
  if (bad) {
    console.log(body.slice(0, 1200));
    process.exitCode = 1;
  }
  if (!response.ok) process.exitCode = 1;
}

await waitForServer();

const users = await db.user.findMany({ orderBy: { role: "asc" } });
const professor = users.find((user) => user.role === "PROFESSOR");
const student = users.find((user) => user.email === "sara@imo.dz");
const tasks = await db.task.findMany({ take: 1 });
const meetings = await db.meeting.findMany({ take: 1 });

const publicResponse = await fetch(`${base}/login`);
check("/login (public)", publicResponse, await publicResponse.text());

for (const [label, user] of [
  ["professor", professor],
  ["student", student],
]) {
  const token = await tokenFor(user.id);
  const cookie = `imo_session=${token}`;
  const routes = [
    "/dashboard",
    "/tasks",
    "/meetings",
    "/availability",
    "/notifications",
    "/settings",
    `/tasks/${tasks[0].id}`,
    `/meetings/${meetings[0].id}`,
  ];
  if (label === "professor") routes.push("/categories", "/members");

  for (const route of routes) {
    const response = await fetch(`${base}${route}`, { headers: { cookie } });
    check(`${label} ${route}`, response, await response.text());
  }
}

await db.$disconnect();
