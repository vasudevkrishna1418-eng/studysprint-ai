import type {
  AppStorageState,
  BadgeId,
  ChapterItem,
  ConfidenceRating,
  GamificationState,
  LearningProfile,
  SessionSource,
  StudyGoal,
  StudySession,
  SubjectIconId,
  SubjectItem,
  TopicItem,
  UserPreferences,
  XpEventType,
  XpTransaction,
} from '../types/study';
import { createDemoState, createEmptyUserState, DEFAULT_WEEKLY_TARGET_MINUTES } from './demoData';
import { isValidCalendarDate } from './dateUtils';
import { reconcileGamificationState, seedGamificationForSessions } from './gamification';
import { createStableId, createSubjectItem, SUBJECT_ICON_OPTIONS } from './subjectLibrary';

export const STORAGE_KEY = 'studysprint_ai_storage_v1';
export const CURRENT_STORAGE_VERSION = 2;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface LoadStorageResult {
  state: AppStorageState;
  recoveredFromCorruption: boolean;
  storageAvailable: boolean;
}

const VALID_SOURCES: readonly SessionSource[] = ['manual', 'timer', 'recommendation'];
const VALID_ICONS: readonly SubjectIconId[] = SUBJECT_ICON_OPTIONS.map((o) => o.id);
const VALID_XP_TYPES: readonly XpEventType[] = [
  'session_complete',
  'first_session_bonus',
  'weekly_goal_reached',
  'three_days_week',
  'recommendation_complete',
  'seven_day_streak',
];
const VALID_BADGE_IDS: readonly BadgeId[] = [
  'first_step',
  'study_explorer',
  'consistency_starter',
  'weekly_champion',
  'revision_master',
  'seven_day_streak',
  'focus_master',
];

function getSafeBrowserStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    const probeKey = '__studysprint_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return window.localStorage;
  } catch {
    return null;
  }
}

function sanitizeSession(raw: unknown): StudySession | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;

  const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : null;
  const date = typeof item.date === 'string' && isValidCalendarDate(item.date) ? item.date.trim() : null;
  const subject =
    typeof item.subject === 'string' && item.subject.trim() ? item.subject.trim() : null;
  const minutes =
    typeof item.minutes === 'number' && Number.isFinite(item.minutes) && item.minutes > 0
      ? Math.round(item.minutes)
      : null;
  const confidenceNum =
    typeof item.confidence === 'number' &&
    Number.isInteger(item.confidence) &&
    item.confidence >= 1 &&
    item.confidence <= 5
      ? (item.confidence as ConfidenceRating)
      : null;

  if (!id || !date || !subject || minutes === null || confidenceNum === null) {
    return null;
  }

  const source =
    typeof item.source === 'string' && (VALID_SOURCES as readonly string[]).includes(item.source)
      ? (item.source as SessionSource)
      : 'manual';

  const nowIso = new Date().toISOString();
  return {
    id,
    date,
    subject,
    subjectId:
      typeof item.subjectId === 'string' && item.subjectId.trim() ? item.subjectId.trim() : undefined,
    chapterId:
      typeof item.chapterId === 'string' && item.chapterId.trim() ? item.chapterId.trim() : undefined,
    chapterName:
      typeof item.chapterName === 'string' && item.chapterName.trim()
        ? item.chapterName.trim()
        : undefined,
    topicId:
      typeof item.topicId === 'string' && item.topicId.trim() ? item.topicId.trim() : undefined,
    topicName:
      typeof item.topicName === 'string' && item.topicName.trim()
        ? item.topicName.trim()
        : undefined,
    minutes,
    confidence: confidenceNum,
    source,
    notes: typeof item.notes === 'string' && item.notes.trim() ? item.notes.trim() : undefined,
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : nowIso,
    updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : nowIso,
  };
}

function sanitizeTopic(raw: unknown): TopicItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim() : null;
  if (!name) return null;
  const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : createStableId('top');
  return { id, name };
}

function sanitizeChapter(raw: unknown): ChapterItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim() : null;
  if (!name) return null;
  const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : createStableId('chap');
  const rawTopics = Array.isArray(item.topics) ? item.topics : [];
  const topics: TopicItem[] = [];
  const seen = new Set<string>();
  for (const t of rawTopics) {
    const clean = sanitizeTopic(t);
    if (clean && !seen.has(clean.name.toLowerCase())) {
      seen.add(clean.name.toLowerCase());
      topics.push(clean);
    }
  }
  return { id, name, topics };
}

