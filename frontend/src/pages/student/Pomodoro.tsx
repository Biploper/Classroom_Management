import { useState } from "react";
import { Pause, Play, RotateCcw, SkipForward, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formatTime, MODE_LABEL, type Mode, type PomodoroSettings } from "@/hooks/use-pomodoro";
import { usePomodoroContext } from "@/providers/pomodoro";

const RADIUS = 110;
const CIRC = 2 * Math.PI * RADIUS;

export default function Pomodoro() {
  const p = usePomodoroContext(); // shared timer, survives navigation
  const progress = p.duration > 0 ? 1 - p.remaining / p.duration : 0;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6 lg:p-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Pomodoro timer</h1>
          <p className="text-sm text-muted-foreground">Work in focused blocks, rest in between.</p>
        </div>
        <SettingsDialog settings={p.settings} onSave={p.updateSettings} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Timer */}
        <Card className="lg:col-span-2">
          <CardContent className="flex flex-col items-center gap-8 py-8 sm:py-12">
            <div className="grid w-full max-w-md grid-cols-3 gap-2">
              {(Object.keys(MODE_LABEL) as Mode[]).map((m) => (
                <Button key={m} variant={p.mode === m ? "default" : "outline"} size="sm" onClick={() => p.switchMode(m)}>
                  {MODE_LABEL[m]}
                </Button>
              ))}
            </div>

            <div className="relative w-full max-w-[280px] sm:max-w-[340px] lg:max-w-[420px]">
              <svg viewBox="0 0 260 260" className="h-auto w-full -rotate-90">
                <circle cx="130" cy="130" r={RADIUS} fill="none" strokeWidth="10" className="stroke-muted" />
                <circle
                  cx="130" cy="130" r={RADIUS} fill="none" strokeWidth="10" strokeLinecap="round"
                  className="stroke-primary transition-[stroke-dashoffset] duration-300"
                  strokeDasharray={CIRC}
                  strokeDashoffset={CIRC * (1 - progress)}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-5xl font-semibold tabular-nums sm:text-6xl lg:text-7xl">
                  {formatTime(p.remaining)}
                </span>
                <span className="mt-1 text-sm text-muted-foreground lg:text-base">{MODE_LABEL[p.mode]}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button variant="outline" size="icon" className="size-10 lg:size-12" onClick={p.reset} aria-label="Reset">
                <RotateCcw className="size-4" />
              </Button>
              <Button size="lg" className="w-36 lg:w-44" onClick={p.running ? p.pause : p.start}>
                {p.running ? <><Pause className="mr-2 size-4" />Pause</> : <><Play className="mr-2 size-4" />Start</>}
              </Button>
              <Button variant="outline" size="icon" className="size-10 lg:size-12" onClick={p.skip} aria-label="Skip">
                <SkipForward className="size-4" />
              </Button>
            </div>

            <div className="flex gap-2" aria-label="Progress to long break">
              {Array.from({ length: p.settings.cyclesBeforeLong }).map((_, i) => (
                <span key={i} className={`size-3 rounded-full ${i < p.cycle ? "bg-primary" : "bg-muted"}`} />
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Side column */}
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Today</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 text-center">
              <div>
                <div className="text-3xl font-semibold">{p.stats.sessions}</div>
                <div className="text-sm text-muted-foreground">Focus sessions</div>
              </div>
              <div>
                <div className="text-3xl font-semibold">{p.stats.minutes}</div>
                <div className="text-sm text-muted-foreground">Minutes focused</div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Your plan</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {[
                ["Focus", `${p.settings.focus} min`],
                ["Short break", `${p.settings.short} min`],
                ["Long break", `${p.settings.long} min`],
                ["Long break after", `${p.settings.cyclesBeforeLong} sessions`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="font-medium">{v}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function SettingsDialog({ settings, onSave }: { settings: PomodoroSettings; onSave: (s: PomodoroSettings) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(settings);

  const num = (k: "focus" | "short" | "long" | "cyclesBeforeLong", label: string) => (
    <div className="space-y-2">
      <Label htmlFor={k}>{label}</Label>
      <Input id={k} type="number" min={1} value={draft[k]}
        onChange={(e) => setDraft((d) => ({ ...d, [k]: Number(e.target.value) }))} />
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setDraft(settings); }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Timer settings"><Settings2 className="size-4" /></Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Timer settings</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          {num("focus", "Focus (min)")}
          {num("short", "Short break (min)")}
          {num("long", "Long break (min)")}
          {num("cyclesBeforeLong", "Sessions before long break")}
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="autoStart">Auto-start next phase</Label>
          <Switch id="autoStart" checked={draft.autoStart} onCheckedChange={(v) => setDraft((d) => ({ ...d, autoStart: v }))} />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="sound">Play sound when a phase ends</Label>
          <Switch id="sound" checked={draft.sound} onCheckedChange={(v) => setDraft((d) => ({ ...d, sound: v }))} />
        </div>
        <DialogFooter>
          <Button onClick={() => { onSave(draft); setOpen(false); }}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}