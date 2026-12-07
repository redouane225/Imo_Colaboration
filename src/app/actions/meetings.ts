"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { parseGroupDateTime } from "@/lib/format";
import { logActivity, notify, notifyMany } from "@/lib/notify";

function str(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function isHttpUrl(value: string) {
  return /^https?:\/\//i.test(value);
}

async function proposeNewTime(
  meetingId: string,
  startsAt: Date,
  endsAt: Date,
  studentIds: string[],
) {
  const latest = await db.meetingProposal.findFirst({
    where: { meetingId },
    orderBy: { version: "desc" },
  });
  const version = (latest?.version ?? 0) + 1;

  await db.$transaction([
    db.meetingProposal.updateMany({
      where: { meetingId, isActive: true },
      data: { isActive: false },
    }),
    db.meetingProposal.create({
      data: {
        meetingId,
        version,
        startsAt,
        endsAt,
        isActive: true,
        responses: { create: studentIds.map((userId) => ({ userId })) },
      },
    }),
    db.meeting.update({
      where: { id: meetingId },
      data: { status: "AWAITING_RESPONSES", confirmedAt: null },
    }),
  ]);
}

export async function createMeetingAction(formData: FormData) {
  const { user, group, isProfessor, students, d } = await getContext();
  if (!isProfessor) redirect("/meetings?error=notAuthorized");
  if (students.length === 0) redirect("/meetings?new=1&error=noStudents");

  const title = str(formData, "title");
  const description = str(formData, "description");
  const link = str(formData, "link");
  const durationRaw = Number(str(formData, "durationMin") || "60");
  const startsRaw = str(formData, "startsAt");
  const endsRaw = str(formData, "endsAt");

  if (!title) redirect("/meetings?new=1&error=titleRequired");
  const startsAt = parseGroupDateTime(startsRaw);
  const endsAt = parseGroupDateTime(endsRaw);
  if (!startsAt || !endsAt || startsAt >= endsAt) {
    redirect("/meetings?new=1&error=invalidTime");
  }
  if (startsAt < new Date()) redirect("/meetings?new=1&error=pastDate");
  if (link && !isHttpUrl(link)) redirect("/meetings?new=1&error=invalidInput");

  const durationMin = Number.isFinite(durationRaw)
    ? Math.min(180, Math.max(15, Math.round(durationRaw)))
    : 60;

  const meeting = await db.meeting.create({
    data: {
      groupId: group.id,
      title,
      description: description || null,
      link: link || null,
      durationMin,
      status: "AWAITING_RESPONSES",
      createdById: user.id,
      proposals: {
        create: {
          version: 1,
          startsAt,
          endsAt,
          isActive: true,
          responses: { create: students.map((student) => ({ userId: student.userId })) },
        },
      },
    },
  });

  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "MEETING_CREATED",
    entityType: "Meeting",
    entityId: meeting.id,
  });

  await notifyMany(
    students.map((student) => ({
      userId: student.userId,
      groupId: group.id,
      type: "MEETING_PROPOSED",
      title: d.meetings.meetingCreated,
      body: title,
      link: `/meetings/${meeting.id}`,
    })),
  );

  revalidatePath("/meetings");
  revalidatePath("/dashboard");
  redirect(`/meetings/${meeting.id}?ok=meetingCreated`);
}

