import type {
  AchievementBadge,
  BadgeId,
  GamificationState,
  LevelInfo,
  SessionSource,
  StudyGoal,
  StudySession,
  XpEventType,
  XpTransaction,
} from '../types/study';
import {
  calculateActiveStudyDaysInWeek,
  calculateStudyStreak,
  calculateWeeklyTotalMinutes,
  getAllKnownSubjects,
} from './calculations';
import { getTodayLocalDate } from './dateUtils';

export const XP_REWARD_VALUES: Record<XpEventType, number> = {
  session_complete: 10,
  first_session_bonus: 20,
  weekly_goal_reached: 50,
  three_days_week: 20,
  recommendation_complete: 15,
  seven_day_streak: 40,
};

export const LEVEL_THRESHOLDS: ReadonlyArray<{
  level: number;
  title: string;
  minXp: number;
}> = [
  { level: 1, title: 'Beginner', minXp: 0 },
  { level: 2, title: 'Explorer', minXp: 50 },
  { level: 3, title: 'Consistent Learner', minXp: 120 },
  { level: 4, title: 'Focused Learner', minXp: 220 },
  { level: 5, title: 'Learning Champion', minXp: 350 },
  { level: 6, title: 'Master Strategist', minXp: 520 },
  { level: 7, title: 'Grand Scholar', minXp: 750 },
];

export function createEmptyGamificationState(): GamificationState {
  return {
    xpTransactions: [],
    revokedFingerprints: [],
    badgeUnlockDates: {},
    completedRecommendationKeys: [],
  };
}

export function buildSessionFingerprint(session: {
  date: string;
  subject: string;
  minutes: number;
  confidence: number;
}): string {
  return `${session.date.trim()}|${session.subject.trim().toLowerCase()}|${Math.round(
    session.minutes
  )}|${session.confidence}`;
}

export function computeLevelInfo(totalXpRaw: number): LevelInfo {
  const totalXp = Math.max(0, Math.round(totalXpRaw));
  let activeTier = LEVEL_THRESHOLDS[0];
  let nextTier = LEVEL_THRESHOLDS[1];

  for (let i = 0; i < LEVEL_THRESHOLDS.length; i += 1) {
    if (totalXp >= LEVEL_THRESHOLDS[i].minXp) {
      activeTier = LEVEL_THRESHOLDS[i];
      nextTier = LEVEL_THRESHOLDS[i + 1] ?? {
        level: LEVEL_THRESHOLDS[i].level + 1,
        title: 'Grand Scholar',
        minXp: LEVEL_THRESHOLDS[i].minXp + 250,
      };
    }
  }

  // Handle levels beyond Level 7 cleanly (+250 XP per level)
  if (totalXp >= LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1].minXp) {
    const base = LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
    const extraLevels = Math.floor((totalXp - base.minXp) / 250);
    const level = base.level + extraLevels;
    const currentLevelMinXp = base.minXp + extraLevels * 250;
    const nextLevelXp = currentLevelMinXp + 250;
    const xpIntoLevel = totalXp - currentLevelMinXp;
    const xpNeededForNextLevel = nextLevelXp - totalXp;
    const progressPercent = Math.min(100, Math.round((xpIntoLevel / 250) * 100));
    return {
      level,
      title: base.title,
      totalXp,
      currentLevelMinXp,
      nextLevelXp,
      xpIntoLevel,
      xpNeededForNextLevel,
      progressPercent,
    };
  }

  const span = Math.max(1, nextTier.minXp - activeTier.minXp);
  const xpIntoLevel = totalXp - activeTier.minXp;
  const xpNeededForNextLevel = Math.max(0, nextTier.minXp - totalXp);
  const progressPercent = Math.min(100, Math.max(0, Math.round((xpIntoLevel / span) * 100)));

  return {
    level: activeTier.level,
    title: activeTier.title,
    totalXp,
    currentLevelMinXp: activeTier.minXp,
    nextLevelXp: nextTier.minXp,
    xpIntoLevel,
    xpNeededForNextLevel,
    progressPercent,
  };
}

export function calculateTotalXp(transactions: XpTransaction[]): number {
  return transactions.reduce(
    (sum, tx) => (tx.active ? sum + Math.max(0, tx.amount) : sum),
    0
  );
}

export function getDistinctStudyDaysCount(sessions: StudySession[]): number {
  return new Set(sessions.map((s) => s.date)).size;
}

export function getFocusTimerSessionsCount(sessions: StudySession[]): number {
  return sessions.filter((s) => s.source === 'timer').length;
}

