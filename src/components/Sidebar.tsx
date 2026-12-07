"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { logoutAction } from "@/app/actions/auth";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { Brand, BrandMark } from "@/components/ui";
import type { Locale } from "@/lib/i18n";

type NavItem = {
  href: string;
  label: string;
  icon: string;
  badge?: number;
};

function Icon({ name }: { name: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true" {...common}>
      {name === "home" && (
        <>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
        </>
      )}
      {name === "tasks" && (
        <>
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <path d="m7.5 11 2 2 4-4" />
          <path d="M14 15h4" />
        </>
      )}
      {name === "folder" && (
        <>
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
        </>
      )}
      {name === "calendar" && (
        <>
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M8 3v4M16 3v4M3 10h18" />
        </>
      )}
      {name === "clock" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </>
      )}
      {name === "bell" && (
        <>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </>
      )}
      {name === "users" && (
        <>
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
          <path d="M16 5.5a3.5 3.5 0 0 1 0 7" />
          <path d="M17.5 14.5a5.5 5.5 0 0 1 4 5.5" />
        </>
      )}
      {name === "settings" && (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.36a1.7 1.7 0 0 0-1 .64 1.7 1.7 0 0 0-.36 1.06V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.64 15a1.7 1.7 0 0 0-.64-1 1.7 1.7 0 0 0-1.06-.36H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.64a1.7 1.7 0 0 0 1-.64 1.7 1.7 0 0 0 .36-1.06V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.36 9c.16.36.4.7.64 1 .3.3.68.46 1.06.36H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1Z" />
        </>
      )}
    </svg>
  );
}

export function Sidebar({
  items,
  userName,
  roleLabel,
  groupName,
  locale,
  initials,
}: {
  items: NavItem[];
  userName: string;
  roleLabel: string;
  groupName: string;
  locale: Locale;
  initials: string;
}) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));

  return (
    <>
      <aside className="hidden w-[248px] shrink-0 border-r border-slate-200 bg-[#fffdfa] lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:overflow-y-auto dark:border-slate-800 dark:bg-slate-900">
        <div className="px-5 pb-5 pt-6">
          <Brand name="IMO dz" tagline={roleLabel} />
        </div>

        <div className="mx-3 mb-5 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/40">
          <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {groupName}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {locale === "fr" ? "Espace privé" : "Private workspace"}
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 pb-2">
          <div className="eyebrow px-3 pb-2 pt-1">
            {locale === "fr" ? "Espace de travail" : "Workspace"}
          </div>
          {items.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-item ${active ? "nav-item-active" : "nav-item-idle"}`}
                aria-current={active ? "page" : undefined}
              >
                <span
                  className={
                    active
                      ? "text-brand-600 dark:text-brand-300"
                      : "text-slate-400 dark:text-slate-500"
                  }
                >
                  <Icon name={item.icon} />
                </span>
                <span className="flex-1">{item.label}</span>
                {item.badge ? (
                  <span className="grid min-w-5 place-items-center rounded-full bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold text-[#fffdfa]">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700 dark:bg-brand-500/20 dark:text-brand-200">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
                {userName}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{roleLabel}</div>
            </div>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1">
              <ThemeSwitcher locale={locale} compact />
              <LanguageSwitcher locale={locale} />
            </div>
            <form action={logoutAction}>
              <button type="submit" className="btn-ghost btn-sm text-slate-500 dark:text-slate-400">
                {locale === "fr" ? "Sortir" : "Log out"}
              </button>
            </form>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-slate-200 bg-[#fffdfa]/95 backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex items-center gap-3 px-4 py-3">
          <BrandMark className="h-9 w-9" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              IMO dz
            </div>
            <div className="truncate text-xs text-slate-500 dark:text-slate-400">{userName}</div>
          </div>
          <ThemeSwitcher locale={locale} compact />
          <LanguageSwitcher locale={locale} />
          <form action={logoutAction}>
            <button type="submit" className="btn-ghost btn-sm">
              {locale === "fr" ? "Sortir" : "Exit"}
            </button>
          </form>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
          {items.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${
                  active
                    ? "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                }`}
              >
                <Icon name={item.icon} />
                {item.label}
                {item.badge ? (
                  <span className="grid min-w-4 place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-[#fffdfa]">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </header>
    </>
  );
}
