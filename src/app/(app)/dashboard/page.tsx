import Link from "next/link";

import { Avatar, PageHeader, ProgressBar, StatCard, StatusBadge } from "@/components/ui";
import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { GROUP_TIMEZONE, formatDateTime } from "@/lib/format";
import { progressOf } from "@/lib/progress";

const DAY = 86_400_000;

function activityLabel(action: string, locale: string) {
  const fr: Record<string, string> = {
    TASK_CREATED: "a créé une tâche",
    TASK_SUBMITTED: "a soumis un travail",
    TASK_APPROVED: "a approuvé un travail",
    TASK_CHANGES: "a demandé des modifications",
    TASK_STATUS: "a changé le statut d'une tâche",
    TASK_DELETED: "a supprimé une tâche",
    MEETING_CREATED: "a proposé une réunion",
    MEETING_RESCHEDULED: "a replanifié une réunion",
    MEETING_CONFIRMED: "a confirmé une réunion",
    MEETING_CANCELLED: "a annulé une réunion",
    MEETING_COMPLETED: "a terminé une réunion",
    MEETING_RESPONSE: "a répondu à une réunion",
    CATEGORY_CREATED: "a créé une catégorie",
    CATEGORY_DELETED: "a supprimé une catégorie",
    INVITE_CREATED: "a invité un étudiant",
    INVITE_REVOKED: "a révoqué une invitation",
    MEMBER_ADDED: "a ajouté un membre",
    MEMBER_REMOVED: "a retiré un membre",
    PASSWORD_RESET: "a réinitialisé un mot de passe",
    COMMENT: "a commenté",
  };
  const en: Record<string, string> = {
    TASK_CREATED: "created a task",
    TASK_SUBMITTED: "submitted work",
    TASK_APPROVED: "approved work",
    TASK_CHANGES: "requested changes",
    TASK_STATUS: "changed a task status",
    TASK_DELETED: "deleted a task",
    MEETING_CREATED: "proposed a meeting",
    MEETING_RESCHEDULED: "rescheduled a meeting",
    MEETING_CONFIRMED: "confirmed a meeting",
    MEETING_CANCELLED: "cancelled a meeting",
    MEETING_COMPLETED: "completed a meeting",
    MEETING_RESPONSE: "responded to a meeting",
    CATEGORY_CREATED: "created a category",
    CATEGORY_DELETED: "deleted a category",
    INVITE_CREATED: "invited a student",
    INVITE_REVOKED: "revoked an invitation",
    MEMBER_ADDED: "added a member",
    MEMBER_REMOVED: "removed a member",
    PASSWORD_RESET: "reset a password",
    COMMENT: "commented",
  };
  return (locale === "fr" ? fr : en)[action] ?? action.toLowerCase().replaceAll("_", " ");
}

