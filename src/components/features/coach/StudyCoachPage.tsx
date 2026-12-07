import { ArrowRight, BookOpenCheck, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { formatHoursDecimal, formatMinutesAsHoursMinutes } from '../../../lib/dateUtils';
import type { CoachInsight, StudyGoal, SubjectDistributionItem } from '../../../types/study';

interface StudyCoachPageProps {
  insights: CoachInsight[];
  weeklyTotalMinutes: number;
  weeklyGoalProgress: number;
  goal: StudyGoal;
  weeklyDistribution: SubjectDistributionItem[];
  onLogSubject: (subject?: string) => void;
}

export function StudyCoachPage({
  insights,
  weeklyTotalMinutes,
  weeklyGoalProgress,
  goal,
  weeklyDistribution,
  onLogSubject,
}: StudyCoachPageProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-white text-balance">
          Explainable Study Coach
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Practical, transparent revision guidance computed strictly from your recorded sessions, confidence ratings, and weekly study goal.
        </p>
      </div>

      {/* Weekly Pace Context */}
      <section
        aria-label="Weekly Study Context"
        className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <BookOpenCheck className="w-4 h-4 text-violet-400" />
            <span>Rolling 7-Day Coaching Snapshot</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300">
            You have logged{' '}
            <span className="font-mono-tabular font-semibold text-white">
              {formatMinutesAsHoursMinutes(weeklyTotalMinutes)}
            </span>{' '}
            ({weeklyGoalProgress}% of your{' '}
            <span className="font-mono-tabular">{formatHoursDecimal(goal.weeklyTargetMinutes)}h</span>{' '}
            goal) across{' '}
            <span className="font-mono-tabular">{weeklyDistribution.length}</span>{' '}
            {weeklyDistribution.length === 1 ? 'subject' : 'subjects'} this week.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onLogSubject()}
          className="self-start sm:self-center px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors whitespace-nowrap shrink-0"
        >
          Log Recommended Session
        </button>
      </section>

      {/* Coaching Insights List */}
      <div className="space-y-4">
        {insights.map((insight) => {
          const Icon =
            insight.priority === 'high'
              ? AlertTriangle
              : insight.priority === 'positive'
                ? CheckCircle2
                : Info;
          const iconStyle =
            insight.priority === 'high'
              ? 'text-amber-400'
              : insight.priority === 'positive'
                ? 'text-emerald-400'
                : 'text-cyan-400';

          return (
            <article
              key={insight.id}
              className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${iconStyle}`} />
                  <div className="space-y-1.5">
                    <h2 className="text-base font-semibold text-white">{insight.title}</h2>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {insight.recommendation}
                    </p>
                  </div>
                </div>

                {insight.suggestedSubject && (
                  <button
                    type="button"
                    onClick={() => onLogSubject(insight.suggestedSubject)}
                    className="self-start inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Start {insight.suggestedSubject}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <p className="text-xs text-slate-400 pt-2.5 border-t border-slate-800/80">
                Data basis: {insight.evidence}
              </p>
            </article>
          );
        })}
      </div>

      <p className="text-xs text-slate-500">
        Transparency note: Study Coach uses deterministic rules over your recorded sessions and self-reported confidence ratings. It never predicts exam scores or fabricates academic metrics.
      </p>
    </div>
  );
}
