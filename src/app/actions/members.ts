"use server";

import { randomUUID } from "crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { logActivity } from "@/lib/notify";

const MAX_STUDENTS = 3;

export async function inviteMemberAction(formData: FormData) {
  const { user, group, isProfessor } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase()
    .slice(0, 254);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect("/members?error=invalidEmail");
  }

  const existingUser = await db.user.findUnique({ where: { email } });

  if (existingUser) {
    const membership = await db.groupMember.findUnique({
      where: { groupId_userId: { groupId: group.id, userId: existingUser.id } },
    });
    if (membership) redirect("/members?error=alreadyMember");
    if (existingUser.role === "PROFESSOR") {
      redirect("/members?error=cannotInviteProfessor");
    }
    if (group.members.length >= MAX_STUDENTS) redirect("/members?error=groupFull");

    const member = await db.groupMember.create({
      data: { groupId: group.id, userId: existingUser.id, role: "MEMBER" },
    });
    await logActivity({
      groupId: group.id,
      actorId: user.id,
      action: "MEMBER_ADDED",
      entityType: "GroupMember",
      entityId: member.id,
    });

    revalidatePath("/members");
    redirect("/members?ok=memberAdded");
  }

  if (group.members.length >= MAX_STUDENTS) redirect("/members?error=groupFull");

  const pending = await db.invite.findFirst({
    where: { groupId: group.id, email, acceptedAt: null, expiresAt: { gt: new Date() } },
  });
  if (pending) redirect(`/members?invite=${pending.token}`);

  const token = randomUUID();
  const invite = await db.invite.create({
    data: {
      groupId: group.id,
      email,
      token,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "INVITE_CREATED",
    entityType: "Invite",
    entityId: invite.id,
  });

  revalidatePath("/members");
  redirect(`/members?invite=${invite.token}`);
}

export async function revokeInviteAction(formData: FormData) {
  const { user, group, isProfessor } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const inviteId = String(formData.get("inviteId") ?? "").slice(0, 64);
  const invite = await db.invite.findFirst({
    where: { id: inviteId, groupId: group.id, acceptedAt: null },
  });
  if (!invite) redirect("/members?error=notFound");

  await db.invite.delete({ where: { id: invite.id } });
  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "INVITE_REVOKED",
    entityType: "Invite",
    entityId: invite.id,
  });

  revalidatePath("/members");
  redirect("/members?ok=inviteRevoked");
}

export async function resetMemberPasswordAction(formData: FormData) {
  const { user, group, isProfessor } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const membershipId = String(formData.get("membershipId") ?? "").slice(0, 64);
  const password = String(formData.get("password") ?? "");

  if (password.length < 8) redirect("/members?error=passwordTooShort");
  if (Buffer.byteLength(password, "utf8") > 72) redirect("/members?error=passwordTooLong");

  const membership = await db.groupMember.findFirst({
    where: { id: membershipId, groupId: group.id },
    select: { userId: true },
  });
  if (!membership || membership.userId === group.professorId) {
    redirect("/members?error=notFound");
  }

  await db.user.update({
    where: { id: membership.userId },
    data: {
      passwordHash: await hashPassword(password),
      failedLoginCount: 0,
      lockedUntil: null,
    },
  });

  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "PASSWORD_RESET",
    entityType: "User",
    entityId: membership.userId,
  });

  revalidatePath("/members");
  redirect("/members?ok=passwordReset");
}

export async function removeMemberAction(formData: FormData) {
  const { user, group, isProfessor } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const membershipId = String(formData.get("membershipId") ?? "").slice(0, 64);
  const membership = await db.groupMember.findFirst({
    where: { id: membershipId, groupId: group.id },
  });
  if (!membership) redirect("/members?error=notFound");

  await db.groupMember.delete({ where: { id: membership.id } });
  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "MEMBER_REMOVED",
    entityType: "GroupMember",
    entityId: membership.id,
  });

  revalidatePath("/members");
  redirect("/members?ok=memberRemoved");
}
