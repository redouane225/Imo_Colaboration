import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { LoginForm, type DemoAccount } from "@/components/LoginForm";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { Brand } from "@/components/ui";
import { getLocaleFor } from "@/lib/context";
import { getDict } from "@/lib/i18n";

const errorKeys = new Set(["invalid", "missing", "locked", "notmember"]);

const BARS = [26, 42, 36, 68, 56, 90, 110, 102, 131, 157, 142, 182];

function MomentumCard({ fr }: { fr: boolean }) {
  return (
    <div className="rounded-[18px] bg-[#393d32] p-[26px]">
      <div className="flex items-center justify-between gap-3">
        <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#e4ded0]">
          {fr ? "Momentum de la semaine" : "Weekly momentum"}
        </div>
        <span className="rounded-full bg-[#f1bf9d] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#36281e]">
          {fr ? "En direct" : "Live"}
        </span>
      </div>

      <div className="mt-6 flex h-[182px] items-end gap-[7px]">
        {BARS.map((height, index) => {
          const tone =
            index >= 9 ? "bg-[#f1bf9d]" : index >= 5 ? "bg-[#aaa58d]" : "bg-[#777b68]";
          return (
            <div
              key={index}
              className={`flex-1 rounded-[5px] ${tone}`}
              style={{ height: `${(height / 182) * 100}%` }}
            />
          );
        })}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <div className="text-[15px] font-semibold text-[#fffdfa]">
          {fr ? "3/3 étudiants disponibles" : "3/3 students available"}
        </div>
        <div className="text-[11px] font-semibold text-[#e4ded0]">
          {fr ? "Réunion prête" : "Meeting ready"}
        </div>
      </div>
    </div>
  );
}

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

  return (
    <main className="min-h-screen bg-[#fffdfa] dark:bg-slate-950">
      <div className="grid min-h-screen lg:grid-cols-2">
        <section className="relative flex flex-col px-6 py-7 sm:px-10 lg:px-[60px] lg:py-[46px]">
          <div className="flex items-center justify-between gap-3">
            <Brand name="IMO dz" />
            <div className="flex items-center gap-1">
              <ThemeSwitcher locale={locale} compact />
              <LanguageSwitcher locale={locale} />
            </div>
          </div>

          <div className="flex flex-1 items-center justify-center py-10">
            <div className="w-full max-w-[408px]">
              <div className="mb-7">
                <div className="eyebrow mb-3 hidden lg:block">
                  {fr ? "Connexion sécurisée" : "Secure sign in"}
                </div>
                <h1 className="text-[34px] font-bold leading-[1.08] tracking-[-0.04em] text-slate-900 sm:text-[42px] dark:text-slate-50">
                  {d.auth.loginTitle}
                </h1>
                <p className="mt-2 text-[15px] leading-5 text-slate-600 dark:text-slate-400">
                  {d.auth.loginSubtitle}
                </p>
              </div>

              {error ? (
                <div className="alert-error mb-5">
                  {error === "invalid"
                    ? d.auth.invalidCredentials
                    : error === "locked"
                      ? d.errors.tooManyAttempts
                      : error === "notmember"
                        ? (
                            <span>
                              {d.auth.notMember} {d.auth.notMemberHint}
                            </span>
                          )
                        : d.errors.missingFields}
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

              <p className="mt-7 text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
                {fr
                  ? "Accès réservé à l'équipe du projet · Africa/Algiers"
                  : "Team access only · Africa/Algiers"}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span>© 2026 IMO dz</span>
            <span className="font-semibold text-brand-700 dark:text-brand-300">
              {fr ? "Besoin d'aide ? ↗" : "Need help? ↗"}
            </span>
          </div>
        </section>

        <section className="relative hidden overflow-hidden bg-[#262923] px-[60px] py-[54px] text-[#fffdfa] lg:flex lg:flex-col lg:justify-between">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage:
                "linear-gradient(to right, #fffdfa 1px, transparent 1px), linear-gradient(to bottom, #fffdfa 1px, transparent 1px)",
              backgroundSize: "64px 64px",
              maskImage: "radial-gradient(ellipse at 30% 15%, black 10%, transparent 70%)",
              WebkitMaskImage: "radial-gradient(ellipse at 30% 15%, black 10%, transparent 70%)",
            }}
          />

          <div className="relative">
            <span className="inline-flex items-center rounded-full bg-[#3a3d32] px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#f1bf9d]">
              {fr ? "L'espace équipe" : "The team workspace"}
            </span>

            <h2 className="mt-6 max-w-[560px] text-[54px] font-bold leading-[1.05] tracking-[-0.045em] xl:text-[64px]">
              {fr ? (
                <>
                  Le projet avance
                  <br />
                  à trois.
                </>
              ) : (
                <>
                  Good work moves
                  <br />
                  together.
                </>
              )}
            </h2>

            <p className="mt-6 max-w-[520px] text-[17px] leading-[1.45] text-[#d0cdbf]">
              {fr
                ? "Suivez les tâches, voyez qui est disponible et confirmez une réunion seulement quand les trois étudiants sont d'accord."
                : "Track tasks, see who is free, and confirm a meeting only when all three students agree."}
            </p>
          </div>

          <div className="relative">
            <MomentumCard fr={fr} />
          </div>

          <div className="relative flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.1em] text-[#d0cdbf]">
            <span>{fr ? "Progrès / Tâches / Réunions" : "Progress / Tasks / Meetings"}</span>
            <span>01 — {fr ? "Espace" : "Workspace"}</span>
          </div>
        </section>
      </div>
    </main>
  );
}
