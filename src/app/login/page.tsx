import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { LoginForm, type DemoAccount } from "@/components/LoginForm";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { getLocaleFor } from "@/lib/context";
import { getDict } from "@/lib/i18n";

const errorKeys = new Set(["invalid", "missing"]);

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const locale = await getLocaleFor(null);
  const d = getDict(locale);
  const error = params.error && errorKeys.has(params.error) ? params.error : null;
  const fr = locale === "fr";
  const showDemoAccounts = process.env.SHOW_DEMO_ACCOUNTS === "true";

  const accounts: DemoAccount[] = showDemoAccounts
    ? [
        { email: "professor@imo.dz", password: "prof1234", label: d.status.professor, initials: "PR" },
        { email: "sara@imo.dz", password: "student123", label: d.status.student, initials: "SA" },
        { email: "omar@imo.dz", password: "student123", label: d.status.student, initials: "OB" },
        { email: "lina@imo.dz", password: "student123", label: d.status.student, initials: "LC" },
      ]
    : [];

  const features = fr
    ? [
        "Tâches par catégorie, soumissions et validation du professeur.",
        "Réunions confirmées uniquement quand les 3 étudiants sont disponibles.",
        "Disponibilités, commentaires et preuves de travail au même endroit.",
      ]
    : [
        "Tasks by category, submissions and professor verification.",
        "Meetings confirmed only when all 3 students are available.",
        "Availability, comments and work evidence in one private space.",
      ];

  return (
    <main className="app-bg min-h-screen">
      <div className="mx-auto grid min-h-screen max-w-[1280px] lg:grid-cols-[1.08fr_0.92fr]">
        <section className="relative hidden overflow-hidden bg-slate-950 p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.16]"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.18) 1px, transparent 1px)",
              backgroundSize: "52px 52px",
              maskImage: "radial-gradient(ellipse at 30% 20%, black 20%, transparent 75%)",
              WebkitMaskImage: "radial-gradient(ellipse at 30% 20%, black 20%, transparent 75%)",
            }}
          />
          <div className="pointer-events-none absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-brand-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />

          <div className="relative">
            <div className="inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold backdrop-blur">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-white text-brand-800">
                IMO
              </span>
              {d.common.appName}
            </div>

            <div className="mt-14 max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-200">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-300" />
                {fr ? "Espace privé de projet" : "Private project space"}
              </span>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.12] tracking-tight xl:text-5xl">
                {fr
                  ? "Le projet avance quand chacun sait quoi faire."
                  : "A project moves forward when everyone knows what to do."}
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-300">
                {fr
                  ? "Un seul espace pour suivre les tâches, vérifier le travail et organiser les réunions — sans perdre le fil."
                  : "One place to track tasks, verify work and organise meetings — without losing the thread."}
              </p>
            </div>

            <ul className="mt-10 space-y-4">
              {features.map((feature) => (
                <li key={feature} className="flex items-start gap-3 text-sm text-slate-300">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-400/15 text-brand-300">
                    <svg
                      viewBox="0 0 24 24"
                      className="h-3.5 w-3.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m5 12 4 4L19 6" />
                    </svg>
                  </span>
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mt-12 rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {fr ? "Prochaine réunion" : "Next meeting"}
                </div>
                <div className="mt-1 text-sm font-semibold text-white">
                  {fr ? "Revue du sprint 2" : "Sprint 2 review"}
                </div>
              </div>
              <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
                {fr ? "À confirmer" : "To confirm"}
              </span>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <div className="flex -space-x-2">
                {["SA", "OB", "LC"].map((initials) => (
                  <span
                    key={initials}
                    className="grid h-8 w-8 place-items-center rounded-full border-2 border-slate-950 bg-slate-800 text-[10px] font-bold text-slate-200"
                  >
                    {initials}
                  </span>
                ))}
              </div>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-2/3 rounded-full bg-brand-400" />
              </div>
              <span className="text-xs font-semibold text-brand-200">2/3</span>
            </div>
            <p className="mt-3 text-xs text-slate-400">
              {fr
                ? "La confirmation reste bloquée jusqu'à l'accord des 3 étudiants."
                : "Confirmation stays locked until all 3 students agree."}
            </p>
          </div>
        </section>

        <section className="relative flex flex-col border-slate-200 bg-white px-5 py-7 sm:px-10 lg:border-l lg:px-14 lg:py-10 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center justify-between gap-3">
            <div className="lg:hidden">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-900 text-xs font-bold text-white dark:bg-white dark:text-slate-900">
                  IMO
                </span>
                <div>
                  <div className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                    {d.common.appName}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{d.common.tagline}</div>
                </div>
              </div>
            </div>
            <div className="ml-auto flex items-center gap-1">
              <ThemeSwitcher locale={locale} compact />
              <LanguageSwitcher locale={locale} />
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
            <div className="mb-8">
              <div className="hidden items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-700 lg:flex dark:text-brand-300">
                <span className="h-px w-7 bg-brand-500/60" />
                {fr ? "Connexion sécurisée" : "Secure sign in"}
              </div>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                {d.auth.loginTitle}
              </h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{d.auth.loginSubtitle}</p>
            </div>

            {error ? (
              <div className="alert-error">
                {error === "invalid" ? d.auth.invalidCredentials : d.errors.missingFields}
              </div>
            ) : null}

            <LoginForm
              accounts={accounts}
              labels={{
                email: d.auth.email,
                password: d.auth.password,
                signIn: d.auth.signIn,
                demoTitle: d.auth.demoTitle,
                demoHint: d.auth.demoHint,
                showPassword: fr ? "Afficher le mot de passe" : "Show password",
                hidePassword: fr ? "Masquer le mot de passe" : "Hide password",
                quickFill: fr ? "Remplir" : "Fill",
              }}
            />

            <p className="mt-8 text-center text-xs text-slate-400 dark:text-slate-500">
              {d.common.appName} · {d.common.timezone}: Africa/Algiers ·{" "}
              {fr ? "Accès réservé à l'équipe" : "Team access only"}
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
