import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Plus, PlusCircle, Search, X } from 'lucide-react';
import { getTodayLocalDate } from '../../../lib/dateUtils';
import { SUBJECT_CATEGORIES, type CreateSubjectInput } from '../../../lib/subjectLibrary';
import {
  validateSessionInput,
  validateSubjectName,
  type ValidatedSessionPayload,
} from '../../../lib/validation';
import type { StudySession, SubjectItem } from '../../../types/study';
import { SubjectBadge } from '../subjects/SubjectBadge';

interface SessionFormProps {
  mode: 'create' | 'edit';
  initialValues?: Partial<StudySession>;
  preselectedSubject?: string;
  preselectedMinutes?: number;
  focusSubjectSignal?: number;
  knownSubjects: string[];
  activeSubjects?: SubjectItem[];
  allSubjects?: SubjectItem[];
  onQuickCreateSubject?: (input: CreateSubjectInput) => SubjectItem | null;
  onSubmit: (payload: ValidatedSessionPayload) => void;
  onCancel?: () => void;
  submitLabel?: string;
}

const CONFIDENCE_OPTIONS: Array<{ value: 1 | 2 | 3 | 4 | 5; label: string; hint: string }> = [
  { value: 1, label: '1', hint: 'Struggling' },
  { value: 2, label: '2', hint: 'Shaky' },
  { value: 3, label: '3', hint: 'Moderate' },
  { value: 4, label: '4', hint: 'Solid' },
  { value: 5, label: '5', hint: 'Mastered' },
];

const QUICK_MINUTES = [25, 45, 60, 90];

