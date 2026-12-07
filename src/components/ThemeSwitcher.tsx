"use client";

import { useEffect, useState } from "react";

import type { Locale } from "@/lib/i18n";

const STORAGE_KEY = "imo_theme";

export function ThemeSwitcher({
  locale,
  compact = false,
  className = "",
}: {
  locale: Locale;
  compact?: boolean;
  className?: string;
}) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    document.documentElement.style.colorScheme = next ? "dark" : "light";
    try {
      localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
    } catch {
      /* storage can be unavailable in private mode */
    }
    document.cookie = `${STORAGE_KEY}=${next ? "dark" : "light"}; path=/; max-age=31536000; samesite=lax`;
    setDark(next);
  }

  const label = dark
    ? locale === "fr"
      ? "Passer au thème clair"
      : "Switch to light theme"
    : locale === "fr"
      ? "Passer au thème sombre"
      : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={`btn-ghost btn-sm ${compact ? "px-2" : ""} ${className}`}
    >
      {dark ? (
        <svg
          viewBox="0 0 24 24"
          className="h-[18px] w-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 24 24"
          className="h-[18px] w-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        </svg>
      )}
      {compact ? null : (
        <span>{dark ? (locale === "fr" ? "Clair" : "Light") : locale === "fr" ? "Sombre" : "Dark"}</span>
      )}
    </button>
  );
}
