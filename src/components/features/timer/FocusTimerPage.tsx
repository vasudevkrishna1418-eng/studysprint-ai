import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Pause, Play, RotateCcw, Sparkles, Timer, Trophy } from 'lucide-react';
import { formatDisplayDate, getTodayLocalDate } from '../../../lib/dateUtils';
import { validateSessionInput, type ValidatedSessionPayload } from '../../../lib/validation';
import type { ConfidenceRating, StudySession, SubjectItem } from '../../../types/study';

interface FocusTimerPageProps {
  todayDate: string;
  sessions: StudySession[];
  knownSubjects: string[];
  activeSubjects?: SubjectItem[];
  onAddSession: (payload: ValidatedSessionPayload & { source: 'timer' }) => void;
  onNavigateToAchievements: () => void;
}

type TimerMode = 'pomodoro_25' | 'sprint_15' | 'deep_45' | 'stopwatch';

const TIMER_MODES: Array<{
  id: TimerMode;
  label: string;
  subtitle: string;
  targetSeconds: number | null;
}> = [
  { id: 'sprint_15', label: '15m Sprint', subtitle: 'Quick recall', targetSeconds: 15 * 60 },
  { id: 'pomodoro_25', label: '25m Pomodoro', subtitle: 'Classic block', targetSeconds: 25 * 60 },
  { id: 'deep_45', label: '45m Deep Focus', subtitle: 'Extended drill', targetSeconds: 45 * 60 },
  { id: 'stopwatch', label: 'Free Stopwatch', subtitle: 'Open-ended', targetSeconds: null },
];

const CONFIDENCE_LEVELS: Array<{ value: ConfidenceRating; label: string; hint: string }> = [
  { value: 1, label: '1', hint: 'Struggling' },
  { value: 2, label: '2', hint: 'Shaky' },
  { value: 3, label: '3', hint: 'Moderate' },
  { value: 4, label: '4', hint: 'Solid' },
  { value: 5, label: '5', hint: 'Mastered' },
];

