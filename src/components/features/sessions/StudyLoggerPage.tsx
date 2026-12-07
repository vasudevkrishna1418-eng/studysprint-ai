import { useEffect, useState } from 'react';
import { BookOpen, Sparkles } from 'lucide-react';
import { SessionForm } from './SessionForm';
import { FocusTimer } from './FocusTimer';
import type { ValidatedSessionPayload } from '../../../lib/validation';
import type { CreateSubjectInput } from '../../../lib/subjectLibrary';
import type { SessionSource, SubjectItem, SubjectSignal } from '../../../types/study';

interface StudyLoggerPageProps {
  knownSubjects: string[];
  activeSubjects: SubjectItem[];
  allSubjects: SubjectItem[];
  preselectedSubject?: string;
  preselectedSource?: SessionSource;
  signals: SubjectSignal[];
  onAddSession: (payload: ValidatedSessionPayload & { source?: SessionSource }) => void;
  onQuickCreateSubject: (input: CreateSubjectInput) => SubjectItem | null;
  onClearPreselectedSource?: () => void;
  onViewHistory: () => void;
  onManageSubjects?: () => void;
}

export function StudyLoggerPage({
  knownSubjects,
  activeSubjects,
  allSubjects,
  preselectedSubject,
  preselectedSource = 'manual',
  signals,
  onAddSession,
  onQuickCreateSubject,
  onClearPreselectedSource,
  onViewHistory,
  onManageSubjects,
}: StudyLoggerPageProps) {
  const [timerMinutes, setTimerMinutes] = useState<number | undefined>(undefined);
  const [focusSubjectSignal, setFocusSubjectSignal] = useState<number>(0);
  const [selectedQuickSubject, setSelectedQuickSubject] = useState<string | undefined>(
    preselectedSubject
  );
  const [activeSource, setActiveSource] = useState<SessionSource>(preselectedSource);

  useEffect(() => {
    setSelectedQuickSubject(preselectedSubject);
  }, [preselectedSubject]);

  useEffect(() => {
    setActiveSource(preselectedSource);
  }, [preselectedSource]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white text-balance">
            Log a Study Session
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Record your study date, subject, duration, and 1–5 confidence to update analytics, goal pacing, XP, and revision priorities immediately.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {onManageSubjects && (
            <button
              type="button"
              onClick={onManageSubjects}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Manage Subjects
            </button>
          )}
          <button
            type="button"
            onClick={onViewHistory}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            View Study History
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-lg font-semibold text-white">Session Details</h2>
            {activeSource === 'recommendation' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Revision recommendation (+15 XP bonus on save)</span>
              </span>
            )}
            {activeSource === 'timer' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Timer-tracked session (counts toward Focus Master)</span>
              </span>
            )}
          </div>

          <SessionForm
            mode="create"
            knownSubjects={knownSubjects}
            activeSubjects={activeSubjects}
            allSubjects={allSubjects}
            onQuickCreateSubject={onQuickCreateSubject}
            preselectedSubject={selectedQuickSubject ?? preselectedSubject}
            preselectedMinutes={timerMinutes}
            focusSubjectSignal={focusSubjectSignal}
            onSubmit={(payload) => {
              onAddSession({ ...payload, source: activeSource });
              setTimerMinutes(undefined);
              setSelectedQuickSubject(undefined);
              setActiveSource('manual');
              onClearPreselectedSource?.();
            }}
          />
        </div>

        <div className="lg:col-span-5 space-y-6">
          <FocusTimer
            onApplyMinutes={(mins) => {
              setTimerMinutes(mins);
              setActiveSource('timer');
              setFocusSubjectSignal((n) => n + 1);
            }}
          />

          <section
            aria-labelledby="priority-reference-heading"
            className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-5"
          >
            <div className="flex items-center gap-2.5 mb-3">
              <BookOpen className="w-4 h-4 text-violet-400" />
              <h2 id="priority-reference-heading" className="text-base font-semibold text-white">
                Subjects Needing Attention
              </h2>
            </div>

            {signals.length === 0 ? (
              <p className="text-sm text-slate-400">
                Log your first session to build subject priority scores.
              </p>
            ) : (
              <div className="divide-y divide-slate-800/70">
                {signals.slice(0, 4).map((sig) => (
                  <div
                    key={sig.subject}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{sig.subject}</p>
                      <p className="text-xs text-slate-400 font-mono-tabular">
                        Priority {sig.priorityScore}/100 · {sig.priorityLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedQuickSubject(sig.subject);
                        setActiveSource('recommendation');
                      }}
                      className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      Select
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
