import { useEffect, useMemo, useState } from 'react';
import { Edit3, FilterX, PlusCircle, Search, Trash2 } from 'lucide-react';
import { filterSessions } from '../../../lib/calculations';
import { formatDisplayDate, formatMinutesAsHoursMinutes } from '../../../lib/dateUtils';
import type { HistoryFilters, StudySession, SubjectItem } from '../../../types/study';
import { Modal } from '../../ui/Modal';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { SessionForm } from '../sessions/SessionForm';
import type { ValidatedSessionPayload } from '../../../lib/validation';

interface StudyHistoryPageProps {
  sessions: StudySession[];
  knownSubjects: string[];
  activeSubjects?: SubjectItem[];
  allSubjects?: SubjectItem[];
  initialSubjectFilter?: string;
  onUpdateSession: (id: string, payload: ValidatedSessionPayload) => void;
  onDeleteSession: (id: string) => void;
  onNavigateToLogger: () => void;
}

const CONFIDENCE_LABELS: Record<number, string> = {
  1: '1/5 Struggling',
  2: '2/5 Shaky',
  3: '3/5 Moderate',
  4: '4/5 Solid',
  5: '5/5 Mastered',
};

export function StudyHistoryPage({
  sessions,
  knownSubjects,
  activeSubjects,
  allSubjects,
  initialSubjectFilter,
  onUpdateSession,
  onDeleteSession,
  onNavigateToLogger,
}: StudyHistoryPageProps) {
  const [filters, setFilters] = useState<HistoryFilters>({
    search: '',
    subject: initialSubjectFilter ?? 'all',
    startDate: '',
    endDate: '',
  });
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [deletingSession, setDeletingSession] = useState<StudySession | null>(null);

  useEffect(() => {
    if (initialSubjectFilter) {
      setFilters((prev) => ({ ...prev, subject: initialSubjectFilter }));
    }
  }, [initialSubjectFilter]);

  const subjectColorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of allSubjects ?? []) {
      map.set(s.name.trim().toLowerCase(), s.color);
    }
    return map;
  }, [allSubjects]);

  const filteredSessions = useMemo(
    () => filterSessions(sessions, filters),
    [sessions, filters]
  );

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.subject !== 'all' ||
    filters.startDate !== '' ||
    filters.endDate !== '';

  const totalFilteredMinutes = useMemo(
    () => filteredSessions.reduce((sum, s) => sum + s.minutes, 0),
    [filteredSessions]
  );

  const handleClearFilters = () => {
    setFilters({
      search: '',
      subject: 'all',
      startDate: '',
      endDate: '',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white text-balance">
            Study Session History
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Newest sessions appear first. Search, filter by subject or date range, edit entries, or delete records with instant dashboard synchronization.
          </p>
        </div>

        <div className="text-xs sm:text-sm text-slate-300 font-mono-tabular whitespace-nowrap">
          <span>{filteredSessions.length} {filteredSessions.length === 1 ? 'session' : 'sessions'}</span>
          <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
          <span>{formatMinutesAsHoursMinutes(totalFilteredMinutes)} total</span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <section
        aria-label="Filter Study History"
        className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label
              htmlFor="history-search"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Search Subject or Notes
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="history-search"
                type="text"
                placeholder="Search subject..."
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 hover:border-slate-600 focus:border-violet-500 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="history-subject-filter"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Filter by Subject
            </label>
            <select
              id="history-subject-filter"
              value={filters.subject}
              onChange={(e) => setFilters((prev) => ({ ...prev, subject: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 hover:border-slate-600 focus:border-violet-500 text-sm text-white"
            >
              <option value="all">All Subjects</option>
              {knownSubjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="history-start-date"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              From Date
            </label>
            <input
              id="history-start-date"
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 hover:border-slate-600 focus:border-violet-500 text-sm text-white font-mono-tabular"
            />
          </div>

          <div>
            <label
              htmlFor="history-end-date"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              To Date
            </label>
            <input
              id="history-end-date"
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 hover:border-slate-600 focus:border-violet-500 text-sm text-white font-mono-tabular"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
            <span className="text-xs text-slate-400">
              Showing {filteredSessions.length} of {sessions.length} saved sessions
            </span>
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors whitespace-nowrap"
            >
              <FilterX className="w-3.5 h-3.5" />
              <span>Clear Filters</span>
            </button>
          </div>
        )}
      </section>

      {/* History Content */}
      {sessions.length === 0 ? (
        <div className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-10 text-center space-y-4">
          <h2 className="text-lg font-semibold text-white">No study sessions recorded yet</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Your saved study sessions will appear here in newest-first order. Log your first session to begin tracking weekly hours and subject confidence.
          </p>
          <button
            type="button"
            onClick={onNavigateToLogger}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Log First Study Session</span>
          </button>
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-10 text-center space-y-4">
          <h2 className="text-lg font-semibold text-white">No sessions match your filters</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Try clearing your search term or widening the date range to view your saved history.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <FilterX className="w-4 h-4" />
            <span>Clear All Filters</span>
          </button>
        </div>
      ) : (
        <div className="rounded-xl bg-[#0E1525] border border-slate-800/80 overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-5">Subject</th>
                  <th className="py-3.5 px-5 text-right">Duration</th>
                  <th className="py-3.5 px-5">Confidence</th>
                  <th className="py-3.5 px-5">Notes</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {filteredSessions.map((session) => (
                  <tr
                    key={session.id}
                    className="hover:bg-slate-800/35 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-mono-tabular text-slate-300 whitespace-nowrap">
                      {formatDisplayDate(session.date)}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-white">
                      <div className="flex items-center gap-2">
                        {subjectColorMap.get(session.subject.trim().toLowerCase()) && (
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{
                              backgroundColor: subjectColorMap.get(
                                session.subject.trim().toLowerCase()
                              ),
                            }}
                            aria-hidden="true"
                          />
                        )}
                        <span className="whitespace-nowrap">{session.subject}</span>
                      </div>
                      {(session.chapterName || session.topicName) && (
                        <p className="text-xs text-slate-400 font-normal mt-0.5 truncate max-w-[220px]">
                          {[session.chapterName, session.topicName].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono-tabular text-slate-200 whitespace-nowrap">
                      {session.minutes} min
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <span
                        className={`text-xs font-mono-tabular font-medium ${
                          session.confidence <= 2
                            ? 'text-red-400'
                            : session.confidence === 3
                              ? 'text-amber-300'
                              : 'text-emerald-400'
                        }`}
                      >
                        {CONFIDENCE_LABELS[session.confidence] ?? `${session.confidence}/5`}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-slate-400 max-w-xs truncate">
                      {session.notes ?? '—'}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingSession(session)}
                          aria-label={`Edit ${session.subject} session on ${session.date}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingSession(session)}
                          aria-label={`Delete ${session.subject} session on ${session.date}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-red-500/30 text-red-300 hover:bg-red-500/15 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked List */}
          <div className="md:hidden divide-y divide-slate-800/70">
            {filteredSessions.map((session) => (
              <div key={session.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {subjectColorMap.get(session.subject.trim().toLowerCase()) && (
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{
                            backgroundColor: subjectColorMap.get(
                              session.subject.trim().toLowerCase()
                            ),
                          }}
                          aria-hidden="true"
                        />
                      )}
                      <h3 className="text-base font-semibold text-white truncate">
                        {session.subject}
                      </h3>
                    </div>
                    {(session.chapterName || session.topicName) && (
                      <p className="text-xs text-cyan-300/90 mt-0.5 truncate">
                        {[session.chapterName, session.topicName].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono-tabular">
                      <span>{formatDisplayDate(session.date)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{session.minutes} min</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          session.confidence <= 2
                            ? 'text-red-400'
                            : session.confidence === 3
                              ? 'text-amber-300'
                              : 'text-emerald-400'
                        }
                      >
                        {CONFIDENCE_LABELS[session.confidence]}
                      </span>
                    </div>
                  </div>
                </div>

                {session.notes && (
                  <p className="text-xs text-slate-400 leading-relaxed">{session.notes}</p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditingSession(session)}
                    aria-label={`Edit ${session.subject} session on ${session.date}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingSession(session)}
                    aria-label={`Delete ${session.subject} session on ${session.date}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-lg border border-red-500/30 text-red-300 hover:bg-red-500/15 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Modal */}
      <Modal
        open={Boolean(editingSession)}
        onClose={() => setEditingSession(null)}
        title="Edit Study Session"
        description="Update date, subject, study duration, or confidence rating."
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
          />
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingSession)}
        onCancel={() => setDeletingSession(null)}
        onConfirm={() => {
          if (deletingSession) {
            onDeleteSession(deletingSession.id);
            setDeletingSession(null);
          }
        }}
        title="Delete Study Session?"
        message={
          deletingSession
            ? `Are you sure you want to delete your ${deletingSession.minutes}-minute ${deletingSession.subject} session from ${formatDisplayDate(deletingSession.date)}? All dashboard totals, charts, alerts, and revision priorities will recalculate immediately.`
            : ''
        }
        confirmLabel="Delete Session"
      />
    </div>
  );
}
