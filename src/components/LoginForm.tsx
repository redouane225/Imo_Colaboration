"use client";

import { useState } from "react";

import { loginAction } from "@/app/actions/auth";
import { SubmitButton } from "@/components/SubmitButton";

export type DemoAccount = {
  email: string;
  password: string;
  label: string;
  initials?: string;
};

export function LoginForm({
  accounts,
  labels,
}: {
  accounts: DemoAccount[];
  labels: {
    email: string;
    password: string;
    signIn: string;
    demoTitle: string;
    demoHint: string;
    showPassword: string;
    hidePassword: string;
    quickFill: string;
  };
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  function fill(account: DemoAccount) {
    setEmail(account.email);
    setPassword(account.password);
    setSelected(account.email);
  }

  return (
    <>
      <form action={loginAction} className="mt-6 space-y-[14px]">
        <div>
          <label className="label" htmlFor="email">
            {labels.email}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="input"
            placeholder="vous@exemple.dz"
          />
        </div>
        <div>
          <label className="label" htmlFor="password">
            {labels.password}
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="input pr-12"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute inset-y-0 right-1.5 my-auto grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label={showPassword ? labels.hidePassword : labels.showPassword}
              title={showPassword ? labels.hidePassword : labels.showPassword}
            >
              {showPassword ? (
                <svg
                  viewBox="0 0 24 24"
                  className="h-[18px] w-[18px]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M3 3l18 18" />
                  <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                  <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 8.5 4.5 9.5 7a12 12 0 0 1-3 4.2" />
                  <path d="M6.2 6.2A12.2 12.2 0 0 0 2.5 12c1 2.5 4.5 7 9.5 7 1.4 0 2.6-.3 3.7-.8" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  className="h-[18px] w-[18px]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <SubmitButton className="btn-primary mt-1 w-full py-3.5">{labels.signIn}</SubmitButton>
      </form>

      {accounts.length > 0 ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {labels.demoTitle}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{labels.demoHint}</p>
            </div>
            <span className="badge-teal shrink-0">{labels.quickFill}</span>
          </div>
          <div className="mt-3 grid gap-2">
            {accounts.map((account) => {
              const active = selected === account.email;
              return (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => fill(account)}
                  className={`group flex items-center gap-3 rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? "border-brand-400 bg-[#fffdfa] ring-2 ring-brand-200 dark:border-brand-500 dark:bg-slate-950 dark:ring-brand-500/20"
                      : "border-transparent bg-[#fffdfa] hover:border-slate-300 dark:bg-slate-950 dark:hover:border-slate-700"
                  }`}
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-100 text-[10px] font-bold text-brand-700 dark:bg-brand-500/20 dark:text-brand-200">
                    {account.initials ?? account.label.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {account.email}
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      {account.label} · {account.password}
                    </span>
                  </span>
                  <svg
                    viewBox="0 0 24 24"
                    className={`h-4 w-4 shrink-0 transition ${
                      active
                        ? "text-brand-600 dark:text-brand-300"
                        : "text-slate-300 group-hover:text-slate-500 dark:text-slate-600 dark:group-hover:text-slate-300"
                    }`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    {active ? <path d="m5 12 4 4L19 6" /> : <path d="M5 12h14m-6-6 6 6-6 6" />}
                  </svg>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </>
  );
}