export function getCompletedRecommendationsCount(
  sessions: StudySession[],
  gamification: GamificationState
): number {
  const fromSessions = sessions.filter((s) => s.source === 'recommendation').length;
  const activeRecTx = gamification.xpTransactions.filter(
    (tx) => tx.active && tx.type === 'recommendation_complete'
  ).length;
  return Math.max(fromSessions, activeRecTx);
}

/**
 * Reconciles deterministic milestone & session XP rewards against the current saved records.
 * - Never awards XP merely for opening a page.
 * - Never awards duplicate XP when editing an existing session.
 * - Blocks duplicate session XP if a deleted identical session fingerprint is recreated.
 * - Reverses session & milestone XP if deleting sessions invalidates their conditions.
 */
export function reconcileGamificationState(
  prevGamification: GamificationState,
  sessions: StudySession[],
  goal: StudyGoal,
  referenceDate: string = getTodayLocalDate(),
  options: {
    newlyAddedSession?: StudySession;
    source?: SessionSource;
    deletedSessionId?: string;
    deletedSession?: StudySession;
    nowIso?: string;
  } = {}
): GamificationState {
  const nowIso = options.nowIso ?? new Date().toISOString();
  let transactions = prevGamification.xpTransactions.map((tx) => ({ ...tx }));
  const revokedFingerprints = new Set(prevGamification.revokedFingerprints);
  const completedRecommendationKeys = new Set(prevGamification.completedRecommendationKeys);
  const activeSessionIds = new Set(sessions.map((s) => s.id));

  // 1. If a session was deleted, reverse its session_complete & recommendation_complete transactions
  // and record both its original and current fingerprints to prevent delete-and-recreate XP farming.
  const effectiveDeletedId = options.deletedSessionId ?? options.deletedSession?.id;
  if (options.deletedSession) {
    revokedFingerprints.add(buildSessionFingerprint(options.deletedSession));
  }
  if (effectiveDeletedId) {
    for (const tx of transactions) {
      if (
        tx.active &&
        (tx.type === 'session_complete' || tx.type === 'recommendation_complete') &&
        tx.sourceKey.startsWith(`session:${effectiveDeletedId}`)
      ) {
        tx.active = false;
        const fpMatch = tx.sourceKey.match(/\|fp:(.+)$/);
        if (fpMatch?.[1]) {
          revokedFingerprints.add(fpMatch[1]);
        }
      }
    }
  }

  // Also ensure any orphaned session transactions (whose session ID no longer exists) are reversed
  for (const tx of transactions) {
    if (
      tx.active &&
      (tx.type === 'session_complete' || tx.type === 'recommendation_complete') &&
      tx.sourceKey.startsWith('session:')
    ) {
      const idPart = tx.sourceKey.slice('session:'.length).split('|')[0];
      if (!activeSessionIds.has(idPart)) {
        tx.active = false;
        const fpMatch = tx.sourceKey.match(/\|fp:(.+)$/);
        if (fpMatch?.[1]) {
          revokedFingerprints.add(fpMatch[1]);
        }
      }
    }
  }

  // 2. If a brand new session was added, evaluate session XP & recommendation bonus
  if (options.newlyAddedSession) {
    const s = options.newlyAddedSession;
    const fp = buildSessionFingerprint(s);
    const sessionSourceKey = `session:${s.id}|fp:${fp}`;

    const alreadyAwardedThisSession = transactions.some(
      (tx) => tx.type === 'session_complete' && tx.sourceKey === sessionSourceKey
    );
    const fingerprintAlreadyActive = transactions.some(
      (tx) =>
        tx.active &&
        tx.type === 'session_complete' &&
        tx.sourceKey.endsWith(`|fp:${fp}`)
    );
    const wasRevoked = revokedFingerprints.has(fp);

    if (!alreadyAwardedThisSession && !fingerprintAlreadyActive && !wasRevoked) {
      transactions.push({
        id: `xp-sess-${s.id}`,
        type: 'session_complete',
        amount: XP_REWARD_VALUES.session_complete,
        description: `Completed ${s.minutes}m ${s.subject} study session`,
        date: s.date,
        timestamp: nowIso,
        sourceKey: sessionSourceKey,
        active: true,
      });
    }

    const effectiveSource = options.source ?? s.source ?? 'manual';
    if (effectiveSource === 'recommendation' && !wasRevoked) {
      const recKey = `rec:${s.date}:${s.subject.trim().toLowerCase()}`;
      const recSourceKey = `session:${s.id}|rec:${recKey}`;
      if (!completedRecommendationKeys.has(recKey)) {
        completedRecommendationKeys.add(recKey);
        transactions.push({
          id: `xp-rec-${s.id}`,
          type: 'recommendation_complete',
          amount: XP_REWARD_VALUES.recommendation_complete,
          description: `Completed revision recommendation for ${s.subject}`,
          date: s.date,
          timestamp: nowIso,
          sourceKey: recSourceKey,
          active: true,
        });
      }
    }
  }

  // 3. Reconcile deterministic milestone rewards (activate if met & not active, reverse if no longer met)
  const weeklyMinutes = calculateWeeklyTotalMinutes(sessions, referenceDate);
  const activeDaysThisWeek = calculateActiveStudyDaysInWeek(sessions, referenceDate);
  const streak = calculateStudyStreak(sessions, referenceDate);

  const milestoneChecks: Array<{
    type: XpEventType;
    sourceKey: string;
    met: boolean;
    amount: number;
    description: string;
  }> = [
    {
      type: 'first_session_bonus',
      sourceKey: 'milestone:first_session',
      met: sessions.length >= 1,
      amount: XP_REWARD_VALUES.first_session_bonus,
      description: 'First study session bonus',
    },
    {
      type: 'three_days_week',
      sourceKey: 'milestone:three_days_week',
      met: activeDaysThisWeek >= 3,
      amount: XP_REWARD_VALUES.three_days_week,
      description: 'Studied on 3 distinct days in a week',
    },
    {
      type: 'weekly_goal_reached',
      sourceKey: 'milestone:weekly_goal_reached',
      met: goal.weeklyTargetMinutes > 0 && weeklyMinutes >= goal.weeklyTargetMinutes,
      amount: XP_REWARD_VALUES.weekly_goal_reached,
      description: 'Reached weekly study goal',
    },
    {
      type: 'seven_day_streak',
      sourceKey: 'milestone:seven_day_streak',
      met: streak.longestStreak >= 7,
      amount: XP_REWARD_VALUES.seven_day_streak,
      description: 'Achieved 7-day study streak',
    },
  ];

  for (const check of milestoneChecks) {
    const existing = transactions.find(
      (tx) => tx.type === check.type && tx.sourceKey === check.sourceKey
    );

    if (check.met) {
      if (existing) {
        existing.active = true;
      } else {
        transactions.push({
          id: `xp-${check.type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type: check.type,
          amount: check.amount,
          description: check.description,
          date: referenceDate,
          timestamp: nowIso,
          sourceKey: check.sourceKey,
          active: true,
        });
      }
    } else if (existing && existing.active) {
      existing.active = false;
    }
  }

  // 4. Sync badge unlock dates accurately against real achievement conditions
  const nextBadgeDates: Partial<Record<BadgeId, string>> = {
    ...prevGamification.badgeUnlockDates,
  };
  const evaluatedBadges = evaluateAchievementBadges(
    sessions,
    goal,
    {
      xpTransactions: transactions,
      revokedFingerprints: Array.from(revokedFingerprints),
      badgeUnlockDates: nextBadgeDates,
      completedRecommendationKeys: Array.from(completedRecommendationKeys),
    },
    referenceDate
  );

  for (const badge of evaluatedBadges) {
    if (badge.earned) {
      if (!nextBadgeDates[badge.id]) {
        nextBadgeDates[badge.id] = referenceDate;
      }
    } else {
      delete nextBadgeDates[badge.id];
    }
  }

  return {
    xpTransactions: transactions,
    revokedFingerprints: Array.from(revokedFingerprints),
    badgeUnlockDates: nextBadgeDates,
    completedRecommendationKeys: Array.from(completedRecommendationKeys),
  };
}

export function seedGamificationForSessions(
  sessions: StudySession[],
  goal: StudyGoal,
  referenceDate: string = getTodayLocalDate()
): GamificationState {
  let state = createEmptyGamificationState();
  const chronological = [...sessions].sort((a, b) => a.date.localeCompare(b.date));
  const accumulated: StudySession[] = [];

  for (const session of chronological) {
    accumulated.push(session);
    state = reconcileGamificationState(state, accumulated, goal, referenceDate, {
      newlyAddedSession: session,
      source: session.source ?? 'manual',
      nowIso: session.createdAt,
    });
  }

  return state;
}

export function evaluateAchievementBadges(
  sessions: StudySession[],
  goal: StudyGoal,
  gamification: GamificationState,
  referenceDate: string = getTodayLocalDate()
): AchievementBadge[] {
  const sessionCount = sessions.length;
  const distinctSubjects = getAllKnownSubjects(sessions).length;
  const distinctDays = getDistinctStudyDaysCount(sessions);
  const weeklyMinutes = calculateWeeklyTotalMinutes(sessions, referenceDate);
  const weeklyGoalMet =
    goal.weeklyTargetMinutes > 0 && weeklyMinutes >= goal.weeklyTargetMinutes;
  const weeklyPct =
    goal.weeklyTargetMinutes > 0
      ? Math.min(100, Math.round((weeklyMinutes / goal.weeklyTargetMinutes) * 100))
      : 0;
  const completedRecs = getCompletedRecommendationsCount(sessions, gamification);
  const streak = calculateStudyStreak(sessions, referenceDate);
  const focusTimerSessions = getFocusTimerSessionsCount(sessions);

  const badgeDate = (id: BadgeId, earned: boolean): string | null =>
    earned ? gamification.badgeUnlockDates[id] ?? referenceDate : null;

  const firstEarned = sessionCount >= 1;
  const explorerEarned = distinctSubjects >= 3;
  const consistencyEarned = distinctDays >= 3;
  const championEarned = weeklyGoalMet;
  const revisionEarned = completedRecs >= 5;
  const streakEarned = streak.longestStreak >= 7;
  const focusEarned = focusTimerSessions >= 5;

  return [
    {
      id: 'first_step',
      title: 'FIRST STEP',
      description: 'Complete your first valid study session.',
      earned: firstEarned,
      unlockedAt: badgeDate('first_step', firstEarned),
      progressCurrent: Math.min(sessionCount, 1),
      progressTarget: 1,
      progressText: `${Math.min(sessionCount, 1)} / 1 session`,
      accent: 'violet',
    },
    {
      id: 'study_explorer',
      title: 'STUDY EXPLORER',
      description: 'Record study sessions across 3 different subjects.',
      earned: explorerEarned,
      unlockedAt: badgeDate('study_explorer', explorerEarned),
      progressCurrent: Math.min(distinctSubjects, 3),
      progressTarget: 3,
      progressText: `${Math.min(distinctSubjects, 3)} / 3 subjects`,
      accent: 'cyan',
    },
    {
      id: 'consistency_starter',
      title: 'CONSISTENCY STARTER',
      description: 'Log study sessions on 3 distinct calendar days.',
      earned: consistencyEarned,
      unlockedAt: badgeDate('consistency_starter', consistencyEarned),
      progressCurrent: Math.min(distinctDays, 3),
      progressTarget: 3,
      progressText: `${Math.min(distinctDays, 3)} / 3 days`,
      accent: 'emerald',
    },
    {
      id: 'weekly_champion',
      title: 'WEEKLY CHAMPION',
      description: 'Reach 100% of your rolling 7-day study-hour goal.',
      earned: championEarned,
      unlockedAt: badgeDate('weekly_champion', championEarned),
      progressCurrent: weeklyPct,
      progressTarget: 100,
      progressText: `${weeklyPct}% of goal`,
      accent: 'amber',
    },
    {
      id: 'revision_master',
      title: 'REVISION MASTER',
      description: 'Complete 5 sessions launched from revision recommendations.',
      earned: revisionEarned,
      unlockedAt: badgeDate('revision_master', revisionEarned),
      progressCurrent: Math.min(completedRecs, 5),
      progressTarget: 5,
      progressText: `${Math.min(completedRecs, 5)} / 5 recommendations`,
      accent: 'rose',
    },
    {
      id: 'seven_day_streak',
      title: 'SEVEN-DAY STREAK',
      description: 'Study on 7 consecutive calendar days without missing a day.',
      earned: streakEarned,
      unlockedAt: badgeDate('seven_day_streak', streakEarned),
      progressCurrent: Math.min(streak.longestStreak, 7),
      progressTarget: 7,
      progressText: `${Math.min(streak.longestStreak, 7)} / 7 consecutive days`,
      accent: 'indigo',
    },
    {
      id: 'focus_master',
      title: 'FOCUS MASTER',
      description: 'Complete 5 study sessions tracked with the Focus Timer.',
      earned: focusEarned,
      unlockedAt: badgeDate('focus_master', focusEarned),
      progressCurrent: Math.min(focusTimerSessions, 5),
      progressTarget: 5,
      progressText: `${Math.min(focusTimerSessions, 5)} / 5 timer sessions`,
      accent: 'teal',
    },
  ];
}
