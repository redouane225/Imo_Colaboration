import Link from "next/link";

import { acceptInviteAction } from "@/app/actions/auth";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { PasswordInput } from "@/components/PasswordInput";
import { SubmitButton } from "@/components/SubmitButton";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { Brand } from "@/components/ui";
import { getLocaleFor } from "@/lib/context";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";

export default async function InvitePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;
  const locale = await getLocaleFor(null);
  const d = getDict(locale);

  const invite = await db.invite.findUnique({
    where: { token },
    include: { group: true },
  });

  const now = new Date();
  const state = !invite
    ? "invalid"
    : invite.acceptedAt
      ? "used"
      : invite.expiresAt <= now
        ? "expired"
        : "valid";
  const valid = state === "valid";

  return (
    <main className="app-bg flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-5 flex items-center justify-between gap-3">
          <Brand name={d.common.appName} tagline={d.common.tagline} compact />
          <div className="flex items-center gap-1">
            <ThemeSwitcher locale={locale} compact />
            <LanguageSwitcher locale={locale} />
          </div>
        </div>

        <div className="card card-pad">
          {!valid || !invite ? (
            <>
              <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                {d.auth.inviteTitle}
              </h1>
              <div className="alert-error mt-4">
                {state === "used"
                  ? `${d.auth.inviteUsed} ${d.auth.inviteUsedHint}`
                  : state === "expired"
                    ? `${d.members.inviteExpired} ${d.auth.inviteExpiredHint}`
                    : d.auth.invalidInvite}
              </div>
              <Link href="/login" className="btn-secondary mt-5 w-full">
                {d.auth.loginCta}
              </Link>
            </>
          ) : (
            <>
              <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                {d.auth.inviteTitle}
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {d.members.inviteFor} <strong>{invite.group.name}</strong> · {invite.email}
              </p>

              {error ? (
                <div className="alert-error mt-4">
                  {error === "password"
                    ? d.errors.passwordTooShort
                    : error === "passwordTooLong"
                      ? d.errors.passwordTooLong
                      : error === "name"
                        ? d.errors.nameRequired
                        : error === "exists"
                          ? d.auth.accountExists
                          : d.errors.missingFields}
                </div>
              ) : null}

              <form action={acceptInviteAction} className="mt-5 space-y-4">
                <input type="hidden" name="token" value={token} />
                <div>
                  <label className="label" htmlFor="fullName">
                    {d.auth.fullName}
                  </label>
                  <input
                    id="fullName"
                    name="fullName"
                    required
                    minLength={2}
                    maxLength={100}
                    className="input"
                    placeholder="Sara Ahmed"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="email">
                    {d.auth.email}
                  </label>
                  <input
                    id="email"
                    value={invite.email}
                    readOnly
                    className="input bg-slate-50 dark:bg-slate-800/50"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="password">
                    {d.auth.password}
                  </label>
                  <PasswordInput
                    id="password"
                    name="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    showLabel={d.auth.showPassword}
                    hideLabel={d.auth.hidePassword}
                  />
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {d.auth.passwordHint}
                  </p>
                </div>
                <SubmitButton className="btn-primary w-full">{d.auth.acceptInvite}</SubmitButton>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
