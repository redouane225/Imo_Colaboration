export default function AppLoading() {
  return (
    <div className="animate-pulse" aria-hidden="true">
      <div className="mb-6 h-3 w-36 rounded-full bg-slate-200 dark:bg-slate-800" />
      <div className="mb-2 h-8 w-64 rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="mb-8 h-4 w-80 max-w-full rounded-full bg-slate-200/80 dark:bg-slate-800/80" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="card h-28 p-5">
            <div className="h-3 w-24 rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="mt-4 h-7 w-16 rounded-lg bg-slate-200 dark:bg-slate-800" />
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <div className="card h-72" />
        <div className="card h-72" />
      </div>
    </div>
  );
}
