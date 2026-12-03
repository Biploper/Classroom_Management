import { createContext, useContext, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { Timer } from "lucide-react";
import { formatTime, MODE_LABEL, usePomodoro } from "@/hooks/use-pomodoro";

type Value = ReturnType<typeof usePomodoro>;
const PomodoroContext = createContext<Value | null>(null);

export function PomodoroProvider({ children }: { children: ReactNode }) {
  const value = usePomodoro();
  return (
    <PomodoroContext.Provider value={value}>
      {children}
      <PomodoroMini />
    </PomodoroContext.Provider>
  );
}

export const useOptionalPomodoro = () => useContext(PomodoroContext);

export function usePomodoroContext() {
  const ctx = useContext(PomodoroContext);
  if (!ctx) throw new Error("usePomodoroContext must be used inside <PomodoroProvider>");
  return ctx;
}

/** Floating countdown shown on every page except the Pomodoro page itself. */
function PomodoroMini() {
  const p = useOptionalPomodoro();
  const { pathname } = useLocation();
  if (!p || !p.running || pathname.startsWith("/student/pomodoro")) return null;

  return (
    <Link
      to="/student/pomodoro"
      className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-full border bg-card px-4 py-2 shadow-lg transition-colors hover:bg-accent"
    >
      <Timer className="size-4 text-primary" />
      <span className="font-mono text-sm font-semibold tabular-nums">{formatTime(p.remaining)}</span>
      <span className="text-xs text-muted-foreground">{MODE_LABEL[p.mode]}</span>
    </Link>
  );
}