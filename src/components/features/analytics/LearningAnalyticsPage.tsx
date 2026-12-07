import { useMemo, useState } from 'react';
import { Award, CheckCircle2, Flame } from 'lucide-react';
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
import { formatHoursDecimal, formatMinutesAsHoursMinutes } from '../../../lib/dateUtils';
import type {
  CategoryDistributionItem,
  ChapterDistributionItem,
  DailyTrendPoint,
  StudyGoal,
  StudyMilestone,
  SubjectDistributionItem,
  SubjectSignal,
} from '../../../types/study';

interface LearningAnalyticsPageProps {
  weeklySubjectDistribution: SubjectDistributionItem[];
  allTimeSubjectDistribution: SubjectDistributionItem[];
  weeklyCategoryDistribution: CategoryDistributionItem[];
  allTimeCategoryDistribution: CategoryDistributionItem[];
  weeklyChapterDistribution: ChapterDistributionItem[];
  allTimeChapterDistribution: ChapterDistributionItem[];
  dailySevenDayTrend: DailyTrendPoint[];
  studySignals: SubjectSignal[];
  weeklyTotalMinutes: number;
  weeklyGoalProgress: number;
  weeklyRemainingMinutes: number;
  activeDaysThisWeek: number;
  streak: { currentStreak: number; studiedToday: boolean; longestStreak: number };
  milestones: StudyMilestone[];
  goal: StudyGoal;
}

const COLORS = ['#8B5CF6', '#22D3EE', '#10B981', '#F59E0B', '#6366F1', '#EC4899'];

