import Link from "next/link";

import { acceptInviteAction } from "@/app/actions/auth";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SubmitButton } from "@/components/SubmitButton";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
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

  const valid = invite && !invite.acceptedAt && invite.expiresAt > new Date();

  return (
    <main className="app-bg flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-lg font-semibold text-brand-800 dark:text-brand-200">
              {d.common.appName}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{d.common.tagline}</div>
          </div>
          <div className="flex items-center gap-1">
            <ThemeSwitcher locale={locale} compact />
            <LanguageSwitcher locale={locale} />
          </div>
        </div>

        <div className="card card-pad">
          {!valid ? (
            <>
              <h1 className="text-xl font-semibold text-slate-900">{d.auth.inviteTitle}</h1>
              <div className="alert-error mt-4">{d.auth.invalidInvite}</div>
              <Link href="/login" className="btn-secondary mt-5 w-full">
                {d.auth.loginCta}
              </Link>
            </>
          ) : (
            <>
              <h1 className="text-xl font-semibold text-slate-900">{d.auth.inviteTitle}</h1>
              <p className="mt-1 text-sm text-slate-500">
                {d.members.inviteFor} <strong>{invite.group.name}</strong> · {invite.email}
              </p>

              {error ? (
                <div className="alert-error mt-4">
                  {error === "password"
                    ? d.errors.passwordTooShort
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
                    className="input bg-slate-50"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="password">
                    {d.auth.password}
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className="input"
                  />
                  <p className="mt-1 text-xs text-slate-500">{d.auth.passwordHint}</p>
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
