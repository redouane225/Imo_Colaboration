"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { parseGroupDateTime } from "@/lib/format";
import { logActivity, notify } from "@/lib/notify";

function str(formData: FormData, key: string, max = 2000) {
  return String(formData.get(key) ?? "")
    .trim()
    .slice(0, max);
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && Boolean(url.hostname);
  } catch {
    return false;
  }
}

export async function createTaskAction(formData: FormData) {
  const { user, group, isProfessor, students, d } = await getContext();

  const title = str(formData, "title", 160);
  const description = str(formData, "description", 5000);
  const categoryId = str(formData, "categoryId", 64);
  const requestedAssigneeId = str(formData, "assigneeId", 64);
  const priority = str(formData, "priority", 20) || "MEDIUM";
  const dueRaw = str(formData, "dueAt", 32);
  const weightRaw = Number(str(formData, "weight", 10) || "1");

  if (!title) redirect("/tasks?new=1&error=titleRequired");
  if (!categoryId) redirect("/tasks?new=1&error=categoryRequired");

  const category = await db.category.findFirst({
    where: { id: categoryId, groupId: group.id },
  });
  if (!category) redirect("/tasks?new=1&error=categoryRequired");

  // Students can only create tasks for themselves; only the professor assigns
  // a task to another member of the group.
  const studentIds = new Set(students.map((student) => student.userId));
  const assigneeId = isProfessor ? requestedAssigneeId || null : user.id;
  if (isProfessor && assigneeId && !studentIds.has(assigneeId)) {
    redirect("/tasks?new=1&error=assigneeRequired");
  }

  const dueAt = dueRaw ? parseGroupDateTime(dueRaw) : null;
  if (dueRaw && !dueAt) redirect("/tasks?new=1&error=dueDateInvalid");

  const weight = Number.isFinite(weightRaw) ? Math.min(5, Math.max(1, Math.round(weightRaw))) : 1;

  const task = await db.task.create({
    data: {
      groupId: group.id,
      categoryId,
      title,
      description: description || null,
      createdById: user.id,
      assigneeId: assigneeId || null,
      priority: ["LOW", "MEDIUM", "HIGH"].includes(priority) ? priority : "MEDIUM",
      weight,
      dueAt,
    },
  });

  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "TASK_CREATED",
    entityType: "Task",
    entityId: task.id,
  });

  if (assigneeId && assigneeId !== user.id) {
    await notify({
      userId: assigneeId,
      groupId: group.id,
      type: "TASK_ASSIGNED",
      title: d.tasks.taskCreated,
      body: title,
      link: `/tasks/${task.id}`,
    });
  }

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  redirect(`/tasks/${task.id}?ok=taskCreated`);
}

export async function updateTaskStatusAction(formData: FormData) {
  const { user, group, isProfessor } = await getContext();
  const taskId = str(formData, "taskId", 64);
  const status = str(formData, "status", 20);

  const task = await db.task.findFirst({ where: { id: taskId, groupId: group.id } });
  if (!task) redirect("/tasks?error=notFound");

  const allowed = isProfessor || task.assigneeId === user.id;
  if (!allowed) redirect(`/tasks/${taskId}?error=notAuthorized`);
  if (!["TODO", "IN_PROGRESS"].includes(status)) {
    redirect(`/tasks/${taskId}?error=invalidInput`);
  }
  if (task.status === "APPROVED" || task.status === "SUBMITTED") {
    redirect(`/tasks/${taskId}?error=cannotEdit`);
  }

  await db.task.update({ where: { id: task.id }, data: { status } });
  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "TASK_STATUS",
    entityType: "Task",
    entityId: task.id,
    metadata: status,
  });

  revalidatePath(`/tasks/${taskId}`);
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  redirect(`/tasks/${taskId}?ok=statusUpdated`);
}

