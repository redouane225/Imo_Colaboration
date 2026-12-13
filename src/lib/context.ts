import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { db } from "./db";
import { requireUser, safeUserSelect } from "./session";
import { getDict, isLocale, type Locale } from "./i18n";

export const getContext = cache(async () => {
  const user = await requireUser();

  const group = await db.group.findFirst({
    where: {
      OR: [{ professorId: user.id }, { members: { some: { userId: user.id } } }],
    },
    include: {
      professor: { select: safeUserSelect },
      members: {
        include: { user: { select: safeUserSelect } },
        orderBy: { joinedAt: "asc" },
      },
      categories: { orderBy: { orderIndex: "asc" } },
    },
  });

  if (!group) redirect("/login?error=notmember");

  const isProfessor = group.professorId === user.id;
  const membership = group.members.find((member) => member.userId === user.id) ?? null;
  const students = group.members.filter((member) => member.user.role !== "PROFESSOR");

  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get("imo_locale")?.value;
  const locale: Locale = isLocale(cookieLocale)
    ? cookieLocale
    : isLocale(user.locale)
      ? user.locale
      : "fr";

  return {
    user,
    group,
    isProfessor,
    membership,
    students,
    locale,
    d: getDict(locale),
  };
});

export async function getLocaleFor(userLocale: string | null | undefined): Promise<Locale> {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get("imo_locale")?.value;
  if (isLocale(cookieLocale)) return cookieLocale;
  if (isLocale(userLocale)) return userLocale;
  return "fr";
}
