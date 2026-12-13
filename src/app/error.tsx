"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="app-bg flex min-h-screen items-center justify-center px-5 py-10">
      <div className="card card-pad w-full max-w-md text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 8v5" />
            <circle cx="12" cy="16.5" r=".5" fill="currentColor" />
            <path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
          </svg>
        </div>
        <h1 className="mt-4 text-xl font-semibold text-slate-900 dark:text-slate-100">
          Une erreur inattendue est survenue
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Something went wrong. Réessayez — if the problem persists, tell the professor.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <button type="button" onClick={reset} className="btn-primary">
            Réessayer / Try again
          </button>
          <a href="/dashboard" className="btn-secondary">
            Retour / Back
          </a>
        </div>
      </div>
    </main>
  );
}