export async function submitTaskAction(formData: FormData) {
  const { user, group, d } = await getContext();
  const taskId = str(formData, "taskId", 64);
  const note = str(formData, "note", 5000);
  const evidenceUrl = str(formData, "evidenceUrl", 2000);

  const task = await db.task.findFirst({
    where: { id: taskId, groupId: group.id },
    include: { assignee: true },
  });
  if (!task) redirect("/tasks?error=notFound");
  if (task.assigneeId !== user.id) redirect(`/tasks/${taskId}?error=notYourTask`);
  if (task.status === "APPROVED") redirect(`/tasks/${taskId}?error=alreadyApproved`);
  if (task.status === "SUBMITTED") redirect(`/tasks/${taskId}?error=taskNotSubmitted`);

  if (evidenceUrl && !isHttpUrl(evidenceUrl)) {
    redirect(`/tasks/${taskId}?error=invalidInput`);
  }

  await db.$transaction([
    db.submission.create({
      data: {
        taskId,
        authorId: user.id,
        note: note || null,
        evidenceUrl: evidenceUrl || null,
        status: "PENDING",
      },
    }),
    db.task.update({
      where: { id: taskId },
      data: { status: "SUBMITTED", submittedAt: new Date() },
    }),
  ]);

  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "TASK_SUBMITTED",
    entityType: "Task",
    entityId: taskId,
  });

  await notify({
    userId: group.professorId,
    groupId: group.id,
    type: "TASK_SUBMITTED",
    title: d.tasks.taskSubmitted,
    body: `${user.fullName} — ${task.title}`,
    link: `/tasks/${taskId}`,
  });

  revalidatePath(`/tasks/${taskId}`);
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  redirect(`/tasks/${taskId}?ok=taskSubmitted`);
}

export async function reviewSubmissionAction(formData: FormData) {
  const { user, group, isProfessor, d } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const submissionId = str(formData, "submissionId", 64);
  const decision = str(formData, "decision", 20);
  const comment = str(formData, "comment", 5000);

  if (!["APPROVED", "CHANGES_REQUESTED"].includes(decision)) {
    redirect("/tasks?error=invalidInput");
  }

  const submission = await db.submission.findFirst({
    where: { id: submissionId, task: { groupId: group.id } },
    include: { task: true, author: true },
  });
  if (!submission) redirect("/tasks?error=notFound");
  if (submission.status !== "PENDING") redirect(`/tasks/${submission.taskId}?error=invalidInput`);
  if (decision === "CHANGES_REQUESTED" && !comment) {
    redirect(`/tasks/${submission.taskId}?error=commentRequired`);
  }

  await db.$transaction([
    db.submission.update({
      where: { id: submission.id },
      data: {
        status: decision,
        reviewerId: user.id,
        reviewComment: comment || null,
        reviewedAt: new Date(),
      },
    }),
    db.task.update({
      where: { id: submission.taskId },
      data: {
        status: decision === "APPROVED" ? "APPROVED" : "CHANGES_REQUESTED",
        approvedAt: decision === "APPROVED" ? new Date() : null,
        approvedById: decision === "APPROVED" ? user.id : null,
      },
    }),
  ]);

  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: decision === "APPROVED" ? "TASK_APPROVED" : "TASK_CHANGES",
    entityType: "Task",
    entityId: submission.taskId,
  });

  await notify({
    userId: submission.authorId,
    groupId: group.id,
    type: "TASK_REVIEWED",
    title: decision === "APPROVED" ? d.status.approved : d.status.changesRequested,
    body: `${submission.task.title}${comment ? ` — ${comment}` : ""}`,
    link: `/tasks/${submission.taskId}`,
  });

  revalidatePath(`/tasks/${submission.taskId}`);
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  redirect(`/tasks/${submission.taskId}?ok=taskReviewed`);
}

export async function deleteTaskAction(formData: FormData) {
  const { user, group, isProfessor } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const taskId = str(formData, "taskId", 64);
  const task = await db.task.findFirst({ where: { id: taskId, groupId: group.id } });
  if (!task) redirect("/tasks?error=notFound");

  await db.task.delete({ where: { id: taskId } });
  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "TASK_DELETED",
    entityType: "Task",
    entityId: taskId,
  });

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  redirect("/tasks?ok=taskDeleted");
}

export async function addTaskCommentAction(formData: FormData) {
  const { user, group, isProfessor, d } = await getContext();
  const taskId = str(formData, "taskId", 64);
  const body = str(formData, "body", 5000);

  const task = await db.task.findFirst({
    where: { id: taskId, groupId: group.id },
    include: { assignee: true },
  });
  if (!task) redirect("/tasks?error=notFound");
  if (!body) redirect(`/tasks/${taskId}?error=commentRequired`);

  await db.comment.create({
    data: { groupId: group.id, authorId: user.id, taskId, body },
  });

  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "COMMENT",
    entityType: "Task",
    entityId: taskId,
  });

  const recipient = isProfessor ? task.assigneeId : group.professorId;
  if (recipient && recipient !== user.id) {
    await notify({
      userId: recipient,
      groupId: group.id,
      type: "COMMENT",
      title: d.tasks.addComment,
      body: `${user.fullName}: ${body.slice(0, 120)}`,
      link: `/tasks/${taskId}`,
    });
  }

  revalidatePath(`/tasks/${taskId}`);
  redirect(`/tasks/${taskId}#comments`);
}
