import { markAllReadAction, markReadAction } from "@/app/actions/notifications";
import { SubmitButton } from "@/components/SubmitButton";
import { EmptyState, MessageBanner, PageHeader } from "@/components/ui";
import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const query = await searchParams;
  const { user, locale, d } = await getContext();

  const notifications = await db.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const unread = notifications.filter((notification) => !notification.readAt).length;

  return (
    <div>
      <PageHeader
        title={d.notifications.title}
        subtitle={`${unread} ${d.notifications.unread.toLowerCase()}`}
        action={
          unread > 0 ? (
            <form action={markAllReadAction}>
              <SubmitButton className="btn-secondary">{d.notifications.markAllRead}</SubmitButton>
            </form>
          ) : undefined
        }
      />

      <MessageBanner ok={query.ok} error={query.error} success={query.ok ? d.notifications.allRead : undefined} d={d} />

      {notifications.length === 0 ? (
        <EmptyState title={d.notifications.empty} />
      ) : (
        <div className="space-y-2">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`card flex flex-col gap-3 p-4 sm:flex-row sm:items-start ${
                notification.readAt ? "opacity-70" : "border-brand-200 dark:border-brand-500/30"
              }`}
            >
              <span
                className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                  notification.readAt ? "bg-slate-300 dark:bg-slate-600" : "bg-brand-500"
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {notification.title}
                  </span>
                  {!notification.readAt ? (
                    <span className="badge-teal">{d.notifications.newBadge}</span>
                  ) : null}
                </div>
                {notification.body ? (
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{notification.body}</p>
                ) : null}
                <div className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                  {formatDateTime(notification.createdAt, locale)}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {notification.link ? (
                  <form action={markReadAction}>
                    <input type="hidden" name="notificationId" value={notification.id} />
                    <SubmitButton className="btn-secondary btn-sm">{d.common.view}</SubmitButton>
                  </form>
                ) : null}
                {!notification.readAt ? (
                  <form action={markReadAction}>
                    <input type="hidden" name="notificationId" value={notification.id} />
                    <SubmitButton className="btn-ghost btn-sm">
                      {d.notifications.markRead}
                    </SubmitButton>
                  </form>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
