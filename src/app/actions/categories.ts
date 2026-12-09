"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { logActivity } from "@/lib/notify";

export async function createCategoryAction(formData: FormData) {
  const { user, group, isProfessor } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const name = String(formData.get("name") ?? "")
    .trim()
    .slice(0, 60);
  const color = String(formData.get("color") ?? "#9e412c")
    .trim()
    .slice(0, 7);

  if (!name) redirect("/categories?error=nameRequired");
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) redirect("/categories?error=invalidInput");

  const existing = await db.category.findFirst({ where: { groupId: group.id, name } });
  if (existing) redirect("/categories?error=categoryExists");

  const count = await db.category.count({ where: { groupId: group.id } });
  const category = await db.category.create({
    data: { groupId: group.id, name, color, orderIndex: count },
  });

  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "CATEGORY_CREATED",
    entityType: "Category",
    entityId: category.id,
  });

  revalidatePath("/categories");
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  redirect("/categories?ok=categoryCreated");
}

export async function deleteCategoryAction(formData: FormData) {
  const { user, group, isProfessor } = await getContext();
  if (!isProfessor) redirect("/dashboard?error=notAuthorized");

  const categoryId = String(formData.get("categoryId") ?? "");
  const category = await db.category.findFirst({
    where: { id: categoryId, groupId: group.id },
    include: { _count: { select: { tasks: true } } },
  });
  if (!category) redirect("/categories?error=notFound");
  if (category._count.tasks > 0) redirect("/categories?error=cannotDeleteCategory");

  await db.category.delete({ where: { id: category.id } });
  await logActivity({
    groupId: group.id,
    actorId: user.id,
    action: "CATEGORY_DELETED",
    entityType: "Category",
    entityId: category.id,
  });

  revalidatePath("/categories");
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  redirect("/categories?ok=categoryDeleted");
}
