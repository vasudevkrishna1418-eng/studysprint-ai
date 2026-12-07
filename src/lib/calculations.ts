import type {
  CategoryDistributionItem,
  ChapterDistributionItem,
  CoachInsight,
  DailyTrendPoint,
  HistoryFilters,
  SmartAlert,
  StudyGoal,
  StudyMilestone,
  StudySession,
  SubjectDistributionItem,
  SubjectItem,
  SubjectSignal,
  WeakestSubjectResult,
} from '../types/study';
import {
  calendarDaysBetween,
  formatHoursDecimal,
  formatMinutesAsHoursMinutes,
  formatMonthDay,
  formatShortDay,
  getRollingSevenDayDates,
  getTodayLocalDate,
  isWithinLastSevenDays,
} from './dateUtils';
import {
  CATEGORY_DEFAULT_COLORS,
  findSubjectByNameOrId,
  resolveDefaultAppearanceForSubject,
} from './subjectLibrary';

export const NEGLECT_THRESHOLD_DAYS = 3;

export function sortSessionsNewestFirst(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => {
    const dateCompare = b.date.localeCompare(a.date);
    if (dateCompare !== 0) return dateCompare;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function getAllKnownSubjects(
  sessions: StudySession[],
  trackedSubjects: string[] = []
): string[] {
  const map = new Map<string, string>();
  for (const subj of trackedSubjects) {
    const clean = subj.trim();
    if (clean && !map.has(clean.toLowerCase())) {
      map.set(clean.toLowerCase(), clean);
    }
  }
  for (const session of sessions) {
    const clean = session.subject.trim();
    if (clean && !map.has(clean.toLowerCase())) {
      map.set(clean.toLowerCase(), clean);
    }
  }
  return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
}

export function getSessionCountBySubject(sessions: StudySession[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const session of sessions) {
    const key = session.subject.trim().toLowerCase();
    if (!key) continue;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

export function renameSubjectInData(
  sessions: StudySession[],
  trackedSubjects: string[],
  oldName: string,
  newName: string,
  nowIso: string = new Date().toISOString()
): { sessions: StudySession[]; trackedSubjects: string[]; renamedCount: number } {
  const oldClean = oldName.trim();
  const newClean = newName.trim();
  if (!oldClean || !newClean || oldClean === newClean) {
    return { sessions, trackedSubjects, renamedCount: 0 };
  }

  const oldKey = oldClean.toLowerCase();
  let renamedCount = 0;

  const updatedSessions = sessions.map((session) => {
    if (session.subject.trim().toLowerCase() === oldKey) {
      renamedCount += 1;
      return {
        ...session,
        subject: newClean,
        updatedAt: nowIso,
      };
    }
    return session;
  });

  const dedupedTracked: string[] = [];
  const seen = new Set<string>();
  let replacedInTracked = false;

  for (const subj of trackedSubjects) {
    const clean = subj.trim();
    if (!clean) continue;
    const candidate = clean.toLowerCase() === oldKey ? newClean : clean;
    if (clean.toLowerCase() === oldKey) {
      replacedInTracked = true;
    }
    const key = candidate.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      dedupedTracked.push(candidate);
    }
  }

  if (!replacedInTracked && !seen.has(newClean.toLowerCase())) {
    dedupedTracked.push(newClean);
  }

  return {
    sessions: updatedSessions,
    trackedSubjects: dedupedTracked,
    renamedCount,
  };
}

export function renameSubjectWithCatalog(
  subjects: SubjectItem[],
  sessions: StudySession[],
  subjectId: string,
  newName: string,
  nowIso: string = new Date().toISOString()
): { subjects: SubjectItem[]; sessions: StudySession[]; renamedCount: number } {
  const target = subjects.find((s) => s.id === subjectId);
  const newClean = newName.trim();
  if (!target || !newClean || target.name === newClean) {
    return { subjects, sessions, renamedCount: 0 };
  }

  const oldKey = target.name.trim().toLowerCase();
  let renamedCount = 0;

  const updatedSubjects = subjects.map((s) =>
    s.id === subjectId ? { ...s, name: newClean, updatedAt: nowIso } : s
  );

  const updatedSessions = sessions.map((session) => {
    const matchesById = session.subjectId === subjectId;
    const matchesByName = !session.subjectId && session.subject.trim().toLowerCase() === oldKey;
    if (matchesById || matchesByName || session.subject.trim().toLowerCase() === oldKey) {
      renamedCount += 1;
      return {
        ...session,
        subject: newClean,
        subjectId,
        updatedAt: nowIso,
      };
    }
    return session;
  });

  return {
    subjects: updatedSubjects,
    sessions: updatedSessions,
    renamedCount,
  };
}

export function filterSessions(
  sessions: StudySession[],
  filters: HistoryFilters
): StudySession[] {
  const query = filters.search.trim().toLowerCase();
  const subjectFilter = filters.subject.trim().toLowerCase();
  const startDate = filters.startDate.trim();
  const endDate = filters.endDate.trim();

  return sortSessionsNewestFirst(sessions).filter((session) => {
    if (query) {
      const subjectMatch = session.subject.toLowerCase().includes(query);
      const chapterMatch = session.chapterName?.toLowerCase().includes(query) ?? false;
      const topicMatch = session.topicName?.toLowerCase().includes(query) ?? false;
      const notesMatch = session.notes?.toLowerCase().includes(query) ?? false;
      if (!subjectMatch && !chapterMatch && !topicMatch && !notesMatch) return false;
    }

    if (subjectFilter && subjectFilter !== 'all') {
      if (session.subject.trim().toLowerCase() !== subjectFilter) return false;
    }

    if (startDate && session.date < startDate) {
      return false;
    }

    if (endDate && session.date > endDate) {
      return false;
    }

    return true;
  });
}

export function getRollingSevenDaySessions(
  sessions: StudySession[],
  referenceDate: string = getTodayLocalDate()
): StudySession[] {
  return sessions.filter((s) => isWithinLastSevenDays(s.date, referenceDate));
}

export function calculateWeeklyTotalMinutes(
  sessions: StudySession[],
  referenceDate: string = getTodayLocalDate()
): number {
  return getRollingSevenDaySessions(sessions, referenceDate).reduce(
    (sum, s) => sum + Math.max(0, s.minutes),
    0
  );
}

export function calculateWeeklyGoalProgress(
  actualMinutes: number,
  targetMinutes: number
): number {
  if (!Number.isFinite(targetMinutes) || targetMinutes <= 0) {
    return 0;
  }
  if (!Number.isFinite(actualMinutes) || actualMinutes <= 0) {
    return 0;
  }
  const raw = (actualMinutes / targetMinutes) * 100;
  return Math.min(100, Math.round(raw * 10) / 10);
}

export function calculateRemainingMinutes(
  actualMinutes: number,
  targetMinutes: number
): number {
  if (!Number.isFinite(targetMinutes) || targetMinutes <= 0) {
    return 0;
  }
  return Math.max(0, Math.round(targetMinutes - Math.max(0, actualMinutes)));
}

export function calculateSubjectDistribution(
  sessions: StudySession[],
  subjectCatalog?: SubjectItem[]
): SubjectDistributionItem[] {
  if (sessions.length === 0) return [];

  const grouped = new Map<
    string,
    { display: string; subjectId?: string; minutes: number; count: number }
  >();
  let grandTotal = 0;

  for (const session of sessions) {
    const clean = session.subject.trim();
    const key = clean.toLowerCase();
    const existing = grouped.get(key);
    if (existing) {
      existing.minutes += session.minutes;
      existing.count += 1;
      if (!existing.subjectId && session.subjectId) {
        existing.subjectId = session.subjectId;
      }
    } else {
      grouped.set(key, {
        display: clean,
        subjectId: session.subjectId,
        minutes: session.minutes,
        count: 1,
      });
    }
    grandTotal += session.minutes;
  }

  return Array.from(grouped.values())
    .map((item) => {
      const meta = subjectCatalog
        ? findSubjectByNameOrId(subjectCatalog, {
            subject: item.display,
            subjectId: item.subjectId,
          })
        : undefined;
      const fallback = resolveDefaultAppearanceForSubject(item.display, meta?.category);
      return {
        subject: item.display,
        subjectId: meta?.id ?? item.subjectId,
        category: meta?.category ?? fallback.category,
        color: meta?.color ?? fallback.color,
        minutes: item.minutes,
        hours: Math.round((item.minutes / 60) * 100) / 100,
        percentage: grandTotal > 0 ? Math.round((item.minutes / grandTotal) * 1000) / 10 : 0,
        sessionsCount: item.count,
      };
    })
    .sort((a, b) => b.minutes - a.minutes || a.subject.localeCompare(b.subject));
}

export function calculateCategoryDistribution(
  sessions: StudySession[],
  subjectCatalog: SubjectItem[] = []
): CategoryDistributionItem[] {
  if (sessions.length === 0) return [];

  const grouped = new Map<
    string,
    { minutes: number; count: number; subjects: Set<string>; color?: string }
  >();
  let grandTotal = 0;

  for (const session of sessions) {
    const meta = findSubjectByNameOrId(subjectCatalog, {
      subject: session.subject,
      subjectId: session.subjectId,
    });
    const fallback = resolveDefaultAppearanceForSubject(session.subject, meta?.category);
    const category = meta?.category || fallback.category || 'Custom';
    const existing = grouped.get(category);
    if (existing) {
      existing.minutes += session.minutes;
      existing.count += 1;
      existing.subjects.add(session.subject.trim().toLowerCase());
    } else {
      grouped.set(category, {
        minutes: session.minutes,
        count: 1,
        subjects: new Set([session.subject.trim().toLowerCase()]),
        color: CATEGORY_DEFAULT_COLORS[category] ?? meta?.color ?? fallback.color,
      });
    }
    grandTotal += session.minutes;
  }

  return Array.from(grouped.entries())
    .map(([category, item]) => ({
      category,
      minutes: item.minutes,
      hours: Math.round((item.minutes / 60) * 100) / 100,
      percentage: grandTotal > 0 ? Math.round((item.minutes / grandTotal) * 1000) / 10 : 0,
      sessionsCount: item.count,
      subjectsCount: item.subjects.size,
      color: item.color ?? '#8B5CF6',
    }))
    .sort((a, b) => b.minutes - a.minutes || a.category.localeCompare(b.category));
}

export function calculateChapterDistribution(
  sessions: StudySession[],
  subjectFilter?: string
): ChapterDistributionItem[] {
  const cleanFilter = subjectFilter?.trim().toLowerCase();
  const grouped = new Map<
    string,
    { subject: string; chapterName: string; minutes: number; ratings: number[] }
  >();

  for (const session of sessions) {
    const chapterName = session.chapterName?.trim();
    if (!chapterName) continue;
    if (cleanFilter && cleanFilter !== 'all' && session.subject.trim().toLowerCase() !== cleanFilter) {
      continue;
    }
    const key = `${session.subject.trim().toLowerCase()}::${chapterName.toLowerCase()}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.minutes += session.minutes;
      existing.ratings.push(session.confidence);
    } else {
      grouped.set(key, {
        subject: session.subject.trim(),
        chapterName,
        minutes: session.minutes,
        ratings: [session.confidence],
      });
    }
  }

  return Array.from(grouped.values())
    .map((item) => {
      const avg = item.ratings.reduce((sum, r) => sum + r, 0) / item.ratings.length;
      return {
        subject: item.subject,
        chapterName: item.chapterName,
        minutes: item.minutes,
        hours: Math.round((item.minutes / 60) * 100) / 100,
        sessionsCount: item.ratings.length,
        averageConfidence: Math.round(avg * 100) / 100,
        lowestConfidence: Math.min(...item.ratings),
      };
    })
    .sort((a, b) => b.minutes - a.minutes || a.chapterName.localeCompare(b.chapterName));
}

export function calculateDailySevenDayTrend(
  sessions: StudySession[],
  referenceDate: string = getTodayLocalDate()
): DailyTrendPoint[] {
  const dates = getRollingSevenDayDates(referenceDate);
  const byDate = new Map<string, { minutes: number; count: number }>();
  for (const d of dates) {
    byDate.set(d, { minutes: 0, count: 0 });
  }

  for (const session of sessions) {
    const entry = byDate.get(session.date);
    if (entry) {
      entry.minutes += session.minutes;
      entry.count += 1;
    }
  }

  return dates.map((date) => {
    const entry = byDate.get(date) ?? { minutes: 0, count: 0 };
    return {
      date,
      label: formatMonthDay(date),
      shortDay: formatShortDay(date),
      minutes: entry.minutes,
      hours: Math.round((entry.minutes / 60) * 100) / 100,
      sessionsCount: entry.count,
    };
  });
}

export function calculateActiveStudyDaysInWeek(
  sessions: StudySession[],
  referenceDate: string = getTodayLocalDate()
): number {
  const activeDates = new Set(
    getRollingSevenDaySessions(sessions, referenceDate).map((s) => s.date)
  );
  return activeDates.size;
}

/**
 * Calculates consecutive calendar days with at least one recorded study session,
 * anchored at `referenceDate` (or yesterday if nothing has been logged today yet).
 */
export function calculateStudyStreak(
  sessions: StudySession[],
  referenceDate: string = getTodayLocalDate()
): { currentStreak: number; studiedToday: boolean; longestStreak: number } {
  if (sessions.length === 0) {
    return { currentStreak: 0, studiedToday: false, longestStreak: 0 };
  }

  const dateSet = new Set(sessions.map((s) => s.date));
  const sortedAsc = Array.from(dateSet).sort((a, b) => a.localeCompare(b));

  // Longest streak across all recorded dates
  let longestStreak = 0;
  let running = 0;
  for (let i = 0; i < sortedAsc.length; i += 1) {
    if (i === 0) {
      running = 1;
    } else {
      const gap = calendarDaysBetween(sortedAsc[i - 1], sortedAsc[i]);
      running = gap === 1 ? running + 1 : 1;
    }
    if (running > longestStreak) longestStreak = running;
  }

  const studiedToday = dateSet.has(referenceDate);
  // Check current active streak (starting today, or yesterday if today is not yet logged)
  const latestValid = sortedAsc.filter((d) => calendarDaysBetween(d, referenceDate) >= 0);
  if (latestValid.length === 0) {
    return { currentStreak: 0, studiedToday: false, longestStreak };
  }

  const mostRecent = latestValid[latestValid.length - 1];
  const gapFromRef = calendarDaysBetween(mostRecent, referenceDate);
  if (gapFromRef > 1) {
    return { currentStreak: 0, studiedToday: false, longestStreak };
  }

  let currentStreak = 1;
  for (let i = latestValid.length - 1; i > 0; i -= 1) {
    const gap = calendarDaysBetween(latestValid[i - 1], latestValid[i]);
    if (gap === 1) {
      currentStreak += 1;
    } else {
      break;
    }
  }

  return { currentStreak, studiedToday, longestStreak };
}

/**
 * Identifies the weakest subject based on the lowest recorded confidence rating.
 * When multiple sessions exist, uses the minimum recorded rating and exposes all
 * underlying ratings plus clear tie-breaking explanation.
 */
export function identifyWeakestSubject(
  sessions: StudySession[]
): WeakestSubjectResult | null {
  if (sessions.length === 0) return null;

  const grouped = new Map<string, { display: string; ratings: number[] }>();
  for (const session of sortSessionsNewestFirst(sessions)) {
    const clean = session.subject.trim();
    const key = clean.toLowerCase();
    const existing = grouped.get(key);
    if (existing) {
      existing.ratings.push(session.confidence);
    } else {
      grouped.set(key, { display: clean, ratings: [session.confidence] });
    }
  }

  const summaries = Array.from(grouped.values()).map((item) => {
    const lowest = Math.min(...item.ratings);
    const avg = item.ratings.reduce((sum, r) => sum + r, 0) / item.ratings.length;
    return {
      subject: item.display,
      lowestConfidence: lowest,
      averageConfidence: Math.round(avg * 100) / 100,
      ratings: item.ratings,
    };
  });

  // Sort by lowest recorded confidence asc, then lowest average confidence asc, then alphabetical
  summaries.sort(
    (a, b) =>
      a.lowestConfidence - b.lowestConfidence ||
      a.averageConfidence - b.averageConfidence ||
      a.subject.localeCompare(b.subject)
  );

  const weakest = summaries[0];
  const minRating = weakest.lowestConfidence;
  const tiedSubjects = summaries
    .filter((s) => s.lowestConfidence === minRating)
    .map((s) => s.subject);

  let explanation = `${weakest.subject} recorded the lowest confidence rating (${minRating}/5) across [${weakest.ratings.join(', ')}] (avg ${weakest.averageConfidence}/5).`;
  if (tiedSubjects.length > 1) {
    explanation = `${tiedSubjects.join(' and ')} tied at the lowest recorded confidence (${minRating}/5). ${weakest.subject} ranks first due to a lower average confidence (${weakest.averageConfidence}/5) across recorded sessions [${weakest.ratings.join(', ')}].`;
  }

  return {
    subject: weakest.subject,
    lowestConfidence: weakest.lowestConfidence,
    averageConfidence: weakest.averageConfidence,
    ratings: weakest.ratings,
    tiedSubjects,
    explanation,
  };
}

/**
 * Generates dynamic, data-driven Smart Alerts:
 * - Alert A: Any subject not studied for >= 3 calendar days (plus subjects with 0 logged sessions).
 * - Alert B: Weekly goal shortfall or goal-achieved confirmation.
 */
export function generateSmartAlerts(
  sessions: StudySession[],
  goal: StudyGoal,
  referenceDate: string = getTodayLocalDate(),
  trackedSubjects: string[] = [],
  subjectCatalog?: SubjectItem[]
): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const archivedKeys = new Set(
    (subjectCatalog ?? [])
      .filter((s) => s.status === 'archived')
      .map((s) => s.name.trim().toLowerCase())
  );
  const activeCatalogNames = subjectCatalog
    ? subjectCatalog.filter((s) => s.status === 'active').map((s) => s.name)
    : trackedSubjects;

  // Map latest study date per non-archived subject
  const latestBySubject = new Map<string, { display: string; latestDate: string }>();
  for (const session of sessions) {
    const clean = session.subject.trim();
    const key = clean.toLowerCase();
    if (archivedKeys.has(key)) continue;
    const existing = latestBySubject.get(key);
    if (!existing || session.date > existing.latestDate) {
      latestBySubject.set(key, { display: clean, latestDate: session.date });
    }
  }

  // Alert A1: Neglected subjects (>= 3 calendar days since last recorded session)
  const neglected: Array<{ subject: string; daysSince: number }> = [];
  for (const entry of latestBySubject.values()) {
    const daysSince = calendarDaysBetween(entry.latestDate, referenceDate);
    if (daysSince >= NEGLECT_THRESHOLD_DAYS) {
      neglected.push({ subject: entry.display, daysSince });
    }
  }
  neglected.sort((a, b) => b.daysSince - a.daysSince || a.subject.localeCompare(b.subject));

  for (const item of neglected) {
    alerts.push({
      id: `neglected-${item.subject.toLowerCase()}`,
      type: 'neglected_subject',
      severity: 'warning',
      title: `${item.subject} needs attention`,
      message: `You haven't studied ${item.subject} for ${item.daysSince} ${item.daysSince === 1 ? 'day' : 'days'}. Time to revise it!`,
      subject: item.subject,
      daysSinceLast: item.daysSince,
      actionLabel: `Log ${item.subject}`,
      actionPage: 'logger',
      actionSubject: item.subject,
    });
  }

  // Alert A2: Active tracked subjects that have never been studied
  for (const subj of activeCatalogNames) {
    const clean = subj.trim();
    if (clean && !latestBySubject.has(clean.toLowerCase())) {
      alerts.push({
        id: `unstarted-${clean.toLowerCase()}`,
        type: 'neglected_subject',
        severity: 'info',
        title: `No sessions for ${clean}`,
        message: `${clean} is in your active subjects with no recorded sessions yet. Log an initial session to start tracking.`,
        subject: clean,
        actionLabel: `Start ${clean}`,
        actionPage: 'logger',
        actionSubject: clean,
      });
    }
  }

  // Alert B: Weekly study goal status (rolling 7-day window)
  const weeklyActual = calculateWeeklyTotalMinutes(sessions, referenceDate);
  const remaining = calculateRemainingMinutes(weeklyActual, goal.weeklyTargetMinutes);
  const targetHours = formatHoursDecimal(goal.weeklyTargetMinutes);

  if (goal.weeklyTargetMinutes > 0) {
    if (remaining === 0 && weeklyActual >= goal.weeklyTargetMinutes) {
      alerts.push({
        id: 'weekly-goal-achieved',
        type: 'goal_achieved',
        severity: 'success',
        title: 'Weekly study goal reached',
        message: `You've logged ${formatHoursDecimal(weeklyActual)} hours in the last 7 days, meeting your ${targetHours}-hour weekly target!`,
        remainingMinutes: 0,
        actionLabel: 'View Analytics',
        actionPage: 'analytics',
      });
    } else {
      const remainingHours = formatHoursDecimal(remaining);
      alerts.push({
        id: 'weekly-goal-shortfall',
        type: 'weekly_goal',
        severity: 'info',
        title: 'Weekly target progress',
        message: `You're ${remainingHours} ${remainingHours === '1' ? 'hour' : 'hours'} short of this week's ${targetHours}-hour goal.`,
        remainingMinutes: remaining,
        actionLabel: 'Log Study Session',
        actionPage: 'logger',
      });
    }
  }

  return alerts;
}

/**
 * STUDY SIGNAL ENGINE
 * Transparent, deterministic 0-100 revision priority scoring model:
 * - Confidence Factor (40 pts max): 60% lowest recorded confidence + 40% average confidence.
 * - Study Recency Factor (35 pts max): calendar days since last recorded session (capped at 7 days = 35 pts).
 * - Study Frequency Factor (25 pts max): session cadence in last 14 days (15 pts) + 7-day volume balance (10 pts).
 * Higher score = higher revision priority.
 */
export function computeStudySignals(
  sessions: StudySession[],
  referenceDate: string = getTodayLocalDate(),
  trackedSubjects: string[] = [],
  subjectCatalog?: SubjectItem[]
): SubjectSignal[] {
  const archivedKeys = new Set(
    (subjectCatalog ?? [])
      .filter((s) => s.status === 'archived')
      .map((s) => s.name.trim().toLowerCase())
  );
  const activeCatalogNames = subjectCatalog
    ? subjectCatalog.filter((s) => s.status === 'active').map((s) => s.name)
    : trackedSubjects;

  const allSubjects = getAllKnownSubjects(sessions, activeCatalogNames).filter(
    (name) => !archivedKeys.has(name.trim().toLowerCase())
  );
  if (allSubjects.length === 0) return [];

  const totalWeeklyMinutes = calculateWeeklyTotalMinutes(sessions, referenceDate);
  const activeSubjectCount = Math.max(1, allSubjects.length);
  const fairShareWeeklyMinutes = Math.max(60, totalWeeklyMinutes / activeSubjectCount);

  const allSorted = sortSessionsNewestFirst(sessions);
  const signals: SubjectSignal[] = [];

  for (const subjectName of allSubjects) {
    const subjectMeta = subjectCatalog
      ? findSubjectByNameOrId(subjectCatalog, { subject: subjectName })
      : undefined;
    const appearance = resolveDefaultAppearanceForSubject(subjectName, subjectMeta?.category);

    const subjectSessions = allSorted.filter(
      (s) => s.subject.trim().toLowerCase() === subjectName.toLowerCase()
    );

    const chaptersStudied = Array.from(
      new Set(
        subjectSessions
          .map((s) => s.chapterName?.trim())
          .filter((c): c is string => Boolean(c))
      )
    );
    const availableChapters = Array.from(
      new Set([
        ...(subjectMeta?.chapters.map((c) => c.name) ?? []),
        ...chaptersStudied,
      ])
    );

    if (subjectSessions.length === 0) {
      signals.push({
        subject: subjectName,
        subjectId: subjectMeta?.id,
        category: subjectMeta?.category ?? appearance.category,
        color: subjectMeta?.color ?? appearance.color,
        icon: subjectMeta?.icon ?? appearance.icon,
        chaptersStudied: [],
        availableChapters,
        priorityScore: 50,
        priorityLevel: 'medium',
        priorityLabel: 'Medium priority',
        dataSufficiency: 'no_data',
        latestStudyDate: null,
        daysSinceLastStudy: null,
        minutesLast7Days: 0,
        totalMinutesAllTime: 0,
        sessionCountLast14Days: 0,
        totalSessionCount: 0,
        lowestConfidence: null,
        averageConfidence: null,
        latestConfidence: null,
        confidenceRatings: [],
        factorBreakdown: {
          confidencePoints: 20,
          recencyPoints: 18,
          frequencyPoints: 12,
        },
        reasons: [
          'Insufficient data: no study sessions recorded for this subject yet.',
          'Provisional baseline score assigned until an initial session is logged.',
        ],
        recommendedAction: `Log a 30–45 minute baseline session for ${subjectName} and rate your confidence.`,
        supportingSessions: [],
      });
      continue;
    }

    const ratings = subjectSessions.map((s) => s.confidence);
    const lowestConfidence = Math.min(...ratings);
    const averageConfidence =
      Math.round((ratings.reduce((sum, r) => sum + r, 0) / ratings.length) * 100) / 100;
    const latestConfidence = subjectSessions[0].confidence;

    const latestStudyDate = subjectSessions[0].date;
    const daysSinceLastStudy = Math.max(0, calendarDaysBetween(latestStudyDate, referenceDate));

    const minutesLast7Days = subjectSessions
      .filter((s) => isWithinLastSevenDays(s.date, referenceDate))
      .reduce((sum, s) => sum + s.minutes, 0);

    const totalMinutesAllTime = subjectSessions.reduce((sum, s) => sum + s.minutes, 0);

    const sessionCountLast14Days = subjectSessions.filter((s) => {
      const diff = calendarDaysBetween(s.date, referenceDate);
      return diff >= 0 && diff <= 13;
    }).length;

    // 1. Confidence Factor (0..40)
    const effectiveConfidence = 0.6 * lowestConfidence + 0.4 * averageConfidence;
    const confidenceDeficit = (5 - effectiveConfidence) / 4; // 0 when 5, 1 when 1
    const confidencePoints = Math.round(confidenceDeficit * 40 * 10) / 10;

    // 2. Recency Factor (0..35)
    const recencyRatio = Math.min(daysSinceLastStudy, 7) / 7;
    const recencyPoints = Math.round(recencyRatio * 35 * 10) / 10;

    // 3. Frequency & Balance Factor (0..25)
    const cadenceDeficit = 1 - Math.min(sessionCountLast14Days / 4, 1); // 4+ sessions in 14d = 0 deficit
    const volumeDeficit = 1 - Math.min(minutesLast7Days / fairShareWeeklyMinutes, 1);
    const frequencyPoints = Math.round((cadenceDeficit * 15 + volumeDeficit * 10) * 10) / 10;

    const priorityScore = Math.min(
      100,
      Math.max(0, Math.round(confidencePoints + recencyPoints + frequencyPoints))
    );

    const priorityLevel =
      priorityScore >= 65 ? 'high' : priorityScore >= 35 ? 'medium' : 'on_track';
    const priorityLabel =
      priorityLevel === 'high'
        ? 'High priority'
        : priorityLevel === 'medium'
          ? 'Medium priority'
          : 'On track';

    const dataSufficiency = subjectSessions.length < 2 ? 'limited' : 'sufficient';

    const reasons: string[] = [];
    if (lowestConfidence <= 2) {
      reasons.push(
        `Low recorded confidence: lowest rating ${lowestConfidence}/5 (average ${averageConfidence}/5).`
      );
    } else if (averageConfidence < 3.5) {
      reasons.push(
        `Moderate confidence rating (average ${averageConfidence}/5) indicates room to strengthen recall.`
      );
    } else {
      reasons.push(
        `Solid confidence ratings (average ${averageConfidence}/5, lowest ${lowestConfidence}/5).`
      );
    }

    if (daysSinceLastStudy >= NEGLECT_THRESHOLD_DAYS) {
      reasons.push(
        `No study activity for ${daysSinceLastStudy} calendar days (exceeds ${NEGLECT_THRESHOLD_DAYS}-day threshold).`
      );
    } else if (daysSinceLastStudy === 0) {
      reasons.push('Studied today — recency score is low.');
    } else {
      reasons.push(
        `Last studied ${daysSinceLastStudy} ${daysSinceLastStudy === 1 ? 'day' : 'days'} ago (${latestStudyDate}).`
      );
    }

    if (sessionCountLast14Days <= 1) {
      reasons.push(
        `Low study frequency: only ${sessionCountLast14Days} session recorded in the past 14 days.`
      );
    } else {
      reasons.push(
        `${sessionCountLast14Days} sessions logged in the past 14 days (${formatMinutesAsHoursMinutes(minutesLast7Days)} in the last 7 days).`
      );
    }

    if (dataSufficiency === 'limited') {
      reasons.push(
        'Limited data notice: based on 1 recorded session; confidence trends stabilize after 2+ sessions.'
      );
    }

    let recommendedAction: string;
    if (priorityLevel === 'high') {
      if (daysSinceLastStudy >= NEGLECT_THRESHOLD_DAYS) {
        recommendedAction = `Schedule a 45-minute active recall session for ${subjectName} today to address both the ${daysSinceLastStudy}-day gap and ${lowestConfidence}/5 confidence.`;
      } else {
        recommendedAction = `Dedicate your next 45-minute block to targeted practice problems in ${subjectName} to raise confidence from ${lowestConfidence}/5.`;
      }
    } else if (priorityLevel === 'medium') {
      if (daysSinceLastStudy >= NEGLECT_THRESHOLD_DAYS) {
        recommendedAction = `Run a 30-minute refresher session in ${subjectName} soon to prevent retention decay after ${daysSinceLastStudy} days away.`;
      } else {
        recommendedAction = `Maintain steady momentum in ${subjectName} with a 30-minute spaced review session this week.`;
      }
    } else {
      recommendedAction = `${subjectName} is on track. Keep light spaced repetition (20–30 minutes) later this week.`;
    }

    signals.push({
      subject: subjectName,
      subjectId: subjectMeta?.id,
      category: subjectMeta?.category ?? appearance.category,
      color: subjectMeta?.color ?? appearance.color,
      icon: subjectMeta?.icon ?? appearance.icon,
      chaptersStudied,
      availableChapters,
      priorityScore,
      priorityLevel,
      priorityLabel,
      dataSufficiency,
      latestStudyDate,
      daysSinceLastStudy,
      minutesLast7Days,
      totalMinutesAllTime,
      sessionCountLast14Days,
      totalSessionCount: subjectSessions.length,
      lowestConfidence,
      averageConfidence,
      latestConfidence,
      confidenceRatings: ratings,
      factorBreakdown: {
        confidencePoints,
        recencyPoints,
        frequencyPoints,
      },
      reasons,
      recommendedAction,
      supportingSessions: subjectSessions,
    });
  }

  return signals.sort(
    (a, b) =>
      b.priorityScore - a.priorityScore ||
      (b.daysSinceLastStudy ?? 0) - (a.daysSinceLastStudy ?? 0) ||
      a.subject.localeCompare(b.subject)
  );
}

/**
 * EXPLAINABLE STUDY COACH
 * Deterministic, data-backed revision coaching using strictly recorded sessions and goals.
 */
export function generateCoachInsights(
  sessions: StudySession[],
  goal: StudyGoal,
  signals: SubjectSignal[],
  referenceDate: string = getTodayLocalDate()
): CoachInsight[] {
  if (sessions.length === 0) {
    return [
      {
        id: 'coach-empty',
        category: 'consistency',
        priority: 'medium',
        title: 'Log your first study session to unlock coaching',
        recommendation:
          'Record at least one session with a subject, duration, and 1–5 confidence rating. StudySprint AI will analyze your time distribution and confidence gaps automatically.',
        evidence: '0 recorded sessions in local storage.',
      },
    ];
  }

  const insights: CoachInsight[] = [];
  const weakest = identifyWeakestSubject(sessions);
  const weeklySessions = getRollingSevenDaySessions(sessions, referenceDate);
  const weeklyDistribution = calculateSubjectDistribution(weeklySessions);
  const weeklyTotal = calculateWeeklyTotalMinutes(sessions, referenceDate);
  const remaining = calculateRemainingMinutes(weeklyTotal, goal.weeklyTargetMinutes);
  const streak = calculateStudyStreak(sessions, referenceDate);

  // 1. Low confidence insight
  if (weakest && weakest.lowestConfidence <= 3) {
    insights.push({
      id: 'coach-low-confidence',
      category: 'confidence',
      priority: weakest.lowestConfidence <= 2 ? 'high' : 'medium',
      title: `Prioritize ${weakest.subject} for active revision`,
      recommendation: `Your lowest recorded confidence is ${weakest.lowestConfidence}/5 in ${weakest.subject}. Allocate a focused 45-minute practice session to the topics you rated lowest before moving to higher-confidence subjects.`,
      evidence: weakest.explanation,
      suggestedSubject: weakest.subject,
      suggestedMinutes: 45,
    });
  }

  // 2. Neglected subjects insight
  const neglectedSignals = signals.filter(
    (s) => s.daysSinceLastStudy !== null && s.daysSinceLastStudy >= NEGLECT_THRESHOLD_DAYS
  );
  if (neglectedSignals.length > 0) {
    const topNeglected = neglectedSignals[0];
    insights.push({
      id: 'coach-neglect',
      category: 'neglect',
      priority: 'high',
      title: `Revisit ${topNeglected.subject} after a ${topNeglected.daysSinceLastStudy}-day gap`,
      recommendation: `You haven't studied ${topNeglected.subject} in ${topNeglected.daysSinceLastStudy} calendar days. Even a 30-minute retrieval check will stop knowledge decay and restore recency.`,
      evidence: `Last recorded ${topNeglected.subject} session: ${topNeglected.latestStudyDate} (${topNeglected.daysSinceLastStudy} days ago).`,
      suggestedSubject: topNeglected.subject,
      suggestedMinutes: 30,
    });
  }

  // 3. Weekly time distribution comparison (highest vs lowest studied subject)
  if (weeklyDistribution.length >= 2) {
    const topSubject = weeklyDistribution[0];
    const bottomSubject = weeklyDistribution[weeklyDistribution.length - 1];
    if (topSubject.minutes >= bottomSubject.minutes * 1.5 && topSubject.minutes - bottomSubject.minutes >= 30) {
      insights.push({
        id: 'coach-distribution',
        category: 'distribution',
        priority: 'medium',
        title: `Rebalance time toward ${bottomSubject.subject}`,
        recommendation: `You have spent ${formatMinutesAsHoursMinutes(bottomSubject.minutes)} studying ${bottomSubject.subject} compared with ${formatMinutesAsHoursMinutes(topSubject.minutes)} on ${topSubject.subject} this week. Consider allocating your next revision session to ${bottomSubject.subject}.`,
        evidence: `Rolling 7-day distribution: ${topSubject.subject} (${topSubject.percentage}% of weekly time) vs ${bottomSubject.subject} (${bottomSubject.percentage}% of weekly time).`,
        suggestedSubject: bottomSubject.subject,
        suggestedMinutes: 45,
      });
    }
  }

  // 4. Weekly goal pacing insight
  if (goal.weeklyTargetMinutes > 0) {
    if (remaining === 0) {
      insights.push({
        id: 'coach-goal-met',
        category: 'goal',
        priority: 'positive',
        title: 'Weekly study-hour goal achieved',
        recommendation: `You have completed ${formatHoursDecimal(weeklyTotal)}h against your ${formatHoursDecimal(goal.weeklyTargetMinutes)}h weekly target. Use extra sessions for light spaced review of high-priority subjects.`,
        evidence: `${weeklySessions.length} sessions totaling ${formatMinutesAsHoursMinutes(weeklyTotal)} in the last 7 calendar days.`,
      });
    } else {
      const suggestedSessionsCount = Math.max(1, Math.ceil(remaining / 45));
      insights.push({
        id: 'coach-goal-pace',
        category: 'goal',
        priority: remaining > goal.weeklyTargetMinutes * 0.5 ? 'high' : 'medium',
        title: `Close your ${formatHoursDecimal(remaining)}h weekly goal gap`,
        recommendation: `You need ${formatMinutesAsHoursMinutes(remaining)} more in the rolling 7-day window to hit your ${formatHoursDecimal(goal.weeklyTargetMinutes)}h goal. That equals about ${suggestedSessionsCount} focused 45-minute ${suggestedSessionsCount === 1 ? 'session' : 'sessions'}.`,
        evidence: `Actual 7-day total: ${formatMinutesAsHoursMinutes(weeklyTotal)} / Target: ${formatMinutesAsHoursMinutes(goal.weeklyTargetMinutes)}.`,
      });
    }
  }

  // 5. Study consistency / streak insight
  const activeDays = calculateActiveStudyDaysInWeek(sessions, referenceDate);
  if (streak.currentStreak >= 3) {
    insights.push({
      id: 'coach-streak-positive',
      category: 'consistency',
      priority: 'positive',
      title: `${streak.currentStreak}-day study streak active`,
      recommendation: `You have studied on ${activeDays} of the last 7 days with a ${streak.currentStreak}-day consecutive streak. Keep sessions shorter on busy days rather than breaking the daily habit.`,
      evidence: `Active days in rolling 7-day window: ${activeDays}/7. Studied today: ${streak.studiedToday ? 'Yes' : 'Not yet'}.`,
    });
  } else {
    insights.push({
      id: 'coach-consistency-build',
      category: 'consistency',
      priority: 'medium',
      title: 'Build multi-day study consistency',
      recommendation: `You have studied on ${activeDays} of the last 7 days. Aim for at least 25–30 minutes daily across alternating subjects to strengthen long-term retention.`,
      evidence: `Current consecutive streak: ${streak.currentStreak} ${streak.currentStreak === 1 ? 'day' : 'days'} (longest recorded: ${streak.longestStreak} days).`,
    });
  }

  return insights;
}

export function computeStudyMilestones(
  sessions: StudySession[],
  goal: StudyGoal,
  referenceDate: string = getTodayLocalDate()
): StudyMilestone[] {
  const weeklyMinutes = calculateWeeklyTotalMinutes(sessions, referenceDate);
  const streak = calculateStudyStreak(sessions, referenceDate);
  const subjectsCount = getAllKnownSubjects(sessions).length;
  const goalProgress = calculateWeeklyGoalProgress(weeklyMinutes, goal.weeklyTargetMinutes);

  return [
    {
      id: 'milestone-first-session',
      title: 'First Session Recorded',
      description: 'Begin tracking your study habits with structured confidence logging.',
      achieved: sessions.length >= 1,
      progressText: `${Math.min(sessions.length, 1)}/1 session`,
    },
    {
      id: 'milestone-multi-subject',
      title: 'Balanced Curriculum',
      description: 'Track study activity across at least 3 distinct subjects.',
      achieved: subjectsCount >= 3,
      progressText: `${Math.min(subjectsCount, 3)}/3 subjects`,
    },
    {
      id: 'milestone-3-day-streak',
      title: '3-Day Consistency',
      description: 'Maintain 3 consecutive calendar days of logged study.',
      achieved: streak.longestStreak >= 3,
      progressText: `${Math.min(streak.longestStreak, 3)}/3 days`,
    },
    {
      id: 'milestone-weekly-goal',
      title: 'Weekly Goal Complete',
      description: 'Reach 100% of your rolling 7-day study hours target.',
      achieved: goal.weeklyTargetMinutes > 0 && weeklyMinutes >= goal.weeklyTargetMinutes,
      progressText: `${Math.round(goalProgress)}%`,
    },
  ];
}