export async function respondMeetingAction(formData: FormData) {
  const { user, group, students, d } = await getContext();
  const meetingId = str(formData, "meetingId");
  const proposalId = str(formData, "proposalId");
  const response = str(formData, "response");
  const comment = str(formData, "comment");
  const suggestedStartRaw = str(formData, "suggestedStartsAt");
  const suggestedEndRaw = str(formData, "suggestedEndsAt");

  if (!students.some((student) => student.userId === user.id)) {
    redirect(`/meetings/${meetingId}?error=cannotRespond`);
  }
  if (!["AVAILABLE", "TENTATIVE", "UNAVAILABLE"].includes(response)) {
    redirect(`/meetings/${meetingId}?error=invalidInput`);
  }
  if (response === "UNAVAILABLE" && !comment) {
    redirect(`/meetings/${meetingId}?error=commentRequired`);
  }

  const meeting = await db.meeting.findFirst({
    where: { id: meetingId, groupId: group.id },
    include: { proposals: { where: { isActive: true } } },
  });
  if (!meeting) redirect("/meetings?error=notFound");
  const proposal = meeting.proposals[0];
  if (!proposal || proposal.id !== proposalId) {
    redirect(`/meetings/${meetingId}?error=notActiveProposal`);
  }

  let suggestedStartsAt: Date | null = null;
  let suggestedEndsAt: Date | null = null;
  if (suggestedStartRaw || suggestedEndRaw) {
    suggestedStartsAt = parseGroupDateTime(suggestedStartRaw);
    suggestedEndsAt = parseGroupDateTime(suggestedEndRaw);
    if (
      !suggestedStartsAt ||
      !suggestedEndsAt ||
      suggestedStartsAt >= suggestedEndsAt ||
      suggestedStartsAt < new Date()
    ) {
      redirect(`/meetings/${meetingId}?error=suggestionInvalid`);
    }
  }

  const existingResponse = await db.meetingResponse.findUnique({
    where: { proposalId_userId: { proposalId: proposal.id, userId: user.id } },
  });
  if (!existingResponse) redirect(`/meetings/${meetingId}?error=cannotRespond`);

  await db.meetingResponse.update({
    where: { id: existingResponse.id },
    data: {
      response,
      comment: comment || null,
      suggestedStartsAt,
      suggestedEndsAt,
      respondedAt: new Date(),
    },
  });

  const responses = await db.meetingResponse.findMany({ where: { proposalId: proposal.id } });
  const allAvailable =
    responses.length === students.length && responses.every((item) => item.response === "AVAILABLE");
  const blocked = responses.some(
    (item) => item.response === "UNAVAILABLE" || item.response === "TENTATIVE",
  );
  const status = allAvailable ? "READY_TO_CONFIRM" : blocked ? "NEEDS_RESCHEDULE" : "AWAITING_RESPONSES";

  await db.meeting.update({ where: { id: meeting.id }, data: { status } });

  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "MEETING_RESPONSE",
    entityType: "Meeting",
    entityId: meeting.id,
    metadata: response,
  });

  await notify({
    userId: group.professorId,
    groupId: group.id,
    type: "MEETING_RESPONSE",
    title: `${user.fullName} — ${response === "AVAILABLE" ? d.status.available : response === "TENTATIVE" ? d.status.tentative : d.status.unavailable}`,
    body: comment || undefined,
    link: `/meetings/${meeting.id}`,
  });

  revalidatePath(`/meetings/${meeting.id}`);
  revalidatePath("/meetings");
  revalidatePath("/dashboard");
  redirect(`/meetings/${meeting.id}?ok=responseSaved`);
}

export async function confirmMeetingAction(formData: FormData) {
  const { user, group, isProfessor, students, d } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const meetingId = str(formData, "meetingId");
  const meeting = await db.meeting.findFirst({
    where: { id: meetingId, groupId: group.id },
    include: { proposals: { where: { isActive: true }, include: { responses: true } } },
  });
  if (!meeting) redirect("/meetings?error=notFound");
  const proposal = meeting.proposals[0];
  if (!proposal) redirect(`/meetings/${meetingId}?error=noProposal`);
  if (meeting.status === "CONFIRMED") redirect(`/meetings/${meetingId}?error=alreadyConfirmed`);

  const allAvailable =
    proposal.responses.length === students.length &&
    proposal.responses.every((response) => response.response === "AVAILABLE");
  if (!allAvailable) redirect(`/meetings/${meetingId}?error=meetingNotReady`);
  if (!meeting.link || !isHttpUrl(meeting.link)) {
    redirect(`/meetings/${meetingId}?error=meetingLinkRequired`);
  }

  await db.meeting.update({
    where: { id: meeting.id },
    data: { status: "CONFIRMED", confirmedAt: new Date() },
  });

  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "MEETING_CONFIRMED",
    entityType: "Meeting",
    entityId: meeting.id,
  });

  await notifyMany(
    students.map((student) => ({
      userId: student.userId,
      groupId: group.id,
      type: "MEETING_CONFIRMED",
      title: d.meetings.meetingConfirmed,
      body: meeting.title,
      link: `/meetings/${meeting.id}`,
    })),
  );

  revalidatePath(`/meetings/${meeting.id}`);
  revalidatePath("/meetings");
  revalidatePath("/dashboard");
  redirect(`/meetings/${meeting.id}?ok=meetingConfirmed`);
}

export async function rescheduleMeetingAction(formData: FormData) {
  const { user, group, isProfessor, students, d } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const meetingId = str(formData, "meetingId");
  const startsAt = parseGroupDateTime(str(formData, "startsAt"));
  const endsAt = parseGroupDateTime(str(formData, "endsAt"));

  const meeting = await db.meeting.findFirst({ where: { id: meetingId, groupId: group.id } });
  if (!meeting) redirect("/meetings?error=notFound");
  if (!startsAt || !endsAt || startsAt >= endsAt) {
    redirect(`/meetings/${meetingId}?error=invalidTime`);
  }
  if (startsAt < new Date()) redirect(`/meetings/${meetingId}?error=pastDate`);

  await proposeNewTime(
    meeting.id,
    startsAt,
    endsAt,
    students.map((student) => student.userId),
  );

  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "MEETING_RESCHEDULED",
    entityType: "Meeting",
    entityId: meeting.id,
  });

  await notifyMany(
    students.map((student) => ({
      userId: student.userId,
      groupId: group.id,
      type: "MEETING_PROPOSED",
      title: d.meetings.meetingRescheduled,
      body: meeting.title,
      link: `/meetings/${meeting.id}`,
    })),
  );

  revalidatePath(`/meetings/${meeting.id}`);
  revalidatePath("/meetings");
  revalidatePath("/dashboard");
  redirect(`/meetings/${meeting.id}?ok=meetingRescheduled`);
}

