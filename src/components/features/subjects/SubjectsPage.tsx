import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  BookMarked,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  FolderTree,
  GraduationCap,
  History,
  Library,
  Plus,
  PlusCircle,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { formatMinutesAsHoursMinutes } from '../../../lib/dateUtils';
import {
  LEARNING_PROFILE_OPTIONS,
  PREBUILT_SUBJECT_LIBRARY,
  searchSubjectLibrary,
  SUBJECT_CATEGORIES,
  SUBJECT_COLOR_PALETTE,
  SUBJECT_ICON_OPTIONS,
  type CreateSubjectInput,
  type LibrarySubjectTemplate,
} from '../../../lib/subjectLibrary';
import { validateHierarchyName, validateSubjectName } from '../../../lib/validation';
import type {
  LearningProfile,
  StudySession,
  SubjectIconId,
  SubjectItem,
} from '../../../types/study';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { Modal } from '../../ui/Modal';
import { SubjectBadge, SubjectIcon } from './SubjectBadge';

interface SubjectsPageProps {
  subjects: SubjectItem[];
  activeSubjects: SubjectItem[];
  archivedSubjects: SubjectItem[];
  sessions: StudySession[];
  learningProfile: LearningProfile;
  onUpdateLearningProfile: (profile: LearningProfile) => void;
  onAddSubject: (input: CreateSubjectInput) => SubjectItem | null;
  onUpdateSubjectDetails: (
    subjectId: string,
    updates: { name?: string; category?: string; color?: string; icon?: SubjectIconId }
  ) => void;
  onArchiveSubject: (subjectId: string) => void;
  onRestoreSubject: (subjectId: string) => void;
  onDeleteSubjectPermanently: (subjectId: string) => void;
  onAddChapter: (subjectId: string, chapterName: string) => void;
  onRemoveChapter: (subjectId: string, chapterId: string) => void;
  onAddTopic: (subjectId: string, chapterId: string, topicName: string) => void;
  onRemoveTopic: (subjectId: string, chapterId: string, topicId: string) => void;
  onLogSubject: (subjectName: string) => void;
  onViewSubjectHistory: (subjectName: string) => void;
}

type SubjectsTab = 'active' | 'library' | 'archived';

