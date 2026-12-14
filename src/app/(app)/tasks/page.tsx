import Link from "next/link";

import { createTaskAction } from "@/app/actions/tasks";
import { SubmitButton } from "@/components/SubmitButton";
import { EmptyState, MessageBanner, PageHeader, StatusBadge } from "@/components/ui";
import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{
    new?: string;
    status?: string;
    category?: string;
    mine?: string;
    ok?: string;
    error?: string;
  }>;
}) {
  const params = await searchParams;
  const { user, group, isProfessor, students, locale, d } = await getContext();

  const [tasks, categories] = await Promise.all([
    db.task.findMany({
      where: {
        groupId: group.id,
        ...(params.category ? { categoryId: params.category } : {}),
        ...(params.status ? { status: params.status } : {}),
        ...(params.mine === "1" ? { assigneeId: user.id } : {}),
      },
      include: { category: true, assignee: true },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    }),
    db.category.findMany({ where: { groupId: group.id }, orderBy: { orderIndex: "asc" } }),
  ]);

  const hasFilters = Boolean(params.status || params.category || params.mine);
  const showForm = params.new === "1" || (!hasFilters && tasks.length === 0);
  const assignees = students.map((student) => ({
    id: student.userId,
    name: student.user.fullName,
  }));

  const successText =
    params.ok === "taskDeleted" ? d.tasks.taskDeleted : params.ok ? d.common.success : undefined;

  const statusOptions = [
    "TODO",
    "IN_PROGRESS",
    "SUBMITTED",
    "CHANGES_REQUESTED",
    "APPROVED",
  ];

  const statusLabels: Record<string, string> = {
    TODO: d.status.todo,
    IN_PROGRESS: d.status.inProgress,
    SUBMITTED: d.status.submitted,
    CHANGES_REQUESTED: d.status.changesRequested,
    APPROVED: d.status.approved,
  };

  return (
    <div>
      <PageHeader
        title={d.tasks.title}
        subtitle={d.tasks.subtitle}
        action={
          <>
            <Link href="/tasks" className="btn-secondary">
              {d.tasks.filterAll}
            </Link>
            <Link href="/tasks?new=1" className="btn-primary">
              + {d.tasks.newTask}
            </Link>
          </>
        }
      />

      <MessageBanner ok={params.ok} error={params.error} success={successText} d={d} />

      {showForm ? (
        <section className="card card-pad mb-6">
          <h2 className="section-title mb-4">{d.tasks.newTask}</h2>
          {categories.length === 0 ? (
            <div className="alert-info">
              {isProfessor ? (
                <span>
                  {d.tasks.createFirstCategory}{" "}
                  <Link href="/categories" className="link">
                    {d.nav.categories}
                  </Link>
                </span>
              ) : (
                d.tasks.createFirstCategory
              )}
            </div>
          ) : (
            <form action={createTaskAction} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="title">
                  {d.tasks.taskName}
                </label>
                <input
                  id="title"
                  name="title"
                  required
                  maxLength={200}
                  className="input"
                  placeholder={d.tasks.taskNamePlaceholder}
                />
              </div>
              <div>
                <label className="label" htmlFor="categoryId">
                  {d.tasks.chooseCategory}
                </label>
                <select id="categoryId" name="categoryId" required className="select">
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="assigneeId">
                  {d.tasks.chooseAssignee}
                </label>
                {isProfessor ? (
                  <select
                    id="assigneeId"
                    name="assigneeId"
                    className="select"
                    defaultValue={assignees[0]?.id ?? ""}
                    required={assignees.length > 0}
                  >
                    {assignees.length === 0 ? (
                      <option value="">{d.common.unassigned}</option>
                    ) : null}
                    {assignees.map((assignee) => (
                      <option key={assignee.id} value={assignee.id}>
                        {assignee.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <>
                    <input type="hidden" name="assigneeId" value={user.id} />
                    <input
                      id="assigneeId"
                      value={user.fullName}
                      readOnly
                      className="input bg-slate-50 dark:bg-slate-800/50"
                    />
                  </>
                )}
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {isProfessor
                    ? assignees.length === 0
                      ? d.tasks.assigneeEmptyHint
                      : d.tasks.assigneeHint
                    : d.tasks.assigneeSelfHint}
                </p>
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="description">
                  {d.tasks.description}
                </label>
                <textarea
                  id="description"
                  name="description"
                  className="textarea"
                  placeholder={d.tasks.descriptionPlaceholder}
                />
              </div>
              <div>
                <label className="label" htmlFor="dueAt">
                  {d.tasks.dueDate}
                </label>
                <input id="dueAt" name="dueAt" type="datetime-local" className="input" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="priority">
                    {d.tasks.priority}
                  </label>
                  <select id="priority" name="priority" className="select" defaultValue="MEDIUM">
                    <option value="LOW">{d.status.low}</option>
                    <option value="MEDIUM">{d.status.medium}</option>
                    <option value="HIGH">{d.status.high}</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="weight">
                    {d.common.weight}
                  </label>
                  <input
                    id="weight"
                    name="weight"
                    type="number"
                    min={1}
                    max={5}
                    defaultValue={1}
                    className="input"
                  />
                </div>
              </div>
              <div className="flex items-center gap-3 sm:col-span-2">
                <SubmitButton className="btn-primary">{d.tasks.createTask}</SubmitButton>
                <span className="text-xs text-slate-500 dark:text-slate-400">{d.tasks.weightHint}</span>
              </div>
            </form>
          )}
        </section>
      ) : null}

      {showForm ? null : (
        <form className="mb-5 flex flex-wrap items-end gap-3" method="get">
          <div className="min-w-[160px] flex-1">
            <label className="label" htmlFor="category">
              {d.tasks.filterCategory}
            </label>
            <select id="category" name="category" className="select" defaultValue={params.category ?? ""}>
              <option value="">{d.common.all}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-[160px] flex-1">
            <label className="label" htmlFor="status">
              {d.tasks.filterStatus}
            </label>
            <select id="status" name="status" className="select" defaultValue={params.status ?? ""}>
              <option value="">{d.common.all}</option>
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {statusLabels[status] ?? status}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-[140px]">
            <label className="label" htmlFor="mine">
              {d.common.assignee}
            </label>
            <select id="mine" name="mine" className="select" defaultValue={params.mine ?? ""}>
              <option value="">{d.common.all}</option>
              <option value="1">{d.dashboard.myTasks}</option>
            </select>
          </div>
          <button type="submit" className="btn-secondary">
            {d.common.view}
          </button>
        </form>
      )}

      {tasks.length === 0 ? (
        <EmptyState
          title={d.tasks.noTasks}
          hint={d.tasks.noTasksHint}
          action={
            <Link href="/tasks?new=1" className="btn-primary">
              + {d.tasks.newTask}
            </Link>
          }
        />
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => (
            <Link
              key={task.id}
              href={`/tasks/${task.id}`}
              className="card flex flex-col gap-3 p-4 transition hover:border-brand-300 dark:hover:border-brand-600 hover:bg-brand-50/30 dark:hover:bg-brand-500/10 sm:flex-row sm:items-center"
            >
              <span
                className="h-1.5 w-full shrink-0 rounded-full sm:h-10 sm:w-1.5"
                style={{ backgroundColor: task.category.color }}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{task.title}</span>
                  <span className="badge-slate">{task.category.name}</span>
                  <StatusBadge status={task.priority} d={d} />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {d.tasks.assignedTo}: {task.assignee?.fullName ?? d.common.unassigned}
                  </span>
                  <span>
                    {d.tasks.due}: {task.dueAt ? formatDateTime(task.dueAt, locale) : d.tasks.noDue}
                  </span>
                  <span>
                    {d.common.weight}: {task.weight}
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <StatusBadge status={task.status} d={d} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