export async function acceptSuggestionAction(formData: FormData) {
  const { user, group, isProfessor, students, d } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const meetingId = str(formData, "meetingId");
  const responseId = str(formData, "responseId");

  const response = await db.meetingResponse.findFirst({
    where: { id: responseId, proposal: { meeting: { id: meetingId, groupId: group.id } } },
    include: { proposal: true, user: true },
  });
  if (!response || !response.suggestedStartsAt || !response.suggestedEndsAt) {
    redirect(`/meetings/${meetingId}?error=suggestionInvalid`);
  }
  if (response.suggestedStartsAt < new Date()) {
    redirect(`/meetings/${meetingId}?error=pastDate`);
  }

  await proposeNewTime(
    meetingId,
    response.suggestedStartsAt,
    response.suggestedEndsAt,
    students.map((student) => student.userId),
  );

  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "MEETING_RESCHEDULED",
    entityType: "Meeting",
    entityId: meetingId,
  });

  await notifyMany(
    students.map((student) => ({
      userId: student.userId,
      groupId: group.id,
      type: "MEETING_PROPOSED",
      title: d.meetings.meetingRescheduled,
      body: response.user.fullName,
      link: `/meetings/${meetingId}`,
    })),
  );

  revalidatePath(`/meetings/${meetingId}`);
  revalidatePath("/meetings");
  revalidatePath("/dashboard");
  redirect(`/meetings/${meetingId}?ok=meetingRescheduled`);
}

export async function cancelMeetingAction(formData: FormData) {
  const { user, group, isProfessor, students, d } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const meetingId = str(formData, "meetingId");
  const reason = str(formData, "reason");
  if (!reason) redirect(`/meetings/${meetingId}?error=commentRequired`);

  const meeting = await db.meeting.findFirst({ where: { id: meetingId, groupId: group.id } });
  if (!meeting) redirect("/meetings?error=notFound");

  await db.$transaction([
    db.meeting.update({ where: { id: meeting.id }, data: { status: "CANCELLED" } }),
    db.comment.create({
      data: { groupId: group.id, authorId: user.id, meetingId: meeting.id, body: reason },
    }),
  ]);

  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "MEETING_CANCELLED",
    entityType: "Meeting",
    entityId: meeting.id,
  });

  await notifyMany(
    students.map((student) => ({
      userId: student.userId,
      groupId: group.id,
      type: "MEETING_CANCELLED",
      title: d.meetings.meetingCancelled,
      body: `${meeting.title} — ${reason}`,
      link: `/meetings/${meeting.id}`,
    })),
  );

  revalidatePath(`/meetings/${meeting.id}`);
  revalidatePath("/meetings");
  revalidatePath("/dashboard");
  redirect(`/meetings/${meeting.id}?ok=meetingCancelled`);
}

export async function completeMeetingAction(formData: FormData) {
  const { user, group, isProfessor, d } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const meetingId = str(formData, "meetingId");
  const meeting = await db.meeting.findFirst({ where: { id: meetingId, groupId: group.id } });
  if (!meeting) redirect("/meetings?error=notFound");

  await db.meeting.update({ where: { id: meeting.id }, data: { status: "COMPLETED" } });
  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "MEETING_COMPLETED",
    entityType: "Meeting",
    entityId: meeting.id,
  });

  revalidatePath(`/meetings/${meeting.id}`);
  revalidatePath("/meetings");
  redirect(`/meetings/${meeting.id}?ok=meetingCompleted`);
}

export async function addMeetingCommentAction(formData: FormData) {
  const { user, group, isProfessor, students, d } = await getContext();
  const meetingId = str(formData, "meetingId");
  const body = str(formData, "body");

  const meeting = await db.meeting.findFirst({ where: { id: meetingId, groupId: group.id } });
  if (!meeting) redirect("/meetings?error=notFound");
  if (!body) redirect(`/meetings/${meetingId}?error=commentRequired`);

  await db.comment.create({
    data: { groupId: group.id, authorId: user.id, meetingId, body },
  });

  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "COMMENT",
    entityType: "Meeting",
    entityId: meetingId,
  });

  const recipients = isProfessor
    ? students.map((student) => student.userId)
    : [group.professorId];
  await notifyMany(
    recipients
      .filter((id) => id !== user.id)
      .map((id) => ({
        userId: id,
        groupId: group.id,
        type: "COMMENT",
        title: d.meetings.comment,
        body: `${user.fullName}: ${body.slice(0, 120)}`,
        link: `/meetings/${meetingId}`,
      })),
  );

  revalidatePath(`/meetings/${meetingId}`);
  redirect(`/meetings/${meetingId}#comments`);
}