export function SubjectsPage({
  subjects,
  activeSubjects,
  archivedSubjects,
  sessions,
  learningProfile,
  onUpdateLearningProfile,
  onAddSubject,
  onUpdateSubjectDetails,
  onArchiveSubject,
  onRestoreSubject,
  onDeleteSubjectPermanently,
  onAddChapter,
  onRemoveChapter,
  onAddTopic,
  onRemoveTopic,
  onLogSubject,
  onViewSubjectHistory,
}: SubjectsPageProps) {
  const [tab, setTab] = useState<SubjectsTab>('active');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [libraryQuery, setLibraryQuery] = useState<string>('');
  const [libraryCategory, setLibraryCategory] = useState<string>('All');

  const [notice, setNotice] = useState<string | null>(null);
  const [expandedChaptersFor, setExpandedChaptersFor] = useState<string | null>(null);

  // Learning profile editor state
  const [profileOpen, setProfileOpen] = useState<boolean>(false);
  const [profileDraft, setProfileDraft] = useState<LearningProfile>(learningProfile);

  // Create / Edit Subject modal state
  const [subjectModalOpen, setSubjectModalOpen] = useState<boolean>(false);
  const [editingSubject, setEditingSubject] = useState<SubjectItem | null>(null);
  const [formName, setFormName] = useState<string>('');
  const [formCategory, setFormCategory] = useState<string>('Custom');
  const [formColor, setFormColor] = useState<string>(SUBJECT_COLOR_PALETTE[0].hex);
  const [formIcon, setFormIcon] = useState<SubjectIconId>('book');
  const [formInitialChapters, setFormInitialChapters] = useState<string[]>([]);
  const [formChapterDraft, setFormChapterDraft] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  // Inline chapter & topic inputs keyed by subjectId / chapterId
  const [newChapterBySubject, setNewChapterBySubject] = useState<Record<string, string>>({});
  const [chapterErrorBySubject, setChapterErrorBySubject] = useState<Record<string, string>>({});
  const [newTopicByChapter, setNewTopicByChapter] = useState<Record<string, string>>({});
  const [topicErrorByChapter, setTopicErrorByChapter] = useState<Record<string, string>>({});

  // Permanent deletion confirmation
  const [deletingSubject, setDeletingSubject] = useState<SubjectItem | null>(null);

  // Per-subject session stats (preserving historical stats for archived too)
  const subjectStats = useMemo(() => {
    const map = new Map<string, { count: number; minutes: number }>();
    for (const sess of sessions) {
      const key = sess.subjectId || sess.subject.trim().toLowerCase();
      const altKey = sess.subject.trim().toLowerCase();
      for (const k of new Set([key, altKey])) {
        const cur = map.get(k) ?? { count: 0, minutes: 0 };
        cur.count += 1;
        cur.minutes += sess.minutes;
        map.set(k, cur);
      }
    }
    return map;
  }, [sessions]);

  const getStatsForSubject = (subj: SubjectItem) =>
    subjectStats.get(subj.id) ??
    subjectStats.get(subj.name.trim().toLowerCase()) ?? { count: 0, minutes: 0 };

  const filteredActive = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeSubjects
      .filter((s) => {
        if (categoryFilter !== 'All' && s.category !== categoryFilter) return false;
        if (!q) return true;
        const chapterHit = s.chapters.some(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.topics.some((t) => t.name.toLowerCase().includes(q))
        );
        return (
          s.name.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          chapterHit
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [activeSubjects, searchQuery, categoryFilter]);

  const filteredArchived = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return archivedSubjects
      .filter((s) => {
        if (categoryFilter !== 'All' && s.category !== categoryFilter) return false;
        if (!q) return true;
        return s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [archivedSubjects, searchQuery, categoryFilter]);

  const libraryResults = useMemo(
    () => searchSubjectLibrary(libraryQuery, libraryCategory),
    [libraryQuery, libraryCategory]
  );

  const existingSubjectMap = useMemo(() => {
    const map = new Map<string, SubjectItem>();
    for (const s of subjects) {
      map.set(s.name.trim().toLowerCase(), s);
    }
    return map;
  }, [subjects]);

  const hasLearningProfileValues = Boolean(
    learningProfile.educationLevel ||
      learningProfile.classOrYear ||
      learningProfile.examPreparation ||
      learningProfile.learningCategory
  );

  const openCreateModal = (prefillName = '') => {
    setEditingSubject(null);
    setFormName(prefillName);
    setFormCategory('Custom');
    setFormColor(SUBJECT_COLOR_PALETTE[0].hex);
    setFormIcon('book');
    setFormInitialChapters([]);
    setFormChapterDraft('');
    setFormError(null);
    setSubjectModalOpen(true);
  };

  const openEditModal = (subj: SubjectItem) => {
    setEditingSubject(subj);
    setFormName(subj.name);
    setFormCategory(subj.category);
    setFormColor(subj.color);
    setFormIcon(subj.icon);
    setFormInitialChapters([]);
    setFormChapterDraft('');
    setFormError(null);
    setSubjectModalOpen(true);
  };

  const handleAddDraftChapter = () => {
    const result = validateHierarchyName(formChapterDraft, formInitialChapters, 'Chapter');
    if (!result.success || !result.data) {
      setFormError(result.errors.name ?? 'Enter a valid chapter name.');
      return;
    }
    setFormError(null);
    setFormInitialChapters((prev) => [...prev, result.data!]);
    setFormChapterDraft('');
  };

  const handleSubmitSubjectModal = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateSubjectName(formName, subjects, editingSubject?.id);
    if (!validation.success || !validation.data) {
      setFormError(validation.errors.name ?? 'Enter a valid subject name.');
      return;
    }

    if (editingSubject) {
      onUpdateSubjectDetails(editingSubject.id, {
        name: validation.data,
        category: formCategory,
        color: formColor,
        icon: formIcon,
      });
      setNotice(`Updated "${validation.data}". All linked sessions stay synchronized.`);
    } else {
      const created = onAddSubject({
        name: validation.data,
        category: formCategory,
        color: formColor,
        icon: formIcon,
        chapters: formInitialChapters.map((name) => ({ name, topics: [] })),
      });
      if (created) {
        setNotice(`Created subject "${created.name}" (${created.category}).`);
        setTab('active');
      }
    }

    setSubjectModalOpen(false);
    setEditingSubject(null);
  };

  const handleAddFromLibrary = (tpl: LibrarySubjectTemplate) => {
    const existing = existingSubjectMap.get(tpl.name.toLowerCase());
    if (existing) {
      if (existing.status === 'archived') {
        onRestoreSubject(existing.id);
        setNotice(`Restored "${existing.name}" to your active subjects.`);
      }
      return;
    }

    const created = onAddSubject({
      name: tpl.name,
      category: tpl.category,
      color: tpl.color,
      icon: tpl.icon,
      chapters: (tpl.suggestedChapters ?? []).map((name) => ({ name, topics: [] })),
    });
    if (created) {
      setNotice(`Added "${created.name}" from the subject library.`);
    }
  };

  const handleAddInlineChapter = (subj: SubjectItem) => {
    const raw = newChapterBySubject[subj.id] ?? '';
    const validation = validateHierarchyName(
      raw,
      subj.chapters.map((c) => c.name),
      'Chapter'
    );
    if (!validation.success || !validation.data) {
      setChapterErrorBySubject((prev) => ({
        ...prev,
        [subj.id]: validation.errors.name ?? 'Enter a chapter name.',
      }));
      return;
    }
    setChapterErrorBySubject((prev) => ({ ...prev, [subj.id]: '' }));
    onAddChapter(subj.id, validation.data);
    setNewChapterBySubject((prev) => ({ ...prev, [subj.id]: '' }));
  };

  const handleAddInlineTopic = (subj: SubjectItem, chapterId: string, existingTopics: string[]) => {
    const raw = newTopicByChapter[chapterId] ?? '';
    const validation = validateHierarchyName(raw, existingTopics, 'Topic');
    if (!validation.success || !validation.data) {
      setTopicErrorByChapter((prev) => ({
        ...prev,
        [chapterId]: validation.errors.name ?? 'Enter a topic name.',
      }));
      return;
    }
    setTopicErrorByChapter((prev) => ({ ...prev, [chapterId]: '' }));
    onAddTopic(subj.id, chapterId, validation.data);
    setNewTopicByChapter((prev) => ({ ...prev, [chapterId]: '' }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white text-balance">
            Subjects &amp; Curriculum
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Create unlimited custom subjects for any school, college, competitive exam, or self-learning track—with optional chapters, topics, colors, and safe archiving.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal()}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors whitespace-nowrap shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Create Custom Subject</span>
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-emerald-500/12 border border-emerald-500/30 text-emerald-200 text-xs sm:text-sm"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="text-emerald-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Optional Learning Profile Card */}
      <section
        aria-labelledby="learning-profile-heading"
        className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-violet-600/15 border border-violet-500/30 text-violet-300 shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="learning-profile-heading" className="text-sm sm:text-base font-semibold text-white">
                  Learning Profile
                </h2>
                <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-slate-800 text-slate-300 border border-slate-700">
                  Optional
                </span>
              </div>
              {hasLearningProfileValues ? (
                <p className="mt-1 text-xs sm:text-sm text-cyan-200">
                  {[
                    learningProfile.educationLevel,
                    learningProfile.classOrYear,
                    learningProfile.examPreparation && learningProfile.examPreparation !== 'None / General'
                      ? learningProfile.examPreparation
                      : null,
                    learningProfile.learningCategory,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-400">
                  {learningProfile.skipped
                    ? 'Skipped — all subjects, analytics, and recommendations remain unrestricted.'
                    : 'Optionally tag your education level, class/year, or exam focus (you can skip this anytime without limiting subjects).'}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!hasLearningProfileValues && !learningProfile.skipped && !profileOpen && (
              <button
                type="button"
                onClick={() => {
                  onUpdateLearningProfile({ skipped: true });
                  setNotice('Learning Profile skipped. You can configure it anytime.');
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Skip
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setProfileDraft(learningProfile);
                setProfileOpen((prev) => !prev);
              }}
              aria-expanded={profileOpen}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-violet-500/40 bg-violet-600/15 text-violet-200 hover:bg-violet-600/25 transition-colors whitespace-nowrap"
            >
              {profileOpen ? 'Close' : hasLearningProfileValues ? 'Edit Profile' : 'Set Learning Profile'}
            </button>
          </div>
        </div>

        {profileOpen && (
          <div className="pt-4 border-t border-slate-800/80 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label
                  htmlFor="profile-education-level"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Education Level
                </label>
                <select
                  id="profile-education-level"
                  value={profileDraft.educationLevel ?? ''}
                  onChange={(e) =>
                    setProfileDraft((prev) => ({ ...prev, educationLevel: e.target.value || undefined }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
                >
                  <option value="">Not specified</option>
                  {LEARNING_PROFILE_OPTIONS.educationLevels.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="profile-class-year"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Class or Academic Year
                </label>
                <select
                  id="profile-class-year"
                  value={profileDraft.classOrYear ?? ''}
                  onChange={(e) =>
                    setProfileDraft((prev) => ({ ...prev, classOrYear: e.target.value || undefined }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
                >
                  <option value="">Not specified</option>
                  {LEARNING_PROFILE_OPTIONS.classesOrYears.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="profile-exam-prep"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Examination Preparation
                </label>
                <select
                  id="profile-exam-prep"
                  value={profileDraft.examPreparation ?? ''}
                  onChange={(e) =>
                    setProfileDraft((prev) => ({ ...prev, examPreparation: e.target.value || undefined }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
                >
                  <option value="">Not specified</option>
                  {LEARNING_PROFILE_OPTIONS.examPreparations.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="profile-learning-category"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Learning Category
                </label>
                <select
                  id="profile-learning-category"
                  value={profileDraft.learningCategory ?? ''}
                  onChange={(e) =>
                    setProfileDraft((prev) => ({ ...prev, learningCategory: e.target.value || undefined }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
                >
                  <option value="">Not specified</option>
                  {LEARNING_PROFILE_OPTIONS.learningCategories.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-400">
                Your Learning Profile never restricts which subjects you can add or study.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateLearningProfile({ skipped: true });
                    setProfileDraft({ skipped: true });
                    setProfileOpen(false);
                    setNotice('Learning Profile skipped.');
                  }}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors"
                >
                  Clear &amp; Skip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateLearningProfile({ ...profileDraft, skipped: false });
                    setProfileOpen(false);
                    setNotice('Learning Profile saved.');
                  }}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors"
                >
                  Save Profile
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Subject Management Views"
        className="flex flex-wrap items-center gap-2 border-b border-slate-800/80 pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'active'}
          onClick={() => setTab('active')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
            tab === 'active'
              ? 'bg-violet-600/20 border border-violet-500/45 text-white'
              : 'bg-[#0E1525] border border-slate-800 text-slate-300 hover:text-white'
          }`}
        >
          <BookMarked className="w-4 h-4 text-cyan-300" />
          <span>My Subjects</span>
          <span className="font-mono-tabular text-xs text-slate-400">({activeSubjects.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'library'}
          onClick={() => setTab('library')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
            tab === 'library'
              ? 'bg-violet-600/20 border border-violet-500/45 text-white'
              : 'bg-[#0E1525] border border-slate-800 text-slate-300 hover:text-white'
          }`}
        >
          <Library className="w-4 h-4 text-violet-300" />
          <span>Prebuilt Library</span>
          <span className="font-mono-tabular text-xs text-slate-400">
            ({PREBUILT_SUBJECT_LIBRARY.length})
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'archived'}
          onClick={() => setTab('archived')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
            tab === 'archived'
              ? 'bg-violet-600/20 border border-violet-500/45 text-white'
              : 'bg-[#0E1525] border border-slate-800 text-slate-300 hover:text-white'
          }`}
        >
          <Archive className="w-4 h-4 text-amber-300" />
          <span>Archived</span>
          <span className="font-mono-tabular text-xs text-slate-400">
            ({archivedSubjects.length})
          </span>
        </button>
      </div>

      {/* TAB 1: MY ACTIVE SUBJECTS */}
      {tab === 'active' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="Search my subjects or chapters"
                placeholder="Search your subjects, chapters, or topics..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-[#0E1525] border border-slate-800 focus:border-violet-500 text-sm text-white"
              />
            </div>

            <select
              aria-label="Filter active subjects by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="sm:w-64 px-3.5 py-2.5 rounded-lg bg-[#0E1525] border border-slate-800 focus:border-violet-500 text-sm text-white"
            >
              <option value="All">All Categories</option>
              {SUBJECT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {filteredActive.length === 0 ? (
            <div className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-10 text-center space-y-4">
              <BookMarked className="w-8 h-8 text-slate-500 mx-auto" />
              <h2 className="text-lg font-semibold text-white">
                {activeSubjects.length === 0
                  ? 'No active subjects yet'
                  : 'No subjects match your filter'}
              </h2>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                {activeSubjects.length === 0
                  ? 'Add starter subjects from the Prebuilt Library or create any custom subject tailored to your curriculum.'
                  : 'Try clearing your search query or switching categories.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => openCreateModal()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Create Custom Subject</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('library')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800"
                >
                  <Library className="w-4 h-4" />
                  <span>Browse Prebuilt Library</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredActive.map((subj) => {
                const stats = getStatsForSubject(subj);
                const chaptersExpanded = expandedChaptersFor === subj.id;
                const totalTopicsCount = subj.chapters.reduce(
                  (sum, c) => sum + c.topics.length,
                  0
                );

                return (
                  <article
                    key={subj.id}
                    className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <SubjectBadge icon={subj.icon} color={subj.color} size="md" />
                          <div className="min-w-0">
                            <h2 className="text-base font-semibold text-white truncate">
                              {subj.name}
                            </h2>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                              <span
                                className="px-2 py-0.5 rounded bg-slate-800/90 border border-slate-700/70 text-slate-200"
                                style={{ borderColor: `${subj.color}40` }}
                              >
                                {subj.category}
                              </span>
                              <span className="font-mono-tabular">
                                {stats.count} {stats.count === 1 ? 'session' : 'sessions'}
                              </span>
                              {stats.minutes > 0 && (
                                <span className="font-mono-tabular text-cyan-300">
                                  · {formatMinutesAsHoursMinutes(stats.minutes)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(subj)}
                            aria-label={`Edit or rename ${subj.name}`}
                            title="Rename, change color, icon, or category"
                            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onArchiveSubject(subj.id);
                              setNotice(
                                `Archived "${subj.name}". All ${stats.count} historical ${
                                  stats.count === 1 ? 'session remains' : 'sessions remain'
                                } preserved in Study History and Analytics.`
                              );
                            }}
                            aria-label={`Archive ${subj.name}`}
                            title="Archive subject (keeps all study history)"
                            className="p-2 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-slate-800 transition-colors"
                          >
                            <Archive className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Chapters & Topics Summary + Inline Toggle */}
                      <div className="pt-2 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedChaptersFor(chaptersExpanded ? null : subj.id)
                          }
                          aria-expanded={chaptersExpanded}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                        >
                          <FolderTree className="w-3.5 h-3.5 text-violet-400" />
                          <span>
                            {subj.chapters.length === 0
                              ? 'Add optional chapters & topics'
                              : `${subj.chapters.length} ${
                                  subj.chapters.length === 1 ? 'chapter' : 'chapters'
                                }${
                                  totalTopicsCount > 0 ? ` · ${totalTopicsCount} topics` : ''
                                }`}
                          </span>
                          {chaptersExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onViewSubjectHistory(subj.name)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
                          >
                            <History className="w-3.5 h-3.5" />
                            <span>History</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onLogSubject(subj.name)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md bg-violet-600/20 border border-violet-500/40 text-violet-200 hover:bg-violet-600/35 transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Log</span>
                          </button>
                        </div>
                      </div>

                      {/* Expandable Chapters & Topics Manager */}
                      {chaptersExpanded && (
                        <div className="rounded-lg bg-[#070B14] border border-slate-800/80 p-3.5 space-y-3">
                          <div className="flex gap-2">
                            <input
                              type="text"
                              aria-label={`Add chapter to ${subj.name}`}
                              placeholder="Add chapter (e.g. Thermodynamics)"
                              value={newChapterBySubject[subj.id] ?? ''}
                              onChange={(e) => {
                                setNewChapterBySubject((prev) => ({
                                  ...prev,
                                  [subj.id]: e.target.value,
                                }));
                                setChapterErrorBySubject((prev) => ({ ...prev, [subj.id]: '' }));
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddInlineChapter(subj);
                                }
                              }}
                              className="flex-1 min-w-0 px-3 py-1.5 rounded-md bg-[#0E1525] border border-slate-700/80 focus:border-violet-500 text-xs text-white"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddInlineChapter(subj)}
                              className="px-3 py-1.5 text-xs font-medium rounded-md bg-violet-600 hover:bg-violet-500 text-white whitespace-nowrap"
                            >
                              Add Chapter
                            </button>
                          </div>

                          {chapterErrorBySubject[subj.id] && (
                            <p role="alert" className="text-xs text-red-400">
                              {chapterErrorBySubject[subj.id]}
                            </p>
                          )}

                          {subj.chapters.length === 0 ? (
                            <p className="text-xs text-slate-500">
                              No chapters added yet. Chapters are completely optional—you can log sessions for {subj.name} with or without chapters.
                            </p>
                          ) : (
                            <div className="space-y-2.5">
                              {subj.chapters.map((chapter) => (
                                <div
                                  key={chapter.id}
                                  className="rounded-md bg-[#0E1525] border border-slate-800/80 p-2.5 space-y-2"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-white truncate">
                                      {chapter.name}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onRemoveChapter(subj.id, chapter.id)}
                                      aria-label={`Remove chapter ${chapter.name}`}
                                      className="p-1 rounded text-slate-500 hover:text-red-400"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>

                                  {chapter.topics.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5">
                                      {chapter.topics.map((topic) => (
                                        <span
                                          key={topic.id}
                                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 text-[11px] text-slate-200 border border-slate-700"
                                        >
                                          <span>{topic.name}</span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onRemoveTopic(subj.id, chapter.id, topic.id)
                                            }
                                            aria-label={`Remove topic ${topic.name}`}
                                            className="text-slate-400 hover:text-red-400"
                                          >
                                            <X className="w-3 h-3" />
                                          </button>
                                        </span>
                                      ))}
                                    </div>
                                  )}

                                  <div className="flex gap-1.5">
                                    <input
                                      type="text"
                                      aria-label={`Add topic to ${chapter.name}`}
                                      placeholder="Add optional topic..."
                                      value={newTopicByChapter[chapter.id] ?? ''}
                                      onChange={(e) => {
                                        setNewTopicByChapter((prev) => ({
                                          ...prev,
                                          [chapter.id]: e.target.value,
                                        }));
                                        setTopicErrorByChapter((prev) => ({
                                          ...prev,
                                          [chapter.id]: '',
                                        }));
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          handleAddInlineTopic(
                                            subj,
                                            chapter.id,
                                            chapter.topics.map((t) => t.name)
                                          );
                                        }
                                      }}
                                      className="flex-1 min-w-0 px-2.5 py-1 rounded bg-[#070B14] border border-slate-800 focus:border-cyan-500 text-xs text-white"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleAddInlineTopic(
                                          subj,
                                          chapter.id,
                                          chapter.topics.map((t) => t.name)
                                        )
                                      }
                                      className="px-2.5 py-1 text-[11px] font-medium rounded border border-slate-700 text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                                    >
                                      + Topic
                                    </button>
                                  </div>

                                  {topicErrorByChapter[chapter.id] && (
                                    <p role="alert" className="text-[11px] text-red-400">
                                      {topicErrorByChapter[chapter.id]}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SEARCHABLE PREBUILT SUBJECT LIBRARY */}
      {tab === 'library' && (
        <div className="space-y-4">
          <div className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  aria-label="Search prebuilt subject library"
                  placeholder="Search subjects (e.g. Biology, Accountancy, UPSC, Calculus, Hindi)..."
                  value={libraryQuery}
                  onChange={(e) => setLibraryQuery(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
                />
              </div>

              <select
                aria-label="Filter subject library by category"
                value={libraryCategory}
                onChange={(e) => setLibraryCategory(e.target.value)}
                className="sm:w-64 px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
              >
                <option value="All">All 7 Categories</option>
                {SUBJECT_CATEGORIES.filter((c) => c !== 'Custom').map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <p className="text-xs text-slate-400">
              These starter subjects are suggestions only—add any of them in one click, or{' '}
              <button
                type="button"
                onClick={() => openCreateModal(libraryQuery.trim())}
                className="text-cyan-300 hover:text-white underline underline-offset-2 font-medium"
              >
                create your own custom subject
              </button>{' '}
              for any course or exam.
            </p>
          </div>

          {libraryResults.length === 0 ? (
            <div className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-8 text-center space-y-3">
              <p className="text-sm text-slate-300">
                No prebuilt library match for &ldquo;{libraryQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => openCreateModal(libraryQuery.trim())}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Create &ldquo;{libraryQuery.trim() || 'Custom Subject'}&rdquo;</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {libraryResults.map((tpl) => {
                const existing = existingSubjectMap.get(tpl.name.toLowerCase());
                const isActive = existing?.status === 'active';
                const isArchived = existing?.status === 'archived';

                return (
                  <article
                    key={tpl.name}
                    className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-4 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <SubjectBadge icon={tpl.icon} color={tpl.color} size="sm" />
                          <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-white truncate">
                              {tpl.name}
                            </h3>
                            <p className="text-[11px] text-slate-400 truncate">{tpl.category}</p>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{tpl.description}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/70">
                      <span className="text-[11px] text-slate-500">
                        {tpl.suggestedChapters?.length
                          ? `${tpl.suggestedChapters.length} starter chapters`
                          : 'Flexible structure'}
                      </span>

                      {isActive ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                          <Check className="w-3.5 h-3.5" />
                          <span>Added</span>
                        </span>
                      ) : isArchived ? (
                        <button
                          type="button"
                          onClick={() => handleAddFromLibrary(tpl)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-amber-500/40 text-amber-200 hover:bg-amber-500/15 transition-colors"
                        >
                          <ArchiveRestore className="w-3.5 h-3.5" />
                          <span>Restore</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAddFromLibrary(tpl)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md bg-violet-600/20 border border-violet-500/40 text-violet-200 hover:bg-violet-600/35 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Subject</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ARCHIVED SUBJECTS */}
      {tab === 'archived' && (
        <div className="space-y-4">
          <div className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-4 text-xs sm:text-sm text-slate-300">
            Archiving hides subjects from active Study Logger selection and active Revision Radar prompts while preserving every past study session, chart total, and XP point. Restore any subject at any time.
          </div>

          {filteredArchived.length === 0 ? (
            <div className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-10 text-center space-y-2">
              <Archive className="w-8 h-8 text-slate-500 mx-auto" />
              <h2 className="text-base font-semibold text-white">No archived subjects</h2>
              <p className="text-xs text-slate-400">
                When you archive a completed course or exam subject, it will appear safely here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70 rounded-xl bg-[#0E1525] border border-slate-800/80 overflow-hidden">
              {filteredArchived.map((subj) => {
                const stats = getStatsForSubject(subj);
                return (
                  <div
                    key={subj.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SubjectBadge icon={subj.icon} color={subj.color} size="md" />
                      <div className="min-w-0">
                        <p className="text-sm sm:text-base font-semibold text-white truncate">
                          {subj.name}
                        </p>
                        <p className="text-xs text-slate-400 font-mono-tabular">
                          {subj.category} · {stats.count}{' '}
                          {stats.count === 1 ? 'session' : 'sessions'} ·{' '}
                          {formatMinutesAsHoursMinutes(stats.minutes)} preserved
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onViewSubjectHistory(subj.name)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>History</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onRestoreSubject(subj.id);
                          setNotice(`Restored "${subj.name}" back to active subjects.`);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/25 transition-colors"
                      >
                        <ArchiveRestore className="w-3.5 h-3.5" />
                        <span>Restore</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingSubject(subj)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-red-500/35 text-red-300 hover:bg-red-500/15 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Permanently</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Subject Modal */}
      <Modal
        open={subjectModalOpen}
        onClose={() => {
          setSubjectModalOpen(false);
          setEditingSubject(null);
        }}
        title={editingSubject ? `Edit Subject: ${editingSubject.name}` : 'Create Custom Subject'}
        description={
          editingSubject
            ? 'Renaming updates this subject across all past study sessions while keeping its ID and history intact.'
            : 'Add any school, college, exam, or self-study subject with custom color, icon, and optional chapters.'
        }
      >
        <form onSubmit={handleSubmitSubjectModal} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="subject-modal-name"
              className="block text-sm font-medium text-slate-200 mb-1.5"
            >
              Subject Name <span className="text-red-400">*</span>
            </label>
            <input
              id="subject-modal-name"
              type="text"
              maxLength={60}
              placeholder="e.g. Organic Chemistry, Constitutional Law, Macroeconomics"
              value={formName}
              onChange={(e) => {
                setFormName(e.target.value);
                setFormError(null);
              }}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
            />
          </div>

          <div>
            <label
              htmlFor="subject-modal-category"
              className="block text-sm font-medium text-slate-200 mb-1.5"
            >
              Subject Category
            </label>
            <select
              id="subject-modal-category"
              value={formCategory}
              onChange={(e) => setFormCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
            >
              {SUBJECT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Color Swatches */}
          <div>
            <span className="block text-sm font-medium text-slate-200 mb-2">Subject Color</span>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_COLOR_PALETTE.map((swatch) => {
                const selected = formColor.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    aria-label={`Color ${swatch.label}`}
                    aria-pressed={selected}
                    onClick={() => setFormColor(swatch.hex)}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-transform ${
                      selected ? 'scale-110 border-white' : 'border-slate-700 hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {selected && <Check className="w-4 h-4 text-slate-950 stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Icon Picker */}
          <div>
            <span className="block text-sm font-medium text-slate-200 mb-2">Subject Icon</span>
            <div className="grid grid-cols-6 gap-2">
              {SUBJECT_ICON_OPTIONS.map((opt) => {
                const selected = formIcon === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-label={opt.label}
                    aria-pressed={selected}
                    title={opt.label}
                    onClick={() => setFormIcon(opt.id)}
                    className={`h-10 rounded-lg border flex items-center justify-center transition-colors ${
                      selected
                        ? 'bg-violet-600/25 border-violet-400 text-white'
                        : 'bg-[#070B14] border-slate-800 text-slate-400 hover:text-white hover:border-slate-600'
                    }`}
                  >
                    <SubjectIcon
                      icon={opt.id}
                      className="w-4 h-4"
                      color={selected ? formColor : undefined}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Starter Chapters when creating */}
          {!editingSubject && (
            <div className="space-y-2 pt-1">
              <label
                htmlFor="subject-modal-chapter"
                className="block text-sm font-medium text-slate-200"
              >
                Optional Chapters{' '}
                <span className="text-slate-500 font-normal">(can be added later too)</span>
              </label>
              <div className="flex gap-2">
                <input
                  id="subject-modal-chapter"
                  type="text"
                  placeholder="e.g. Unit 1: Foundations"
                  value={formChapterDraft}
                  onChange={(e) => {
                    setFormChapterDraft(e.target.value);
                    setFormError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddDraftChapter();
                    }
                  }}
                  className="flex-1 px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-violet-500 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={handleAddDraftChapter}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                >
                  + Chapter
                </button>
              </div>
              {formInitialChapters.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {formInitialChapters.map((ch) => (
                    <span
                      key={ch}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 text-xs text-slate-200 border border-slate-700"
                    >
                      <span>{ch}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setFormInitialChapters((prev) => prev.filter((item) => item !== ch))
                        }
                        aria-label={`Remove draft chapter ${ch}`}
                        className="text-slate-400 hover:text-red-400"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {formError && (
            <p role="alert" className="text-xs text-red-400">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                setSubjectModalOpen(false);
                setEditingSubject(null);
              }}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white"
            >
              <Sparkles className="w-4 h-4" />
              <span>{editingSubject ? 'Save Changes' : 'Create Subject'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Permanent Deletion Confirmation Dialog */}
      <ConfirmDialog
        open={deletingSubject !== null}
        onCancel={() => setDeletingSubject(null)}
        onConfirm={() => {
          if (deletingSubject) {
            const deletedName = deletingSubject.name;
            onDeleteSubjectPermanently(deletingSubject.id);
            setDeletingSubject(null);
            setNotice(`Permanently deleted "${deletedName}" and its associated session history.`);
          }
        }}
        tone="danger"
        title={
          deletingSubject
            ? `Permanently Delete "${deletingSubject.name}"?`
            : 'Permanently Delete Subject?'
        }
        message={
          deletingSubject
            ? (() => {
                const stats = getStatsForSubject(deletingSubject);
                return `Warning: Permanently deleting "${deletingSubject.name}" will also remove its ${stats.count} historical study ${
                  stats.count === 1 ? 'session' : 'sessions'
                } (${formatMinutesAsHoursMinutes(stats.minutes)}) from Study History, Learning Analytics, and XP totals. To keep all history intact, click Cancel and leave it Archived or Restore it.`;
              })()
            : ''
        }
        confirmLabel="Delete Permanently"
      />
    </div>
  );
}