export default async function DashboardPage() {
  const { user, group, isProfessor, students, locale, d } = await getContext();

  const [tasks, meetings, activity] = await Promise.all([
    db.task.findMany({
      where: { groupId: group.id },
      include: { category: true, assignee: true },
      orderBy: { createdAt: "desc" },
    }),
    db.meeting.findMany({
      where: { groupId: group.id, status: { notIn: ["CANCELLED", "COMPLETED"] } },
      include: {
        proposals: {
          where: { isActive: true },
          include: { responses: { include: { user: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.activityLog.findMany({
      where: { groupId: group.id },
      include: { actor: true },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const now = new Date();
  const nextMeeting =
    meetings
      .filter((meeting) => meeting.proposals[0] && meeting.proposals[0].startsAt > now)
      .sort(
        (a, b) =>
          (a.proposals[0]?.startsAt.getTime() ?? 0) - (b.proposals[0]?.startsAt.getTime() ?? 0),
      )[0] ?? null;

  const groupProgress = progressOf(tasks);
  const myTasks = tasks.filter((task) => task.assigneeId === user.id);
  const myProgress = progressOf(myTasks);
  const myOpen = myTasks.filter((task) => task.status !== "APPROVED");

  const scopeTasks = isProfessor ? tasks : myTasks;
  const scopeProgress = isProfessor ? groupProgress : myProgress;
  const inProgressCount = scopeTasks.filter((task) =>
    ["IN_PROGRESS", "SUBMITTED"].includes(task.status),
  ).length;

  const activeProposal = nextMeeting?.proposals[0];
  const availableCount =
    activeProposal?.responses.filter((response) => response.response === "AVAILABLE").length ?? 0;
  const availabilityPct = students.length
    ? Math.round((availableCount / students.length) * 100)
    : 0;

  const approvedTasks = tasks.filter((task) => task.status === "APPROVED" && task.approvedAt);
  const approvedThisWeek = approvedTasks.filter(
    (task) => task.approvedAt && task.approvedAt.getTime() >= now.getTime() - 7 * DAY,
  ).length;

  const buckets = [0, 0, 0, 0, 0];
  for (const task of approvedTasks) {
    if (!task.approvedAt) continue;
    const days = Math.floor((now.getTime() - task.approvedAt.getTime()) / DAY);
    if (days < 0 || days >= 35) continue;
    const index = 4 - Math.floor(days / 7);
    if (index >= 0 && index < 5) buckets[index] += 1;
  }
  const maxBucket = Math.max(...buckets, 1);
  const totalThisPeriod = buckets.reduce((sum, value) => sum + value, 0);

  const weekLabels = Array.from({ length: 5 }, (_, index) => {
    const date = new Date(now.getTime() - (4 - index) * 7 * DAY);
    return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", {
      day: "numeric",
      month: "short",
      timeZone: GROUP_TIMEZONE,
    }).format(date);
  });

  const todayLabel = new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: GROUP_TIMEZONE,
  }).format(now);

  const categoryRows = group.categories.map((category) => {
    const categoryTasks = tasks.filter((task) => task.categoryId === category.id);
    return {
      ...category,
      count: categoryTasks.length,
      open: categoryTasks.filter((task) => task.status !== "APPROVED").length,
      progress: progressOf(categoryTasks),
    };
  });

  const priorityTasks = (isProfessor
    ? tasks.filter((task) => task.status === "SUBMITTED")
    : myOpen
  )
    .slice()
    .sort((a, b) => (a.dueAt?.getTime() ?? Infinity) - (b.dueAt?.getTime() ?? Infinity))
    .slice(0, 5);

  return (
    <div>
      <PageHeader
        eyebrow={todayLabel}
        title={`${d.dashboard.hello}, ${user.fullName.split(" ")[0]}`}
        subtitle={isProfessor ? d.dashboard.subtitleProfessor : d.dashboard.subtitleStudent}
        action={
          <Link href="/tasks?new=1" className="btn-primary">
            + {d.dashboard.addTask}
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={d.dashboard.tasksCompleted}
          value={scopeProgress.approved}
          badge={`+${approvedThisWeek}`}
          tone="green"
          hint={`${d.dashboard.thisWeek} · ${scopeProgress.total} ${d.dashboard.tasksTotal}`}
        />
        <StatCard
          label={d.dashboard.inProgress}
          value={inProgressCount}
          badge={`${scopeProgress.total - scopeProgress.approved}`}
          tone="amber"
          hint={`${scopeProgress.verifiedPct}% ${d.common.verified}`}
        />
        <StatCard
          label={d.dashboard.teamAvailability}
          value={students.length ? `${availabilityPct}%` : "—"}
          badge={students.length ? `${availableCount}/${students.length}` : "—"}
          tone={students.length && availabilityPct === 100 ? "green" : "amber"}
          hint={d.dashboard.studentsAvailable}
        />
        <StatCard
          label={d.dashboard.upcomingMeetings}
          value={meetings.length}
          badge={
            nextMeeting && nextMeeting.proposals[0]
              ? formatDateTime(nextMeeting.proposals[0].startsAt, locale)
              : "—"
          }
          tone="brand"
          hint={
            nextMeeting && nextMeeting.proposals[0]
              ? nextMeeting.title
              : d.dashboard.noUpcomingMeeting
          }
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <section className="card card-pad">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="section-title">{d.dashboard.weeklyProgress}</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {d.dashboard.last5Weeks}
              </p>
            </div>
            <span className="chip">{d.dashboard.last5Weeks}</span>
          </div>

          <div className="flex items-end gap-2 sm:gap-3">
            {buckets.map((count, index) => {
              const height = Math.max(6, Math.round((count / maxBucket) * 150));
              const current = index === 4;
              return (
                <div key={index} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <span
                    className={`text-xs font-semibold ${
                      current ? "text-brand-700 dark:text-brand-300" : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {count}
                  </span>
                  <div className="flex h-[150px] w-full items-end rounded-lg bg-slate-100 dark:bg-slate-800/70">
                    <div
                      className={`w-full rounded-lg transition-all ${
                        current
                          ? "bg-brand-600 dark:bg-brand-500"
                          : "bg-slate-300 dark:bg-slate-700"
                      }`}
                      style={{ height }}
                    />
                  </div>
                  <span className="truncate text-[11px] text-slate-400 dark:text-slate-500">
                    {weekLabels[index]}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {buckets[4]} {d.dashboard.completedThisWeek}
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              {d.dashboard.weeklyTotal} · {totalThisPeriod}
            </span>
          </div>
        </section>

        <section className="card card-pad">
          <div className="mb-4">
            <h2 className="section-title">{d.dashboard.teamActivity}</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {d.dashboard.latestUpdates}
            </p>
          </div>
          {activity.length === 0 ? (
            <p className="muted">{d.dashboard.noActivity}</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {activity.map((entry) => (
                <li key={entry.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <Avatar name={entry.actor.fullName} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium capitalize text-slate-800 dark:text-slate-200">
                      {activityLabel(entry.action, locale)}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {entry.actor.fullName} · {formatDateTime(entry.createdAt, locale)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card card-pad mt-6">
        <div className="mb-1 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="section-title">
              {isProfessor ? d.dashboard.reviewQueue : d.dashboard.priorityTasks}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {isProfessor ? d.dashboard.reviewQueueHint : d.dashboard.nextTasks}
            </p>
          </div>
          <Link
            href={isProfessor ? "/tasks?status=SUBMITTED" : "/tasks"}
            className="link text-xs"
          >
            {d.dashboard.seeAll} →
          </Link>
        </div>

        {priorityTasks.length === 0 ? (
          <p className="muted mt-4">
            {isProfessor ? d.dashboard.noReviews : d.dashboard.noPriority}
          </p>
        ) : (
          <div className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {priorityTasks.map((task) => (
              <Link
                key={task.id}
                href={`/tasks/${task.id}`}
                className="flex flex-col gap-2 py-3.5 transition first:pt-3 hover:opacity-80 sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    className="h-8 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: task.category.color }}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {task.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {task.category.name}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3 sm:w-[150px]">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {task.assignee?.fullName ?? d.common.unassigned}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-3 sm:w-[110px]">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {task.dueAt ? formatDateTime(task.dueAt, locale) : d.tasks.noDue}
                  </span>
                </div>
                <div className="shrink-0">
                  <StatusBadge status={task.status} d={d} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="card card-pad mt-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="section-title">{d.dashboard.categoriesProgress}</h2>
          {isProfessor ? (
            <Link href="/categories" className="link text-xs">
              {d.dashboard.viewAll}
            </Link>
          ) : null}
        </div>
        {categoryRows.length === 0 ? (
          <p className="muted">{d.dashboard.noCategories}</p>
        ) : (
          <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {categoryRows.map((category) => (
              <div key={category.id}>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: category.color }}
                    />
                    <span className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                      {category.name}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400 dark:text-slate-500">
                    {category.progress.verifiedPct}% · {category.count} {d.tasks.taskCount}
                  </span>
                </div>
                <ProgressBar value={category.progress.verifiedPct} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
