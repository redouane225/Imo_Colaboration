type ProgressTask = { weight: number; status: string };

export function progressOf(tasks: ProgressTask[]) {
  const total = tasks.reduce((sum, task) => sum + Math.max(task.weight, 1), 0);
  const approved = tasks
    .filter((task) => task.status === "APPROVED")
    .reduce((sum, task) => sum + Math.max(task.weight, 1), 0);
  const submitted = tasks
    .filter((task) => task.status === "APPROVED" || task.status === "SUBMITTED")
    .reduce((sum, task) => sum + Math.max(task.weight, 1), 0);

  return {
    total,
    approved,
    submitted,
    verifiedPct: total === 0 ? 0 : Math.round((approved / total) * 100),
    submittedPct: total === 0 ? 0 : Math.round((submitted / total) * 100),
    hasTasks: total > 0,
  };
}
