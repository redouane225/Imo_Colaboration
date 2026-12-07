"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { hashPassword, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { isLocale } from "@/lib/i18n";
import { createSession, destroySession, getSessionUser } from "@/lib/session";

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) redirect("/login?error=missing");

  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    redirect("/login?error=invalid");
  }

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

export async function acceptInviteAction(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const fullName = String(formData.get("fullName") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const invite = await db.invite.findUnique({ where: { token }, include: { group: true } });

  if (!invite || invite.acceptedAt || invite.expiresAt < new Date()) {
    redirect(`/invite/${token}?error=invalid`);
  }
  if (fullName.length < 2) redirect(`/invite/${token}?error=name`);
  if (password.length < 6) redirect(`/invite/${token}?error=password`);

  const existing = await db.user.findUnique({ where: { email: invite.email } });
  if (existing) redirect(`/invite/${token}?error=exists`);

  const user = await db.user.create({
    data: {
      email: invite.email,
      fullName,
      passwordHash: await hashPassword(password),
      role: "STUDENT",
      locale: invite.group.defaultLocale,
      timezone: invite.group.timezone,
    },
  });

  await db.groupMember.create({
    data: { groupId: invite.groupId, userId: user.id, role: "MEMBER" },
  });

  await db.invite.update({ where: { id: invite.id }, data: { acceptedAt: new Date() } });

  await createSession(user.id);
  redirect("/dashboard");
}
