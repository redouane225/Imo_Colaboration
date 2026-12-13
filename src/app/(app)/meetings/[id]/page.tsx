import Link from "next/link";
import { notFound } from "next/navigation";

import {
  acceptSuggestionAction,
  addMeetingCommentAction,
  cancelMeetingAction,
  completeMeetingAction,
  confirmMeetingAction,
  rescheduleMeetingAction,
  respondMeetingAction,
} from "@/app/actions/meetings";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { SubmitButton } from "@/components/SubmitButton";
import { Avatar, BackLink, MessageBanner, PageHeader, StatusBadge } from "@/components/ui";
import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import {
  addDays,
  dayKey,
  formatDateTime,
  parseGroupDateTime,
  toInputDateTime,
} from "@/lib/format";

export default async function MeetingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const { user, group, isProfessor, students, locale, d } = await getContext();

  const meeting = await db.meeting.findFirst({
    where: { id, groupId: group.id },
    include: {
      createdBy: true,
      proposals: {
        orderBy: { version: "desc" },
        include: { responses: { include: { user: true } } },
      },
      comments: { orderBy: { createdAt: "asc" }, include: { author: true } },
    },
  });

  if (!meeting) notFound();

  const active = meeting.proposals.find((proposal) => proposal.isActive) ?? meeting.proposals[0];
  const myResponse = active?.responses.find((response) => response.userId === user.id);
  const isStudentParticipant = students.some((student) => student.userId === user.id);
  const currentStudentIds = new Set(students.map((student) => student.userId));
  const currentResponses =
    active?.responses.filter((response) => currentStudentIds.has(response.userId)) ?? [];
  const allAvailable =
    students.length > 0 &&
    currentResponses.length === students.length &&
    currentResponses.every((response) => response.response === "AVAILABLE");
  const canConfirm =
    isProfessor &&
    allAvailable &&
    !!meeting.link &&
    !["CONFIRMED", "CANCELLED", "COMPLETED"].includes(meeting.status);
  const canRespond =
    isStudentParticipant &&
    !!active &&
    !["CONFIRMED", "CANCELLED", "COMPLETED"].includes(meeting.status);

  const suggestions = currentResponses.filter(
    (response) => response.suggestedStartsAt && response.suggestedEndsAt,
  );

  const defaultStart = parseGroupDateTime(`${dayKey(addDays(new Date(), 1))}T17:00`);
  const defaultEnd = parseGroupDateTime(`${dayKey(addDays(new Date(), 1))}T18:00`);

  const successText =
    query.ok === "meetingCreated"
      ? d.meetings.meetingCreated
      : query.ok === "responseSaved"
        ? d.meetings.responseSaved
        : query.ok === "meetingConfirmed"
          ? d.meetings.meetingConfirmed
          : query.ok === "meetingRescheduled"
            ? d.meetings.meetingRescheduled
            : query.ok === "meetingCancelled"
              ? d.meetings.meetingCancelled
              : query.ok === "meetingCompleted"
                ? d.meetings.meetingCompleted
                : undefined;

  const responseLabel: Record<string, string> = {
    PENDING: d.status.pending,
    AVAILABLE: d.status.available,
    TENTATIVE: d.status.tentative,
    UNAVAILABLE: d.status.unavailable,
  };

  return (
    <div>
      <BackLink href="/meetings" label={d.nav.meetings} />
      <PageHeader
        title={meeting.title}
        subtitle={`${d.meetings.organizer}: ${meeting.createdBy.fullName}`}
        action={<StatusBadge status={meeting.status} d={d} />}
      />

      <MessageBanner ok={query.ok} error={query.error} success={successText} d={d} />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <section className="card card-pad">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  {d.meetings.currentProposal}
                </div>
                <div className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                  {active ? formatDateTime(active.startsAt, locale) : d.meetings.activeProposalMissing}
                </div>
                {active ? (
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {d.meetings.endsAt}: {formatDateTime(active.endsAt, locale)}
                  </div>
                ) : null}
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  {d.meetings.durationLabel}
                </div>
                <div className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                  {meeting.durationMin} {d.common.minutes}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {d.meetings.proposalVersion} v{active?.version ?? 1}
                </div>
              </div>
            </div>

            {meeting.description ? (
              <p className="mt-4 whitespace-pre-wrap border-t border-slate-100 dark:border-slate-800 pt-4 text-sm text-slate-700 dark:text-slate-300">
                {meeting.description}
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
              {meeting.link ? (
                <a
                  href={meeting.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                >
                  {d.meetings.openLink} ↗
                </a>
              ) : (
                <span className="badge-amber">{d.meetings.noLink}</span>
              )}
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {d.meetings.hardBlockNote}
              </span>
            </div>
          </section>

          <section className="card card-pad">
            <h2 className="section-title mb-1">{d.meetings.responseMatrix}</h2>
            <p className="muted mb-4">{d.meetings.requiredStudents}</p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{d.meetings.student}</th>
                    <th>{d.meetings.response}</th>
                    <th>{d.meetings.comment}</th>
                    <th>{d.meetings.suggestedTime}</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => {
                    const response = active?.responses.find(
                      (item) => item.userId === student.userId,
                    );
                    return (
                      <tr key={student.id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <Avatar name={student.user.fullName} />
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {student.user.fullName}
                            </span>
                          </div>
                        </td>
                        <td>
                          <StatusBadge status={response?.response ?? "PENDING"} d={d} />
                        </td>
                        <td className="max-w-[220px] whitespace-pre-wrap text-slate-600 dark:text-slate-400">
                          {response?.comment ?? "—"}
                        </td>
                        <td>
                          {response?.suggestedStartsAt && response?.suggestedEndsAt ? (
                            <div className="space-y-2">
                              <div className="text-xs text-slate-700 dark:text-slate-300">
                                {formatDateTime(response.suggestedStartsAt, locale)}
                              </div>
                              {isProfessor &&
                              !["CONFIRMED", "CANCELLED", "COMPLETED"].includes(meeting.status) ? (
                                <form action={acceptSuggestionAction}>
                                  <input type="hidden" name="meetingId" value={meeting.id} />
                                  <input type="hidden" name="responseId" value={response.id} />
                                  <SubmitButton className="btn-secondary btn-sm">
                                    {d.meetings.useSuggestedTime}
                                  </SubmitButton>
                                </form>
                              ) : null}
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {canRespond ? (
            <section className="card card-pad">
              <h2 className="section-title mb-1">{d.meetings.yourResponse}</h2>
              <p className="muted mb-4">{d.meetings.respondHint}</p>
              <form action={respondMeetingAction} className="space-y-4">
                <input type="hidden" name="meetingId" value={meeting.id} />
                <input type="hidden" name="proposalId" value={active?.id ?? ""} />

                <div className="grid gap-2 sm:grid-cols-3">
                  {[
                    { value: "AVAILABLE", label: d.status.available, className: "peer-checked:border-emerald-400 peer-checked:bg-emerald-50 dark:peer-checked:bg-emerald-500/15" },
                    { value: "TENTATIVE", label: d.status.tentative, className: "peer-checked:border-amber-400 peer-checked:bg-amber-50 dark:peer-checked:bg-amber-500/15" },
                    { value: "UNAVAILABLE", label: d.status.unavailable, className: "peer-checked:border-rose-400 peer-checked:bg-rose-50 dark:peer-checked:bg-rose-500/15" },
                  ].map((option) => (
                    <label
                      key={option.value}
                      className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-3 text-sm font-medium text-slate-700 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${option.className}`}
                    >
                      <input
                        type="radio"
                        name="response"
                        value={option.value}
                        defaultChecked={
                          myResponse
                            ? myResponse.response === option.value
                            : option.value === "AVAILABLE"
                        }
                        className="h-4 w-4 accent-brand-600"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>

                <div>
                  <label className="label" htmlFor="comment">
                    {d.meetings.comment}
                  </label>
                  <textarea
                    id="comment"
                    name="comment"
                    className="textarea"
                    defaultValue={myResponse?.comment ?? ""}
                    placeholder={d.meetings.commentRequiredUnavailable}
                  />
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {d.meetings.commentRequiredUnavailable}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                  <div className="text-sm font-medium text-slate-700 dark:text-slate-300">{d.meetings.suggestTime}</div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{d.meetings.suggestHint}</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="suggestedStartsAt">
                        {d.meetings.startTime}
                      </label>
                      <input
                        id="suggestedStartsAt"
                        name="suggestedStartsAt"
                        type="datetime-local"
                        className="input"
                        defaultValue={
                          myResponse?.suggestedStartsAt
                            ? toInputDateTime(myResponse.suggestedStartsAt)
                            : undefined
                        }
                      />
                    </div>
                    <div>
                      <label className="label" htmlFor="suggestedEndsAt">
                        {d.meetings.endTime}
                      </label>
                      <input
                        id="suggestedEndsAt"
                        name="suggestedEndsAt"
                        type="datetime-local"
                        className="input"
                        defaultValue={
                          myResponse?.suggestedEndsAt
                            ? toInputDateTime(myResponse.suggestedEndsAt)
                            : undefined
                        }
                      />
                    </div>
                  </div>
                </div>

                <SubmitButton className="btn-primary">{d.meetings.respond}</SubmitButton>
              </form>
            </section>
          ) : null}

          {meeting.proposals.length > 1 ? (
            <section className="card card-pad">
              <h2 className="section-title mb-4">{d.meetings.proposalHistory}</h2>
              <div className="space-y-3">
                {meeting.proposals.map((proposal) => {
                  const available = proposal.responses.filter(
                    (response) => response.response === "AVAILABLE",
                  ).length;
                  return (
                    <div
                      key={proposal.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3"
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                          {d.meetings.proposalVersion} v{proposal.version} ·{" "}
                          {formatDateTime(proposal.startsAt, locale)}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {available}/{students.length} {d.status.available.toLowerCase()}
                        </div>
                      </div>
                      {proposal.isActive ? (
                        <span className="badge-teal">{d.meetings.currentProposal}</span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          <section className="card card-pad" id="comments">
            <h2 className="section-title mb-4">{d.common.comments}</h2>
            {meeting.comments.length === 0 ? (
              <p className="muted">{d.tasks.noComments}</p>
            ) : (
              <ul className="space-y-4">
                {meeting.comments.map((comment) => (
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
            <form action={addMeetingCommentAction} className="mt-5 space-y-3">
              <input type="hidden" name="meetingId" value={meeting.id} />
              <textarea
                name="body"
                required
                className="textarea"
                placeholder={d.tasks.commentPlaceholder}
              />
              <SubmitButton className="btn-secondary">{d.common.send}</SubmitButton>
            </form>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card card-pad">
            <h2 className="section-title mb-3">{d.common.status}</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-500 dark:text-slate-400">{d.meetings.statusLabel}</span>
                <StatusBadge status={meeting.status} d={d} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-500 dark:text-slate-400">{d.meetings.requiredStudents}</span>
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{students.length}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-500 dark:text-slate-400">{d.status.available}</span>
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {currentResponses.filter((response) => response.response === "AVAILABLE").length}
                </span>
              </div>
              {meeting.confirmedAt ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-500 dark:text-slate-400">{d.meetings.confirmed}</span>
                  <span className="text-xs text-slate-700 dark:text-slate-300">
                    {formatDateTime(meeting.confirmedAt, locale)}
                  </span>
                </div>
              ) : null}
            </div>
          </section>

          {isProfessor ? (
            <>
              <section className="card card-pad border-brand-200 dark:border-brand-500/30">
                <h2 className="section-title mb-2">{d.meetings.confirmMeeting}</h2>
                {meeting.status === "CANCELLED" || meeting.status === "COMPLETED" ? (
                  <p className="muted">{d.meetings.noFurtherActions}</p>
                ) : meeting.status === "CONFIRMED" ? (
                  <p className="muted">{d.meetings.confirmSuccess}</p>
                ) : (
                  <>
                    <p className="muted mb-4">
                      {allAvailable ? d.meetings.allAvailable : d.meetings.confirmBlockedHint}
                    </p>
                    {!meeting.link ? (
                      <div className="alert-error mb-3">{d.errors.meetingLinkRequired}</div>
                    ) : null}
                    <form action={confirmMeetingAction}>
                      <input type="hidden" name="meetingId" value={meeting.id} />
                      <button
                        type="submit"
                        className="btn-primary w-full"
                        disabled={!canConfirm}
                      >
                        {d.meetings.confirmMeeting}
                      </button>
                    </form>
                  </>
                )}
              </section>

              {!["CANCELLED", "COMPLETED"].includes(meeting.status) ? (
                <section className="card card-pad">
                  <h2 className="section-title mb-3">{d.meetings.rescheduleTitle}</h2>
                  <form action={rescheduleMeetingAction} className="space-y-3">
                    <input type="hidden" name="meetingId" value={meeting.id} />
                    <div>
                      <label className="label" htmlFor="startsAt">
                        {d.meetings.startTime}
                      </label>
                      <input
                        id="startsAt"
                        name="startsAt"
                        type="datetime-local"
                        required
                        className="input"
                        defaultValue={defaultStart ? toInputDateTime(defaultStart) : undefined}
                      />
                    </div>
                    <div>
                      <label className="label" htmlFor="endsAt">
                        {d.meetings.endTime}
                      </label>
                      <input
                        id="endsAt"
                        name="endsAt"
                        type="datetime-local"
                        required
                        className="input"
                        defaultValue={defaultEnd ? toInputDateTime(defaultEnd) : undefined}
                      />
                    </div>
                    <SubmitButton className="btn-secondary w-full">
                      {d.meetings.reschedule}
                    </SubmitButton>
                  </form>
                </section>
              ) : null}

              {!["CANCELLED", "COMPLETED"].includes(meeting.status) && suggestions.length > 0 ? (
                <section className="card card-pad">
                  <h2 className="section-title mb-3">{d.meetings.suggestedTimes}</h2>
                  <div className="space-y-3">
                    {suggestions.map((suggestion) => (
                      <div key={suggestion.id} className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3">
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {d.meetings.suggestedBy} {suggestion.user.fullName}
                        </div>
                        <div className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                          {suggestion.suggestedStartsAt
                            ? formatDateTime(suggestion.suggestedStartsAt, locale)
                            : ""}
                        </div>
                        <form action={acceptSuggestionAction} className="mt-2">
                          <input type="hidden" name="meetingId" value={meeting.id} />
                          <input type="hidden" name="responseId" value={suggestion.id} />
                          <SubmitButton className="btn-secondary btn-sm">
                            {d.meetings.acceptSuggestion}
                          </SubmitButton>
                        </form>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {meeting.status === "CONFIRMED" ? (
                <section className="card card-pad">
                  <form action={completeMeetingAction}>
                    <input type="hidden" name="meetingId" value={meeting.id} />
                    <SubmitButton className="btn-secondary w-full">
                      {d.meetings.markCompleted}
                    </SubmitButton>
                  </form>
                </section>
              ) : null}

              {!["CANCELLED", "COMPLETED"].includes(meeting.status) ? (
                <section className="card card-pad border-rose-200 dark:border-rose-500/30">
                  <h2 className="section-title mb-2 text-rose-700 dark:text-rose-300">
                    {d.meetings.cancelTitle}
                  </h2>
                  <p className="muted mb-3">{d.meetings.cancelHint}</p>
                  <form action={cancelMeetingAction} className="space-y-3">
                    <input type="hidden" name="meetingId" value={meeting.id} />
                    <textarea
                      name="reason"
                      required
                      className="textarea"
                      placeholder={d.meetings.cancelReason}
                    />
                    <ConfirmSubmitButton
                      className="btn-danger w-full"
                      message={d.meetings.cancelConfirm}
                    >
                      {d.meetings.cancelMeeting}
                    </ConfirmSubmitButton>
                  </form>
                </section>
              ) : null}
            </>
          ) : (
            <section className="card card-pad">
              <h2 className="section-title mb-3">{d.meetings.yourResponse}</h2>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-500 dark:text-slate-400">{d.common.status}</span>
                <StatusBadge status={myResponse?.response ?? "PENDING"} d={d} />
              </div>
              <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {responseLabel[myResponse?.response ?? "PENDING"]}
              </div>
            </section>
          )}

          <Link href="/meetings" className="btn-secondary w-full">
            {d.nav.meetings}
          </Link>
        </aside>
      </div>
    </div>
  );
}
