import Link from "next/link";

import { Avatar, PageHeader, ProgressBar, StatusBadge } from "@/components/ui";
import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { progressOf } from "@/lib/progress";

function activityLabel(action: string, locale: string) {
  const fr: Record<string, string> = {
    TASK_CREATED: "a créé une tâche",
    TASK_SUBMITTED: "a soumis un travail",
    TASK_APPROVED: "a approuvé un travail",
    TASK_CHANGES: "a demandé des modifications",
    MEETING_RESPONSE: "a répondu à une réunion",
    MEETING_CONFIRMED: "a confirmé une réunion",
    COMMENT: "a commenté",
  };
  const en: Record<string, string> = {
    TASK_CREATED: "created a task",
    TASK_SUBMITTED: "submitted work",
    TASK_APPROVED: "approved work",
    TASK_CHANGES: "requested changes",
    MEETING_RESPONSE: "responded to a meeting",
    MEETING_CONFIRMED: "confirmed a meeting",
    COMMENT: "commented",
  };
  return (locale === "fr" ? fr : en)[action] ?? action.toLowerCase().replaceAll("_", " ");
}

export default async function DashboardPage() {
  const { user, group, isProfessor, students, locale, d } = await getContext();

  const [tasks, pendingSubmissions, meetings, activity] = await Promise.all([
    db.task.findMany({
      where: { groupId: group.id },
      include: { category: true, assignee: true },
      orderBy: { createdAt: "desc" },
    }),
    db.submission.findMany({
      where: { status: "PENDING", task: { groupId: group.id } },
      include: { task: { include: { category: true } }, author: true },
      orderBy: { createdAt: "asc" },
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
  const myOverdue = myOpen.filter((task) => task.dueAt && task.dueAt < now);

  const myPendingResponse = nextMeeting?.proposals[0]?.responses.find(
    (response) => response.userId === user.id && response.response === "PENDING",
  );

  const categoryRows = group.categories.map((category) => {
    const categoryTasks = tasks.filter((task) => task.categoryId === category.id);
    return {
      ...category,
      count: categoryTasks.length,
      open: categoryTasks.filter((task) => task.status !== "APPROVED").length,
      progress: progressOf(categoryTasks),
    };
  });

  const statCard = "card p-5";

  return (
    <div>
      <PageHeader
        title={`${d.dashboard.hello}, ${user.fullName.split(" ")[0]}`}
        subtitle={isProfessor ? d.dashboard.subtitleProfessor : d.dashboard.subtitleStudent}
        action={
          <Link href="/tasks?new=1" className="btn-primary">
            + {d.dashboard.addTask}
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className={statCard}>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
            {isProfessor ? d.dashboard.overallProgress : d.dashboard.yourProgress}
          </div>
          <div className="mt-2 flex items-end gap-2">
            <span className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {isProfessor ? groupProgress.verifiedPct : myProgress.verifiedPct}%
            </span>
            <span className="mb-1 text-xs text-slate-400 dark:text-slate-500">{d.common.verified}</span>
          </div>
          <div className="mt-3">
            <ProgressBar
              value={isProfessor ? groupProgress.verifiedPct : myProgress.verifiedPct}
            />
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {(isProfessor ? groupProgress : myProgress).approved} /{" "}
            {(isProfessor ? groupProgress : myProgress).total} {d.common.weight}
          </div>
        </div>

        {isProfessor ? (
          <>
            <div className={statCard}>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                {d.dashboard.students}
              </div>
              <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{students.length}</div>
              <div className="mt-3 flex -space-x-1.5">
                {students.map((student) => (
                  <Avatar key={student.id} name={student.user.fullName} className="ring-2 ring-white dark:ring-slate-900" />
                ))}
              </div>
              <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                {tasks.length} {d.dashboard.tasksTotal}
              </div>
            </div>

            <div className={statCard}>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                {d.dashboard.pendingReviews}
              </div>
              <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">
                {pendingSubmissions.length}
              </div>
              <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                {pendingSubmissions.length > 0 ? d.dashboard.reviewQueue : d.dashboard.noReviews}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className={statCard}>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                {d.dashboard.openTasks}
              </div>
              <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{myOpen.length}</div>
              <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                {myTasks.length} {d.dashboard.tasksTotal}
              </div>
            </div>

            <div className={statCard}>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                {d.dashboard.overdue}
              </div>
              <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{myOverdue.length}</div>
              <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                {myOverdue.length === 0 ? d.dashboard.nothingDue : d.dashboard.dueSoon}
              </div>
            </div>
          </>
        )}

        <div className={statCard}>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
            {d.dashboard.upcomingMeeting}
          </div>
          {nextMeeting && nextMeeting.proposals[0] ? (
            <>
              <div className="mt-2 truncate text-base font-semibold text-slate-900 dark:text-slate-100">
                {nextMeeting.title}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {formatDateTime(nextMeeting.proposals[0].startsAt, locale)}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge status={nextMeeting.status} d={d} />
                <Link href={`/meetings/${nextMeeting.id}`} className="link text-xs">
                  {myPendingResponse ? d.dashboard.respondNow : d.dashboard.seeMeeting}
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="mt-2 text-base font-semibold text-slate-500 dark:text-slate-400">
                {d.dashboard.noUpcomingMeeting}
              </div>
              <Link href="/meetings" className="link mt-3 inline-block text-xs">
                {d.nav.meetings}
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card card-pad">
          <div className="mb-4 flex items-center justify-between">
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
            <div className="space-y-4">
              {categoryRows.map((category) => (
                <div key={category.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: category.color }}
                      />
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{category.name}</span>
                    </div>
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                      {category.progress.verifiedPct}% · {category.count} {d.tasks.taskCount}
                    </span>
                  </div>
                  <ProgressBar value={category.progress.verifiedPct} />
                </div>
              ))}
            </div>
          )}
        </section>

        {isProfessor ? (
          <section className="card card-pad">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="section-title">{d.dashboard.reviewQueue}</h2>
              <Link href="/tasks?status=SUBMITTED" className="link text-xs">
                {d.dashboard.viewAll}
              </Link>
            </div>
            {pendingSubmissions.length === 0 ? (
              <p className="muted">{d.dashboard.noReviews}</p>
            ) : (
              <div className="space-y-3">
                {pendingSubmissions.slice(0, 5).map((submission) => (
                  <Link
                    key={submission.id}
                    href={`/tasks/${submission.taskId}`}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3 transition hover:border-brand-300 dark:hover:border-brand-600 hover:bg-brand-50/40 dark:hover:bg-brand-500/10"
                  >
                    <Avatar name={submission.author.fullName} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                        {submission.task.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {submission.author.fullName} · {submission.task.category.name}
                      </div>
                    </div>
                    <span className="badge-amber">{d.dashboard.reviewNow}</span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="card card-pad">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="section-title">{d.dashboard.myTasks}</h2>
              <Link href="/tasks" className="link text-xs">
                {d.dashboard.viewAll}
              </Link>
            </div>
            {myOpen.length === 0 ? (
              <p className="muted">{d.dashboard.nothingDue}</p>
            ) : (
              <div className="space-y-3">
                {myOpen.slice(0, 5).map((task) => (
                  <Link
                    key={task.id}
                    href={`/tasks/${task.id}`}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3 transition hover:border-brand-300 dark:hover:border-brand-600 hover:bg-brand-50/40 dark:hover:bg-brand-500/10"
                  >
                    <span
                      className="h-8 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: task.category.color }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">{task.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {task.category.name}
                        {task.dueAt ? ` · ${formatDateTime(task.dueAt, locale)}` : ""}
                      </div>
                    </div>
                    <StatusBadge status={task.status} d={d} />
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      <section className="card card-pad mt-6">
        <h2 className="section-title mb-4">{d.dashboard.recentActivity}</h2>
        {activity.length === 0 ? (
          <p className="muted">{d.dashboard.noActivity}</p>
        ) : (
          <ul className="space-y-3">
            {activity.map((entry) => (
              <li key={entry.id} className="flex items-start gap-3">
                <Avatar name={entry.actor.fullName} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-slate-700 dark:text-slate-300">
                    <span className="font-medium text-slate-900 dark:text-slate-100">{entry.actor.fullName}</span>{" "}
                    {activityLabel(entry.action, locale)}
                  </div>
                  <div className="text-xs text-slate-400 dark:text-slate-500">
                    {formatDateTime(entry.createdAt, locale)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {!isProfessor && students.length > 0 ? (
        <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>{d.dashboard.projectTeam}:</span>
          {students.map((student) => (
            <span key={student.id} className="inline-flex items-center gap-1.5">
              <Avatar name={student.user.fullName} className="h-5 w-5 text-[9px]" />
              {student.user.fullName}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