function sanitizeSubject(raw: unknown): SubjectItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim() : null;
  if (!name) return null;

  const icon =
    typeof item.icon === 'string' && (VALID_ICONS as readonly string[]).includes(item.icon)
      ? (item.icon as SubjectIconId)
      : undefined;

  const rawChapters = Array.isArray(item.chapters) ? item.chapters : [];
  const chapters: ChapterItem[] = [];
  const seenChapters = new Set<string>();
  for (const ch of rawChapters) {
    const clean = sanitizeChapter(ch);
    if (clean && !seenChapters.has(clean.name.toLowerCase())) {
      seenChapters.add(clean.name.toLowerCase());
      chapters.push(clean);
    }
  }

  return createSubjectItem({
    id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : undefined,
    name,
    category: typeof item.category === 'string' && item.category.trim() ? item.category.trim() : undefined,
    color: typeof item.color === 'string' && item.color.trim() ? item.color.trim() : undefined,
    icon,
    chapters,
    status: item.status === 'archived' ? 'archived' : 'active',
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : undefined,
    updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : undefined,
  });
}

function sanitizeLearningProfile(raw: unknown): LearningProfile {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const cleanStr = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
  return {
    educationLevel: cleanStr(obj.educationLevel),
    classOrYear: cleanStr(obj.classOrYear),
    examPreparation: cleanStr(obj.examPreparation),
    learningCategory: cleanStr(obj.learningCategory),
    skipped: typeof obj.skipped === 'boolean' ? obj.skipped : undefined,
    updatedAt: cleanStr(obj.updatedAt),
  };
}

function sanitizeGoal(raw: unknown): StudyGoal {
  const nowIso = new Date().toISOString();
  if (!raw || typeof raw !== 'object') {
    return { weeklyTargetMinutes: DEFAULT_WEEKLY_TARGET_MINUTES, updatedAt: nowIso };
  }
  const obj = raw as Record<string, unknown>;
  const target =
    typeof obj.weeklyTargetMinutes === 'number' &&
    Number.isFinite(obj.weeklyTargetMinutes) &&
    obj.weeklyTargetMinutes >= 30 &&
    obj.weeklyTargetMinutes <= 112 * 60
      ? Math.round(obj.weeklyTargetMinutes)
      : DEFAULT_WEEKLY_TARGET_MINUTES;

  return {
    weeklyTargetMinutes: target,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : nowIso,
  };
}

function sanitizeXpTransaction(raw: unknown): XpTransaction | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : null;
  const type =
    typeof item.type === 'string' && (VALID_XP_TYPES as readonly string[]).includes(item.type)
      ? (item.type as XpEventType)
      : null;
  const amount =
    typeof item.amount === 'number' && Number.isFinite(item.amount) && item.amount >= 0
      ? Math.round(item.amount)
      : null;
  const sourceKey =
    typeof item.sourceKey === 'string' && item.sourceKey.trim() ? item.sourceKey.trim() : null;

  if (!id || !type || amount === null || !sourceKey) {
    return null;
  }

  return {
    id,
    type,
    amount,
    description: typeof item.description === 'string' ? item.description : type,
    date: typeof item.date === 'string' ? item.date : '',
    timestamp: typeof item.timestamp === 'string' ? item.timestamp : new Date().toISOString(),
    sourceKey,
    active: item.active !== false,
  };
}

function sanitizeGamification(
  raw: unknown,
  sessions: StudySession[],
  goal: StudyGoal,
  referenceDate?: string
): GamificationState {
  if (!raw || typeof raw !== 'object') {
    return seedGamificationForSessions(sessions, goal, referenceDate);
  }
  const obj = raw as Record<string, unknown>;
  const xpTransactions: XpTransaction[] = Array.isArray(obj.xpTransactions)
    ? obj.xpTransactions.map(sanitizeXpTransaction).filter((tx): tx is XpTransaction => tx !== null)
    : [];

  const revokedFingerprints = Array.isArray(obj.revokedFingerprints)
    ? Array.from(
        new Set(
          obj.revokedFingerprints.filter((f): f is string => typeof f === 'string' && f.length > 0)
        )
      )
    : [];

  const completedRecommendationKeys = Array.isArray(obj.completedRecommendationKeys)
    ? Array.from(
        new Set(
          obj.completedRecommendationKeys.filter(
            (k): k is string => typeof k === 'string' && k.length > 0
          )
        )
      )
    : [];

  const badgeUnlockDates: Partial<Record<BadgeId, string>> = {};
  if (obj.badgeUnlockDates && typeof obj.badgeUnlockDates === 'object') {
    const map = obj.badgeUnlockDates as Record<string, unknown>;
    for (const id of VALID_BADGE_IDS) {
      if (typeof map[id] === 'string' && map[id]) {
        badgeUnlockDates[id] = map[id] as string;
      }
    }
  }

  return reconcileGamificationState(
    {
      xpTransactions,
      revokedFingerprints,
      badgeUnlockDates,
      completedRecommendationKeys,
    },
    sessions,
    goal,
    referenceDate
  );
}

function sanitizePreferences(raw: unknown): UserPreferences {
  if (!raw || typeof raw !== 'object') {
    return { railCollapsed: false };
  }
  const obj = raw as Record<string, unknown>;
  return {
    railCollapsed: Boolean(obj.railCollapsed),
  };
}

