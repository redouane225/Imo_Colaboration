"use server";

import { randomUUID } from "crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { logActivity } from "@/lib/notify";

export async function inviteMemberAction(formData: FormData) {
  const { user, group, isProfessor } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect("/members?error=invalidEmail");
  }

  const existingUser = await db.user.findUnique({ where: { email } });
  if (existingUser) {
    const membership = await db.groupMember.findUnique({
      where: { groupId_userId: { groupId: group.id, userId: existingUser.id } },
    });
    if (membership) redirect("/members?error=alreadyMember");
  }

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

export async function removeMemberAction(formData: FormData) {
  const { user, group, isProfessor } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const membershipId = String(formData.get("membershipId") ?? "");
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

export async function changeRoleAction(formData: FormData) {
  const { user, group, isProfessor } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const membershipId = String(formData.get("membershipId") ?? "");
  const role = String(formData.get("role") ?? "MEMBER");
  if (!["LEADER", "MEMBER"].includes(role)) redirect("/members?error=invalidInput");

  const membership = await db.groupMember.findFirst({
    where: { id: membershipId, groupId: group.id },
  });
  if (!membership) redirect("/members?error=notFound");

  await db.groupMember.update({ where: { id: membership.id }, data: { role } });
  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "ROLE_CHANGED",
    entityType: "GroupMember",
    entityId: membership.id,
    metadata: role,
  });

  revalidatePath("/members");
  redirect("/members?ok=roleUpdated");
}
