import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, FilterX, Info, PlusCircle, Radar } from 'lucide-react';
import { formatDisplayDate, formatMinutesAsHoursMinutes } from '../../../lib/dateUtils';
import type { SubjectSignal } from '../../../types/study';
import { SubjectBadge } from '../subjects/SubjectBadge';

interface RevisionRadarPageProps {
  signals: SubjectSignal[];
  onLogSubject: (subject: string) => void;
}

export function RevisionRadarPage({ signals, onLogSubject }: RevisionRadarPageProps) {
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);
  const [showMethodology, setShowMethodology] = useState<boolean>(false);

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  const availableCategories = useMemo(
    () =>
      Array.from(
        new Set(signals.map((s) => s.category).filter((c): c is string => Boolean(c)))
      ).sort((a, b) => a.localeCompare(b)),
    [signals]
  );

  const availableSubjects = useMemo(
    () =>
      signals
        .filter((s) => categoryFilter === 'all' || s.category === categoryFilter)
        .map((s) => s.subject)
        .sort((a, b) => a.localeCompare(b)),
    [signals, categoryFilter]
  );

  const availableChapters = useMemo(() => {
    const chapters = new Set<string>();
    for (const sig of signals) {
      if (categoryFilter !== 'all' && sig.category !== categoryFilter) continue;
      if (subjectFilter !== 'all' && sig.subject !== subjectFilter) continue;
      for (const ch of sig.availableChapters ?? sig.chaptersStudied ?? []) {
        chapters.add(ch);
      }
    }
    return Array.from(chapters).sort((a, b) => a.localeCompare(b));
  }, [signals, categoryFilter, subjectFilter]);

  const filteredSignals = useMemo(
    () =>
      signals.filter((sig) => {
        if (categoryFilter !== 'all' && sig.category !== categoryFilter) return false;
        if (subjectFilter !== 'all' && sig.subject !== subjectFilter) return false;
        if (chapterFilter !== 'all') {
          const allCh = new Set([
            ...(sig.availableChapters ?? []),
            ...(sig.chaptersStudied ?? []),
          ]);
          if (!allCh.has(chapterFilter)) return false;
        }
        if (priorityFilter !== 'all' && sig.priorityLevel !== priorityFilter) return false;
        return true;
      }),
    [signals, categoryFilter, subjectFilter, chapterFilter, priorityFilter]
  );

  const hasFilters =
    categoryFilter !== 'all' ||
    subjectFilter !== 'all' ||
    chapterFilter !== 'all' ||
    priorityFilter !== 'all';

  const clearFilters = () => {
    setCategoryFilter('all');
    setSubjectFilter('all');
    setChapterFilter('all');
    setPriorityFilter('all');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white text-balance">
            Revision Radar
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Deterministic revision priorities powered by the transparent Study Signal Engine (0–100) across your active subjects.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowMethodology((prev) => !prev)}
          aria-expanded={showMethodology}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          <Info className="w-3.5 h-3.5 text-cyan-400" />
          <span>{showMethodology ? 'Hide Scoring Formula' : 'How Scores Are Calculated'}</span>
        </button>
      </div>

      {/* Transparent Scoring Methodology */}
      {showMethodology && (
        <section
          aria-label="Study Signal Engine Methodology"
          className="rounded-xl bg-[#0E1525] border border-cyan-500/30 p-5 space-y-3"
        >
          <h2 className="text-base font-semibold text-white">
            Study Signal Engine — Deterministic Scoring Model
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Every active subject receives a deterministic priority score from <span className="font-mono-tabular text-white">0</span> to <span className="font-mono-tabular text-white">100</span> based strictly on your logged sessions. No random values, exam-mark predictions, or hidden heuristics are used.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-800">
            <div>
              <p className="text-xs font-semibold text-violet-300">Confidence Factor (40%)</p>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                Uses 60% lowest recorded confidence + 40% average confidence. Lower ratings (1–2/5) raise revision urgency up to 40 points.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-cyan-300">Study Recency Factor (35%)</p>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                Counts local calendar days since your most recent session. Scales linearly from 0 points (studied today) to 35 points (7+ days ago).
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-emerald-300">Study Frequency Factor (25%)</p>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                Combines 14-day session cadence (15 pts) and rolling 7-day time share against balanced subject coverage (10 pts).
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-400">
            Priority bands: <span className="text-red-400 font-medium">High priority (65–100)</span> ·{' '}
            <span className="text-amber-300 font-medium">Medium priority (35–64)</span> ·{' '}
            <span className="text-emerald-400 font-medium">On track (0–34)</span>. Subjects with fewer than 2 sessions are explicitly marked as limited or insufficient data.
          </p>
        </section>
      )}

      {/* Filter Toolbar */}
      {signals.length > 0 && (
        <section
          aria-label="Filter Revision Radar"
          className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor="radar-category-filter"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Category
              </label>
              <select
                id="radar-category-filter"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setSubjectFilter('all');
                  setChapterFilter('all');
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
              >
                <option value="all">All Categories</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="radar-subject-filter"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Subject
              </label>
              <select
                id="radar-subject-filter"
                value={subjectFilter}
                onChange={(e) => {
                  setSubjectFilter(e.target.value);
                  setChapterFilter('all');
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
              >
                <option value="all">All Active Subjects</option>
                {availableSubjects.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="radar-chapter-filter"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Chapter
              </label>
              <select
                id="radar-chapter-filter"
                value={chapterFilter}
                onChange={(e) => setChapterFilter(e.target.value)}
                disabled={availableChapters.length === 0}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white disabled:opacity-50"
              >
                <option value="all">
                  {availableChapters.length === 0 ? 'No chapters defined' : 'All Chapters'}
                </option>
                {availableChapters.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="radar-priority-filter"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Priority Level
              </label>
              <select
                id="radar-priority-filter"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
              >
                <option value="all">All Priority Levels</option>
                <option value="high">High Priority (65–100)</option>
                <option value="medium">Medium Priority (35–64)</option>
                <option value="on_track">On Track (0–34)</option>
              </select>
            </div>
          </div>

          {hasFilters && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
              <span className="text-xs text-slate-400">
                Showing {filteredSignals.length} of {signals.length} active subjects
              </span>
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
              >
                <FilterX className="w-3.5 h-3.5" />
                <span>Clear Filters</span>
              </button>
            </div>
          )}
        </section>
      )}

      {signals.length === 0 ? (
        <div className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-10 text-center space-y-4">
          <Radar className="w-8 h-8 text-slate-500 mx-auto" />
          <h2 className="text-lg font-semibold text-white">No active subjects on radar yet</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Add active subjects or log at least one study session to activate the Study Signal Engine and view priority scores.
          </p>
          <button
            type="button"
            onClick={() => onLogSubject('')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Log First Session</span>
          </button>
        </div>
      ) : filteredSignals.length === 0 ? (
        <div className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-10 text-center space-y-3">
          <h2 className="text-base font-semibold text-white">No subjects match the selected radar filters</h2>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800"
          >
            <FilterX className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSignals.map((signal) => {
            const isExpanded = expandedSubject === signal.subject;
            const statusColor =
              signal.priorityLevel === 'high'
                ? 'text-red-400 border-red-500/30 bg-red-500/10'
                : signal.priorityLevel === 'medium'
                  ? 'text-amber-300 border-amber-500/30 bg-amber-500/10'
                  : 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';

            return (
              <article
                key={signal.subject}
                className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <SubjectBadge
                      icon={signal.icon ?? 'book'}
                      color={signal.color ?? '#8B5CF6'}
                      size="md"
                    />
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-lg font-semibold text-white">{signal.subject}</h2>
                        {signal.category && (
                          <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-slate-800 border border-slate-700 text-slate-300">
                            {signal.category}
                          </span>
                        )}
                        <span
                          className={`px-2.5 py-0.5 text-xs font-medium rounded-md border ${statusColor}`}
                        >
                          {signal.priorityLabel}
                        </span>
                        {signal.dataSufficiency !== 'sufficient' && (
                          <span className="text-xs text-slate-400">
                            · {signal.dataSufficiency === 'no_data' ? 'No sessions yet' : 'Limited data (1 session)'}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono-tabular">
                        <span>
                          Latest:{' '}
                          {signal.latestStudyDate
                            ? `${formatDisplayDate(signal.latestStudyDate)} (${signal.daysSinceLastStudy}d ago)`
                            : 'Never'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>7d time: {formatMinutesAsHoursMinutes(signal.minutesLast7Days)}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Confidence:{' '}
                          {signal.lowestConfidence !== null
                            ? `Lowest ${signal.lowestConfidence}/5, Avg ${signal.averageConfidence}/5`
                            : 'N/A'}
                        </span>
                      </div>

                      {signal.chaptersStudied && signal.chaptersStudied.length > 0 && (
                        <p className="text-xs text-cyan-300/90 truncate">
                          Chapters studied: {signal.chaptersStudied.join(', ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-left md:text-right">
                      <p className="text-xs text-slate-400">Priority Score</p>
                      <p className="text-2xl font-semibold font-mono-tabular text-white">
                        {signal.priorityScore}
                        <span className="text-sm text-slate-400">/100</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLogSubject(signal.subject)}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors whitespace-nowrap"
                    >
                      Log {signal.subject}
                    </button>
                  </div>
                </div>

                {/* Factor Breakdown Bars */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-800/80">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Confidence (40%)</span>
                      <span className="font-mono-tabular text-slate-200">
                        {signal.factorBreakdown.confidencePoints} / 40
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-violet-500 rounded-full"
                        style={{ width: `${(signal.factorBreakdown.confidencePoints / 40) * 100}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Recency (35%)</span>
                      <span className="font-mono-tabular text-slate-200">
                        {signal.factorBreakdown.recencyPoints} / 35
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-cyan-400 rounded-full"
                        style={{ width: `${(signal.factorBreakdown.recencyPoints / 35) * 100}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Frequency (25%)</span>
                      <span className="font-mono-tabular text-slate-200">
                        {signal.factorBreakdown.frequencyPoints} / 25
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 rounded-full"
                        style={{ width: `${(signal.factorBreakdown.frequencyPoints / 25) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Reasons & Next Action */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-3 border-t border-slate-800/80">
                  <div className="lg:col-span-7">
                    <p className="text-xs font-medium text-slate-400 mb-1.5">Why this score</p>
                    <ul className="space-y-1 text-xs sm:text-sm text-slate-300 list-disc list-inside">
                      {signal.reasons.map((reason, idx) => (
                        <li key={idx}>{reason}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="lg:col-span-5 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-slate-400 mb-1">
                        Recommended Next Action
                      </p>
                      <p className="text-xs sm:text-sm text-cyan-200 leading-relaxed">
                        {signal.recommendedAction}
                      </p>
                    </div>

                    {signal.supportingSessions.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSubject(isExpanded ? null : signal.subject)
                        }
                        aria-expanded={isExpanded}
                        className="self-start inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isExpanded ? 'Hide' : 'View'} {signal.supportingSessions.length} supporting{' '}
                          {signal.supportingSessions.length === 1 ? 'record' : 'records'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Supporting Records Drill-Down */}
                {isExpanded && signal.supportingSessions.length > 0 && (
                  <div className="pt-3 border-t border-slate-800/80">
                    <p className="text-xs font-medium text-slate-400 mb-2">
                      Underlying {signal.subject} Sessions
                    </p>
                    <div className="divide-y divide-slate-800/60 bg-[#070B14] rounded-lg border border-slate-800/70 px-3.5">
                      {signal.supportingSessions.map((sess) => (
                        <div
                          key={sess.id}
                          className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-3 font-mono-tabular">
                            <span className="text-slate-300">{formatDisplayDate(sess.date)}</span>
                            <span className="text-slate-400">{sess.minutes} min</span>
                            <span
                              className={
                                sess.confidence <= 2
                                  ? 'text-red-400'
                                  : sess.confidence === 3
                                    ? 'text-amber-300'
                                    : 'text-emerald-400'
                              }
                            >
                              Confidence {sess.confidence}/5
                            </span>
                            {sess.chapterName && (
                              <span className="text-cyan-300">· {sess.chapterName}</span>
                            )}
                          </div>
                          {sess.notes && (
                            <span className="text-slate-400 truncate max-w-md">{sess.notes}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
