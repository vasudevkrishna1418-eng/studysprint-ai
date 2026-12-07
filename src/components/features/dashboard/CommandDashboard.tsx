import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Edit3,
  Flame,
  Info,
  PlusCircle,
  Radar,
  Target,
  Trophy,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  formatDisplayDate,
  formatHoursDecimal,
  formatMinutesAsHoursMinutes,
} from '../../../lib/dateUtils';
import type { ValidatedSessionPayload } from '../../../lib/validation';
import type {
  CoachInsight,
  DailyTrendPoint,
  DataOrigin,
  LevelInfo,
  PageId,
  SessionSource,
  SmartAlert,
  StudyGoal,
  StudySession,
  SubjectDistributionItem,
  SubjectItem,
  SubjectSignal,
  WeakestSubjectResult,
} from '../../../types/study';
import { SessionForm } from '../sessions/SessionForm';
import { Modal } from '../../ui/Modal';

interface CommandDashboardProps {
  todayDate: string;
  dataOrigin: DataOrigin;
  sessions: StudySession[];
  knownSubjects: string[];
  activeSubjects?: SubjectItem[];
  allSubjects?: SubjectItem[];
  goal: StudyGoal;
  weeklyTotalMinutes: number;
  weeklyGoalProgress: number;
  weeklyRemainingMinutes: number;
  activeDaysThisWeek: number;
  knownSubjectsCount: number;
  streak: { currentStreak: number; studiedToday: boolean; longestStreak: number };
  levelInfo: LevelInfo;
  earnedBadgesCount: number;
  totalBadgesCount: number;
  weeklySubjectDistribution: SubjectDistributionItem[];
  dailySevenDayTrend: DailyTrendPoint[];
  weakestSubject: WeakestSubjectResult | null;
  smartAlerts: SmartAlert[];
  studySignals: SubjectSignal[];
  coachInsights: CoachInsight[];
  onNavigate: (page: PageId, subjectPreselect?: string, source?: SessionSource) => void;
  onUpdateSession: (id: string, payload: ValidatedSessionPayload) => void;
  onSwitchToCleanWorkspace: () => void;
}

const CHART_COLORS = ['#8B5CF6', '#22D3EE', '#10B981', '#F59E0B', '#6366F1', '#EC4899'];

