import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  calculateActiveStudyDaysInWeek,
  calculateCategoryDistribution,
  calculateChapterDistribution,
  calculateDailySevenDayTrend,
  calculateRemainingMinutes,
  calculateStudyStreak,
  calculateSubjectDistribution,
  calculateWeeklyGoalProgress,
  calculateWeeklyTotalMinutes,
  computeStudyMilestones,
  computeStudySignals,
  generateCoachInsights,
  generateSmartAlerts,
  getAllKnownSubjects,
  getRollingSevenDaySessions,
  getSessionCountBySubject,
  identifyWeakestSubject,
  renameSubjectInData,
  renameSubjectWithCatalog,
  sortSessionsNewestFirst,
} from '../lib/calculations';
import { getTodayLocalDate } from '../lib/dateUtils';
import { createDemoState, createEmptyUserState } from '../lib/demoData';
import {
  calculateTotalXp,
  computeLevelInfo,
  evaluateAchievementBadges,
  reconcileGamificationState,
} from '../lib/gamification';
import { clearAppStorage, loadAppState, saveAppState } from '../lib/storage';
import {
  createStableId,
  createSubjectItem,
  findSubjectByNameOrId,
  type CreateSubjectInput,
} from '../lib/subjectLibrary';
import type {
  AppStorageState,
  ConfidenceRating,
  GamificationNotification,
  LearningProfile,
  SessionSource,
  StudySession,
  SubjectIconId,
  SubjectItem,
} from '../types/study';

export interface NewSessionPayload {
  date: string;
  subject: string;
  subjectId?: string;
  chapterId?: string;
  chapterName?: string;
  topicId?: string;
  topicName?: string;
  minutes: number;
  confidence: ConfidenceRating;
  notes?: string;
  source?: SessionSource;
}

