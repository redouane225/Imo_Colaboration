import { headers } from "next/headers";

import {
  inviteMemberAction,
  removeMemberAction,
  resetMemberPasswordAction,
  revokeInviteAction,
} from "@/app/actions/members";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { CopyButton } from "@/components/CopyButton";
import { PasswordInput } from "@/components/PasswordInput";
import { SubmitButton } from "@/components/SubmitButton";
import { Avatar, MessageBanner, PageHeader, StatusBadge } from "@/components/ui";
import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { canonicalBaseUrl } from "@/lib/url";

export default async function MembersPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string; invite?: string }>;
}) {
  const query = await searchParams;
  const { group, isProfessor, locale, d } = await getContext();

  if (!isProfessor) {
    return (
      <div>
        <PageHeader title={d.members.title} subtitle={d.members.subtitle} />
        <div className="alert-info">{d.members.professorOnly}</div>
      </div>
    );
  }

  const invites = await db.invite.findMany({
    where: { groupId: group.id, acceptedAt: null },
    orderBy: { createdAt: "desc" },
  });

  const headerList = await headers();
  const host = headerList.get("host") ?? "localhost:3000";
  const proto = headerList.get("x-forwarded-proto") ?? "http";
  const baseUrl = canonicalBaseUrl({
    appUrl: process.env.APP_URL,
    vercelProductionUrl: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    proto,
    host,
  });

  const successText =
    query.ok === "memberRemoved"
      ? d.members.memberRemoved
      : query.ok === "memberAdded"
        ? d.members.memberAdded
        : query.ok === "inviteRevoked"
          ? d.members.inviteRevoked
          : query.ok === "passwordReset"
            ? d.members.passwordResetDone
            : undefined;

  return (
    <div>
      <PageHeader title={d.members.title} subtitle={d.members.subtitle} />

      <MessageBanner ok={query.ok} error={query.error} success={successText} d={d} />

      {query.invite ? (
        <section className="card card-pad mb-6 border-brand-200 dark:border-brand-500/30">
          <h2 className="section-title mb-1">{d.members.inviteCreated}</h2>
          <p className="muted mb-3">{d.members.inviteHint}</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              readOnly
              value={`${baseUrl}/invite/${query.invite}`}
              className="input font-mono text-xs"
            />
            <CopyButton
              value={`${baseUrl}/invite/${query.invite}`}
              label={d.members.copyLink}
              copiedLabel={d.common.copied}
              className="btn-secondary shrink-0"
            />
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{d.members.copyHint}</p>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="card card-pad">
          <h2 className="section-title mb-4">{d.members.membersList}</h2>

          <div className="mb-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <Avatar name={group.professor.fullName} />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {group.professor.fullName}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{group.professor.email}</div>
            </div>
            <StatusBadge status="PROFESSOR" d={d} />
          </div>

          <div className="space-y-3">
            {group.members.map((member) => (
              <div
                key={member.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Avatar name={member.user.fullName} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {member.user.fullName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{member.user.email}</div>
                    <div className="text-xs text-slate-400 dark:text-slate-500">
                      {d.members.joined} {formatDate(member.joinedAt, locale)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={member.role} d={d} />
                    <form action={removeMemberAction}>
                      <input type="hidden" name="membershipId" value={member.id} />
                      <ConfirmSubmitButton
                        className="btn-ghost btn-sm text-rose-600"
                        message={d.members.removeConfirm}
                      >
                        {d.members.remove}
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                </div>

                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-medium text-brand-700 dark:text-brand-300">
                    {d.members.resetPassword}
                  </summary>
                  <form
                    action={resetMemberPasswordAction}
                    className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-start"
                  >
                    <input type="hidden" name="membershipId" value={member.id} />
                    <div className="flex-1">
                      <PasswordInput
                        id={`reset-password-${member.id}`}
                        name="password"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={72}
                        placeholder={d.members.tempPasswordPlaceholder}
                        showLabel={d.auth.showPassword}
                        hideLabel={d.auth.hidePassword}
                      />
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {d.members.resetPasswordHint}
                      </p>
                    </div>
                    <SubmitButton className="btn-secondary btn-sm shrink-0">
                      {d.members.resetPasswordButton}
                    </SubmitButton>
                  </form>
                </details>
              </div>
            ))}
          </div>
        </section>

        <aside className="space-y-6">
          <section className="card card-pad">
            <h2 className="section-title mb-4">{d.members.inviteMember}</h2>
            <form action={inviteMemberAction} className="space-y-3">
              <div>
                <label className="label" htmlFor="email">
                  {d.members.email}
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className="input"
                  placeholder="etudiant@exemple.dz"
                />
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{d.members.inviteEmailHint}</p>
              </div>
              <SubmitButton className="btn-primary w-full">{d.members.createInvite}</SubmitButton>
            </form>
          </section>

          <section className="card card-pad">
            <h2 className="section-title mb-3">{d.members.pendingInvites}</h2>
            {invites.length === 0 ? (
              <p className="muted">{d.members.noInvites}</p>
            ) : (
              <div className="space-y-3">
                {invites.map((invite) => {
                  const expired = invite.expiresAt <= new Date();
                  const link = `${baseUrl}/invite/${invite.token}`;
                  return (
                    <div key={invite.id} className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                          {invite.email}
                        </div>
                        {expired ? <span className="badge-slate">{d.members.expired}</span> : null}
                      </div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {d.members.expiresOn} {formatDate(invite.expiresAt, locale)}
                      </div>
                      <input
                        readOnly
                        value={link}
                        className="input mt-2 font-mono text-[11px]"
                      />
                      <div className="mt-2 flex flex-wrap gap-2">
                        <CopyButton
                          value={link}
                          label={d.members.copyLink}
                          copiedLabel={d.common.copied}
                          className={expired ? "btn-ghost btn-sm" : "btn-secondary btn-sm"}
                        />
                        <form action={revokeInviteAction}>
                          <input type="hidden" name="inviteId" value={invite.id} />
                          <ConfirmSubmitButton
                            className="btn-ghost btn-sm text-rose-600"
                            message={d.members.revokeConfirm}
                          >
                            {d.members.revokeInvite}
                          </ConfirmSubmitButton>
                        </form>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
