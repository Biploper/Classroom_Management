import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useApi, useToggleComplete } from "@/hooks/use-api";
import { cn } from "@/lib/utils";
import type { AssignmentsPage, SubjectSummary } from "@/types/student";
import { AssignmentItem } from "./components/AssignmentItem";

const PAGE_SIZE = 10;
const STATUSES = [
  ["all", "All"],
  ["pending", "Pending"],
  ["overdue", "Overdue"],
  ["completed", "Completed"],
] as const;
type Status = (typeof STATUSES)[number][0];

export default function StudentAssignments() {
  const [subject, setSubject] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 400);

  useEffect(() => setPage(1), [debouncedSearch]);

  const path = useMemo(() => {
    const q = new URLSearchParams({ status, page: String(page), pageSize: String(PAGE_SIZE) });
    if (subject) q.set("subject", subject);
    if (debouncedSearch) q.set("search", debouncedSearch);
    return `/student/assignments?${q}`;
  }, [subject, status, page, debouncedSearch]);

  const list = useApi<AssignmentsPage>(path);
  const subjects = useApi<SubjectSummary[]>("/student/subjects");

  const refresh = useCallback(() => {
    list.reload();
    subjects.reload();
  }, [list.reload, subjects.reload]); // eslint-disable-line react-hooks/exhaustive-deps
  const { busyId, toggle } = useToggleComplete(refresh);

  const rows = list.data?.data ?? [];
  const total = list.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // If the last item on a page disappears (e.g. completed in the Pending tab), step back
  useEffect(() => {
    if (list.data && rows.length === 0 && page > 1) setPage((p) => p - 1);
  }, [list.data, rows.length, page]);

  const allTotal = (subjects.data ?? []).reduce((n, s) => n + s.total, 0);
  const allDone = (subjects.data ?? []).reduce((n, s) => n + s.completed, 0);

  const pick = (s: string | null) => { setSubject(s); setPage(1); };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Assignments</h1>
        <p className="text-sm text-muted-foreground">Pick a subject to see its full assignment history.</p>
      </div>

      {/* Subject picker */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {!subjects.data ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)
        ) : (
          <>
            <SubjectCard label="All subjects" completed={allDone} total={allTotal} active={subject === null} onClick={() => pick(null)} />
            {subjects.data.map((s) => (
              <SubjectCard
                key={s.subject}
                label={s.subject}
                completed={s.completed}
                total={s.total}
                active={subject === s.subject}
                onClick={() => pick(s.subject)}
              />
            ))}
          </>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Tabs value={status} onValueChange={(v) => { setStatus(v as Status); setPage(1); }}>
          <TabsList>
            {STATUSES.map(([value, label]) => (
              <TabsTrigger key={value} value={value}>{label}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search by title..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* List */}
      <div className={cn("space-y-3 transition-opacity", list.loading && list.data && "opacity-60")}>
        {list.error && !list.data && (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
              <p className="text-sm text-muted-foreground">{list.error}</p>
              <Button onClick={list.reload}>Try again</Button>
            </CardContent>
          </Card>
        )}
        {!list.data && !list.error && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        {list.data && rows.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              {debouncedSearch || subject || status !== "all"
                ? "No assignments match these filters."
                : "No assignments have been posted for your course and section yet."}
            </CardContent>
          </Card>
        )}
        {rows.map((a) => (
          <AssignmentItem key={a.id} a={a} busy={busyId === a.id} onToggle={toggle} />
        ))}
      </div>

      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} of {pageCount} · {total} assignments
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="mr-1 size-4" /> Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)}>
              Next <ChevronRight className="ml-1 size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function SubjectCard(props: { label: string; completed: number; total: number; active: boolean; onClick: () => void }) {
  const pct = props.total ? Math.round((props.completed / props.total) * 100) : 0;
  return (
    <button
      type="button"
      onClick={props.onClick}
      aria-pressed={props.active}
      className={cn(
        "space-y-2 rounded-xl border bg-card p-4 text-left transition-colors hover:bg-accent",
        props.active && "border-primary ring-1 ring-primary"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-medium">{props.label}</span>
        <span className="shrink-0 text-xs text-muted-foreground">{props.completed}/{props.total}</span>
      </div>
      <Progress value={pct} />
      <p className="text-xs text-muted-foreground">{pct}% complete</p>
    </button>
  );
}