import { Sidebar } from "@/components/Sidebar";
import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { GROUP_TIMEZONE } from "@/lib/format";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, group, isProfessor, locale, d } = await getContext();

  const unread = await db.notification.count({
    where: { userId: user.id, readAt: null },
  });

  const items = [
    { href: "/dashboard", label: d.nav.dashboard, icon: "home" },
    { href: "/tasks", label: d.nav.tasks, icon: "tasks" },
    ...(isProfessor
      ? [{ href: "/categories", label: d.nav.categories, icon: "folder" }]
      : []),
    { href: "/meetings", label: d.nav.meetings, icon: "calendar" },
    { href: "/availability", label: d.nav.availability, icon: "clock" },
    {
      href: "/notifications",
      label: d.nav.notifications,
      icon: "bell",
      badge: unread > 0 ? unread : undefined,
    },
    ...(isProfessor ? [{ href: "/members", label: d.nav.members, icon: "users" }] : []),
    { href: "/settings", label: d.nav.settings, icon: "settings" },
  ];

  const initials = user.fullName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const roleLabel = isProfessor ? d.status.professor : d.status.student;

  return (
    <div className="app-bg min-h-screen lg:flex">
      <Sidebar
        items={items}
        userName={user.fullName}
        roleLabel={roleLabel}
        groupName={group.name}
        locale={locale}
        initials={initials}
      />
      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-10 hidden border-b border-slate-200 bg-[#f7f5f0]/90 backdrop-blur lg:block dark:border-slate-800 dark:bg-slate-950/80">
          <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between gap-4 px-8">
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="text-slate-400 dark:text-slate-500">
                {locale === "fr" ? "Espace de travail" : "Workspace"}
              </span>
              <span className="text-slate-300 dark:text-slate-600">/</span>
              <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                {group.name}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>{GROUP_TIMEZONE}</span>
            </div>
          </div>
        </div>
        <main className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
