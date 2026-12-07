import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play, RotateCcw, Timer } from 'lucide-react';

interface FocusTimerProps {
  onApplyMinutes: (minutes: number) => void;
}

export function FocusTimer({ onApplyMinutes }: FocusTimerProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [running, setRunning] = useState<boolean>(false);
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);
  const lastTickRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) {
      lastTickRef.current = null;
      return;
    }

    lastTickRef.current = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      const prev = lastTickRef.current ?? now;
      const deltaSec = Math.max(1, Math.floor((now - prev) / 1000));
      lastTickRef.current = now;
      setElapsedSeconds((s) => s + deltaSec);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [running]);

  const hours = Math.floor(elapsedSeconds / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  const seconds = elapsedSeconds % 60;

  const formattedClock = [
    hours > 0 ? String(hours).padStart(2, '0') : null,
    String(minutes).padStart(2, '0'),
    String(seconds).padStart(2, '0'),
  ]
    .filter(Boolean)
    .join(':');

  const computedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

  const handleToggle = () => {
    setAppliedNotice(null);
    setRunning((prev) => !prev);
  };

  const handleReset = () => {
    setRunning(false);
    setElapsedSeconds(0);
    setAppliedNotice(null);
  };

  const handleSendToForm = () => {
    if (elapsedSeconds === 0) return;
    setRunning(false);
    onApplyMinutes(computedMinutes);
    setAppliedNotice(
      `Loaded ${computedMinutes} min into the session form. Select subject and confidence, then click Save.`
    );
    setElapsedSeconds(0);
  };

  return (
    <section
      aria-labelledby="focus-timer-heading"
      className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-cyan-500/12 border border-cyan-500/25 text-cyan-300">
            <Timer className="w-4 h-4" />
          </div>
          <div>
            <h2 id="focus-timer-heading" className="text-base font-semibold text-white">
              Focus Timer
            </h2>
            <p className="text-xs text-slate-400">
              Track live study time and transfer it to the session form.
            </p>
          </div>
        </div>
      </div>

      <div className="py-5 px-4 rounded-lg bg-[#070B14] border border-slate-800/80 text-center">
        <div
          aria-live="off"
          className="text-4xl sm:text-5xl font-semibold font-mono-tabular tracking-tight text-white"
        >
          {formattedClock}
        </div>
        <p className="mt-1.5 text-xs text-slate-400 font-mono-tabular">
          {running
            ? 'Session timer running'
            : elapsedSeconds > 0
              ? `Paused · ${computedMinutes} min ready to log`
              : 'Ready to start a focused block'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleToggle}
          className={`flex-1 min-w-[110px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
            running
              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
          }`}
        >
          {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          <span>{running ? 'Pause' : elapsedSeconds > 0 ? 'Resume' : 'Start'}</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          disabled={elapsedSeconds === 0 && !running}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset</span>
        </button>

        <button
          type="button"
          onClick={handleSendToForm}
          disabled={elapsedSeconds === 0}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg bg-violet-600/20 border border-violet-500/40 text-violet-200 hover:bg-violet-600/30 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
        >
          <span>Use in Form</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {appliedNotice && (
        <p role="status" className="text-xs text-cyan-300">
          {appliedNotice}
        </p>
      )}
    </section>
  );
}
