"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { DUMMY_PASSWORD_HASH, hashPassword, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { isLocale } from "@/lib/i18n";
import { createSession, destroySession, getSessionUser } from "@/lib/session";

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

function isUniqueConstraint(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}

function passwordTooLong(password: string) {
  return Buffer.byteLength(password, "utf8") > 72;
}

class ExistingAccountError extends Error {}

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase()
    .slice(0, 254);
  const password = String(formData.get("password") ?? "");

  if (!email || !password) redirect("/login?error=missing");

  let user = await db.user.findUnique({ where: { email } });

  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    redirect("/login?error=locked");
  }

  // Once a lockout has expired, give the account a clean slate.
  if (user?.lockedUntil) {
    await db.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null },
    });
    user = { ...user, failedLoginCount: 0, lockedUntil: null };
  }

  // Always run a bcrypt comparison so unknown emails take the same time.
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);

  if (!user || !valid) {
    if (user) {
      const failedLoginCount = user.failedLoginCount + 1;
      await db.user.update({
        where: { id: user.id },
        data: {
          failedLoginCount,
          lockedUntil:
            failedLoginCount >= MAX_LOGIN_ATTEMPTS
              ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000)
              : null,
        },
      });
    }
    redirect("/login?error=invalid");
  }

  if (user.failedLoginCount !== 0 || user.lockedUntil) {
    await db.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null },
    });
  }

  // A removed student keeps a valid cookie; block them with a clear message.
  const membership = await db.group.findFirst({
    where: {
      OR: [{ professorId: user.id }, { members: { some: { userId: user.id } } }],
    },
    select: { id: true },
  });
  if (!membership) redirect("/login?error=notmember");

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function setLocaleAction(formData: FormData) {
  const locale = String(formData.get("locale") ?? "");
  if (!isLocale(locale)) return;

  const store = await cookies();
  store.set("imo_locale", locale, {
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  const user = await getSessionUser();
  if (user) {
    await db.user.update({ where: { id: user.id }, data: { locale } });
  }

  revalidatePath("/", "layout");
}

export async function changePasswordAction(formData: FormData) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect("/login");

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!currentPassword || !newPassword || !confirmPassword) {
    redirect("/settings?error=missingFields");
  }
  if (newPassword.length < 8) redirect("/settings?error=passwordTooShort");
  if (passwordTooLong(newPassword)) redirect("/settings?error=passwordTooLong");
  if (newPassword !== confirmPassword) redirect("/settings?error=passwordMismatch");

  const user = await db.user.findUnique({ where: { id: sessionUser.id } });
  if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
    redirect("/settings?error=wrongPassword");
  }

  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(newPassword) },
  });

  revalidatePath("/settings");
  redirect("/settings?ok=passwordChanged");
}

export async function acceptInviteAction(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const fullName = String(formData.get("fullName") ?? "")
    .trim()
    .slice(0, 100);
  const password = String(formData.get("password") ?? "");

  const invite = await db.invite.findUnique({ where: { token }, include: { group: true } });

  if (!invite || invite.acceptedAt || invite.expiresAt < new Date()) {
    redirect(`/invite/${token}?error=invalid`);
  }
  if (fullName.length < 2) redirect(`/invite/${token}?error=name`);
  if (password.length < 8) redirect(`/invite/${token}?error=password`);
  if (passwordTooLong(password)) redirect(`/invite/${token}?error=passwordTooLong`);

  const passwordHash = await hashPassword(password);

  const outcome = await db
    .$transaction(async (tx) => {
      // Never consume an invite when the account already exists.
      const existing = await tx.user.findUnique({
        where: { email: invite.email },
        select: { id: true },
      });
      if (existing) throw new ExistingAccountError();

      // Claim the invite atomically so it can only be used once.
      const claimed = await tx.invite.updateMany({
        where: { id: invite.id, acceptedAt: null, expiresAt: { gt: new Date() } },
        data: { acceptedAt: new Date() },
      });
      if (claimed.count !== 1) return { kind: "taken" as const };

      const created = await tx.user.create({
        data: {
          email: invite.email,
          fullName,
          passwordHash,
          role: "STUDENT",
          locale: invite.group.defaultLocale,
          timezone: invite.group.timezone,
        },
      });

      await tx.groupMember.create({
        data: { groupId: invite.groupId, userId: created.id, role: "MEMBER" },
      });

      return { kind: "ok" as const, user: created };
    })
    .catch((error) => {
      if (error instanceof ExistingAccountError) return { kind: "exists" as const };
      if (isUniqueConstraint(error)) return { kind: "exists" as const };
      throw error;
    });

  if (outcome.kind === "taken") redirect(`/invite/${token}?error=invalid`);
  if (outcome.kind === "exists") redirect(`/invite/${token}?error=exists`);

  await createSession(outcome.user.id);
  redirect("/dashboard");
}
