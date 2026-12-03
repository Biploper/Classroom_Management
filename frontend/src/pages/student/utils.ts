import type { StudentAssignment } from "@/types/student";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

const span = (ms: number) => {
  const abs = Math.abs(ms);
  if (abs < HOUR) return "less than an hour";
  if (abs < DAY) return plural(Math.floor(abs / HOUR), "hour");
  return plural(Math.floor(abs / DAY), "day");
};

export type DueTone = "done" | "overdue" | "soon" | "normal" | "none";

export function dueInfo(a: Pick<StudentAssignment, "due_date" | "completedAt">): { tone: DueTone; label: string } {
  if (a.completedAt) {
    const when = new Date(a.completedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" });
    return { tone: "done", label: `Completed ${when}` };
  }
  if (!a.due_date) return { tone: "none", label: "No deadline" };
  const diff = new Date(a.due_date).getTime() - Date.now();
  if (diff < 0) return { tone: "overdue", label: `Overdue by ${span(diff)}` };
  return { tone: diff < 3 * DAY ? "soon" : "normal", label: `Due in ${span(diff)}` };
}

export const toneClass: Record<DueTone, string> = {
  done: "text-muted-foreground",
  overdue: "text-destructive",
  soon: "text-amber-600 dark:text-amber-400",
  normal: "text-muted-foreground",
  none: "text-muted-foreground",
};

export const formatDue = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};