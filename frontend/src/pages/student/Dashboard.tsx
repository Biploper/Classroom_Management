import { useMemo } from "react";
import { Link } from "react-router";
import { useGetIdentity } from "@refinedev/core";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { AlertTriangle, CalendarClock, CheckCircle2, ListTodo, PartyPopper, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useApi, useToggleComplete } from "@/hooks/use-api";
import type { DashboardData } from "@/types/student";
import { AssignmentItem } from "./components/AssignmentItem";
import { greeting } from "./utils";

type Me = { name: string; profile?: { section: string; course: string } | null };

const chartConfig = { count: { label: "Completed" } } satisfies ChartConfig;

export default function StudentDashboard() {
  const { data: me } = useGetIdentity<Me>();
  const { data, error, reload } = useApi<DashboardData>("/student/dashboard");
  const { busyId, toggle } = useToggleComplete(reload);

  // Bin completions by the student's LOCAL day for the last 7 days
  const weekly = useMemo(() => {
    const completions = (data?.recentCompletions ?? []).map((c) => new Date(c).toLocaleDateString("en-CA"));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const key = d.toLocaleDateString("en-CA");
      return {
        label: d.toLocaleDateString(undefined, { weekday: "short" }),
        count: completions.filter((c) => c === key).length,
      };
    });
  }, [data]);

  const firstName = me?.name?.split(" ")[0] ?? "";

  if (error && !data) {
    return (
      <div className="p-6">
        <Card className="mx-auto max-w-md text-center">
          <CardHeader>
            <CardTitle>Couldn't load your dashboard</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent><Button onClick={reload}>Try again</Button></CardContent>
        </Card>
      </div>
    );
  }

  if (!data) return <DashboardSkeleton />;

  const { stats, dueSoon, overdue, bySubject } = data;
  const pct = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {greeting()}{firstName && `, ${firstName}`}
        </h1>
        {me?.profile && (
          <p className="text-sm text-muted-foreground">
            {me.profile.course} · Section {me.profile.section}
          </p>
        )}
      </div>

      {stats.total === 0 && (
        <Card>
          <CardContent className="py-6 text-center text-sm text-muted-foreground">
            No assignments have been posted for your course and section yet.
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat title="Completed" value={`${stats.completed}/${stats.total}`} hint={`${pct}% done`} icon={CheckCircle2} />
        <Stat title="Pending" value={stats.pending} hint="Still to submit" icon={ListTodo} />
        <Stat title="Due this week" value={stats.dueSoon} hint="Next 7 days" icon={CalendarClock} />
        <Stat
          title="Overdue"
          value={stats.overdue}
          hint={stats.overdue ? "Needs attention" : "All clear"}
          icon={AlertTriangle}
          danger={stats.overdue > 0}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">This week</CardTitle>
            <CardDescription>Assignments you completed in the last 7 days</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[240px] w-full">
              <BarChart data={weekly}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                <Bar dataKey="count" radius={6} className="fill-primary" />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Overall progress</CardTitle>
            <CardDescription>All assignments for your course</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center py-4">
            <CompletionRing pct={pct} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div className="space-y-1.5">
              <CardTitle className="text-base">Coming up</CardTitle>
              <CardDescription>Overdue work and everything due in the next 7 days</CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/student/assignments">View all</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-5">
            {overdue.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-sm font-medium text-destructive">Overdue</h3>
                {overdue.map((a) => (
                  <AssignmentItem key={a.id} a={a} busy={busyId === a.id} onToggle={toggle} />
                ))}
              </section>
            )}
            {dueSoon.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-sm font-medium">Due soon</h3>
                {dueSoon.map((a) => (
                  <AssignmentItem key={a.id} a={a} busy={busyId === a.id} onToggle={toggle} />
                ))}
              </section>
            )}
            {overdue.length === 0 && dueSoon.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
                <PartyPopper className="size-8" />
                {stats.pending === 0 && stats.total > 0
                  ? "You're all caught up. Great job!"
                  : "Nothing due in the next 7 days."}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">By subject</CardTitle>
            <CardDescription>Completed vs. assigned</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {bySubject.length === 0 && <p className="text-sm text-muted-foreground">No subjects yet.</p>}
            {bySubject.map((s) => (
              <div key={s.subject} className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{s.subject}</span>
                  <span className="text-muted-foreground">{s.completed}/{s.total}</span>
                </div>
                <Progress value={s.total ? (s.completed / s.total) * 100 : 0} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Stat(props: { title: string; value: string | number; hint: string; icon: LucideIcon; danger?: boolean }) {
  const Icon = props.icon;
  return (
    <Card>
      <CardContent className="flex items-center justify-between pt-6">
        <div>
          <p className="text-sm text-muted-foreground">{props.title}</p>
          <p className={cn("text-3xl font-semibold", props.danger && "text-destructive")}>{props.value}</p>
          <p className="text-xs text-muted-foreground">{props.hint}</p>
        </div>
        <div className={cn("rounded-full bg-muted p-3", props.danger && "bg-destructive/10 text-destructive")}>
          <Icon className="size-5" />
        </div>
      </CardContent>
    </Card>
  );
}

function CompletionRing({ pct }: { pct: number }) {
  const r = 70;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-44">
      <svg viewBox="0 0 180 180" className="size-full -rotate-90">
        <circle cx="90" cy="90" r={r} fill="none" strokeWidth="14" className="stroke-muted" />
        <circle
          cx="90" cy="90" r={r} fill="none" strokeWidth="14" strokeLinecap="round"
          className="stroke-primary transition-[stroke-dashoffset] duration-500"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-semibold">{pct}%</span>
        <span className="text-xs text-muted-foreground">completed</span>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <Skeleton className="h-9 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 lg:col-span-2" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}