import { saveAvailabilityAction } from "@/app/actions/availability";
import { SubmitButton } from "@/components/SubmitButton";
import { Avatar, MessageBanner, PageHeader } from "@/components/ui";
import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import {
  addDays,
  dayKey,
  formatDay,
  minutesToTime,
  parseGroupDateTime,
} from "@/lib/format";

export default async function AvailabilityPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const query = await searchParams;
  const { user, group, isProfessor, students, locale, d } = await getContext();

  const days = Array.from({ length: 14 }, (_, index) => {
    const date = addDays(new Date(), index);
    return { date: dayKey(date), label: formatDay(date, locale) };
  });

  const rows = await db.availability.findMany({
    where: { groupId: group.id, date: { in: days.map((day) => day.date) } },
    include: { user: true },
    orderBy: [{ date: "asc" }, { startMin: "asc" }],
  });

  const own = new Map(
    rows.filter((row) => row.userId === user.id).map((row) => [row.date, row]),
  );

  const successText = query.ok === "availabilitySaved" ? d.availability.availabilitySaved : undefined;

  return (
    <div>
      <PageHeader title={d.availability.title} subtitle={d.availability.subtitle} />

      <MessageBanner ok={query.ok} error={query.error} success={successText} d={d} />

      <div className="alert-info mb-5">{d.availability.hint}</div>

      {isProfessor ? (
        <section className="card card-pad">
          <h2 className="section-title mb-4">{d.availability.groupAvailability}</h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{d.availability.day}</th>
                  <th>{d.availability.studentsFree}</th>
                  <th>{d.availability.freeFrom}</th>
                </tr>
              </thead>
              <tbody>
                {days.map((day) => {
                  const dayRows = rows.filter((row) => row.date === day.date);
                  return (
                    <tr key={day.date}>
                      <td className="font-medium text-slate-800 dark:text-slate-200">{day.label}</td>
                      <td>
                        {dayRows.length === 0 ? (
                          <span className="badge-slate">{d.availability.noDeclared}</span>
                        ) : (
                          <span className="badge-green">
                            {dayRows.length} {d.availability.studentsFree}
                          </span>
                        )}
                      </td>
                      <td>
                        {dayRows.length === 0 ? (
                          <span className="text-slate-400 dark:text-slate-500">—</span>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {dayRows.map((row) => (
                              <span
                                key={row.id}
                                className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-300"
                              >
                                <Avatar name={row.user.fullName} className="h-4 w-4 text-[8px]" />
                                {row.user.fullName.split(" ")[0]} ·{" "}
                                {minutesToTime(row.startMin)}–{minutesToTime(row.endMin)}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <section className="card card-pad">
            <h2 className="section-title mb-1">{d.availability.yourAvailability}</h2>
            <p className="muted mb-4">{d.availability.oneWindowPerDay}</p>
            <form action={saveAvailabilityAction} className="space-y-3">
              {days.map((day) => {
                const current = own.get(day.date);
                return (
                  <div
                    key={day.date}
                    className="grid items-end gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3 sm:grid-cols-[1.2fr_1fr_1fr]"
                  >
                    <div className="text-sm font-medium text-slate-800 dark:text-slate-200">{day.label}</div>
                    <div>
                      <label className="label" htmlFor={`start_${day.date}`}>
                        {d.availability.freeFrom}
                      </label>
                      <input
                        id={`start_${day.date}`}
                        name={`start_${day.date}`}
                        type="time"
                        className="input"
                        defaultValue={current ? minutesToTime(current.startMin) : ""}
                      />
                    </div>
                    <div>
                      <label className="label" htmlFor={`end_${day.date}`}>
                        {d.availability.freeTo}
                      </label>
                      <input
                        id={`end_${day.date}`}
                        name={`end_${day.date}`}
                        type="time"
                        className="input"
                        defaultValue={current ? minutesToTime(current.endMin) : ""}
                      />
                    </div>
                  </div>
                );
              })}
              <SubmitButton className="btn-primary">{d.availability.saveAll}</SubmitButton>
            </form>
          </section>

          <aside className="space-y-4">
            <section className="card card-pad">
              <h2 className="section-title mb-3">{d.availability.groupAvailability}</h2>
              <div className="space-y-3">
                {days.slice(0, 7).map((day) => {
                  const dayRows = rows.filter((row) => row.date === day.date);
                  return (
                    <div key={day.date}>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-medium text-slate-700 dark:text-slate-300">{day.label}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {dayRows.length}/{students.length} {d.availability.studentsFree}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {dayRows.length === 0 ? (
                          <span className="text-xs text-slate-400 dark:text-slate-500">{d.availability.noDeclared}</span>
                        ) : (
                          dayRows.map((row) => (
                            <span key={row.id} className="badge-slate text-[11px]">
                              {row.user.fullName.split(" ")[0]}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <div className="card card-pad">
              <h2 className="section-title mb-2">{d.availability.legend}</h2>
              <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  {d.availability.free}
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                  {d.availability.noDeclared}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
