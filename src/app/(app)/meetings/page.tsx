import Link from "next/link";

import { createMeetingAction } from "@/app/actions/meetings";
import { SubmitButton } from "@/components/SubmitButton";
import { EmptyState, MessageBanner, PageHeader, StatusBadge } from "@/components/ui";
import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import {
  addDays,
  dayKey,
  formatDateTime,
  parseGroupDateTime,
  toInputDateTime,
} from "@/lib/format";

export default async function MeetingsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string; ok?: string; error?: string }>;
}) {
  const query = await searchParams;
  const { user, group, isProfessor, students, locale, d } = await getContext();

  const meetings = await db.meeting.findMany({
    where: { groupId: group.id },
    include: {
      proposals: { orderBy: { version: "desc" }, include: { responses: true } },
      createdBy: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const now = new Date();
  const upcoming = meetings.filter((meeting) => {
    const active = meeting.proposals.find((proposal) => proposal.isActive);
    return (
      active &&
      active.startsAt > now &&
      !["CANCELLED", "COMPLETED"].includes(meeting.status)
    );
  });
  const past = meetings.filter((meeting) => !upcoming.includes(meeting));

  const showForm = isProfessor && (query.new === "1" || meetings.length === 0);
  const defaultStart = parseGroupDateTime(`${dayKey(addDays(new Date(), 1))}T17:00`);
  const defaultEnd = parseGroupDateTime(`${dayKey(addDays(new Date(), 1))}T18:00`);

  const successText =
    query.ok === "meetingCreated"
      ? d.meetings.meetingCreated
      : query.ok === "meetingConfirmed"
        ? d.meetings.meetingConfirmed
        : undefined;

  const meetingCard = (meeting: (typeof meetings)[number]) => {
    const active = meeting.proposals.find((proposal) => proposal.isActive);
    const available = active?.responses.filter((response) => response.response === "AVAILABLE").length ?? 0;
    const myResponse = active?.responses.find((response) => response.userId === user.id);
    return (
      <Link
        key={meeting.id}
        href={`/meetings/${meeting.id}`}
        className="card block p-5 transition hover:border-brand-300 dark:hover:border-brand-600 hover:bg-brand-50/30 dark:hover:bg-brand-500/10"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{meeting.title}</div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {active ? formatDateTime(active.startsAt, locale) : d.meetings.activeProposalMissing} ·{" "}
              {meeting.durationMin} {d.common.minutes}
            </div>
          </div>
          <StatusBadge status={meeting.status} d={d} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            {available}/{students.length} {d.meetings.available.toLowerCase()}
          </span>
          {meeting.link ? (
            <span className="badge-slate">{d.meetings.meetingLink}</span>
          ) : (
            <span className="badge-amber">{d.meetings.noLink}</span>
          )}
          {!isProfessor && myResponse?.response === "PENDING" ? (
            <span className="badge-amber">{d.dashboard.respondNow}</span>
          ) : null}
        </div>
      </Link>
    );
  };

  return (
    <div>
      <PageHeader
        title={d.meetings.title}
        subtitle={d.meetings.subtitle}
        action={
          isProfessor ? (
            <Link href="/meetings?new=1" className="btn-primary">
              + {d.meetings.scheduleMeeting}
            </Link>
          ) : undefined
        }
      />

      <MessageBanner ok={query.ok} error={query.error} success={successText} d={d} />

      {showForm ? (
        <section className="card card-pad mb-6">
          <h2 className="section-title mb-4">{d.meetings.scheduleMeeting}</h2>
          <form action={createMeetingAction} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="title">
                {d.meetings.meetingTitle}
              </label>
              <input
                id="title"
                name="title"
                required
                maxLength={200}
                className="input"
                placeholder={d.meetings.meetingTitlePlaceholder}
              />
            </div>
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
            <div>
              <label className="label" htmlFor="durationMin">
                {d.meetings.duration}
              </label>
              <select id="durationMin" name="durationMin" className="select" defaultValue="60">
                <option value="15">15 {d.common.minutes}</option>
                <option value="30">30 {d.common.minutes}</option>
                <option value="45">45 {d.common.minutes}</option>
                <option value="60">60 {d.common.minutes}</option>
                <option value="90">90 {d.common.minutes}</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="link">
                {d.meetings.link}
              </label>
              <input
                id="link"
                name="link"
                type="url"
                className="input"
                placeholder="https://meet.google.com/…"
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{d.meetings.linkHint}</p>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="description">
                {d.meetings.description}
              </label>
              <textarea
                id="description"
                name="description"
                className="textarea"
                placeholder={d.meetings.descriptionPlaceholder}
              />
            </div>
            <div className="sm:col-span-2">
              <SubmitButton className="btn-primary">{d.meetings.propose}</SubmitButton>
            </div>
          </form>
        </section>
      ) : null}

      <section className="mb-8">
        <h2 className="section-title mb-3">{d.meetings.upcoming}</h2>
        {upcoming.length === 0 ? (
          <EmptyState
            title={d.meetings.noUpcoming}
            hint={isProfessor ? d.meetings.noMeetingsHint : d.meetings.subtitle}
            action={
              isProfessor ? (
                <Link href="/meetings?new=1" className="btn-primary">
                  + {d.meetings.scheduleMeeting}
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-3">{upcoming.map(meetingCard)}</div>
        )}
      </section>

      <section>
        <h2 className="section-title mb-3">{d.meetings.past}</h2>
        {past.length === 0 ? (
          <p className="muted">{d.meetings.noPast}</p>
        ) : (
          <div className="space-y-3">{past.map(meetingCard)}</div>
        )}
      </section>
    </div>
  );
}
