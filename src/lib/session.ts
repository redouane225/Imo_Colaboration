import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { SignJWT, jwtVerify } from "jose";

import { db } from "./db";

const COOKIE_NAME = "imo_session";
const DEV_SECRET = "imo-dz-dev-secret-change-me";

const secretValue = process.env.AUTH_SECRET;

if (process.env.NODE_ENV === "production") {
  if (!secretValue || secretValue.length < 32 || secretValue === DEV_SECRET) {
    throw new Error(
      "AUTH_SECRET must be set to a random string of at least 32 characters in production.",
    );
  }
}

const secret = new TextEncoder().encode(secretValue || DEV_SECRET);

/** Fields that are safe to expose to server components (never passwordHash). */
export const safeUserSelect = {
  id: true,
  email: true,
  fullName: true,
  role: true,
  locale: true,
  timezone: true,
  createdAt: true,
} as const;

export async function createSession(userId: string) {
  const token = await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret);

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export const getSessionUser = cache(async () => {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret);
    const userId = payload.sub;
    if (!userId) return null;
    return await db.user.findUnique({
      where: { id: userId },
      select: safeUserSelect,
    });
  } catch {
    return null;
  }
});

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}
