import React, { useEffect, useState } from 'react';
import {
  ArchiveRestore,
  BookMarked,
  Check,
  CheckCircle2,
  Download,
  GraduationCap,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { formatHoursDecimal } from '../../../lib/dateUtils';
import { validateWeeklyGoalHours } from '../../../lib/validation';
import type {
  AppStorageState,
  DataOrigin,
  LearningProfile,
  StudyGoal,
  SubjectItem,
} from '../../../types/study';
import { ConfirmDialog } from '../../ui/ConfirmDialog';

interface SettingsPageProps {
  state: AppStorageState;
  goal: StudyGoal;
  dataOrigin: DataOrigin;
  trackedSubjects: string[];
  knownSubjects: string[];
  activeSubjects?: SubjectItem[];
  archivedSubjects?: SubjectItem[];
  learningProfile?: LearningProfile;
  subjectSessionCounts: Record<string, number>;
  onUpdateWeeklyTargetMinutes: (minutes: number) => void;
  onAddTrackedSubject: (subject: string) => void;
  onRemoveTrackedSubject: (subject: string) => void;
  onRenameSubject: (oldName: string, newName: string) => void;
  onRestoreSubject?: (subjectId: string) => void;
  onOpenSubjects?: () => void;
  onResetToDemoData: () => void;
  onSwitchToCleanWorkspace: () => void;
  onClearAllData: () => void;
}

export function SettingsPage({
  state,
  goal,
  dataOrigin,
  trackedSubjects,
  knownSubjects,
  activeSubjects,
  archivedSubjects,
  learningProfile,
  subjectSessionCounts,
  onUpdateWeeklyTargetMinutes,
  onAddTrackedSubject,
  onRemoveTrackedSubject,
  onRenameSubject,
  onRestoreSubject,
  onOpenSubjects,
  onResetToDemoData,
  onSwitchToCleanWorkspace,
  onClearAllData,
}: SettingsPageProps) {
  const [hoursInput, setHoursInput] = useState<string>(() =>
    formatHoursDecimal(goal.weeklyTargetMinutes)
  );

  useEffect(() => {
    setHoursInput(formatHoursDecimal(goal.weeklyTargetMinutes));
  }, [goal.weeklyTargetMinutes]);
  const [goalError, setGoalError] = useState<string | null>(null);
  const [goalSavedMsg, setGoalSavedMsg] = useState<string | null>(null);

  const [newSubject, setNewSubject] = useState<string>('');
  const [subjectError, setSubjectError] = useState<string | null>(null);
  const [subjectNotice, setSubjectNotice] = useState<string | null>(null);

  const [renamingSubject, setRenamingSubject] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState<string>('');
  const [renameError, setRenameError] = useState<string | null>(null);

  const [confirmAction, setConfirmAction] = useState<'demo' | 'clean' | 'clear' | null>(null);

  const trackedLowerSet = new Set(trackedSubjects.map((s) => s.trim().toLowerCase()));
  const historyOnlySubjects = knownSubjects.filter(
    (s) => !trackedLowerSet.has(s.trim().toLowerCase())
  );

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
      `Weekly goal updated to ${formatHoursDecimal(result.data)} hours (${result.data} minutes).`
    );
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    setSubjectNotice(null);
    const clean = newSubject.trim();
    if (!clean) {
      setSubjectError('Enter a subject name.');
      return;
    }
    if (trackedSubjects.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSubjectError('This subject is already tracked.');
      return;
    }
    setSubjectError(null);
    onAddTrackedSubject(clean);
    setNewSubject('');
    setSubjectNotice(`Added "${clean}" to active tracked subjects.`);
  };

  const startRename = (subjectName: string) => {
    setRenamingSubject(subjectName);
    setRenameValue(subjectName);
    setRenameError(null);
    setSubjectNotice(null);
  };

  const handleConfirmRename = (oldName: string) => {
    const cleanNew = renameValue.trim();
    if (!cleanNew) {
      setRenameError('Enter a non-empty subject name.');
      return;
    }
    if (cleanNew === oldName) {
      setRenamingSubject(null);
      setRenameError(null);
      return;
    }
    const count = subjectSessionCounts[oldName.trim().toLowerCase()] ?? 0;
    onRenameSubject(oldName, cleanNew);
    setRenamingSubject(null);
    setRenameError(null);
    setSubjectNotice(
      count > 0
        ? `Renamed "${oldName}" to "${cleanNew}" across tracked subjects and ${count} recorded ${count === 1 ? 'session' : 'sessions'}.`
        : `Renamed "${oldName}" to "${cleanNew}".`
    );
  };

  const handleRemoveSubject = (subj: string) => {
    const count = subjectSessionCounts[subj.trim().toLowerCase()] ?? 0;
    onRemoveTrackedSubject(subj);
    if (renamingSubject === subj) {
      setRenamingSubject(null);
    }
    setSubjectNotice(
      count > 0
        ? `Archived "${subj}" from active subjects. Its ${count} historical ${count === 1 ? 'session remains' : 'sessions remain'} preserved in History and Analytics.`
        : `Archived "${subj}" from active subjects.`
    );
  };

  const totalChaptersCount = (activeSubjects ?? []).reduce(
    (sum, subj) => sum + subj.chapters.length,
    0
  );
  const profileSummary = [
    learningProfile?.educationLevel,
    learningProfile?.classOrYear,
    learningProfile?.examPreparation && learningProfile.examPreparation !== 'None / General'
      ? learningProfile.examPreparation
      : null,
    learningProfile?.learningCategory,
  ]
    .filter(Boolean)
    .join(' · ');

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `studysprint-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-white text-balance">
          Settings &amp; Data Controls
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Configure your weekly study-hour target, manage and rename subjects, export a backup, or reset demonstration data.
        </p>
      </div>

      {/* Weekly Study Goal */}
      <section
        aria-labelledby="settings-goal-heading"
        className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 sm:p-6 space-y-4"
      >
        <div>
          <h2 id="settings-goal-heading" className="text-base font-semibold text-white">
            Weekly Study Goal
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Target hours are evaluated across the rolling 7-day window (today + 6 prior days).
          </p>
        </div>

        <form onSubmit={handleGoalSubmit} noValidate className="flex flex-col sm:flex-row items-start sm:items-end gap-3">
          <div className="w-full sm:w-56">
            <label
              htmlFor="weekly-goal-hours"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Weekly Target (Hours)
            </label>
            <input
              id="weekly-goal-hours"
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
          </div>

          <button
            type="submit"
            className="px-4 py-2.5 text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors whitespace-nowrap"
          >
            Save Weekly Goal
          </button>
        </form>

        {goalError && (
          <p role="alert" className="text-xs text-red-400">
            {goalError}
          </p>
        )}
        {goalSavedMsg && (
          <p role="status" className="text-xs text-emerald-400 inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{goalSavedMsg}</span>
          </p>
        )}
      </section>

      {/* Tracked Subjects */}
      <section
        aria-labelledby="settings-subjects-heading"
        className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 id="settings-subjects-heading" className="text-base font-semibold text-white">
              Subject Management &amp; Learning Profile
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Quickly add, rename (updates all past sessions), or archive subjects, or open the full Subject Library for colors, icons, chapters, and topics.
            </p>
          </div>
          {onOpenSubjects && (
            <button
              type="button"
              onClick={onOpenSubjects}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-violet-600/20 border border-violet-500/40 text-violet-200 hover:bg-violet-600/30 transition-colors whitespace-nowrap shrink-0"
            >
              <BookMarked className="w-3.5 h-3.5 text-cyan-300" />
              <span>Open Subjects &amp; Library</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-lg bg-[#070B14] border border-slate-800/70 px-3.5 py-2.5 flex items-center justify-between gap-3">
            <span className="text-xs text-slate-400">Subject Catalog</span>
            <span className="text-xs font-mono-tabular text-slate-200">
              {(activeSubjects ?? trackedSubjects).length} active · {(archivedSubjects ?? []).length} archived · {totalChaptersCount} chapters
            </span>
          </div>
          <div className="rounded-lg bg-[#070B14] border border-slate-800/70 px-3.5 py-2.5 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 shrink-0">
              <GraduationCap className="w-3.5 h-3.5 text-violet-400" />
              <span>Profile (Optional)</span>
            </span>
            <span className="text-xs text-cyan-200 truncate">
              {profileSummary || (learningProfile?.skipped ? 'Skipped (Unrestricted)' : 'Not configured')}
            </span>
          </div>
        </div>

        <form onSubmit={handleAddSubject} noValidate className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label htmlFor="new-tracked-subject" className="sr-only">
              Add Subject Name
            </label>
            <input
              id="new-tracked-subject"
              type="text"
              placeholder="Add a subject (e.g. Biology, Economics)"
              value={newSubject}
              onChange={(e) => {
                setNewSubject(e.target.value);
                setSubjectError(null);
              }}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Subject</span>
          </button>
        </form>

        {subjectError && (
          <p role="alert" className="text-xs text-red-400">
            {subjectError}
          </p>
        )}
        {subjectNotice && (
          <p role="status" className="text-xs text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{subjectNotice}</span>
          </p>
        )}

        {trackedSubjects.length === 0 ? (
          <p className="text-xs text-slate-400">
            No active tracked subjects yet. Subjects are added automatically whenever you log a session.
          </p>
        ) : (
          <div className="divide-y divide-slate-800/70 border border-slate-800/70 rounded-lg bg-[#070B14] px-4">
            {trackedSubjects.map((subj) => {
              const count = subjectSessionCounts[subj.trim().toLowerCase()] ?? 0;
              const isRenaming = renamingSubject === subj;

              return (
                <div
                  key={subj}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  {isRenaming ? (
                    <div className="flex-1 flex flex-wrap items-center gap-2">
                      <label htmlFor={`rename-input-${subj}`} className="sr-only">
                        New name for {subj}
                      </label>
                      <input
                        id={`rename-input-${subj}`}
                        type="text"
                        value={renameValue}
                        onChange={(e) => {
                          setRenameValue(e.target.value);
                          setRenameError(null);
                        }}
                        className="flex-1 min-w-[160px] px-3 py-1.5 rounded-md bg-[#0E1525] border border-violet-500/70 text-sm text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleConfirmRename(subj)}
                        aria-label={`Save new name for ${subj}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-violet-600 hover:bg-violet-500 text-white whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingSubject(null);
                          setRenameError(null);
                        }}
                        className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800 whitespace-nowrap"
                      >
                        Cancel
                      </button>
                      {renameError && (
                        <p role="alert" className="w-full text-xs text-red-400">
                          {renameError}
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span className="text-sm text-slate-200 truncate">{subj}</span>
                        <span className="text-xs font-mono-tabular text-slate-500 whitespace-nowrap">
                          · {count} {count === 1 ? 'session' : 'sessions'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startRename(subj)}
                          aria-label={`Rename ${subj}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Rename</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveSubject(subj)}
                          aria-label={`Remove ${subj} from tracked subjects`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {archivedSubjects && archivedSubjects.length > 0 ? (
          <div className="pt-2 space-y-2">
            <p className="text-xs font-medium text-slate-400">
              Archived subjects (excluded from active logging &amp; alerts, preserved in historical records)
            </p>
            <div className="divide-y divide-slate-800/70 border border-slate-800/70 rounded-lg bg-[#070B14] px-4">
              {archivedSubjects.map((subj) => {
                const count = subjectSessionCounts[subj.name.trim().toLowerCase()] ?? 0;
                return (
                  <div key={subj.id} className="py-2 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="text-sm text-slate-300 truncate">{subj.name}</span>
                      <span className="text-xs font-mono-tabular text-slate-500">
                        · {count} {count === 1 ? 'session' : 'sessions'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (onRestoreSubject) {
                          onRestoreSubject(subj.id);
                        } else {
                          onAddTrackedSubject(subj.name);
                        }
                        setSubjectNotice(`Restored "${subj.name}" to active subjects.`);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-white whitespace-nowrap"
                    >
                      <ArchiveRestore className="w-3.5 h-3.5" />
                      <span>Restore</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          historyOnlySubjects.length > 0 && (
            <div className="pt-2 space-y-2">
              <p className="text-xs font-medium text-slate-400">
                Historical subjects (not in quick-select, preserved in session records)
              </p>
              <div className="divide-y divide-slate-800/70 border border-slate-800/70 rounded-lg bg-[#070B14] px-4">
                {historyOnlySubjects.map((subj) => {
                  const count = subjectSessionCounts[subj.trim().toLowerCase()] ?? 0;
                  return (
                    <div key={subj} className="py-2 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="text-sm text-slate-300 truncate">{subj}</span>
                        <span className="text-xs font-mono-tabular text-slate-500">
                          · {count} {count === 1 ? 'session' : 'sessions'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onAddTrackedSubject(subj);
                          setSubjectNotice(`Re-added "${subj}" to active tracked subjects.`);
                        }}
                        className="text-xs font-medium text-cyan-300 hover:text-white whitespace-nowrap"
                      >
                        Re-track
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )
        )}
      </section>

      {/* Demo Data & Reset Controls */}
      <section
        aria-labelledby="settings-data-heading"
        className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 sm:p-6 space-y-4"
      >
        <div>
          <h2 id="settings-data-heading" className="text-base font-semibold text-white">
            Workspace &amp; Demonstration Data
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Current workspace mode:{' '}
            <span className="font-semibold text-slate-200">
              {dataOrigin === 'demo' ? 'Fictional Demo Profile' : 'Personal Study Workspace'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setConfirmAction('demo')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/15 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Demo Data</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmAction('clean')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <span>Start Empty Workspace</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmAction('clear')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg border border-red-500/40 text-red-300 hover:bg-red-500/15 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear All Data</span>
          </button>
        </div>
      </section>

      {/* Privacy & Browser Storage */}
      <section
        aria-labelledby="settings-privacy-heading"
        className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 sm:p-6 space-y-2.5"
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <h2 id="settings-privacy-heading" className="text-base font-semibold text-white">
            Privacy &amp; Local Browser Storage
          </h2>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          StudySprint AI requires no account, login, or external server. All study sessions, weekly targets, and tracked subjects are stored exclusively in your browser&apos;s <span className="font-mono-tabular text-slate-200">localStorage</span> under versioned storage.
        </p>
        <p className="text-xs text-slate-400 leading-relaxed">
          Important: Clearing your browser site data or using private/incognito browsing will remove locally saved records. Use &ldquo;Export JSON Backup&rdquo; above anytime to keep a personal copy.
        </p>
      </section>

      <ConfirmDialog
        open={confirmAction !== null}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          if (confirmAction === 'demo') {
            onResetToDemoData();
            setHoursInput(formatHoursDecimal(840));
          } else if (confirmAction === 'clean') {
            onSwitchToCleanWorkspace();
            setHoursInput(formatHoursDecimal(840));
          } else if (confirmAction === 'clear') {
            onClearAllData();
            setHoursInput(formatHoursDecimal(840));
          }
          setConfirmAction(null);
        }}
        tone={confirmAction === 'clear' ? 'danger' : 'warning'}
        title={
          confirmAction === 'demo'
            ? 'Reset to Fictional Demo Data?'
            : confirmAction === 'clean'
              ? 'Switch to Empty Workspace?'
              : 'Clear All Application Data?'
        }
        message={
          confirmAction === 'demo'
            ? 'This replaces your current sessions with the fictional sample profile (Mathematics, Physics, Chemistry, English, Computer Science) anchored to today.'
            : confirmAction === 'clean'
              ? 'This clears the demonstration sessions so you can start logging your own personal study sessions from a clean slate.'
              : 'This permanently removes all saved sessions, tracked subjects, and custom goal settings from browser localStorage.'
        }
        confirmLabel={
          confirmAction === 'demo'
            ? 'Load Demo Data'
            : confirmAction === 'clean'
              ? 'Start Empty Workspace'
              : 'Clear All Data'
        }
      />
    </div>
  );
}
