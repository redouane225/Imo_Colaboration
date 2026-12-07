import { setLocaleAction } from "@/app/actions/auth";
import type { Locale } from "@/lib/i18n";

export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const next: Locale = locale === "fr" ? "en" : "fr";
  const label = locale === "fr" ? "English" : "Français";

  return (
    <form action={setLocaleAction}>
      <input type="hidden" name="locale" value={next} />
      <button type="submit" className="btn-ghost btn-sm" aria-label="Switch language">
        {label}
      </button>
    </form>
  );
}
