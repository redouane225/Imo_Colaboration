import { createCategoryAction, deleteCategoryAction } from "@/app/actions/categories";
import { SubmitButton } from "@/components/SubmitButton";
import { EmptyState, MessageBanner, PageHeader, ProgressBar } from "@/components/ui";
import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { progressOf } from "@/lib/progress";

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const query = await searchParams;
  const { group, isProfessor, d } = await getContext();

  if (!isProfessor) {
    return (
      <div>
        <PageHeader title={d.categories.title} subtitle={d.categories.subtitle} />
        <div className="alert-info">{d.categories.professorOnly}</div>
      </div>
    );
  }

  const categories = await db.category.findMany({
    where: { groupId: group.id },
    include: { tasks: true },
    orderBy: { orderIndex: "asc" },
  });

  const successText =
    query.ok === "categoryCreated"
      ? d.categories.categoryCreated
      : query.ok === "categoryDeleted"
        ? d.categories.categoryDeleted
        : undefined;

  return (
    <div>
      <PageHeader title={d.categories.title} subtitle={d.categories.subtitle} />

      <MessageBanner ok={query.ok} error={query.error} success={successText} d={d} />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="space-y-3">
          {categories.length === 0 ? (
            <EmptyState title={d.categories.noCategories} hint={d.categories.defaultHint} />
          ) : (
            categories.map((category) => {
              const progress = progressOf(category.tasks);
              const open = category.tasks.filter((task) => task.status !== "APPROVED").length;
              return (
                <div key={category.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="h-9 w-9 rounded-xl"
                        style={{ backgroundColor: category.color }}
                      />
                      <div>
                        <div className="text-base font-semibold text-slate-900 dark:text-slate-100">{category.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {category.tasks.length} {d.categories.taskCount} · {open}{" "}
                          {d.categories.openTasks}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {progress.verifiedPct}%
                      </span>
                      <form action={deleteCategoryAction}>
                        <input type="hidden" name="categoryId" value={category.id} />
                        <button
                          type="submit"
                          className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10"
                          disabled={category.tasks.length > 0}
                          title={
                            category.tasks.length > 0
                              ? d.categories.cannotDelete
                              : d.categories.deleteConfirm
                          }
                        >
                          {d.categories.deleteCategory}
                        </button>
                      </form>
                    </div>
                  </div>
                  <div className="mt-4">
                    <ProgressBar value={progress.verifiedPct} />
                  </div>
                </div>
              );
            })
          )}
        </section>

        <aside className="space-y-4">
          <section className="card card-pad">
            <h2 className="section-title mb-4">{d.categories.newCategory}</h2>
            <form action={createCategoryAction} className="space-y-4">
              <div>
                <label className="label" htmlFor="name">
                  {d.categories.name}
                </label>
                <input
                  id="name"
                  name="name"
                  required
                  maxLength={60}
                  className="input"
                  placeholder={d.categories.namePlaceholder}
                />
              </div>
              <div>
                <label className="label" htmlFor="color">
                  {d.categories.color}
                </label>
                <input
                  id="color"
                  name="color"
                  type="color"
                  defaultValue="#9e412c"
                  className="h-11 w-full cursor-pointer rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-1"
                />
              </div>
              <SubmitButton className="btn-primary w-full">{d.categories.createCategory}</SubmitButton>
            </form>
          </section>

          <div className="alert-info text-sm">{d.categories.defaultHint}</div>
          <div className="alert-info text-sm">{d.categories.deleteWarning}</div>
        </aside>
      </div>
    </div>
  );
}
