import { useCallback, useEffect, useRef, useState } from "react";

export type Mode = "focus" | "short" | "long";
export type PomodoroSettings = {
  focus: number; short: number; long: number; // minutes
  cyclesBeforeLong: number;
  autoStart: boolean;
  sound: boolean;
};

const DEFAULTS: PomodoroSettings = {
  focus: 25, short: 5, long: 15, cyclesBeforeLong: 4, autoStart: false, sound: true,
};
const SETTINGS_KEY = "pomodoro:settings";
const STATS_KEY = "pomodoro:stats";

export const MODE_LABEL: Record<Mode, string> = {
  focus: "Focus", short: "Short break", long: "Long break",
};

const mins = (m: number) => m * 60_000;
const todayKey = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time

export const formatTime = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(Number.isFinite(n) ? n : min)));

const sanitize = (s: PomodoroSettings): PomodoroSettings => ({
  focus: clamp(s.focus, 1, 180),
  short: clamp(s.short, 1, 60),
  long: clamp(s.long, 1, 90),
  cyclesBeforeLong: clamp(s.cyclesBeforeLong, 1, 10),
  autoStart: !!s.autoStart,
  sound: !!s.sound,
});

function readSettings(): PomodoroSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? sanitize({ ...DEFAULTS, ...JSON.parse(raw) }) : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

function readStats() {
  try {
    const s = JSON.parse(localStorage.getItem(STATS_KEY) ?? "null");
    if (s?.date === todayKey()) return s as { date: string; sessions: number; minutes: number };
  } catch {}
  return { date: todayKey(), sessions: 0, minutes: 0 };
}

function beep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    osc.start();
    osc.stop(ctx.currentTime + 0.8);
  } catch {}
}

export function usePomodoro() {
  const [settings, setSettings] = useState(readSettings);
  const [mode, setMode] = useState<Mode>("focus");
  const [remaining, setRemaining] = useState(() => mins(readSettings().focus));
  const [running, setRunning] = useState(false);
  const [cycle, setCycle] = useState(0); // focus sessions done in the current round
  const [stats, setStats] = useState(readStats);
  const endAt = useRef(0);

  const duration = mins(settings[mode]);

  const switchMode = useCallback(
    (next: Mode, autoStart = false) => {
      const d = mins(settings[next]);
      setMode(next);
      setRemaining(d);
      endAt.current = Date.now() + d;
      setRunning(autoStart);
    },
    [settings]
  );

  const start = useCallback(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
    endAt.current = Date.now() + remaining;
    setRunning(true);
  }, [remaining]);

  const pause = useCallback(() => {
    setRemaining(Math.max(0, endAt.current - Date.now()));
    setRunning(false);
  }, []);

  const reset = useCallback(() => switchMode(mode), [switchMode, mode]);

  /** Skip to the next phase without crediting the session. */
  const skip = useCallback(() => switchMode(mode === "focus" ? "short" : "focus"), [switchMode, mode]);

  const finish = useCallback(() => {
    if (settings.sound) beep();
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(mode === "focus" ? "Focus session complete" : "Break is over", {
        body: mode === "focus" ? "Time for a break." : "Ready for the next session?",
      });
    }
    if (mode === "focus") {
      const next = { date: todayKey(), sessions: readStats().sessions + 1, minutes: readStats().minutes + settings.focus };
      localStorage.setItem(STATS_KEY, JSON.stringify(next));
      setStats(next);
      const done = cycle + 1;
      if (done >= settings.cyclesBeforeLong) {
        setCycle(0);
        switchMode("long", settings.autoStart);
      } else {
        setCycle(done);
        switchMode("short", settings.autoStart);
      }
    } else {
      switchMode("focus", settings.autoStart);
    }
  }, [mode, cycle, settings, switchMode]);

  // Tick: compare against the end timestamp, so background-tab throttling can't cause drift
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const left = endAt.current - Date.now();
      if (left <= 0) finish();
      else setRemaining(left);
    }, 250);
    return () => clearInterval(id);
  }, [running, finish]);

  // Show the countdown in the browser tab
  useEffect(() => {
    const original = document.title;
    if (running) document.title = `${formatTime(remaining)} · ${MODE_LABEL[mode]}`;
    return () => { document.title = original; };
  }, [running, remaining, mode]);

  const updateSettings = useCallback(
    (s: PomodoroSettings) => {
      const clean = sanitize(s);
      setSettings(clean);
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(clean));
      if (!running) setRemaining(mins(clean[mode]));
    },
    [running, mode]
  );

  return {
    mode, remaining, duration, running, cycle, stats, settings,
    start, pause, reset, skip, switchMode, updateSettings,
  };
}