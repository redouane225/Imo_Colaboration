import Link from "next/link";
import { notFound } from "next/navigation";

import {
  addTaskCommentAction,
  deleteTaskAction,
  reviewSubmissionAction,
  submitTaskAction,
  updateTaskStatusAction,
} from "@/app/actions/tasks";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { SubmitButton } from "@/components/SubmitButton";
import { Avatar, BackLink, MessageBanner, PageHeader, StatusBadge } from "@/components/ui";
import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export default async function TaskDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const { user, group, isProfessor, locale, d } = await getContext();

  const task = await db.task.findFirst({
    where: { id, groupId: group.id },
    include: {
      category: true,
      assignee: true,
      createdBy: true,
      submissions: {
        orderBy: { createdAt: "desc" },
        include: { author: true, reviewer: true },
      },
      comments: { orderBy: { createdAt: "asc" }, include: { author: true } },
    },
  });

  if (!task) notFound();

  const latestSubmission = task.submissions[0];
  const isAssignee = task.assigneeId === user.id;
  const canSubmit =
    isAssignee && ["TODO", "IN_PROGRESS", "CHANGES_REQUESTED"].includes(task.status);
  const canReview =
    isProfessor && task.status === "SUBMITTED" && latestSubmission?.status === "PENDING";

  const successText =
    query.ok === "taskCreated"
      ? d.tasks.taskCreated
      : query.ok === "taskSubmitted"
        ? d.tasks.taskSubmitted
        : query.ok === "taskReviewed"
          ? d.tasks.taskReviewed
          : query.ok === "statusUpdated"
            ? d.tasks.statusUpdated
            : undefined;

  return (
    <div>
      <BackLink href="/tasks" label={d.tasks.backToTasks} />
      <PageHeader
        title={task.title}
        subtitle={`${task.category.name} · ${d.tasks.createdBy} ${task.createdBy.fullName}`}
        action={<StatusBadge status={task.status} d={d} />}
      />

      <MessageBanner ok={query.ok} error={query.error} success={successText} d={d} />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <section className="card card-pad">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span
                className="badge text-white"
                style={{ backgroundColor: task.category.color }}
              >
                {task.category.name}
              </span>
              <StatusBadge status={task.priority} d={d} />
              <span className="badge-slate">
                {d.common.weight}: {task.weight}
              </span>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-300">
              {task.description || d.tasks.noDescription}
            </p>

            <dl className="mt-5 grid gap-3 border-t border-slate-100 dark:border-slate-800 pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-400 dark:text-slate-500">{d.tasks.assignedTo}</dt>
                <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                  {task.assignee?.fullName ?? d.common.unassigned}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400 dark:text-slate-500">{d.tasks.dueDate}</dt>
                <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                  {task.dueAt ? formatDateTime(task.dueAt, locale) : d.tasks.noDue}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400 dark:text-slate-500">{d.tasks.createdBy}</dt>
                <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">{task.createdBy.fullName}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400 dark:text-slate-500">{d.tasks.createdOn}</dt>
                <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                  {formatDateTime(task.createdAt, locale)}
                </dd>
              </div>
            </dl>
          </section>

          {task.status === "APPROVED" ? (
            <div className="alert-success">{d.tasks.approvedHint}</div>
          ) : null}
          {task.status === "CHANGES_REQUESTED" ? (
            <div className="alert-error">{d.tasks.changesRequestedHint}</div>
          ) : null}
          {task.status === "SUBMITTED" ? (
            <div className="alert-info">{d.tasks.submittedHint}</div>
          ) : null}

          {canSubmit ? (
            <section className="card card-pad">
              <h2 className="section-title mb-4">{d.tasks.submitForReview}</h2>
              <form action={submitTaskAction} className="space-y-4">
                <input type="hidden" name="taskId" value={task.id} />
                <div>
                  <label className="label" htmlFor="note">
                    {d.tasks.submissionNote}
                  </label>
                  <textarea
                    id="note"
                    name="note"
                    className="textarea"
                    placeholder={d.tasks.submissionNotePlaceholder}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="evidenceUrl">
                    {d.tasks.evidenceUrl}
                  </label>
                  <input
                    id="evidenceUrl"
                    name="evidenceUrl"
                    type="url"
                    className="input"
                    placeholder="https://…"
                  />
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{d.tasks.evidenceHint}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <SubmitButton className="btn-primary">{d.tasks.submitWork}</SubmitButton>
                </div>
              </form>
              {task.status === "TODO" ? (
                <form action={updateTaskStatusAction} className="mt-3">
                  <input type="hidden" name="taskId" value={task.id} />
                  <input type="hidden" name="status" value="IN_PROGRESS" />
                  <SubmitButton className="btn-ghost btn-sm">{d.tasks.startTask}</SubmitButton>
                </form>
              ) : null}
            </section>
          ) : null}

          {canReview ? (
            <section className="card card-pad border-brand-200 dark:border-brand-500/30">
              <h2 className="section-title mb-1">{d.tasks.professorReview}</h2>
              <p className="muted mb-4">
                {d.tasks.submittedBy} {latestSubmission?.author.fullName} ·{" "}
                {formatDateTime(latestSubmission?.createdAt ?? task.createdAt, locale)}
              </p>
              {latestSubmission?.note ? (
                <div className="mb-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-sm text-slate-700 dark:text-slate-300">
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    {d.tasks.submissionNoteLabel}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap">{latestSubmission.note}</p>
                </div>
              ) : null}
              {latestSubmission?.evidenceUrl ? (
                <a
                  href={latestSubmission.evidenceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link mb-4 inline-block text-sm"
                >
                  {d.tasks.openEvidence} ↗
                </a>
              ) : null}
              <form action={reviewSubmissionAction} className="space-y-4">
                <input type="hidden" name="submissionId" value={latestSubmission?.id} />
                <div>
                  <label className="label" htmlFor="comment">
                    {d.tasks.reviewComment}
                  </label>
                  <textarea
                    id="comment"
                    name="comment"
                    className="textarea"
                    placeholder={d.tasks.reviewCommentHint}
                  />
                </div>
                <div className="flex flex-wrap gap-3">
                  <button type="submit" name="decision" value="APPROVED" className="btn-primary">
                    {d.tasks.approve}
                  </button>
                  <button
                    type="submit"
                    name="decision"
                    value="CHANGES_REQUESTED"
                    className="btn-danger"
                  >
                    {d.tasks.requestChanges}
                  </button>
                </div>
              </form>
            </section>
          ) : null}

          <section className="card card-pad">
            <h2 className="section-title mb-4">{d.tasks.submissionHistory}</h2>
            {task.submissions.length === 0 ? (
              <p className="muted">{d.tasks.noSubmissions}</p>
            ) : (
              <div className="space-y-4">
                {task.submissions.map((submission) => (
                  <div key={submission.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Avatar name={submission.author.fullName} />
                        <div>
                          <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {submission.author.fullName}
                          </div>
                          <div className="text-xs text-slate-400 dark:text-slate-500">
                            {formatDateTime(submission.createdAt, locale)}
                          </div>
                        </div>
                      </div>
                      <StatusBadge status={submission.status} d={d} />
                    </div>
                    {submission.note ? (
                      <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
                        {submission.note}
                      </p>
                    ) : null}
                    {submission.evidenceUrl ? (
                      <a
                        href={submission.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link mt-2 inline-block text-sm"
                      >
                        {d.tasks.openEvidence} ↗
                      </a>
                    ) : null}
                    {submission.reviewComment ? (
                      <div className="mt-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3 text-sm text-slate-700 dark:text-slate-300">
                        <div className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                          {d.tasks.reviewComment}
                          {submission.reviewer ? ` · ${submission.reviewer.fullName}` : ""}
                        </div>
                        <p className="mt-1 whitespace-pre-wrap">{submission.reviewComment}</p>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card card-pad" id="comments">
            <h2 className="section-title mb-4">{d.tasks.commentsTitle}</h2>
            {task.comments.length === 0 ? (
              <p className="muted">{d.tasks.noComments}</p>
            ) : (
              <ul className="space-y-4">
                {task.comments.map((comment) => (
                  <li key={comment.id} className="flex items-start gap-3">
                    <Avatar name={comment.author.fullName} />
                    <div className="min-w-0 flex-1 rounded-xl bg-slate-50 dark:bg-slate-800/50 px-3 py-2">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                          {comment.author.fullName}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                          {formatDateTime(comment.createdAt, locale)}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">{comment.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <form action={addTaskCommentAction} className="mt-5 space-y-3">
              <input type="hidden" name="taskId" value={task.id} />
              <textarea
                name="body"
                required
                className="textarea"
                placeholder={d.tasks.commentPlaceholder}
              />
              <SubmitButton className="btn-secondary">{d.tasks.addComment}</SubmitButton>
            </form>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card card-pad">
            <h2 className="section-title mb-3">{d.common.status}</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-500 dark:text-slate-400">{d.common.status}</span>
                <StatusBadge status={task.status} d={d} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-500 dark:text-slate-400">{d.common.priority}</span>
                <StatusBadge status={task.priority} d={d} />
              </div>
              {task.submittedAt ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-500 dark:text-slate-400">{d.tasks.submittedOn}</span>
                  <span className="text-xs text-slate-700 dark:text-slate-300">
                    {formatDateTime(task.submittedAt, locale)}
                  </span>
                </div>
              ) : null}
              {task.approvedAt ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-500 dark:text-slate-400">{d.tasks.approvedOn}</span>
                  <span className="text-xs text-slate-700 dark:text-slate-300">
                    {formatDateTime(task.approvedAt, locale)}
                  </span>
                </div>
              ) : null}
            </div>
          </section>

          {isProfessor ? (
            <section className="card card-pad border-rose-200 dark:border-rose-500/30">
              <h2 className="section-title mb-2 text-rose-700 dark:text-rose-300">
                {d.tasks.deleteTask}
              </h2>
              <p className="muted mb-4">{d.tasks.deleteWarning}</p>
              <form action={deleteTaskAction}>
                <input type="hidden" name="taskId" value={task.id} />
                <ConfirmSubmitButton
                  className="btn-danger w-full"
                  message={d.tasks.deleteWarning}
                >
                  {d.tasks.deleteTask}
                </ConfirmSubmitButton>
              </form>
            </section>
          ) : null}

          <Link href="/tasks" className="btn-secondary w-full">
            {d.tasks.backToTasks}
          </Link>
        </aside>
      </div>
    </div>
  );
}