export function LearningAnalyticsPage({
  weeklySubjectDistribution,
  allTimeSubjectDistribution,
  weeklyCategoryDistribution,
  allTimeCategoryDistribution,
  weeklyChapterDistribution,
  allTimeChapterDistribution,
  dailySevenDayTrend,
  studySignals,
  weeklyTotalMinutes,
  weeklyGoalProgress,
  weeklyRemainingMinutes,
  activeDaysThisWeek,
  streak,
  milestones,
  goal,
}: LearningAnalyticsPageProps) {
  const [scope, setScope] = useState<'week' | 'all'>('week');
  const [chapterSubjectFilter, setChapterSubjectFilter] = useState<string>('all');

  const activeDistribution =
    scope === 'week' ? weeklySubjectDistribution : allTimeSubjectDistribution;
  const activeCategories =
    scope === 'week' ? weeklyCategoryDistribution : allTimeCategoryDistribution;
  const activeChaptersRaw =
    scope === 'week' ? weeklyChapterDistribution : allTimeChapterDistribution;

  const chapterSubjects = useMemo(
    () => Array.from(new Set(activeChaptersRaw.map((c) => c.subject))).sort((a, b) => a.localeCompare(b)),
    [activeChaptersRaw]
  );

  const activeChapters = useMemo(() => {
    if (chapterSubjectFilter === 'all') return activeChaptersRaw;
    return activeChaptersRaw.filter(
      (c) => c.subject.toLowerCase() === chapterSubjectFilter.toLowerCase()
    );
  }, [activeChaptersRaw, chapterSubjectFilter]);

  const confidenceChartData = useMemo(
    () =>
      studySignals
        .filter((s) => s.averageConfidence !== null && s.lowestConfidence !== null)
        .map((s) => ({
          subject: s.subject,
          averageConfidence: s.averageConfidence ?? 0,
          lowestConfidence: s.lowestConfidence ?? 0,
        })),
    [studySignals]
  );

  const priorityChartData = useMemo(
    () =>
      studySignals.map((s) => ({
        subject: s.subject,
        priorityScore: s.priorityScore,
        priorityLevel: s.priorityLevel,
        priorityLabel: s.priorityLabel,
      })),
    [studySignals]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-white text-balance">
          Learning Analytics
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Visualize subject time allocation, rolling 7-day study trends, confidence gaps, and consistency milestones calculated directly from saved sessions.
        </p>
      </div>

      {/* Consistency & Weekly Goal Summary Strip */}
      <section
        aria-label="Analytics Summary"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-4 sm:p-5">
          <p className="text-xs text-slate-400">Rolling 7-Day Total</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono-tabular text-white">
            {formatHoursDecimal(weeklyTotalMinutes)}h
          </p>
          <p className="mt-1 text-xs text-slate-400 font-mono-tabular">
            {formatMinutesAsHoursMinutes(weeklyTotalMinutes)} of {formatHoursDecimal(goal.weeklyTargetMinutes)}h target
          </p>
        </div>

        <div className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-4 sm:p-5">
          <p className="text-xs text-slate-400">Goal Completion</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono-tabular text-white">
            {weeklyGoalProgress}%
          </p>
          <p className="mt-1 text-xs text-slate-400 font-mono-tabular">
            {weeklyRemainingMinutes === 0
              ? 'Target met'
              : `${formatMinutesAsHoursMinutes(weeklyRemainingMinutes)} remaining`}
          </p>
        </div>

        <div className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-4 sm:p-5">
          <p className="text-xs text-slate-400">Current Study Streak</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono-tabular text-white inline-flex items-center gap-2">
            <span>{streak.currentStreak} days</span>
            <Flame className="w-5 h-5 text-amber-400" />
          </p>
          <p className="mt-1 text-xs text-slate-400 font-mono-tabular">
            Longest streak: {streak.longestStreak} days
          </p>
        </div>

        <div className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-4 sm:p-5">
          <p className="text-xs text-slate-400">7-Day Consistency</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono-tabular text-white">
            {activeDaysThisWeek} / 7 days
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {streak.studiedToday ? 'Session logged today' : 'No session logged today yet'}
          </p>
        </div>
      </section>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Subject-wise Study Time */}
        <section
          aria-labelledby="analytics-subject-heading"
          className="lg:col-span-6 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="analytics-subject-heading" className="text-base font-semibold text-white">
                Study Time by Subject
              </h2>
              <p className="text-xs text-slate-400">
                {scope === 'week'
                  ? 'Rolling 7-day totals (today + 6 prior days).'
                  : 'All-time recorded totals across saved history.'}
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#070B14] border border-slate-800">
              <button
                type="button"
                onClick={() => setScope('week')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  scope === 'week'
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  scope === 'all'
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                All Time
              </button>
            </div>
          </div>

          {activeDistribution.length === 0 ? (
            <div className="h-64 flex items-center justify-center rounded-lg bg-[#070B14] border border-slate-800/70 text-sm text-slate-400">
              No sessions recorded for this period.
            </div>
          ) : (
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={activeDistribution}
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
                    formatter={(value: unknown) => [`${value} min`, 'Minutes']}
                  />
                  <Bar dataKey="minutes" radius={[6, 6, 0, 0]} maxBarSize={48}>
                    {activeDistribution.map((entry, idx) => (
                      <Cell key={entry.subject} fill={entry.color ?? COLORS[idx % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* 7-Day Daily Trend */}
        <section
          aria-labelledby="analytics-trend-heading"
          className="lg:col-span-6 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-4"
        >
          <div>
            <h2 id="analytics-trend-heading" className="text-base font-semibold text-white">
              7-Day Daily Study Trend
            </h2>
            <p className="text-xs text-slate-400">
              Daily study minutes across the last 7 calendar days.
            </p>
          </div>

          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={dailySevenDayTrend}
                margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
              >
                <defs>
                  <linearGradient id="trendCyan" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#94A3B8"
                  fontSize={12}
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
                  formatter={(value: unknown) => [`${value} min`, 'Studied']}
                />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  stroke="#22D3EE"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#trendCyan)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Confidence Analysis + Revision Priority Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Confidence Analysis by Subject */}
        <section
          aria-labelledby="confidence-analysis-heading"
          className="lg:col-span-6 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-4"
        >
          <div>
            <h2 id="confidence-analysis-heading" className="text-base font-semibold text-white">
              Confidence Analysis by Subject
            </h2>
            <p className="text-xs text-slate-400">
              Compares each subject&apos;s lowest recorded confidence with its average rating (1–5 scale).
            </p>
          </div>

          {confidenceChartData.length === 0 ? (
            <div className="h-60 flex items-center justify-center rounded-lg bg-[#070B14] border border-slate-800/70 text-sm text-slate-400">
              Log sessions to inspect subject confidence ratings.
            </div>
          ) : (
            <div className="h-60 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={confidenceChartData}
                  margin={{ top: 8, right: 12, left: -16, bottom: 8 }}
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
                    domain={[0, 5]}
                    ticks={[1, 2, 3, 4, 5]}
                    stroke="#94A3B8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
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
                  />
                  <Bar
                    name="Lowest Confidence"
                    dataKey="lowestConfidence"
                    fill="#F59E0B"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                  />
                  <Bar
                    name="Average Confidence"
                    dataKey="averageConfidence"
                    fill="#8B5CF6"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Revision Priority Comparison */}
        <section
          aria-labelledby="priority-comparison-heading"
          className="lg:col-span-6 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-4"
        >
          <div>
            <h2 id="priority-comparison-heading" className="text-base font-semibold text-white">
              Revision Priority Comparison
            </h2>
            <p className="text-xs text-slate-400">
              Study Signal Engine priority score (0–100) combining confidence, recency, and cadence.
            </p>
          </div>

          {priorityChartData.length === 0 ? (
            <div className="h-60 flex items-center justify-center rounded-lg bg-[#070B14] border border-slate-800/70 text-sm text-slate-400">
              Log sessions or track subjects to compare revision priorities.
            </div>
          ) : (
            <div className="h-60 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={priorityChartData}
                  margin={{ top: 8, right: 12, left: -16, bottom: 8 }}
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
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    stroke="#94A3B8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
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
                    formatter={(value: unknown) => [`${value}/100`, 'Priority Score']}
                  />
                  <Bar dataKey="priorityScore" radius={[6, 6, 0, 0]} maxBarSize={44}>
                    {priorityChartData.map((entry) => (
                      <Cell
                        key={entry.subject}
                        fill={
                          entry.priorityLevel === 'high'
                            ? '#EF4444'
                            : entry.priorityLevel === 'medium'
                              ? '#F59E0B'
                              : '#10B981'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Category Study Time & Chapter-Wise Study Time */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Study Time by Category */}
        <section
          aria-labelledby="analytics-category-heading"
          className="lg:col-span-6 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-4"
        >
          <div>
            <h2 id="analytics-category-heading" className="text-base font-semibold text-white">
              Study Time by Category
            </h2>
            <p className="text-xs text-slate-400">
              {scope === 'week'
                ? 'Rolling 7-day distribution grouped by subject category.'
                : 'All-time distribution grouped by subject category.'}
            </p>
          </div>

          {activeCategories.length === 0 ? (
            <div className="h-52 flex items-center justify-center rounded-lg bg-[#070B14] border border-slate-800/70 text-sm text-slate-400">
              No category data recorded for this period.
            </div>
          ) : (
            <div className="space-y-3">
              {activeCategories.map((cat) => (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                        aria-hidden="true"
                      />
                      <span className="font-medium text-white truncate">{cat.category}</span>
                      <span className="text-xs text-slate-400 font-mono-tabular shrink-0">
                        ({cat.subjectsCount} {cat.subjectsCount === 1 ? 'subj' : 'subjs'})
                      </span>
                    </div>
                    <span className="font-mono-tabular text-slate-200 shrink-0">
                      {formatMinutesAsHoursMinutes(cat.minutes)} · {cat.percentage}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${cat.percentage}%`,
                        backgroundColor: cat.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Chapter-Wise Study Time */}
        <section
          aria-labelledby="analytics-chapter-heading"
          className="lg:col-span-6 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="analytics-chapter-heading" className="text-base font-semibold text-white">
                Chapter-Wise Study Time
              </h2>
              <p className="text-xs text-slate-400">
                Breakdown for sessions logged with optional chapters.
              </p>
            </div>
            {chapterSubjects.length > 0 && (
              <select
                aria-label="Filter chapters by subject"
                value={chapterSubjectFilter}
                onChange={(e) => setChapterSubjectFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-[#070B14] border border-slate-700/80 text-xs text-white"
              >
                <option value="all">All Subjects</option>
                {chapterSubjects.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            )}
          </div>

          {activeChapters.length === 0 ? (
            <div className="h-52 flex items-center justify-center rounded-lg bg-[#070B14] border border-slate-800/70 text-sm text-slate-400 text-center px-4">
              No chapter-tagged sessions in this period yet. Chapters are optional when logging sessions.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70 max-h-60 overflow-y-auto pr-1">
              {activeChapters.map((item) => (
                <div
                  key={`${item.subject}-${item.chapterName}`}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{item.chapterName}</p>
                    <p className="text-xs text-slate-400 font-mono-tabular">
                      {item.subject} · {item.sessionsCount}{' '}
                      {item.sessionsCount === 1 ? 'session' : 'sessions'} · Avg conf{' '}
                      {item.averageConfidence}/5
                    </p>
                  </div>
                  <span className="text-xs sm:text-sm font-mono-tabular font-semibold text-cyan-300 shrink-0">
                    {formatMinutesAsHoursMinutes(item.minutes)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Study Milestones */}
      <section
        aria-labelledby="milestones-heading"
        className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-emerald-400" />
          <h2 id="milestones-heading" className="text-base font-semibold text-white">
            Study Milestones
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {milestones.map((m) => (
            <div
              key={m.id}
              className="p-4 rounded-lg bg-[#070B14] border border-slate-800/80 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <CheckCircle2
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    m.achieved ? 'text-emerald-400' : 'text-slate-600'
                  }`}
                />
                <div>
                  <p className="text-sm font-medium text-white">{m.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{m.description}</p>
                </div>
              </div>
              <span
                className={`text-xs font-mono-tabular font-semibold whitespace-nowrap shrink-0 ${
                  m.achieved ? 'text-emerald-400' : 'text-slate-400'
                }`}
              >
                {m.progressText}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
