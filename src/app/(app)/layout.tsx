import { Sidebar } from "@/components/Sidebar";
import { getContext } from "@/lib/context";
import { db } from "@/lib/db";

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
        locale={locale}
        initials={initials}
      />
      <div className="min-w-0 flex-1">
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mb-5 hidden items-center justify-between lg:flex">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {group.name}
            </div>
            <div className="text-xs text-slate-400 dark:text-slate-500">{d.common.timezone}: Africa/Algiers</div>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