export function useStudySprint() {
  const [todayDate, setTodayDate] = useState<string>(() => getTodayLocalDate());
  const [initialLoad] = useState(() => loadAppState(undefined, getTodayLocalDate()));
  const [state, setState] = useState<AppStorageState>(initialLoad.state);
  const [recoveredFromCorruption, setRecoveredFromCorruption] = useState<boolean>(
    initialLoad.recoveredFromCorruption
  );
  const [storageAvailable] = useState<boolean>(initialLoad.storageAvailable);
  const [gamificationNotification, setGamificationNotification] =
    useState<GamificationNotification | null>(null);

  // Refresh local date if tab stays open past midnight
  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = getTodayLocalDate();
      setTodayDate((prev) => (prev !== current ? current : prev));
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  // Persist every state change to localStorage
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const emitDiffNotification = useCallback(
    (prevState: AppStorageState, nextState: AppStorageState, refDate: string) => {
      const prevXp = calculateTotalXp(prevState.gamification.xpTransactions);
      const nextXp = calculateTotalXp(nextState.gamification.xpTransactions);
      const xpGained = Math.max(0, nextXp - prevXp);

      const prevLevel = computeLevelInfo(prevXp);
      const nextLevel = computeLevelInfo(nextXp);
      const leveledUpTo = nextLevel.level > prevLevel.level ? nextLevel : undefined;

      const prevBadges = evaluateAchievementBadges(
        prevState.sessions,
        prevState.goal,
        prevState.gamification,
        refDate
      );
      const nextBadges = evaluateAchievementBadges(
        nextState.sessions,
        nextState.goal,
        nextState.gamification,
        refDate
      );

      const prevEarnedSet = new Set(prevBadges.filter((b) => b.earned).map((b) => b.id));
      const unlockedBadges = nextBadges.filter((b) => b.earned && !prevEarnedSet.has(b.id));

      if (xpGained > 0 || leveledUpTo || unlockedBadges.length > 0) {
        const parts: string[] = [];
        if (xpGained > 0) parts.push(`+${xpGained} XP earned`);
        if (leveledUpTo) parts.push(`Reached Level ${leveledUpTo.level}: ${leveledUpTo.title}`);
        if (unlockedBadges.length > 0) {
          parts.push(`Unlocked ${unlockedBadges.map((b) => b.title).join(', ')}`);
        }
        setGamificationNotification({
          id: `notif-${Date.now()}`,
          xpGained,
          leveledUpTo,
          unlockedBadges,
          summary: parts.join(' · '),
        });
      }
    },
    []
  );

  const addSession = useCallback(
    (payload: NewSessionPayload): StudySession => {
      const nowIso = new Date().toISOString();
      const id = createStableId('session');
      const source: SessionSource = payload.source ?? 'manual';
      const cleanSubject = payload.subject.trim();

      const newSessionBase: StudySession = {
        id,
        date: payload.date,
        subject: cleanSubject,
        subjectId: payload.subjectId,
        chapterId: payload.chapterId,
        chapterName: payload.chapterName?.trim() || undefined,
        topicId: payload.topicId,
        topicName: payload.topicName?.trim() || undefined,
        minutes: payload.minutes,
        confidence: payload.confidence,
        source,
        notes: payload.notes?.trim() || undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setState((prev) => {
        let nextCatalog = prev.subjects;
        let matched = findSubjectByNameOrId(prev.subjects, {
          subject: cleanSubject,
          subjectId: payload.subjectId,
        });

        if (!matched) {
          matched = createSubjectItem({
            id: payload.subjectId,
            name: cleanSubject,
            status: 'active',
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          nextCatalog = [...prev.subjects, matched];
        }

        const finalizedSession: StudySession = {
          ...newSessionBase,
          subject: matched.name,
          subjectId: matched.id,
        };

        const nextTracked = nextCatalog
          .filter((s) => s.status === 'active')
          .map((s) => s.name);

        const nextSessions = [finalizedSession, ...prev.sessions];
        const refDate = getTodayLocalDate();
        const nextGamification = reconcileGamificationState(
          prev.gamification,
          nextSessions,
          prev.goal,
          refDate,
          {
            newlyAddedSession: finalizedSession,
            source,
            nowIso,
          }
        );

        const nextState: AppStorageState = {
          ...prev,
          sessions: nextSessions,
          subjects: nextCatalog,
          trackedSubjects: nextTracked,
          gamification: nextGamification,
        };

        emitDiffNotification(prev, nextState, refDate);
        return nextState;
      });

      return newSessionBase;
    },
    [emitDiffNotification]
  );

  const updateSession = useCallback((id: string, payload: NewSessionPayload) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const cleanSubject = payload.subject.trim();
      let nextCatalog = prev.subjects;
      let matched = findSubjectByNameOrId(prev.subjects, {
        subject: cleanSubject,
        subjectId: payload.subjectId,
      });

      if (!matched) {
        matched = createSubjectItem({
          id: payload.subjectId,
          name: cleanSubject,
          status: 'active',
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        nextCatalog = [...prev.subjects, matched];
      }

      const nextTracked = nextCatalog
        .filter((s) => s.status === 'active')
        .map((s) => s.name);

      const nextSessions = prev.sessions.map((s) =>
        s.id === id
          ? {
              ...s,
              date: payload.date,
              subject: matched.name,
              subjectId: matched.id,
              chapterId: payload.chapterId,
              chapterName: payload.chapterName?.trim() || undefined,
              topicId: payload.topicId,
              topicName: payload.topicName?.trim() || undefined,
              minutes: payload.minutes,
              confidence: payload.confidence,
              notes: payload.notes?.trim() || undefined,
              updatedAt: nowIso,
            }
          : s
      );

      // Anti-abuse: editing an existing session NEVER mints new session_complete XP,
      // though milestones (e.g. weekly goal) still stay accurate.
      const nextGamification = reconcileGamificationState(
        prev.gamification,
        nextSessions,
        prev.goal,
        getTodayLocalDate(),
        { nowIso }
      );

      return {
        ...prev,
        sessions: nextSessions,
        subjects: nextCatalog,
        trackedSubjects: nextTracked,
        gamification: nextGamification,
      };
    });
  }, []);

  const deleteSession = useCallback((id: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const deletedSession = prev.sessions.find((s) => s.id === id);
      const nextSessions = prev.sessions.filter((s) => s.id !== id);
      const nextGamification = reconcileGamificationState(
        prev.gamification,
        nextSessions,
        prev.goal,
        getTodayLocalDate(),
        {
          deletedSessionId: id,
          deletedSession,
          nowIso,
        }
      );

      return {
        ...prev,
        sessions: nextSessions,
        gamification: nextGamification,
      };
    });
  }, []);

  const updateWeeklyTargetMinutes = useCallback(
    (weeklyTargetMinutes: number) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const nextGoal = {
          weeklyTargetMinutes,
          updatedAt: nowIso,
        };
        const refDate = getTodayLocalDate();
        const nextGamification = reconcileGamificationState(
          prev.gamification,
          prev.sessions,
          nextGoal,
          refDate,
          { nowIso }
        );
        const nextState: AppStorageState = {
          ...prev,
          goal: nextGoal,
          gamification: nextGamification,
        };
        emitDiffNotification(prev, nextState, refDate);
        return nextState;
      });
    },
    [emitDiffNotification]
  );

  // Universal Subject Management CRUD
  const addSubject = useCallback((input: CreateSubjectInput): SubjectItem | null => {
    const clean = input.name.trim();
    if (!clean) return null;

    let created: SubjectItem | null = null;
    setState((prev) => {
      const existing = prev.subjects.find(
        (s) => s.name.trim().toLowerCase() === clean.toLowerCase()
      );
      if (existing) {
        return prev;
      }
      created = createSubjectItem(input);
      const nextCatalog = [...prev.subjects, created];
      return {
        ...prev,
        subjects: nextCatalog,
        trackedSubjects: nextCatalog.filter((s) => s.status === 'active').map((s) => s.name),
      };
    });
    return created;
  }, []);

  const updateSubjectDetails = useCallback(
    (
      subjectId: string,
      updates: {
        name?: string;
        category?: string;
        color?: string;
        icon?: SubjectIconId;
      }
    ) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const target = prev.subjects.find((s) => s.id === subjectId);
        if (!target) return prev;

        let nextSubjects = prev.subjects;
        let nextSessions = prev.sessions;

        if (updates.name && updates.name.trim() && updates.name.trim() !== target.name) {
          const cleanNew = updates.name.trim();
          const duplicate = prev.subjects.some(
            (s) => s.id !== subjectId && s.name.trim().toLowerCase() === cleanNew.toLowerCase()
          );
          if (duplicate) return prev;

          const renamed = renameSubjectWithCatalog(
            prev.subjects,
            prev.sessions,
            subjectId,
            cleanNew,
            nowIso
          );
          nextSubjects = renamed.subjects;
          nextSessions = renamed.sessions;
        }

        nextSubjects = nextSubjects.map((s) =>
          s.id === subjectId
            ? {
                ...s,
                category: updates.category?.trim() || s.category,
                color: updates.color?.trim() || s.color,
                icon: updates.icon ?? s.icon,
                updatedAt: nowIso,
              }
            : s
        );

        return {
          ...prev,
          subjects: nextSubjects,
          sessions: nextSessions,
          trackedSubjects: nextSubjects.filter((s) => s.status === 'active').map((s) => s.name),
        };
      });
    },
    []
  );

  const archiveSubject = useCallback((subjectId: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const nextSubjects = prev.subjects.map((s) =>
        s.id === subjectId ? { ...s, status: 'archived' as const, updatedAt: nowIso } : s
      );
      return {
        ...prev,
        subjects: nextSubjects,
        trackedSubjects: nextSubjects.filter((s) => s.status === 'active').map((s) => s.name),
      };
    });
  }, []);

  const restoreSubject = useCallback((subjectId: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const nextSubjects = prev.subjects.map((s) =>
        s.id === subjectId ? { ...s, status: 'active' as const, updatedAt: nowIso } : s
      );
      return {
        ...prev,
        subjects: nextSubjects,
        trackedSubjects: nextSubjects.filter((s) => s.status === 'active').map((s) => s.name),
      };
    });
  }, []);

  const deleteSubjectPermanently = useCallback((subjectId: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const target = prev.subjects.find((s) => s.id === subjectId);
      if (!target) return prev;
      const targetKey = target.name.trim().toLowerCase();

      const nextSubjects = prev.subjects.filter((s) => s.id !== subjectId);
      const nextSessions = prev.sessions.filter(
        (sess) =>
          sess.subjectId !== subjectId && sess.subject.trim().toLowerCase() !== targetKey
      );
      const nextGamification = reconcileGamificationState(
        prev.gamification,
        nextSessions,
        prev.goal,
        getTodayLocalDate(),
        { nowIso }
      );

      return {
        ...prev,
        subjects: nextSubjects,
        sessions: nextSessions,
        trackedSubjects: nextSubjects.filter((s) => s.status === 'active').map((s) => s.name),
        gamification: nextGamification,
      };
    });
  }, []);

  const addChapterToSubject = useCallback((subjectId: string, chapterName: string) => {
    const clean = chapterName.trim();
    if (!clean) return;
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => {
        if (s.id !== subjectId) return s;
        if (s.chapters.some((c) => c.name.trim().toLowerCase() === clean.toLowerCase())) {
          return s;
        }
        return {
          ...s,
          chapters: [...s.chapters, { id: createStableId('chap'), name: clean, topics: [] }],
          updatedAt: nowIso,
        };
      }),
    }));
  }, []);

  const removeChapterFromSubject = useCallback((subjectId: string, chapterId: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              chapters: s.chapters.filter((c) => c.id !== chapterId),
              updatedAt: nowIso,
            }
          : s
      ),
    }));
  }, []);

  const addTopicToChapter = useCallback(
    (subjectId: string, chapterId: string, topicName: string) => {
      const clean = topicName.trim();
      if (!clean) return;
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => {
          if (s.id !== subjectId) return s;
          return {
            ...s,
            chapters: s.chapters.map((c) => {
              if (c.id !== chapterId) return c;
              if (c.topics.some((t) => t.name.trim().toLowerCase() === clean.toLowerCase())) {
                return c;
              }
              return {
                ...c,
                topics: [...c.topics, { id: createStableId('top'), name: clean }],
              };
            }),
            updatedAt: nowIso,
          };
        }),
      }));
    },
    []
  );

  const removeTopicFromChapter = useCallback(
    (subjectId: string, chapterId: string, topicId: string) => {
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => {
          if (s.id !== subjectId) return s;
          return {
            ...s,
            chapters: s.chapters.map((c) =>
              c.id === chapterId
                ? { ...c, topics: c.topics.filter((t) => t.id !== topicId) }
                : c
            ),
            updatedAt: nowIso,
          };
        }),
      }));
    },
    []
  );

  const updateLearningProfile = useCallback((profile: LearningProfile) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      learningProfile: {
        educationLevel: profile.educationLevel?.trim() || undefined,
        classOrYear: profile.classOrYear?.trim() || undefined,
        examPreparation: profile.examPreparation?.trim() || undefined,
        learningCategory: profile.learningCategory?.trim() || undefined,
        skipped: profile.skipped,
        updatedAt: nowIso,
      },
    }));
  }, []);

  // Legacy-compatible wrappers delegating cleanly to SubjectItem catalog
  const addTrackedSubject = useCallback(
    (subjectName: string) => {
      const clean = subjectName.trim();
      if (!clean) return;
      setState((prev) => {
        const existing = prev.subjects.find(
          (s) => s.name.trim().toLowerCase() === clean.toLowerCase()
        );
        if (existing) {
          if (existing.status === 'archived') {
            const restored = prev.subjects.map((s) =>
              s.id === existing.id
                ? { ...s, status: 'active' as const, updatedAt: new Date().toISOString() }
                : s
            );
            return {
              ...prev,
              subjects: restored,
              trackedSubjects: restored.filter((s) => s.status === 'active').map((s) => s.name),
            };
          }
          return prev;
        }
        const created = createSubjectItem({ name: clean, status: 'active' });
        const nextSubjects = [...prev.subjects, created];
        return {
          ...prev,
          subjects: nextSubjects,
          trackedSubjects: nextSubjects.filter((s) => s.status === 'active').map((s) => s.name),
        };
      });
    },
    []
  );

  const removeTrackedSubject = useCallback((subjectName: string) => {
    const clean = subjectName.trim().toLowerCase();
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const nextSubjects = prev.subjects.map((s) =>
        s.name.trim().toLowerCase() === clean
          ? { ...s, status: 'archived' as const, updatedAt: nowIso }
          : s
      );
      return {
        ...prev,
        subjects: nextSubjects,
        trackedSubjects: nextSubjects.filter((s) => s.status === 'active').map((s) => s.name),
      };
    });
  }, []);

  const renameSubject = useCallback((oldName: string, newName: string) => {
    const cleanOld = oldName.trim();
    const cleanNew = newName.trim();
    if (!cleanOld || !cleanNew || cleanOld === cleanNew) return;
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const target = prev.subjects.find(
        (s) => s.name.trim().toLowerCase() === cleanOld.toLowerCase()
      );
      if (target) {
        const duplicate = prev.subjects.some(
          (s) => s.id !== target.id && s.name.trim().toLowerCase() === cleanNew.toLowerCase()
        );
        if (duplicate) return prev;
        const renamed = renameSubjectWithCatalog(
          prev.subjects,
          prev.sessions,
          target.id,
          cleanNew,
          nowIso
        );
        return {
          ...prev,
          subjects: renamed.subjects,
          sessions: renamed.sessions,
          trackedSubjects: renamed.subjects.filter((s) => s.status === 'active').map((s) => s.name),
        };
      }
      const updated = renameSubjectInData(
        prev.sessions,
        prev.trackedSubjects,
        cleanOld,
        cleanNew,
        nowIso
      );
      return {
        ...prev,
        sessions: updated.sessions,
        trackedSubjects: updated.trackedSubjects,
      };
    });
  }, []);

  const setRailCollapsed = useCallback((railCollapsed: boolean) => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        railCollapsed,
      },
    }));
  }, []);

  const resetToDemoData = useCallback(() => {
    const fresh = createDemoState(getTodayLocalDate());
    setState(fresh);
    setRecoveredFromCorruption(false);
    setGamificationNotification(null);
  }, []);

  const switchToCleanWorkspace = useCallback(() => {
    const clean = createEmptyUserState();
    setState(clean);
    setRecoveredFromCorruption(false);
    setGamificationNotification(null);
  }, []);

  const clearAllApplicationData = useCallback(() => {
    clearAppStorage();
    const empty = createEmptyUserState();
    setState(empty);
    setRecoveredFromCorruption(false);
    setGamificationNotification(null);
  }, []);

  const markAsUserWorkspace = useCallback(() => {
    setState((prev) => ({
      ...prev,
      dataOrigin: 'user',
    }));
  }, []);

  const dismissCorruptionBanner = useCallback(() => {
    setRecoveredFromCorruption(false);
  }, []);

  const dismissGamificationNotification = useCallback(() => {
    setGamificationNotification(null);
  }, []);

  // Derived analytics & intelligence
  const sortedSessions = useMemo(
    () => sortSessionsNewestFirst(state.sessions),
    [state.sessions]
  );

  const activeSubjects = useMemo(
    () => state.subjects.filter((s) => s.status === 'active'),
    [state.subjects]
  );

  const archivedSubjects = useMemo(
    () => state.subjects.filter((s) => s.status === 'archived'),
    [state.subjects]
  );

  const activeSubjectNames = useMemo(
    () => activeSubjects.map((s) => s.name).sort((a, b) => a.localeCompare(b)),
    [activeSubjects]
  );

  const knownSubjects = useMemo(
    () => getAllKnownSubjects(state.sessions, state.subjects.map((s) => s.name)),
    [state.sessions, state.subjects]
  );

  const subjectSessionCounts = useMemo(
    () => getSessionCountBySubject(state.sessions),
    [state.sessions]
  );

  const weeklySessions = useMemo(
    () => getRollingSevenDaySessions(state.sessions, todayDate),
    [state.sessions, todayDate]
  );

  const weeklyTotalMinutes = useMemo(
    () => calculateWeeklyTotalMinutes(state.sessions, todayDate),
    [state.sessions, todayDate]
  );

  const weeklyGoalProgress = useMemo(
    () => calculateWeeklyGoalProgress(weeklyTotalMinutes, state.goal.weeklyTargetMinutes),
    [weeklyTotalMinutes, state.goal.weeklyTargetMinutes]
  );

  const weeklyRemainingMinutes = useMemo(
    () => calculateRemainingMinutes(weeklyTotalMinutes, state.goal.weeklyTargetMinutes),
    [weeklyTotalMinutes, state.goal.weeklyTargetMinutes]
  );

  const weeklySubjectDistribution = useMemo(
    () => calculateSubjectDistribution(weeklySessions, state.subjects),
    [weeklySessions, state.subjects]
  );

  const allTimeSubjectDistribution = useMemo(
    () => calculateSubjectDistribution(state.sessions, state.subjects),
    [state.sessions, state.subjects]
  );

  const weeklyCategoryDistribution = useMemo(
    () => calculateCategoryDistribution(weeklySessions, state.subjects),
    [weeklySessions, state.subjects]
  );

  const allTimeCategoryDistribution = useMemo(
    () => calculateCategoryDistribution(state.sessions, state.subjects),
    [state.sessions, state.subjects]
  );

  const allTimeChapterDistribution = useMemo(
    () => calculateChapterDistribution(state.sessions),
    [state.sessions]
  );

  const weeklyChapterDistribution = useMemo(
    () => calculateChapterDistribution(weeklySessions),
    [weeklySessions]
  );

  const dailySevenDayTrend = useMemo(
    () => calculateDailySevenDayTrend(state.sessions, todayDate),
    [state.sessions, todayDate]
  );

  const activeDaysThisWeek = useMemo(
    () => calculateActiveStudyDaysInWeek(state.sessions, todayDate),
    [state.sessions, todayDate]
  );

  const streak = useMemo(
    () => calculateStudyStreak(state.sessions, todayDate),
    [state.sessions, todayDate]
  );

  const weakestSubject = useMemo(
    () => identifyWeakestSubject(state.sessions),
    [state.sessions]
  );

  const smartAlerts = useMemo(
    () =>
      generateSmartAlerts(
        state.sessions,
        state.goal,
        todayDate,
        state.trackedSubjects,
        state.subjects
      ),
    [state.sessions, state.goal, todayDate, state.trackedSubjects, state.subjects]
  );

  const studySignals = useMemo(
    () => computeStudySignals(state.sessions, todayDate, state.trackedSubjects, state.subjects),
    [state.sessions, todayDate, state.trackedSubjects, state.subjects]
  );

  const coachInsights = useMemo(
    () => generateCoachInsights(state.sessions, state.goal, studySignals, todayDate),
    [state.sessions, state.goal, studySignals, todayDate]
  );

  const milestones = useMemo(
    () => computeStudyMilestones(state.sessions, state.goal, todayDate),
    [state.sessions, state.goal, todayDate]
  );

  // Gamification derivations
  const totalXp = useMemo(
    () => calculateTotalXp(state.gamification.xpTransactions),
    [state.gamification.xpTransactions]
  );

  const levelInfo = useMemo(() => computeLevelInfo(totalXp), [totalXp]);

  const badges = useMemo(
    () => evaluateAchievementBadges(state.sessions, state.goal, state.gamification, todayDate),
    [state.sessions, state.goal, state.gamification, todayDate]
  );

  const earnedBadgesCount = useMemo(
    () => badges.filter((b) => b.earned).length,
    [badges]
  );

  return {
    todayDate,
    state,
    sortedSessions,
    subjects: state.subjects,
    activeSubjects,
    archivedSubjects,
    activeSubjectNames,
    learningProfile: state.learningProfile,
    knownSubjects,
    subjectSessionCounts,
    weeklySessions,
    weeklyTotalMinutes,
    weeklyGoalProgress,
    weeklyRemainingMinutes,
    weeklySubjectDistribution,
    allTimeSubjectDistribution,
    weeklyCategoryDistribution,
    allTimeCategoryDistribution,
    allTimeChapterDistribution,
    weeklyChapterDistribution,
    dailySevenDayTrend,
    activeDaysThisWeek,
    streak,
    weakestSubject,
    smartAlerts,
    studySignals,
    coachInsights,
    milestones,
    totalXp,
    levelInfo,
    badges,
    earnedBadgesCount,
    xpTransactions: state.gamification.xpTransactions,
    gamificationNotification,
    recoveredFromCorruption,
    storageAvailable,
    addSession,
    updateSession,
    deleteSession,
    updateWeeklyTargetMinutes,
    addSubject,
    updateSubjectDetails,
    archiveSubject,
    restoreSubject,
    deleteSubjectPermanently,
    addChapterToSubject,
    removeChapterFromSubject,
    addTopicToChapter,
    removeTopicFromChapter,
    updateLearningProfile,
    addTrackedSubject,
    removeTrackedSubject,
    renameSubject,
    setRailCollapsed,
    resetToDemoData,
    switchToCleanWorkspace,
    clearAllApplicationData,
    markAsUserWorkspace,
    dismissCorruptionBanner,
    dismissGamificationNotification,
  };
}