export function FocusTimerPage({
  todayDate,
  sessions,
  knownSubjects,
  activeSubjects,
  onAddSession,
  onNavigateToAchievements,
}: FocusTimerPageProps) {
  const activeNames =
    activeSubjects && activeSubjects.length > 0
      ? activeSubjects.map((s) => s.name)
      : knownSubjects;

  const [mode, setMode] = useState<TimerMode>('pomodoro_25');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [running, setRunning] = useState<boolean>(false);
  const lastTickRef = useRef<number | null>(null);

  const [subject, setSubject] = useState<string>(activeNames[0] ?? '');
  const [chapterName, setChapterName] = useState<string>('');
  const [date, setDate] = useState<string>(todayDate);
  const [manualMinutes, setManualMinutes] = useState<string>('25');
  const [minutesOverridden, setMinutesOverridden] = useState<boolean>(false);
  const [confidence, setConfidence] = useState<ConfidenceRating>(3);
  const [notes, setNotes] = useState<string>('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const selectedMode = TIMER_MODES.find((m) => m.id === mode) ?? TIMER_MODES[1];
  const timerSessions = sessions.filter((s) => s.source === 'timer');
  const focusBadgeProgress = Math.min(timerSessions.length, 5);

  useEffect(() => {
    if (!running) {
      lastTickRef.current = null;
      return;
    }

    lastTickRef.current = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const prev = lastTickRef.current ?? now;
      const delta = Math.max(1, Math.floor((now - prev) / 1000));
      lastTickRef.current = now;

      setElapsedSeconds((current) => {
        const next = current + delta;
        if (selectedMode.targetSeconds && next >= selectedMode.targetSeconds) {
          setRunning(false);
          if (!minutesOverridden) {
            setManualMinutes(String(Math.round(selectedMode.targetSeconds / 60)));
          }
          return selectedMode.targetSeconds;
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [running, selectedMode.targetSeconds, minutesOverridden]);

  // Keep auto-synced minutes updated while running if user has not manually typed minutes
  useEffect(() => {
    if (elapsedSeconds > 0 && !minutesOverridden) {
      setManualMinutes(String(Math.max(1, Math.round(elapsedSeconds / 60))));
    }
  }, [elapsedSeconds, minutesOverridden]);

  const handleSelectMode = (nextModeId: TimerMode) => {
    setRunning(false);
    setElapsedSeconds(0);
    setMode(nextModeId);
    setMinutesOverridden(false);
    const nextCfg = TIMER_MODES.find((m) => m.id === nextModeId);
    setManualMinutes(
      nextCfg?.targetSeconds ? String(Math.round(nextCfg.targetSeconds / 60)) : '25'
    );
    setSavedNotice(null);
  };

  const handleResetTimer = () => {
    setRunning(false);
    setElapsedSeconds(0);
    setMinutesOverridden(false);
    setManualMinutes(
      selectedMode.targetSeconds ? String(Math.round(selectedMode.targetSeconds / 60)) : '25'
    );
  };

  const displaySeconds =
    selectedMode.targetSeconds !== null
      ? Math.max(0, selectedMode.targetSeconds - elapsedSeconds)
      : elapsedSeconds;

  const hours = Math.floor(displaySeconds / 3600);
  const mins = Math.floor((displaySeconds % 3600) / 60);
  const secs = displaySeconds % 60;
  const clockString = [
    hours > 0 ? String(hours).padStart(2, '0') : null,
    String(mins).padStart(2, '0'),
    String(secs).padStart(2, '0'),
  ]
    .filter(Boolean)
    .join(':');

  const progressPct =
    selectedMode.targetSeconds !== null
      ? Math.min(100, Math.round((elapsedSeconds / selectedMode.targetSeconds) * 100))
      : 0;

  const handleSaveTimerSession = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(null);

    const matchedSubject = activeSubjects?.find(
      (s) => s.name.trim().toLowerCase() === subject.trim().toLowerCase()
    );

    const validation = validateSessionInput(
      {
        date,
        subject,
        subjectId: matchedSubject?.id,
        chapterName: chapterName.trim() || undefined,
        minutes: manualMinutes,
        confidence,
        notes,
      },
      getTodayLocalDate()
    );

    if (!validation.success || !validation.data) {
      setFormErrors(validation.errors);
      return;
    }

    setFormErrors({});
    onAddSession({
      ...validation.data,
      source: 'timer',
    });

    setRunning(false);
    setElapsedSeconds(0);
    setMinutesOverridden(false);
    setChapterName('');
    setNotes('');
    setConfidence(3);
    setManualMinutes(
      selectedMode.targetSeconds ? String(Math.round(selectedMode.targetSeconds / 60)) : '25'
    );
    setSavedNotice(
      `Logged ${validation.data.minutes}m Focus Timer session for ${validation.data.subject}.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white text-balance">
            Focus Timer
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Run structured study blocks and save completed focus sessions directly to your history and Focus Master badge progress.
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateToAchievements}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0E1525] border border-slate-800 hover:border-violet-500/40 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
        >
          <Trophy className="w-3.5 h-3.5 text-amber-300" />
          <span className="font-mono-tabular">Focus Master: {focusBadgeProgress}/5 sessions</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Timer */}
        <section
          aria-labelledby="timer-clock-heading"
          className="lg:col-span-6 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-cyan-500/12 border border-cyan-500/25 text-cyan-300">
                <Timer className="w-4 h-4" />
              </div>
              <div>
                <h2 id="timer-clock-heading" className="text-base font-semibold text-white">
                  {selectedMode.label}
                </h2>
                <p className="text-xs text-slate-400">{selectedMode.subtitle}</p>
              </div>
            </div>

            {selectedMode.targetSeconds !== null && (
              <span className="text-xs font-mono-tabular text-cyan-300">
                {progressPct}% complete
              </span>
            )}
          </div>

          {/* Preset Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {TIMER_MODES.map((m) => {
              const active = m.id === mode;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectMode(m.id)}
                  aria-pressed={active}
                  className={`px-3 py-2.5 rounded-lg border text-left transition-colors ${
                    active
                      ? 'bg-violet-600/20 border-violet-500/50 text-white'
                      : 'bg-[#070B14] border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <p className="text-xs font-semibold truncate">{m.label}</p>
                  <p className="text-[11px] text-slate-400 truncate">{m.subtitle}</p>
                </button>
              );
            })}
          </div>

          {/* Clock Display */}
          <div className="py-8 px-4 rounded-xl bg-[#070B14] border border-slate-800/80 text-center space-y-3">
            <div
              aria-live="off"
              className="text-5xl sm:text-6xl font-semibold font-mono-tabular tracking-tight text-white"
            >
              {clockString}
            </div>
            <p className="text-xs text-slate-400 font-mono-tabular">
              {running
                ? 'Focus block in progress'
                : elapsedSeconds > 0
                  ? `${Math.max(1, Math.round(elapsedSeconds / 60))} min elapsed`
                  : selectedMode.targetSeconds
                    ? `Ready for ${Math.round(selectedMode.targetSeconds / 60)} min block`
                    : 'Stopwatch ready'}
            </p>
            {selectedMode.targetSeconds !== null && (
              <div className="max-w-xs mx-auto h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            )}
          </div>

          {/* Timer Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setRunning((prev) => !prev)}
              className={`flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                running
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
              }`}
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{running ? 'Pause Timer' : elapsedSeconds > 0 ? 'Resume' : 'Start Focus'}</span>
            </button>

            <button
              type="button"
              onClick={handleResetTimer}
              disabled={elapsedSeconds === 0 && !running}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>
        </section>

        {/* Right: Log Completed Focus Session */}
        <section
          aria-labelledby="timer-save-heading"
          className="lg:col-span-6 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 sm:p-6 space-y-4"
        >
          <div>
            <h2 id="timer-save-heading" className="text-base font-semibold text-white">
              Save Focus Session
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Minutes update live from the timer (or enter your completed block duration manually), then rate confidence to log.
            </p>
          </div>

          {savedNotice && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-500/12 border border-emerald-500/30 text-emerald-200 text-xs sm:text-sm"
            >
              <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-400 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}

          <form onSubmit={handleSaveTimerSession} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="timer-session-date"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Date
                </label>
                <input
                  id="timer-session-date"
                  type="date"
                  max={todayDate}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setFormErrors((prev) => ({ ...prev, date: '' }));
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white font-mono-tabular"
                />
                {formErrors.date && (
                  <p role="alert" className="mt-1 text-xs text-red-400">
                    {formErrors.date}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="timer-session-minutes"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Completed Minutes
                </label>
                <input
                  id="timer-session-minutes"
                  type="number"
                  min={1}
                  max={1440}
                  value={manualMinutes}
                  onChange={(e) => {
                    setManualMinutes(e.target.value);
                    setMinutesOverridden(true);
                    setFormErrors((prev) => ({ ...prev, minutes: '' }));
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white font-mono-tabular"
                />
                {formErrors.minutes && (
                  <p role="alert" className="mt-1 text-xs text-red-400">
                    {formErrors.minutes}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="timer-session-subject"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Subject
              </label>
              <input
                id="timer-session-subject"
                type="text"
                placeholder="e.g. Mathematics, Physics..."
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setFormErrors((prev) => ({ ...prev, subject: '' }));
                }}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
              />
              {activeNames.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeNames.slice(0, 6).map((subj) => {
                    const active = subject.trim().toLowerCase() === subj.toLowerCase();
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => {
                          setSubject(subj);
                          setChapterName('');
                          setFormErrors((prev) => ({ ...prev, subject: '' }));
                        }}
                        className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                          active
                            ? 'bg-violet-600/25 border-violet-500 text-violet-200'
                            : 'bg-slate-800/70 border-slate-700/70 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {subj}
                      </button>
                    );
                  })}
                </div>
              )}
              {formErrors.subject && (
                <p role="alert" className="mt-1 text-xs text-red-400">
                  {formErrors.subject}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="timer-session-chapter"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Chapter <span className="text-slate-500">(optional)</span>
              </label>
              <input
                id="timer-session-chapter"
                type="text"
                maxLength={80}
                placeholder="Optional chapter or unit..."
                value={chapterName}
                onChange={(e) => setChapterName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-300 mb-1.5">
                Confidence After Session (1–5)
              </span>
              <div className="grid grid-cols-5 gap-2">
                {CONFIDENCE_LEVELS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setConfidence(opt.value)}
                    aria-pressed={confidence === opt.value}
                    className={`py-2 px-1 rounded-lg border text-center transition-colors ${
                      confidence === opt.value
                        ? 'bg-violet-600/25 border-violet-400 text-white'
                        : 'bg-[#070B14] border-slate-700/80 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span className="block text-sm font-semibold font-mono-tabular">{opt.label}</span>
                    <span className="block text-[10px] text-slate-400 truncate">{opt.hint}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="timer-session-notes"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Focus Notes <span className="text-slate-500">(optional)</span>
              </label>
              <input
                id="timer-session-notes"
                type="text"
                maxLength={240}
                placeholder="Topics covered during this focus block..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>Complete &amp; Log Focus Session (+10 XP)</span>
            </button>
          </form>
        </section>
      </div>

      {/* Recent Focus Timer Sessions */}
      <section
        aria-labelledby="recent-timer-sessions-heading"
        className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-3"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            <h2 id="recent-timer-sessions-heading" className="text-base font-semibold text-white">
              Recent Focus Timer Sessions
            </h2>
          </div>
          <span className="text-xs font-mono-tabular text-slate-400">
            {timerSessions.length} logged via timer
          </span>
        </div>

        {timerSessions.length === 0 ? (
          <p className="text-sm text-slate-400 py-3">
            No sessions saved from the Focus Timer yet. Complete a focus block above to earn credit toward the FOCUS MASTER badge (5 timer sessions).
          </p>
        ) : (
          <div className="divide-y divide-slate-800/70">
            {timerSessions.slice(0, 6).map((sess) => (
              <div
                key={sess.id}
                className="py-2.5 flex items-center justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-white truncate">{sess.subject}</p>
                  <p className="text-xs text-slate-400 font-mono-tabular">
                    {formatDisplayDate(sess.date)}
                    {sess.notes ? ` · ${sess.notes}` : ''}
                  </p>
                </div>
                <div className="text-right font-mono-tabular shrink-0">
                  <p className="text-slate-200 font-medium">{sess.minutes}m</p>
                  <p className="text-xs text-cyan-300">Conf {sess.confidence}/5</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
