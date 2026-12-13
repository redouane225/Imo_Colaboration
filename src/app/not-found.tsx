import Link from "next/link";

import { Brand } from "@/components/ui";

/**
 * Keep this page fully static (no cookies/headers/async data).
 * It is rendered inside the RSC payload that server actions stream back, so a
 * dynamic API here would make every action response heavier and slower. Next 16
 * settles those streams correctly, but the rule keeps the boundary cheap.
 */
export default function NotFound() {
  return (
    <main className="app-bg flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-5 flex items-center justify-between">
          <Brand name="IMO dz" compact />
        </div>
        <div className="card card-pad text-center">
          <div className="eyebrow">404</div>
          <h1 className="mt-2 text-xl font-semibold text-slate-900 dark:text-slate-100">
            Page introuvable · Page not found
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Cette page n&apos;existe pas ou a été déplacée.
            <br />
            This page does not exist or has moved.
          </p>
          <Link href="/dashboard" className="btn-primary mt-5 w-full">
            Retour au tableau de bord · Back to dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
