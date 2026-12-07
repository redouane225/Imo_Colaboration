import { updateSettingsAction } from "@/app/actions/settings";
import { SubmitButton } from "@/components/SubmitButton";
import { MessageBanner, PageHeader, StatusBadge } from "@/components/ui";
import { getContext } from "@/lib/context";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const query = await searchParams;
  const { user, isProfessor, d } = await getContext();

  const successText = query.ok === "saved" ? d.settings.saved : undefined;

  return (
    <div>
      <PageHeader title={d.settings.title} subtitle={d.settings.subtitle} />

      <MessageBanner ok={query.ok} error={query.error} success={successText} d={d} />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card card-pad">
          <h2 className="section-title mb-4">{d.settings.profile}</h2>
          <form action={updateSettingsAction} className="space-y-4">
            <div>
              <label className="label" htmlFor="fullName">
                {d.settings.name}
              </label>
              <input
                id="fullName"
                name="fullName"
                required
                minLength={2}
                defaultValue={user.fullName}
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor="email">
                {d.settings.emailLabel}
              </label>
              <input id="email" value={user.email} readOnly className="input bg-slate-50 dark:bg-slate-800/50" />
            </div>
            <div>
              <label className="label" htmlFor="locale">
                {d.settings.language}
              </label>
              <select id="locale" name="locale" defaultValue={user.locale} className="select">
                <option value="fr">{d.common.french}</option>
                <option value="en">{d.common.english}</option>
              </select>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{d.settings.localeHint}</p>
            </div>
            <SubmitButton className="btn-primary">{d.settings.save}</SubmitButton>
          </form>
        </section>

        <aside className="space-y-4">
          <section className="card card-pad">
            <h2 className="section-title mb-3">{d.settings.account}</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">{d.settings.roleLabel}</span>
                <StatusBadge status={isProfessor ? "PROFESSOR" : "STUDENT"} d={d} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">{d.settings.timezone}</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">Africa/Algiers</span>
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{d.settings.timezoneHint}</p>
          </section>

          <div className="alert-info text-sm">{d.settings.languageHint}</div>
        </aside>
      </div>
    </div>
  );
}
