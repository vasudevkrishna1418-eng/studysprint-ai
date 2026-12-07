import React, { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Flame, Info, PlusCircle, Target, Trophy } from 'lucide-react';
import { formatDisplayDate, formatHoursDecimal, formatMinutesAsHoursMinutes } from '../../../lib/dateUtils';
import { validateWeeklyGoalHours } from '../../../lib/validation';
import type { DailyTrendPoint, PageId, StudyGoal } from '../../../types/study';

interface WeeklyGoalsPageProps {
  todayDate: string;
  goal: StudyGoal;
  weeklyTotalMinutes: number;
  weeklyGoalProgress: number;
  weeklyRemainingMinutes: number;
  activeDaysThisWeek: number;
  dailySevenDayTrend: DailyTrendPoint[];
  streak: { currentStreak: number; studiedToday: boolean; longestStreak: number };
  onUpdateWeeklyTargetMinutes: (minutes: number) => void;
  onNavigate: (page: PageId) => void;
}

export function WeeklyGoalsPage({
  todayDate,
  goal,
  weeklyTotalMinutes,
  weeklyGoalProgress,
  weeklyRemainingMinutes,
  activeDaysThisWeek,
  dailySevenDayTrend,
  streak,
  onUpdateWeeklyTargetMinutes,
  onNavigate,
}: WeeklyGoalsPageProps) {
  const [hoursInput, setHoursInput] = useState<string>(() =>
    formatHoursDecimal(goal.weeklyTargetMinutes)
  );
  const [goalError, setGoalError] = useState<string | null>(null);
  const [goalSavedMsg, setGoalSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setHoursInput(formatHoursDecimal(goal.weeklyTargetMinutes));
  }, [goal.weeklyTargetMinutes]);

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGoalSavedMsg(null);
    const result = validateWeeklyGoalHours(hoursInput);
    if (!result.success || result.data === undefined) {
      setGoalError(result.errors.weeklyTargetHours ?? 'Enter valid weekly target hours.');
      return;
    }
    setGoalError(null);
    onUpdateWeeklyTargetMinutes(result.data);
    setGoalSavedMsg(
      `Weekly target saved: ${formatHoursDecimal(result.data)} hours (${result.data} minutes).`
    );
  };

  const streakMessage =
    streak.currentStreak >= 7
      ? `Outstanding consistency! You have maintained a ${streak.currentStreak}-day study streak.`
      : streak.currentStreak >= 3
        ? `Strong momentum — ${streak.currentStreak} consecutive days active. Keep sessions sustainable.`
        : streak.currentStreak > 0
          ? streak.studiedToday
            ? `Great start! You studied today (${streak.currentStreak}-day streak).`
            : `Your ${streak.currentStreak}-day streak is active through yesterday — log a session today to keep it going.`
          : streak.longestStreak > 0
            ? `No shame in a reset. Your best streak so far is ${streak.longestStreak} days — log a short session today to restart.`
            : 'Log a study session today to start day 1 of your study streak.';

  const dailyPaceMinutes =
    weeklyRemainingMinutes > 0 ? Math.ceil(weeklyRemainingMinutes / 3) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white text-balance">
            Weekly Goals &amp; Study Streaks
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Configure your rolling 7-day study-hour target and track consecutive calendar study days.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('logger')}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors whitespace-nowrap"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Log Study Session</span>
        </button>
      </div>

      {/* Top Grid: Weekly Goal Progress + Target Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          aria-labelledby="goals-progress-heading"
          className="lg:col-span-7 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Target className="w-5 h-5 text-violet-400" />
              <div>
                <h2 id="goals-progress-heading" className="text-base font-semibold text-white">
                  Rolling 7-Day Goal Tracker
                </h2>
                <p className="text-xs text-slate-400">
                  Window ending {formatDisplayDate(todayDate)}
                </p>
              </div>
            </div>

            <span className="text-sm font-mono-tabular font-semibold text-cyan-300">
              {weeklyGoalProgress}%
            </span>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="p-3.5 rounded-lg bg-[#070B14] border border-slate-800/70">
              <p className="text-xs text-slate-400">Logged (7d)</p>
              <p className="mt-1 text-xl font-semibold font-mono-tabular text-white">
                {formatHoursDecimal(weeklyTotalMinutes)}h
              </p>
              <p className="text-[11px] text-slate-500 font-mono-tabular">
                {formatMinutesAsHoursMinutes(weeklyTotalMinutes)}
              </p>
            </div>

            <div className="p-3.5 rounded-lg bg-[#070B14] border border-slate-800/70">
              <p className="text-xs text-slate-400">Weekly Target</p>
              <p className="mt-1 text-xl font-semibold font-mono-tabular text-slate-200">
                {formatHoursDecimal(goal.weeklyTargetMinutes)}h
              </p>
              <p className="text-[11px] text-slate-500 font-mono-tabular">
                {goal.weeklyTargetMinutes} min
              </p>
            </div>

            <div className="p-3.5 rounded-lg bg-[#070B14] border border-slate-800/70">
              <p className="text-xs text-slate-400">Remaining</p>
              <p
                className={`mt-1 text-xl font-semibold font-mono-tabular ${
                  weeklyRemainingMinutes === 0 ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {formatHoursDecimal(weeklyRemainingMinutes)}h
              </p>
              <p className="text-[11px] text-slate-500 font-mono-tabular">
                {weeklyRemainingMinutes === 0 ? 'Goal met (+50 XP)' : `${weeklyRemainingMinutes} min left`}
              </p>
            </div>
          </div>

          <div>
            <div
              role="progressbar"
              aria-valuenow={Math.round(weeklyGoalProgress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Weekly study goal completion"
              className="w-full h-3.5 rounded-full bg-slate-800 overflow-hidden"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  weeklyGoalProgress >= 100
                    ? 'bg-emerald-500'
                    : 'bg-gradient-to-r from-violet-600 to-cyan-400'
                }`}
                style={{ width: `${weeklyGoalProgress}%` }}
              />
            </div>
            <p className="mt-2.5 text-xs text-slate-300">
              {weeklyRemainingMinutes === 0
                ? 'Target achieved for this rolling 7-day window. Keep studying lightly to sustain retention.'
                : `Practical pace: about ${formatMinutesAsHoursMinutes(
                    dailyPaceMinutes
                  )} across 3 focused blocks closes your remaining ${formatMinutesAsHoursMinutes(
                    weeklyRemainingMinutes
                  )} gap.`}
            </p>
          </div>
        </section>

        {/* Update Target Form */}
        <section
          aria-labelledby="goals-editor-heading"
          className="lg:col-span-5 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 sm:p-6 space-y-4"
        >
          <div>
            <h2 id="goals-editor-heading" className="text-base font-semibold text-white">
              Adjust Weekly Target
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Set a realistic weekly study commitment between 0.5 and 112 hours.
            </p>
          </div>

          <form onSubmit={handleGoalSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="goals-hours-input"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Target Hours per Rolling 7 Days
              </label>
              <input
                id="goals-hours-input"
                type="number"
                min={0.5}
                max={112}
                step={0.5}
                value={hoursInput}
                onChange={(e) => {
                  setHoursInput(e.target.value);
                  setGoalError(null);
                  setGoalSavedMsg(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white font-mono-tabular"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[7, 10, 14, 20].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setHoursInput(String(preset));
                      setGoalError(null);
                      setGoalSavedMsg(null);
                    }}
                    className="px-2.5 py-1 text-xs font-mono-tabular rounded-md bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/70"
                  >
                    {preset}h
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full px-4 py-2.5 text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors"
            >
              Save Weekly Goal
            </button>

            {goalError && (
              <p role="alert" className="text-xs text-red-400">
                {goalError}
              </p>
            )}
            {goalSavedMsg && (
              <p role="status" className="text-xs text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{goalSavedMsg}</span>
              </p>
            )}
          </form>
        </section>
      </div>

      {/* Study Streak System Panel */}
      <section
        aria-labelledby="streak-system-heading"
        className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-amber-500/12 border border-amber-500/30 text-amber-300">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h2 id="streak-system-heading" className="text-base font-semibold text-white">
                Study Streak System
              </h2>
              <p className="text-xs text-slate-400">{streakMessage}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('achievements')}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-white whitespace-nowrap"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Streak Badges &amp; XP</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800/80">
            <p className="text-xs text-slate-400">Current Streak</p>
            <p className="mt-1 text-3xl font-semibold font-mono-tabular text-white">
              {streak.currentStreak} {streak.currentStreak === 1 ? 'day' : 'days'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {streak.studiedToday ? 'Studied today' : 'Pending today'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800/80">
            <p className="text-xs text-slate-400">Longest Recorded Streak</p>
            <p className="mt-1 text-3xl font-semibold font-mono-tabular text-cyan-300">
              {streak.longestStreak} {streak.longestStreak === 1 ? 'day' : 'days'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              7 consecutive days unlocks +40 XP
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800/80">
            <p className="text-xs text-slate-400">Active Days This Week</p>
            <p className="mt-1 text-3xl font-semibold font-mono-tabular text-emerald-400">
              {activeDaysThisWeek} / 7
            </p>
            <p className="mt-1 text-xs text-slate-400">
              3+ distinct days earns +20 XP
            </p>
          </div>
        </div>

        {/* 7-Day Activity Strip */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <CalendarDays className="w-3.5 h-3.5 text-cyan-400" />
            <span>Rolling 7-Day Daily Check-In</span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {dailySevenDayTrend.map((day) => {
              const active = day.minutes > 0;
              return (
                <div
                  key={day.date}
                  className={`p-2.5 rounded-lg border text-center transition-colors ${
                    active
                      ? 'bg-emerald-500/12 border-emerald-500/35 text-white'
                      : 'bg-[#070B14] border-slate-800/80 text-slate-500'
                  }`}
                >
                  <p className="text-[11px] font-medium truncate">{day.shortDay}</p>
                  <p className="mt-1 text-xs sm:text-sm font-semibold font-mono-tabular">
                    {active ? `${day.minutes}m` : '—'}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate hidden sm:block">
                    {day.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Transparent Streak Calculation Note */}
        <div className="pt-3 border-t border-slate-800/80 flex items-start gap-2.5 text-xs text-slate-400 leading-relaxed">
          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <p>
            Streak transparency: Streak counts consecutive local calendar days with at least one valid study session. Logging multiple sessions on the same day counts as a single streak day. If you miss both today and yesterday, the current streak resets to 0 while your longest streak record stays preserved.
          </p>
        </div>
      </section>
    </div>
  );
}
