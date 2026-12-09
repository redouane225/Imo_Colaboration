"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getContext } from "@/lib/context";
import { db } from "@/lib/db";

export async function markAllReadAction() {
  const { user } = await getContext();
  await db.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/notifications");
  revalidatePath("/", "layout");
  redirect("/notifications?ok=allRead");
}

export async function markReadAction(formData: FormData) {
  const { user } = await getContext();
  const notificationId = String(formData.get("notificationId") ?? "");
  const notification = await db.notification.findFirst({
    where: { id: notificationId, userId: user.id },
  });
  if (notification) {
    await db.notification.update({
      where: { id: notification.id },
      data: { readAt: new Date() },
    });
  }
  revalidatePath("/notifications");
  revalidatePath("/", "layout");
  const target =
    notification?.link && notification.link.startsWith("/") && !notification.link.startsWith("//")
      ? notification.link
      : "/notifications";
  redirect(target);
}
