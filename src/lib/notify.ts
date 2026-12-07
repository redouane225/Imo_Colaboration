import "server-only";

import { db } from "./db";

type NotifyInput = {
  userId: string;
  groupId?: string | null;
  type: string;
  title: string;
  body?: string | null;
  link?: string | null;
};

export async function notify(input: NotifyInput) {
  await db.notification.create({
    data: {
      userId: input.userId,
      groupId: input.groupId ?? null,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
      link: input.link ?? null,
    },
  });
}

export async function notifyMany(inputs: NotifyInput[]) {
  if (inputs.length === 0) return;
  await db.notification.createMany({
    data: inputs.map((input) => ({
      userId: input.userId,
      groupId: input.groupId ?? null,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
      link: input.link ?? null,
    })),
  });
}

export async function logActivity(input: {
  groupId: string;
  actorId: string;
  action: string;
  entityType?: string;
  entityId?: string;
  metadata?: string;
}) {
  await db.activityLog.create({
    data: {
      groupId: input.groupId,
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      metadata: input.metadata ?? null,
    },
  });
}