export function parseStoredState(
  rawJson: string | null,
  referenceDate?: string
): { state: AppStorageState; recoveredFromCorruption: boolean } {
  if (!rawJson) {
    return { state: createDemoState(referenceDate), recoveredFromCorruption: false };
  }

  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { state: createEmptyUserState(), recoveredFromCorruption: true };
    }

    const record = parsed as Record<string, unknown>;
    if (!Array.isArray(record.sessions)) {
      return { state: createEmptyUserState(), recoveredFromCorruption: true };
    }

    const validSessions: StudySession[] = [];
    let droppedCount = 0;
    for (const item of record.sessions) {
      const sanitized = sanitizeSession(item);
      if (sanitized) {
        validSessions.push(sanitized);
      } else {
        droppedCount += 1;
      }
    }

    const legacyTrackedSubjects = Array.isArray(record.trackedSubjects)
      ? Array.from(
          new Set(
            record.trackedSubjects
              .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
              .map((s) => s.trim())
          )
        )
      : [];

    // Reconcile or migrate universal SubjectItem list
    const subjects: SubjectItem[] = [];
    const seenSubjectNames = new Set<string>();

    if (Array.isArray(record.subjects)) {
      for (const rawSubj of record.subjects) {
        const sanitized = sanitizeSubject(rawSubj);
        if (sanitized && !seenSubjectNames.has(sanitized.name.toLowerCase())) {
          seenSubjectNames.add(sanitized.name.toLowerCase());
          subjects.push(sanitized);
        }
      }
    } else {
      // Migration from v1: preserve all trackedSubjects as active SubjectItems
      for (const subjName of legacyTrackedSubjects) {
        const key = subjName.toLowerCase();
        if (!seenSubjectNames.has(key)) {
          seenSubjectNames.add(key);
          subjects.push(createSubjectItem({ name: subjName, status: 'active' }));
        }
      }
    }

    // Ensure every session subject has a SubjectItem entry if missing (respecting archived items if present)
    for (const sess of validSessions) {
      const key = sess.subject.trim().toLowerCase();
      if (!seenSubjectNames.has(key)) {
        seenSubjectNames.add(key);
        subjects.push(
          createSubjectItem({
            id: sess.subjectId,
            name: sess.subject,
            status: 'active',
          })
        );
      }
    }

    // Link subjectId onto sessions where missing
    const subjectByName = new Map<string, SubjectItem>();
    for (const subj of subjects) {
      subjectByName.set(subj.name.trim().toLowerCase(), subj);
    }

    const linkedSessions = validSessions.map((sess) => {
      if (sess.subjectId) return sess;
      const match = subjectByName.get(sess.subject.trim().toLowerCase());
      return match ? { ...sess, subjectId: match.id } : sess;
    });

    const activeTrackedSubjects = subjects
      .filter((s) => s.status === 'active')
      .map((s) => s.name);

    const dataOrigin = record.dataOrigin === 'demo' ? 'demo' : 'user';
    const goal = sanitizeGoal(record.goal);
    const learningProfile = sanitizeLearningProfile(record.learningProfile);
    const gamification = sanitizeGamification(
      record.gamification,
      linkedSessions,
      goal,
      referenceDate
    );
    const preferences = sanitizePreferences(record.preferences);

    return {
      state: {
        version: CURRENT_STORAGE_VERSION,
        dataOrigin,
        sessions: linkedSessions,
        goal,
        trackedSubjects: activeTrackedSubjects,
        subjects,
        learningProfile,
        gamification,
        preferences,
      },
      recoveredFromCorruption: droppedCount > 0,
    };
  } catch {
    return { state: createEmptyUserState(), recoveredFromCorruption: true };
  }
}

export function loadAppState(
  storage: StorageLike | null = getSafeBrowserStorage(),
  referenceDate?: string
): LoadStorageResult {
  if (!storage) {
    return {
      state: createDemoState(referenceDate),
      recoveredFromCorruption: false,
      storageAvailable: false,
    };
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) {
      const initialDemo = createDemoState(referenceDate);
      saveAppState(initialDemo, storage);
      return {
        state: initialDemo,
        recoveredFromCorruption: false,
        storageAvailable: true,
      };
    }

    const { state, recoveredFromCorruption } = parseStoredState(raw, referenceDate);
    if (recoveredFromCorruption) {
      saveAppState(state, storage);
    }

    return {
      state,
      recoveredFromCorruption,
      storageAvailable: true,
    };
  } catch {
    return {
      state: createDemoState(referenceDate),
      recoveredFromCorruption: true,
      storageAvailable: false,
    };
  }
}

export function saveAppState(
  state: AppStorageState,
  storage: StorageLike | null = getSafeBrowserStorage()
): boolean {
  if (!storage) return false;
  try {
    const serialized = JSON.stringify({
      ...state,
      version: CURRENT_STORAGE_VERSION,
    });
    storage.setItem(STORAGE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

export function clearAppStorage(
  storage: StorageLike | null = getSafeBrowserStorage()
): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
