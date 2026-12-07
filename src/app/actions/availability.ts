"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { timeToMinutes } from "@/lib/format";

export async function saveAvailabilityAction(formData: FormData) {
  const { user, group } = await getContext();

  const dates = new Set<string>();
  for (const key of formData.keys()) {
    if (key.startsWith("start_")) dates.add(key.slice("start_".length));
  }

  for (const date of dates) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) redirect("/availability?error=invalidInput");

    const startRaw = String(formData.get(`start_${date}`) ?? "").trim();
    const endRaw = String(formData.get(`end_${date}`) ?? "").trim();

    if (!startRaw && !endRaw) {
      await db.availability.deleteMany({
        where: { groupId: group.id, userId: user.id, date },
      });
      continue;
    }

    const startMin = timeToMinutes(startRaw);
    const endMin = timeToMinutes(endRaw);
    if (startMin === null || endMin === null || startMin >= endMin) {
      redirect("/availability?error=invalidWindow");
    }

    await db.availability.upsert({
      where: {
        groupId_userId_date: { groupId: group.id, userId: user.id, date },
      },
      create: { groupId: group.id, userId: user.id, date, startMin, endMin },
      update: { startMin, endMin },
    });
  }

  revalidatePath("/availability");
  revalidatePath("/meetings");
  redirect("/availability?ok=availabilitySaved");
}
