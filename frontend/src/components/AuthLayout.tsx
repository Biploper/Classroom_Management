import type { ReactNode } from "react";
import { CalendarClock, CheckCircle2, GraduationCap, Timer } from "lucide-react";

const APP_NAME = "ClassroomHub";

type Props = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthLayout({ title, subtitle, children, footer }: Props) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      <BrandPanel />

      <main className="flex flex-col">
        {/* Mobile logo (the brand panel is hidden below lg) */}
        <div className="flex items-center gap-2 p-6 lg:hidden">
          <div className="rounded-lg bg-primary p-1.5 text-primary-foreground">
            <GraduationCap className="size-5" />
          </div>
          <span className="font-semibold">{APP_NAME}</span>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-8 sm:px-10">
          <div className="w-full max-w-md space-y-8">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
              <p className="text-muted-foreground">{subtitle}</p>
            </div>
            {children}
            <div className="text-center text-sm text-muted-foreground">{footer}</div>
          </div>
        </div>
      </main>
    </div>
  );
}

function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-primary text-primary-foreground lg:flex lg:flex-col lg:justify-between lg:p-12">
      {/* Decoration */}
      <div className="pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-primary-foreground/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 size-[28rem] rounded-full bg-primary-foreground/10 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:40px_40px]" />

      {/* Brand */}
      <div className="relative flex items-center gap-2.5">
        <div className="rounded-xl bg-primary-foreground/15 p-2 backdrop-blur">
          <GraduationCap className="size-6" />
        </div>
        <span className="text-lg font-semibold tracking-tight">{APP_NAME}</span>
      </div>

      {/* Floating previews */}
      <div className="relative mx-auto w-full max-w-sm space-y-4">
        <PreviewCard className="animate-float">
          <div className="flex items-start gap-3">
            <CalendarClock className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-medium">Chapter 4 problem set</p>
              <p className="text-sm opacity-75">Mathematics · Due tomorrow, 9:00 AM</p>
            </div>
          </div>
        </PreviewCard>

        <PreviewCard className="ml-10 animate-float" delay="1.5s">
          <div className="flex items-center gap-3">
            <Timer className="size-5 shrink-0" />
            <div className="flex-1">
              <p className="font-medium">Focus session</p>
              <p className="text-sm opacity-75">Stay on track, one block at a time</p>
            </div>
            <span className="font-mono text-xl font-semibold tabular-nums">24:13</span>
          </div>
        </PreviewCard>

        <PreviewCard className="animate-float" delay="3s">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="size-5 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">This week</span>
                <span className="opacity-75">12 / 15 done</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-primary-foreground/20">
                <div className="h-full w-4/5 rounded-full bg-primary-foreground" />
              </div>
            </div>
          </div>
        </PreviewCard>
      </div>

      {/* Tagline */}
      <div className="relative max-w-md space-y-2">
        <h2 className="text-3xl font-bold leading-tight tracking-tight">
          Every deadline in one place.
        </h2>
        <p className="opacity-80">
          Track assignments, stay focused and see your progress, all from one dashboard.
        </p>
      </div>
    </aside>
  );
}

function PreviewCard({
  children,
  className = "",
  delay,
}: {
  children: ReactNode;
  className?: string;
  delay?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-primary-foreground/20 bg-primary-foreground/10 p-4 shadow-lg backdrop-blur ${className}`}
      style={delay ? { animationDelay: delay } : undefined}
    >
      {children}
    </div>
  );
}