export function CommandDashboard({
  todayDate,
  dataOrigin,
  sessions,
  knownSubjects,
  activeSubjects,
  allSubjects,
  goal,
  weeklyTotalMinutes,
  weeklyGoalProgress,
  weeklyRemainingMinutes,
  activeDaysThisWeek,
  knownSubjectsCount,
  streak,
  levelInfo,
  earnedBadgesCount,
  totalBadgesCount,
  weeklySubjectDistribution,
  dailySevenDayTrend,
  weakestSubject,
  smartAlerts,
  studySignals,
  coachInsights,
  onNavigate,
  onUpdateSession,
  onSwitchToCleanWorkspace,
}: CommandDashboardProps) {
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const topCoach = coachInsights[0];
  const recentSessions = sessions.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-300 font-mono-tabular">
            {formatDisplayDate(todayDate)} · Rolling 7-Day Window
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold text-white text-balance">
            Your Learning Intelligence Command Center
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Track weekly study hours, spot neglected or low-confidence subjects, and follow data-backed revision priorities.
          </p>
        </div>

        {dataOrigin === 'demo' && (
          <div className="flex flex-wrap items-center gap-3 px-3.5 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-xs text-cyan-200 shrink-0">
            <span>Demo profile loaded</span>
            <span aria-hidden="true" className="text-cyan-500/60">·</span>
            <button
              type="button"
              onClick={onSwitchToCleanWorkspace}
              className="font-semibold text-cyan-300 hover:text-white underline underline-offset-2 whitespace-nowrap"
            >
              Switch to Empty Workspace
            </button>
          </div>
        )}
      </div>

      {/* Compact Learner Profile & XP Bar */}
      <section
        aria-label="Learner Profile and XP Progress"
        className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-600/25 to-cyan-500/20 border border-violet-500/40 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5 text-cyan-300" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-white">
                Level {levelInfo.level}: {levelInfo.title}
              </p>
              <span className="text-xs font-mono-tabular text-cyan-300">
                · {levelInfo.totalXp} Total XP
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400 font-mono-tabular">
              <span>{streak.currentStreak}-day streak</span>
              <span aria-hidden="true">·</span>
              <span>
                {earnedBadgesCount}/{totalBadgesCount} badges unlocked
              </span>
              <span aria-hidden="true">·</span>
              <span>{levelInfo.xpNeededForNextLevel} XP to Level {levelInfo.level + 1}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 lg:w-80 shrink-0">
          <div className="flex-1">
            <div
              role="progressbar"
              aria-valuenow={levelInfo.progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Scholar XP progress toward next level"
              className="h-2 rounded-full bg-slate-800 overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-300"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('achievements')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-300" />
              <span>Achievements</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('goals')}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap"
            >
              Goals
            </button>
          </div>
        </div>
      </section>

      {/* KPI Strip (Single-level flat surface grid with symmetrical 1px hairline dividers) */}
      <section
        aria-label="Key Study Metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-800/80 rounded-xl border border-slate-800/80 overflow-hidden"
      >
        <div className="bg-[#0E1525] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Last 7 Days Studied</p>
          <p className="mt-2 text-2xl sm:text-3xl font-semibold font-mono-tabular text-white">
            {formatHoursDecimal(weeklyTotalMinutes)}h
          </p>
          <p className="mt-1 text-xs text-slate-400 font-mono-tabular">
            {formatMinutesAsHoursMinutes(weeklyTotalMinutes)} logged
          </p>
        </div>

        <div className="bg-[#0E1525] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Weekly Goal Progress</p>
          <p className="mt-2 text-2xl sm:text-3xl font-semibold font-mono-tabular text-white">
            {Math.round(weeklyGoalProgress)}%
          </p>
          <p className="mt-1 text-xs text-slate-400 font-mono-tabular">
            Target {formatHoursDecimal(goal.weeklyTargetMinutes)}h
          </p>
        </div>

        <div className="bg-[#0E1525] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Active Study Days</p>
          <p className="mt-2 text-2xl sm:text-3xl font-semibold font-mono-tabular text-white">
            {activeDaysThisWeek} / 7
          </p>
          <p className="mt-1 text-xs text-slate-400 font-mono-tabular inline-flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>{streak.currentStreak}-day streak</span>
          </p>
        </div>

        <div className="bg-[#0E1525] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Subjects Tracked</p>
          <p className="mt-2 text-2xl sm:text-3xl font-semibold font-mono-tabular text-white">
            {knownSubjectsCount}
          </p>
          <p className="mt-1 text-xs text-slate-400 font-mono-tabular">
            {sessions.length} total sessions
          </p>
        </div>
      </section>

      {/* Weekly Goal Progress Bar + Smart Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Goal Card */}
        <section
          aria-labelledby="weekly-goal-heading"
          className="lg:col-span-5 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 flex flex-col justify-between space-y-5"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-violet-400" />
                <h2 id="weekly-goal-heading" className="text-base font-semibold text-white">
                  Weekly Study Goal
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="text-xs font-medium text-violet-300 hover:text-white transition-colors whitespace-nowrap"
              >
                Adjust Target
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <div>
                <p className="text-xs text-slate-400">Actual (7d)</p>
                <p className="mt-0.5 text-lg font-semibold font-mono-tabular text-white">
                  {formatHoursDecimal(weeklyTotalMinutes)}h
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Weekly Target</p>
                <p className="mt-0.5 text-lg font-semibold font-mono-tabular text-slate-200">
                  {formatHoursDecimal(goal.weeklyTargetMinutes)}h
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Remaining</p>
                <p
                  className={`mt-0.5 text-lg font-semibold font-mono-tabular ${
                    weeklyRemainingMinutes === 0 ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {formatHoursDecimal(weeklyRemainingMinutes)}h
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-400">Completion</span>
                <span className="font-mono-tabular font-semibold text-white">
                  {weeklyGoalProgress}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={Math.round(weeklyGoalProgress)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Weekly study goal progress"
                className="w-full h-3 rounded-full bg-slate-800 overflow-hidden"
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
            </div>
          </div>

          {/* Weakest Subject Spotlight inside same column via hairline divider */}
          <div className="pt-4 border-t border-slate-800/80">
            <p className="text-xs font-medium text-slate-400">Weakest Subject (Lowest Confidence)</p>
            {weakestSubject ? (
              <div className="mt-1.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-base font-semibold text-white">
                    {weakestSubject.subject}{' '}
                    <span className="text-xs font-mono-tabular font-normal text-red-400">
                      · Lowest {weakestSubject.lowestConfidence}/5
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                    {weakestSubject.explanation}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('logger', weakestSubject.subject, 'recommendation')}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Revise
                </button>
              </div>
            ) : (
              <p className="mt-1.5 text-xs text-slate-400">
                Log sessions with confidence ratings to identify weakest subjects.
              </p>
            )}
          </div>
        </section>

        {/* Smart Alerts Panel */}
        <section
          aria-labelledby="smart-alerts-heading"
          className="lg:col-span-7 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id="smart-alerts-heading" className="text-base font-semibold text-white">
              Smart Study Alerts
            </h2>
            <span className="text-xs text-slate-400 font-mono-tabular">
              {smartAlerts.length} active {smartAlerts.length === 1 ? 'signal' : 'signals'}
            </span>
          </div>

          <div className="divide-y divide-slate-800/70">
            {smartAlerts.map((alert) => {
              const Icon =
                alert.severity === 'warning'
                  ? AlertTriangle
                  : alert.severity === 'success'
                    ? CheckCircle2
                    : Info;
              const iconColor =
                alert.severity === 'warning'
                  ? 'text-amber-400'
                  : alert.severity === 'success'
                    ? 'text-emerald-400'
                    : 'text-cyan-400';

              return (
                <div
                  key={alert.id}
                  className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white">{alert.message}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{alert.title}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(
                        alert.actionPage,
                        alert.actionSubject,
                        alert.actionSubject ? 'recommendation' : undefined
                      )
                    }
                    className="self-start sm:self-center px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    {alert.actionLabel}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Weekly Daily Study Chart + Subject Distribution Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Study Time by Day (Last 7 Days) */}
        <section
          aria-labelledby="daily-chart-heading"
          className="lg:col-span-6 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="daily-chart-heading" className="text-base font-semibold text-white">
                Weekly Study Time by Day
              </h2>
              <p className="text-xs text-slate-400">
                Daily study minutes across the rolling 7-day window.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-cyan-300 hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Full Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={dailySevenDayTrend}
                margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
              >
                <defs>
                  <linearGradient id="dashboardDailyCyan" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey="shortDay"
                  stroke="#94A3B8"
                  fontSize={11}
                  interval={0}
                  tickLine={false}
                  axisLine={{ stroke: '#1E293B' }}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  unit="m"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A101D',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                  labelFormatter={(_, payload) => {
                    const point = payload?.[0]?.payload as DailyTrendPoint | undefined;
                    return point ? `${point.shortDay} (${point.label})` : '';
                  }}
                  formatter={(value: unknown) => [`${value} min`, 'Studied']}
                />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  stroke="#22D3EE"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#dashboardDailyCyan)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Rolling 7-Day Study Time by Subject Chart */}
        <section
          aria-labelledby="subject-chart-heading"
          className="lg:col-span-6 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="subject-chart-heading" className="text-base font-semibold text-white">
                Study Time by Subject (Last 7 Days)
              </h2>
              <p className="text-xs text-slate-400">
                Minutes studied per subject inside the rolling 7-day window.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-cyan-300 hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Full Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {weeklySubjectDistribution.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center px-4 rounded-lg bg-[#070B14] border border-slate-800/70">
              <p className="text-sm font-medium text-slate-300">
                No study sessions in the last 7 days
              </p>
              <p className="mt-1 text-xs text-slate-500 max-w-sm">
                Log a study session from this week to visualize subject time distribution.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('logger')}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Log Session</span>
              </button>
            </div>
          ) : (
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={weeklySubjectDistribution}
                  margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis
                    dataKey="subject"
                    stroke="#94A3B8"
                    fontSize={11}
                    interval={0}
                    tickFormatter={(val: string) =>
                      val.length > 10 ? `${val.slice(0, 9)}…` : val
                    }
                    tickLine={false}
                    axisLine={{ stroke: '#1E293B' }}
                  />
                  <YAxis
                    stroke="#94A3B8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    unit="m"
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                    contentStyle={{
                      backgroundColor: '#0A101D',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown) => [`${value} min`, 'Time Studied']}
                  />
                  <Bar dataKey="minutes" radius={[6, 6, 0, 0]} maxBarSize={52}>
                    {weeklySubjectDistribution.map((entry, idx) => (
                      <Cell
                        key={entry.subject}
                        fill={entry.color ?? CHART_COLORS[idx % CHART_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Study Signal Engine Summary + Study Coach Spotlight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Study Signal Engine Summary */}
        <section
          aria-labelledby="signal-summary-heading"
          className="lg:col-span-6 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Radar className="w-4 h-4 text-cyan-400" />
              <h2 id="signal-summary-heading" className="text-base font-semibold text-white">
                Study Signal Engine
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('radar')}
              className="text-xs font-medium text-cyan-300 hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Revision Radar</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {studySignals.length === 0 ? (
            <p className="text-sm text-slate-400 py-6">
              Record study sessions to compute deterministic 0–100 revision priority scores.
            </p>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {studySignals.slice(0, 4).map((sig) => (
                <div key={sig.subject} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white truncate">
                      {sig.subject}
                    </span>
                    <span
                      className={`text-xs font-mono-tabular font-semibold whitespace-nowrap ${
                        sig.priorityLevel === 'high'
                          ? 'text-red-400'
                          : sig.priorityLevel === 'medium'
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                      }`}
                    >
                      {sig.priorityScore}/100 · {sig.priorityLabel}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        sig.priorityLevel === 'high'
                          ? 'bg-red-500'
                          : sig.priorityLevel === 'medium'
                            ? 'bg-amber-400'
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: `${sig.priorityScore}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-1">{sig.reasons[0]}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Study Coach Recommendation */}
        <section
          aria-labelledby="coach-spotlight-heading"
          className="lg:col-span-6 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-3 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 id="coach-spotlight-heading" className="text-base font-semibold text-white">
                Study Coach Recommendation
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('coach')}
                className="text-xs font-medium text-violet-300 hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>All Insights</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {topCoach && (
              <div className="space-y-3 pt-1">
                <p className="text-sm font-semibold text-white">{topCoach.title}</p>
                <p className="text-sm text-slate-300 leading-relaxed">{topCoach.recommendation}</p>
                <p className="text-xs text-slate-400 border-t border-slate-800/80 pt-2.5">
                  Evidence: {topCoach.evidence}
                </p>
              </div>
            )}
          </div>

          {topCoach?.suggestedSubject && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('logger', topCoach.suggestedSubject, 'recommendation')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-violet-600/20 border border-violet-500/40 text-violet-200 hover:bg-violet-600/30 transition-colors"
              >
                <span>Log {topCoach.suggestedSubject} Session</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Recent Study Sessions with Quick Edit */}
      <section
        aria-labelledby="recent-sessions-heading"
        className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-3"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="recent-sessions-heading" className="text-base font-semibold text-white">
            Recent Study Sessions
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-xs font-medium text-cyan-300 hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>Full History</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentSessions.length === 0 ? (
          <p className="text-sm text-slate-400 py-4">
            No study sessions recorded yet. Use the Log Session button to add your first entry.
          </p>
        ) : (
          <div className="divide-y divide-slate-800/70">
            {recentSessions.map((session) => (
              <div
                key={session.id}
                className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {session.subject}
                    {session.chapterName && (
                      <span className="text-xs font-normal text-cyan-300/90">
                        {' '}· {session.chapterName}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-400 font-mono-tabular">
                    {formatDisplayDate(session.date)}
                    {session.notes ? ` · ${session.notes}` : ''}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="sm:text-right font-mono-tabular">
                    <p className="text-sm font-medium text-slate-200">{session.minutes}m</p>
                    <p
                      className={`text-xs ${
                        session.confidence <= 2
                          ? 'text-red-400'
                          : session.confidence === 3
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                      }`}
                    >
                      Conf {session.confidence}/5
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditingSession(session)}
                    aria-label={`Edit ${session.subject} session on ${session.date}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={editingSession !== null}
        onClose={() => setEditingSession(null)}
        title="Quick Edit Study Session"
      >
        {editingSession && (
          <SessionForm
            key={editingSession.id}
            mode="edit"
            initialValues={editingSession}
            knownSubjects={knownSubjects}
            activeSubjects={activeSubjects}
            allSubjects={allSubjects}
            onSubmit={(payload) => {
              onUpdateSession(editingSession.id, payload);
              setEditingSession(null);
            }}
            onCancel={() => setEditingSession(null)}
            submitLabel="Save Changes"
          />
        )}
      </Modal>
    </div>
  );
}