export function SessionForm({
  mode,
  initialValues,
  preselectedSubject,
  preselectedMinutes,
  focusSubjectSignal,
  knownSubjects,
  activeSubjects,
  allSubjects,
  onQuickCreateSubject,
  onSubmit,
  onCancel,
  submitLabel,
}: SessionFormProps) {
  const today = getTodayLocalDate();
  const subjectInputRef = useRef<HTMLInputElement | null>(null);

  const [date, setDate] = useState<string>(initialValues?.date ?? today);
  const [subject, setSubject] = useState<string>(
    initialValues?.subject ?? preselectedSubject ?? ''
  );
  const [chapterName, setChapterName] = useState<string>(initialValues?.chapterName ?? '');
  const [topicName, setTopicName] = useState<string>(initialValues?.topicName ?? '');
  const [minutes, setMinutes] = useState<string>(
    initialValues?.minutes !== undefined
      ? String(initialValues.minutes)
      : preselectedMinutes !== undefined
        ? String(preselectedMinutes)
        : ''
  );
  const [confidence, setConfidence] = useState<number>(initialValues?.confidence ?? 3);
  const [notes, setNotes] = useState<string>(initialValues?.notes ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Searchable active subject dropdown + inline quick-add state
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  const [inlineAddOpen, setInlineAddOpen] = useState<boolean>(false);
  const [inlineName, setInlineName] = useState<string>('');
  const [inlineCategory, setInlineCategory] = useState<string>('Custom');
  const [inlineError, setInlineError] = useState<string | null>(null);

  const selectableSubjects: SubjectItem[] = useMemo(() => {
    if (activeSubjects) return activeSubjects;
    return knownSubjects.map((name) => ({
      id: `fallback-${name.toLowerCase()}`,
      name,
      category: 'Custom',
      color: '#8B5CF6',
      icon: 'book' as const,
      chapters: [],
      status: 'active' as const,
      createdAt: '',
      updatedAt: '',
    }));
  }, [activeSubjects, knownSubjects]);

  const catalogForLookup = useMemo(
    () => allSubjects ?? selectableSubjects,
    [allSubjects, selectableSubjects]
  );

  const selectedSubjectMeta = useMemo(() => {
    const clean = subject.trim().toLowerCase();
    if (!clean) return undefined;
    return catalogForLookup.find((s) => s.name.trim().toLowerCase() === clean);
  }, [catalogForLookup, subject]);

  const filteredSubjectOptions = useMemo(() => {
    const q = subject.trim().toLowerCase();
    const sorted = [...selectableSubjects].sort((a, b) => a.name.localeCompare(b.name));
    if (!q) return sorted;
    return sorted.filter(
      (s) => s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
    );
  }, [selectableSubjects, subject]);

  const selectedChapterObj = useMemo(() => {
    if (!selectedSubjectMeta || !chapterName.trim()) return undefined;
    return selectedSubjectMeta.chapters.find(
      (c) => c.name.trim().toLowerCase() === chapterName.trim().toLowerCase()
    );
  }, [selectedSubjectMeta, chapterName]);

  useEffect(() => {
    if (preselectedSubject && mode === 'create') {
      setSubject(preselectedSubject);
      setChapterName('');
      setTopicName('');
      setErrors((prev) => ({ ...prev, subject: '' }));
    }
  }, [preselectedSubject, mode]);

  useEffect(() => {
    if (preselectedMinutes && preselectedMinutes > 0 && mode === 'create') {
      setMinutes(String(preselectedMinutes));
      setErrors((prev) => ({ ...prev, minutes: '' }));
    }
  }, [preselectedMinutes, focusSubjectSignal, mode]);

  useEffect(() => {
    if (focusSubjectSignal && focusSubjectSignal > 0 && mode === 'create') {
      subjectInputRef.current?.focus();
    }
  }, [focusSubjectSignal, mode]);

  const handleSelectSubjectName = (nextName: string) => {
    setSubject(nextName);
    setChapterName('');
    setTopicName('');
    setDropdownOpen(false);
    if (errors.subject) setErrors((prev) => ({ ...prev, subject: '' }));
  };

  const handleQuickCreateSubmit = () => {
    const existingList = allSubjects ?? selectableSubjects;
    const validation = validateSubjectName(inlineName, existingList);
    if (!validation.success || !validation.data) {
      setInlineError(validation.errors.name ?? 'Enter a valid subject name.');
      return;
    }

    if (onQuickCreateSubject) {
      const created = onQuickCreateSubject({
        name: validation.data,
        category: inlineCategory,
      });
      if (created) {
        setSubject(created.name);
      } else {
        setSubject(validation.data);
      }
    } else {
      setSubject(validation.data);
    }

    setChapterName('');
    setTopicName('');
    setInlineError(null);
    setInlineName('');
    setInlineAddOpen(false);
    setDropdownOpen(false);
    if (errors.subject) setErrors((prev) => ({ ...prev, subject: '' }));
  };

  const handleReset = () => {
    setDate(today);
    setSubject('');
    setChapterName('');
    setTopicName('');
    setMinutes('');
    setConfidence(3);
    setNotes('');
    setErrors({});
    setSuccessMessage(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage(null);

    const validation = validateSessionInput(
      {
        date,
        subject,
        subjectId: selectedSubjectMeta?.id,
        chapterId: selectedChapterObj?.id,
        chapterName: chapterName.trim() || undefined,
        topicId: selectedChapterObj?.topics.find(
          (t) => t.name.trim().toLowerCase() === topicName.trim().toLowerCase()
        )?.id,
        topicName: topicName.trim() || undefined,
        minutes,
        confidence,
        notes,
      },
      getTodayLocalDate()
    );

    if (!validation.success || !validation.data) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    onSubmit(validation.data);

    if (mode === 'create') {
      setDate(getTodayLocalDate());
      setSubject('');
      setChapterName('');
      setTopicName('');
      setMinutes('');
      setConfidence(3);
      setNotes('');
      setSuccessMessage(
        `Saved ${validation.data.minutes} min session for ${validation.data.subject} (${validation.data.date}).`
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-3 p-3.5 rounded-lg bg-emerald-500/12 border border-emerald-500/30 text-emerald-200 text-sm"
        >
          <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-400 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor={`session-date-${mode}`}
            className="block text-sm font-medium text-slate-200 mb-1.5"
          >
            Study Date <span className="text-red-400">*</span>
          </label>
          <input
            id={`session-date-${mode}`}
            type="date"
            value={date}
            max={today}
            onChange={(e) => {
              setDate(e.target.value);
              if (errors.date) setErrors((prev) => ({ ...prev, date: '' }));
            }}
            aria-invalid={Boolean(errors.date)}
            className={`w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border text-sm text-white font-mono-tabular transition-colors ${
              errors.date
                ? 'border-red-500/80 focus:border-red-400'
                : 'border-slate-700/80 hover:border-slate-600 focus:border-violet-500'
            }`}
          />
          {errors.date && (
            <p className="mt-1.5 text-xs text-red-400" role="alert">
              {errors.date}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`session-minutes-${mode}`}
            className="block text-sm font-medium text-slate-200 mb-1.5"
          >
            Minutes Studied <span className="text-red-400">*</span>
          </label>
          <input
            id={`session-minutes-${mode}`}
            type="number"
            min={1}
            max={1440}
            step={1}
            placeholder="e.g. 45"
            value={minutes}
            onChange={(e) => {
              setMinutes(e.target.value);
              if (errors.minutes) setErrors((prev) => ({ ...prev, minutes: '' }));
            }}
            aria-invalid={Boolean(errors.minutes)}
            className={`w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border text-sm text-white font-mono-tabular transition-colors ${
              errors.minutes
                ? 'border-red-500/80 focus:border-red-400'
                : 'border-slate-700/80 hover:border-slate-600 focus:border-violet-500'
            }`}
          />
          {errors.minutes ? (
            <p className="mt-1.5 text-xs text-red-400" role="alert">
              {errors.minutes}
            </p>
          ) : (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {QUICK_MINUTES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setMinutes(String(preset));
                    setErrors((prev) => ({ ...prev, minutes: '' }));
                  }}
                  className="px-2.5 py-1 text-xs font-mono-tabular rounded-md bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/70 transition-colors"
                >
                  {preset}m
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Subject Searchable Selector + Inline Quick Create */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`session-subject-${mode}`}
            className="block text-sm font-medium text-slate-200"
          >
            Subject <span className="text-red-400">*</span>
          </label>
          {onQuickCreateSubject && (
            <button
              type="button"
              onClick={() => {
                setInlineName(subject.trim());
                setInlineError(null);
                setInlineAddOpen((prev) => !prev);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-white transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{inlineAddOpen ? 'Cancel Quick Add' : 'Create new subject'}</span>
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={subjectInputRef}
            id={`session-subject-${mode}`}
            type="text"
            autoComplete="off"
            placeholder="Search or enter any subject (e.g. Mathematics, Biology, Constitutional Law)..."
            value={subject}
            onFocus={() => setDropdownOpen(true)}
            onBlur={() => {
              window.setTimeout(() => setDropdownOpen(false), 160);
            }}
            onChange={(e) => {
              setSubject(e.target.value);
              setDropdownOpen(true);
              if (errors.subject) setErrors((prev) => ({ ...prev, subject: '' }));
            }}
            aria-invalid={Boolean(errors.subject)}
            className={`w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-[#070B14] border text-sm text-white transition-colors ${
              errors.subject
                ? 'border-red-500/80 focus:border-red-400'
                : 'border-slate-700/80 hover:border-slate-600 focus:border-violet-500'
            }`}
          />

          {dropdownOpen && filteredSubjectOptions.length > 0 && (
            <div
              role="listbox"
              aria-label="Matching active subjects"
              className="absolute z-20 left-0 right-0 mt-1 max-h-52 overflow-y-auto rounded-lg bg-[#0A101D] border border-slate-700/90 shadow-xl divide-y divide-slate-800/70"
            >
              {filteredSubjectOptions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={subject.trim().toLowerCase() === item.name.toLowerCase()}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectSubjectName(item.name);
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-800/70 transition-colors"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <SubjectBadge icon={item.icon} color={item.color} size="sm" />
                    <span className="text-sm text-white truncate">{item.name}</span>
                  </span>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                    {item.category}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Inline Quick-Create Subject Box */}
        {inlineAddOpen && (
          <div className="rounded-lg bg-[#070B14] border border-cyan-500/35 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-cyan-200">
                Quick-Add New Active Subject
              </p>
              <button
                type="button"
                onClick={() => setInlineAddOpen(false)}
                aria-label="Close quick add subject"
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                aria-label="New subject name"
                placeholder="Subject name (e.g. Macroeconomics)"
                value={inlineName}
                onChange={(e) => {
                  setInlineName(e.target.value);
                  setInlineError(null);
                }}
                className="px-3 py-2 rounded-md bg-[#0E1525] border border-slate-700/80 focus:border-cyan-500 text-xs sm:text-sm text-white"
              />
              <select
                aria-label="New subject category"
                value={inlineCategory}
                onChange={(e) => setInlineCategory(e.target.value)}
                className="px-3 py-2 rounded-md bg-[#0E1525] border border-slate-700/80 focus:border-cyan-500 text-xs sm:text-sm text-white"
              >
                {SUBJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            {inlineError && (
              <p role="alert" className="text-xs text-red-400">
                {inlineError}
              </p>
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleQuickCreateSubmit}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add &amp; Select Subject</span>
              </button>
            </div>
          </div>
        )}

        {/* Active Subject Quick Pills */}
        {selectableSubjects.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {selectableSubjects.slice(0, 6).map((subj) => {
              const active = subject.trim().toLowerCase() === subj.name.toLowerCase();
              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => handleSelectSubjectName(subj.name)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-violet-600/25 border-violet-500 text-violet-200'
                      : 'bg-slate-800/70 border-slate-700/70 text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: subj.color }}
                    aria-hidden="true"
                  />
                  <span>{subj.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {errors.subject && (
          <p className="mt-1 text-xs text-red-400" role="alert">
            {errors.subject}
          </p>
        )}
      </div>

      {/* Optional Chapter & Topic */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor={`session-chapter-${mode}`}
            className="block text-sm font-medium text-slate-200 mb-1.5"
          >
            Chapter <span className="text-slate-500 font-normal">(optional)</span>
          </label>
          <input
            id={`session-chapter-${mode}`}
            type="text"
            maxLength={80}
            list={`chapter-options-${mode}`}
            placeholder={
              selectedSubjectMeta?.chapters.length
                ? 'Choose or type a chapter...'
                : 'e.g. Unit 2: Thermodynamics'
            }
            value={chapterName}
            onChange={(e) => {
              setChapterName(e.target.value);
              setTopicName('');
            }}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 hover:border-slate-600 focus:border-violet-500 text-sm text-white transition-colors"
          />
          {selectedSubjectMeta && selectedSubjectMeta.chapters.length > 0 && (
            <datalist id={`chapter-options-${mode}`}>
              {selectedSubjectMeta.chapters.map((ch) => (
                <option key={ch.id} value={ch.name} />
              ))}
            </datalist>
          )}
        </div>

        <div>
          <label
            htmlFor={`session-topic-${mode}`}
            className="block text-sm font-medium text-slate-200 mb-1.5"
          >
            Topic / Subtopic <span className="text-slate-500 font-normal">(optional)</span>
          </label>
          <input
            id={`session-topic-${mode}`}
            type="text"
            maxLength={80}
            list={`topic-options-${mode}`}
            placeholder={
              selectedChapterObj?.topics.length
                ? 'Choose or type a topic...'
                : 'e.g. Integration by Parts'
            }
            value={topicName}
            onChange={(e) => setTopicName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 hover:border-slate-600 focus:border-violet-500 text-sm text-white transition-colors"
          />
          {selectedChapterObj && selectedChapterObj.topics.length > 0 && (
            <datalist id={`topic-options-${mode}`}>
              {selectedChapterObj.topics.map((tp) => (
                <option key={tp.id} value={tp.name} />
              ))}
            </datalist>
          )}
        </div>
      </div>

      <div>
        <span className="block text-sm font-medium text-slate-200 mb-2">
          Confidence Rating (1–5) <span className="text-red-400">*</span>
        </span>
        <div
          role="radiogroup"
          aria-label="Confidence Rating from 1 to 5"
          className="grid grid-cols-5 gap-2"
        >
          {CONFIDENCE_OPTIONS.map((opt) => {
            const selected = confidence === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`Confidence ${opt.value} of 5: ${opt.hint}`}
                onClick={() => {
                  setConfidence(opt.value);
                  if (errors.confidence) setErrors((prev) => ({ ...prev, confidence: '' }));
                }}
                className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-lg border text-center transition-colors min-h-[54px] ${
                  selected
                    ? 'bg-violet-600/25 border-violet-400 text-white'
                    : 'bg-[#070B14] border-slate-700/80 text-slate-300 hover:border-slate-500 hover:text-white'
                }`}
              >
                <span className="text-base font-semibold font-mono-tabular">{opt.label}</span>
                <span className="text-[11px] text-slate-400 mt-0.5 truncate max-w-full px-1">
                  {opt.hint}
                </span>
              </button>
            );
          })}
        </div>
        {errors.confidence && (
          <p className="mt-1.5 text-xs text-red-400" role="alert">
            {errors.confidence}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor={`session-notes-${mode}`}
          className="block text-sm font-medium text-slate-200 mb-1.5"
        >
          Revision Notes <span className="text-slate-500 font-normal">(optional)</span>
        </label>
        <textarea
          id={`session-notes-${mode}`}
          rows={2}
          maxLength={240}
          placeholder="What concepts did you practice or find challenging?"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full px-3.5 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 hover:border-slate-600 focus:border-violet-500 text-sm text-white resize-none transition-colors"
        />
        {errors.notes && (
          <p className="mt-1.5 text-xs text-red-400" role="alert">
            {errors.notes}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-slate-800">
        {mode === 'create' ? (
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap"
          >
            Clear
          </button>
        ) : (
          onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
          )
        )}

        <button
          type="submit"
          className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors whitespace-nowrap"
        >
          {submitLabel ?? (mode === 'create' ? 'Save Study Session' : 'Save Changes')}
        </button>
      </div>
    </form>
  );
}
