"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { isLocale } from "@/lib/i18n";

export async function updateSettingsAction(formData: FormData) {
  const { user } = await getContext();

  const fullName = String(formData.get("fullName") ?? "")
    .trim()
    .slice(0, 100);
  const locale = String(formData.get("locale") ?? "fr").slice(0, 5);

  if (fullName.length < 2) redirect("/settings?error=nameRequired");
  if (!isLocale(locale)) redirect("/settings?error=invalidInput");

  await db.user.update({ where: { id: user.id }, data: { fullName, locale } });

  const store = await cookies();
  store.set("imo_locale", locale, {
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  revalidatePath("/", "layout");
  redirect("/settings?ok=saved");
}
