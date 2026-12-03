import { useState } from "react";
import { CalendarClock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import type { StudentAssignment } from "@/types/student";
import { dueInfo, formatDue, toneClass } from "../utils";

type Props = {
  a: StudentAssignment;
  busy?: boolean;
  onToggle: (a: StudentAssignment) => void;
};

export function AssignmentItem({ a, busy, onToggle }: Props) {
  const [expanded, setExpanded] = useState(false);
  const info = dueInfo(a);
  const done = !!a.completedAt;
  const longText = (a.description?.length ?? 0) > 140;

  return (
    <div className={cn("flex gap-3 rounded-lg border p-4 transition-colors", done && "bg-muted/40")}>
      <Checkbox
        className="mt-1"
        checked={done}
        disabled={busy}
        onCheckedChange={() => onToggle(a)}
        aria-label={done ? "Mark as not done" : "Mark as done"}
      />
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className={cn("font-medium", done && "text-muted-foreground line-through")}>{a.title}</h3>
          <Badge variant="secondary">{a.subject}</Badge>
        </div>

        {a.description && (
          <div>
            <p className={cn("whitespace-pre-wrap text-sm text-muted-foreground", !expanded && "line-clamp-2")}>
              {a.description}
            </p>
            {longText && (
              <button
                type="button"
                className="mt-0.5 text-xs font-medium text-primary hover:underline"
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? "Show less" : "Show more"}
              </button>
            )}
          </div>
        )}

        <div className={cn("flex flex-wrap items-center gap-1.5 text-xs", toneClass[info.tone])}>
          <CalendarClock className="size-3.5" />
          <span className="font-medium">{info.label}</span>
          {a.due_date && !done && <span className="text-muted-foreground">· {formatDue(a.due_date)}</span>}
        </div>
      </div>
    </div>
  );
}