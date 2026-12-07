import Link from "next/link";

import type { Dict } from "@/lib/i18n";

/** Two-bar brand mark inspired by the "tandem" reference. */
export function BrandMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-[10px] bg-brand-600 shadow-sm ${className}`}
      aria-hidden="true"
    >
      <span className="flex h-full items-center justify-center gap-[3px]">
        <span className="h-[34%] w-[4px] rounded-[2px] bg-[#fffdfa]" />
        <span className="h-[56%] w-[4px] rounded-[2px] bg-brand-200" />
      </span>
    </span>
  );
}

export function Brand({
  name = "IMO dz",
  tagline,
  compact = false,
}: {
  name?: string;
  tagline?: string;
  compact?: boolean;
}) {
  return (
    <span className="flex items-center gap-3">
      <BrandMark className={compact ? "h-8 w-8" : "h-9 w-9"} />
      <span className="min-w-0">
        <span className="block text-[19px] font-bold leading-none tracking-tight text-slate-900 dark:text-slate-50">
          {name}
          <span className="text-brand-600 dark:text-brand-400">.</span>
        </span>
        {tagline ? (
          <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{tagline}</span>
        ) : null}
      </span>
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  action,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? <div className="eyebrow mb-2">{eyebrow}</div> : null}
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-slate-900 sm:text-[32px] dark:text-slate-50">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap gap-2">{action}</div> : null}
    </div>
  );
}

const badgeClasses: Record<string, string> = {
  slate: "badge-slate",
  teal: "badge-teal",
  blue: "badge-blue",
  amber: "badge-amber",
  rose: "badge-rose",
  green: "badge-green",
};

function statusMeta(status: string): { key: string; color: string } {
  const map: Record<string, { key: string; color: string }> = {
    TODO: { key: "todo", color: "slate" },
    IN_PROGRESS: { key: "inProgress", color: "blue" },
    SUBMITTED: { key: "submitted", color: "amber" },
    CHANGES_REQUESTED: { key: "changesRequested", color: "rose" },
    APPROVED: { key: "approved", color: "green" },
    PENDING: { key: "pending", color: "slate" },
    AVAILABLE: { key: "available", color: "green" },
    TENTATIVE: { key: "tentative", color: "amber" },
    UNAVAILABLE: { key: "unavailable", color: "rose" },
    CONFIRMED: { key: "confirmed", color: "green" },
    AWAITING_RESPONSES: { key: "awaitingResponses", color: "amber" },
    NEEDS_RESCHEDULE: { key: "needsReschedule", color: "rose" },
    READY_TO_CONFIRM: { key: "readyToConfirm", color: "teal" },
    CANCELLED: { key: "cancelled", color: "slate" },
    COMPLETED: { key: "completed", color: "blue" },
    DRAFT: { key: "draft", color: "slate" },
    LOW: { key: "low", color: "slate" },
    MEDIUM: { key: "medium", color: "amber" },
    HIGH: { key: "high", color: "rose" },
    LEADER: { key: "leader", color: "teal" },
    MEMBER: { key: "member", color: "slate" },
    PROFESSOR: { key: "professor", color: "teal" },
    STUDENT: { key: "student", color: "blue" },
  };
  return map[status] ?? { key: "pending", color: "slate" };
}

export function StatusBadge({ status, d }: { status: string; d: Dict }) {
  const meta = statusMeta(status);
  const labels = d.status as unknown as Record<string, string>;
  const label = labels[meta.key] ?? status;
  return <span className={badgeClasses[meta.color] ?? "badge-slate"}>{label}</span>;
}

export function ProgressBar({
  value,
  label,
  hint,
  tone = "brand",
}: {
  value: number;
  label?: string;
  hint?: string;
  tone?: "brand" | "amber" | "slate";
}) {
  const colors = {
    brand: "bg-brand-500",
    amber: "bg-amber-500",
    slate: "bg-slate-400",
  };
  return (
    <div>
      {label || hint ? (
        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-400">{label}</span>
          <span className="text-slate-400 dark:text-slate-500">{hint ?? `${value}%`}</span>
        </div>
      ) : null}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className={`h-full rounded-full ${colors[tone]} transition-all`}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

const statBadgeTones: Record<string, string> = {
  green: "badge-green",
  amber: "badge-amber",
  brand: "badge-teal",
  rose: "badge-rose",
  slate: "badge-slate",
};

export function StatCard({
  label,
  value,
  hint,
  badge,
  tone = "slate",
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  badge?: React.ReactNode;
  tone?: "green" | "amber" | "brand" | "rose" | "slate";
}) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="eyebrow leading-4">{label}</div>
        {badge ? <span className={statBadgeTones[tone] ?? "badge-slate"}>{badge}</span> : null}
      </div>
      <div className="mt-3 text-[32px] font-semibold leading-none tracking-tight text-slate-900 dark:text-slate-50">
        {value}
      </div>
      {hint ? <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">{hint}</div> : null}
    </div>
  );
}

export function MessageBanner({
  ok,
  error,
  success,
  d,
}: {
  ok?: string;
  error?: string;
  success?: string;
  d: Dict;
}) {
  if (error) {
    const errors = d.errors as unknown as Record<string, string>;
    return <div className="alert-error mb-5">{errors[error] ?? d.errors.generic}</div>;
  }
  if (ok || success) {
    return <div className="alert-success mb-5">{success ?? d.common.success}</div>;
  }
  return null;
}

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-[#fffdfa] px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900/60">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M4 7h16M4 12h10M4 17h7" strokeLinecap="round" />
        </svg>
      </div>
      <div className="mt-4 text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</div>
      {hint ? (
        <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{hint}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Avatar({ name, className = "" }: { name: string; className?: string }) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-100 text-[11px] font-bold text-brand-700 dark:bg-brand-500/20 dark:text-brand-200 ${className}`}
    >
      {initials}
    </span>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
    >
      <span aria-hidden="true">←</span>
      {label}
    </Link>
  );
}
