import type {
  AchievementBadge,
  CoachInsight,
  LevelInfo,
  SmartAlert,
  StudyGoal,
  StudySession,
  SubjectSignal,
  WeakestSubjectResult,
} from '../types/study';
import { formatHoursDecimal, formatMinutesAsHoursMinutes } from './dateUtils';

export interface SprintBotStudyContext {
  todayDate: string;
  sessionCount: number;
  weeklyTotalMinutes: number;
  weeklyTargetMinutes: number;
  weeklyGoalProgress: number;
  weeklyRemainingMinutes: number;
  activeDaysThisWeek: number;
  streak: { currentStreak: number; longestStreak: number; studiedToday: boolean };
  weakestSubject: WeakestSubjectResult | null;
  signals: SubjectSignal[];
  alerts: SmartAlert[];
  coachInsights: CoachInsight[];
  levelInfo: LevelInfo;
  earnedBadgesCount: number;
  badges: AchievementBadge[];
  recentSubjects: string[];
}

export interface SprintBotReply {
  text: string;
  suggestions: string[];
  mode: 'local' | 'ai';
}

export const DEFAULT_SPRINTBOT_SUGGESTIONS: string[] = [
  'How do I log a study session?',
  'How am I progressing this week?',
  'Which subject needs revision?',
  'Explain my Revision Radar.',
  'How do XP and achievements work?',
];

export function buildStudyContextSummary(
  sessions: StudySession[],
  goal: StudyGoal,
  weeklyTotalMinutes: number,
  weeklyGoalProgress: number,
  weeklyRemainingMinutes: number,
  activeDaysThisWeek: number,
  streak: { currentStreak: number; longestStreak: number; studiedToday: boolean },
  weakestSubject: WeakestSubjectResult | null,
  signals: SubjectSignal[],
  alerts: SmartAlert[],
  coachInsights: CoachInsight[],
  levelInfo: LevelInfo,
  badges: AchievementBadge[],
  todayDate: string
): SprintBotStudyContext {
  const recentSubjects = Array.from(new Set(sessions.slice(0, 6).map((s) => s.subject)));
  return {
    todayDate,
    sessionCount: sessions.length,
    weeklyTotalMinutes,
    weeklyTargetMinutes: goal.weeklyTargetMinutes,
    weeklyGoalProgress,
    weeklyRemainingMinutes,
    activeDaysThisWeek,
    streak,
    weakestSubject,
    signals,
    alerts,
    coachInsights,
    levelInfo,
    earnedBadgesCount: badges.filter((b) => b.earned).length,
    badges,
    recentSubjects,
  };
}

export function serializeContextForServer(ctx: SprintBotStudyContext): Record<string, unknown> {
  return {
    todayDate: ctx.todayDate,
    sessionCount: ctx.sessionCount,
    weeklyHoursStudied: formatHoursDecimal(ctx.weeklyTotalMinutes),
    weeklyTotalMinutes: ctx.weeklyTotalMinutes,
    weeklyGoalHours: formatHoursDecimal(ctx.weeklyTargetMinutes),
    weeklyGoalProgressPercent: ctx.weeklyGoalProgress,
    weeklyRemainingMinutes: ctx.weeklyRemainingMinutes,
    activeDaysThisWeek: ctx.activeDaysThisWeek,
    streak: ctx.streak,
    weakestSubject: ctx.weakestSubject
      ? {
          subject: ctx.weakestSubject.subject,
          lowestConfidence: ctx.weakestSubject.lowestConfidence,
          averageConfidence: ctx.weakestSubject.averageConfidence,
        }
      : null,
    topSignals: ctx.signals.slice(0, 5).map((s) => ({
      subject: s.subject,
      priorityScore: s.priorityScore,
      priorityLabel: s.priorityLabel,
      daysSinceLastStudy: s.daysSinceLastStudy,
      minutesLast7Days: s.minutesLast7Days,
      lowestConfidence: s.lowestConfidence,
      averageConfidence: s.averageConfidence,
    })),
    neglectedSubjects: ctx.alerts
      .filter((a) => a.type === 'neglected_subject' && a.daysSinceLast !== undefined)
      .map((a) => ({ subject: a.subject, daysSinceLast: a.daysSinceLast })),
    level: {
      level: ctx.levelInfo.level,
      title: ctx.levelInfo.title,
      totalXp: ctx.levelInfo.totalXp,
      xpNeededForNextLevel: ctx.levelInfo.xpNeededForNextLevel,
    },
    earnedBadges: ctx.badges.filter((b) => b.earned).map((b) => b.title),
    lockedBadges: ctx.badges
      .filter((b) => !b.earned)
      .map((b) => ({ title: b.title, progress: b.progressText })),
  };
}

export function generateLocalSprintBotReply(
  rawQuery: string,
  ctx: SprintBotStudyContext
): SprintBotReply {
  const q = rawQuery.trim().toLowerCase();

  // A. WEBSITE GUIDE INTENTS
  if (
    (q.includes('how') || q.includes('where')) &&
    (q.includes('add') || q.includes('log') || q.includes('record')) &&
    q.includes('session')
  ) {
    return {
      mode: 'local',
      text: 'Open Study Logger from the left navigation rail (or click the "Log Session" button in the top header). Pick your study date, subject, positive minutes studied, and 1–5 confidence rating, then click "Save Study Session". All dashboard totals, charts, XP, and alerts update right away.',
      suggestions: ['Where can I see my study history?', 'How does the focus timer work?', 'How are XP points calculated?'],
    };
  }

  if (q.includes('history') || q.includes('edit') || q.includes('delete') || q.includes('filter')) {
    return {
      mode: 'local',
      text: 'Open Study History from the navigation rail to view all saved sessions newest-first. You can search by subject or notes, filter by subject or date range, and edit or delete any record. You can also use Quick Edit directly on Recent Study Sessions on the Command Dashboard.',
      suggestions: ['How many hours did I study this week?', 'What does Revision Radar mean?'],
    };
  }

  if (q.includes('set') && (q.includes('goal') || q.includes('target'))) {
    return {
      mode: 'local',
      text: 'Go to Weekly Goals (or Settings) in the navigation rail, enter your desired weekly target in hours, and click "Save Weekly Goal". Your progress bar evaluates all sessions inside the rolling 7-day window (today plus the previous 6 days).',
      suggestions: ['How close am I to my weekly goal?', 'How do I unlock badges?'],
    };
  }

  if (q.includes('subject') && (q.includes('add') || q.includes('manage') || q.includes('custom') || q.includes('archive') || q.includes('chapter') || q.includes('library'))) {
    return {
      mode: 'local',
      text: 'Open Subjects from the navigation rail to browse the Prebuilt Subject Library, create unlimited custom subjects with colors and icons, organize optional chapters and topics, or archive subjects safely while keeping all historical sessions intact. You can also create a new subject inline inside Study Logger.',
      suggestions: ['How do I log a study session?', 'Which subject needs revision?', 'Explain my Revision Radar.'],
    };
  }

  if (q.includes('revision radar') || q.includes('signal engine') || q.includes('priority score')) {
    const topSig = ctx.signals[0];
    const topSnippet = topSig
      ? ` Right now your top priority on the radar is ${topSig.subject} (${topSig.priorityScore}/100 · ${topSig.priorityLabel}).`
      : '';
    return {
      mode: 'local',
      text: `Revision Radar ranks every subject from 0 to 100 using the deterministic Study Signal Engine: 40% Confidence Deficit (lowest + average confidence), 35% Study Recency (days since last session, capped at 7 days), and 25% Study Frequency & Weekly Balance.${topSnippet}`,
      suggestions: ['Which subject needs revision?', 'What should I focus on next?', 'How am I progressing this week?'],
    };
  }

  if (q.includes('xp') && (q.includes('achievement') || q.includes('badge'))) {
    const earnedNames = ctx.badges.filter((b) => b.earned).map((b) => b.title);
    const nextLocked = ctx.badges.find((b) => !b.earned);
    return {
      mode: 'local',
      text: `You have ${ctx.levelInfo.totalXp} XP (Level ${ctx.levelInfo.level}: ${ctx.levelInfo.title}) and ${ctx.earnedBadgesCount} of ${ctx.badges.length} badges${
        earnedNames.length > 0 ? ` (${earnedNames.join(', ')})` : ''
      }. You earn +10 XP per new session, +20 XP first-session bonus, +20 XP for 3 active days in a week, +15 XP for recommendation sessions, +40 XP for a 7-day streak, and +50 XP for hitting your weekly goal.${
        nextLocked ? ` Next badge: ${nextLocked.title} (${nextLocked.progressText}).` : ''
      }`,
      suggestions: ['How am I progressing this week?', 'Which subject needs revision?'],
    };
  }

  if (q.includes('xp') || q.includes('level') || q.includes('points')) {
    return {
      mode: 'local',
      text: `You currently have ${ctx.levelInfo.totalXp} XP (Level ${ctx.levelInfo.level}: ${ctx.levelInfo.title}). You earn +10 XP per new session, +20 XP first-session bonus, +20 XP for studying 3 days in a week, +15 XP per revision recommendation completed, +40 XP for a 7-day streak, and +50 XP for hitting your weekly goal. Anti-abuse checks prevent duplicate XP from edits or delete-and-recreate cycles.`,
      suggestions: ['How do I unlock badges?', 'What is my current study streak?'],
    };
  }

  if (q.includes('badge') || q.includes('achievement')) {
    const earnedNames = ctx.badges.filter((b) => b.earned).map((b) => b.title);
    const nextLocked = ctx.badges.find((b) => !b.earned);
    return {
      mode: 'local',
      text: `You have unlocked ${ctx.earnedBadgesCount} of ${ctx.badges.length} badges${
        earnedNames.length > 0 ? ` (${earnedNames.join(', ')})` : ''
      }. Open Achievements in the navigation rail to track progress on locked badges${
        nextLocked ? ` — next up: ${nextLocked.title} (${nextLocked.progressText})` : ''
      }.`,
      suggestions: ['How do XP and achievements work?', 'How does the focus timer work?'],
    };
  }

  if (q.includes('analytics') || q.includes('chart')) {
    return {
      mode: 'local',
      text: 'Visit Learning Analytics in the navigation rail for subject time distribution (Last 7 Days or All Time), your 7-day daily study trend, confidence analysis comparing lowest vs average scores, Revision Priority Comparison, and study milestones.',
      suggestions: ['How many hours did I study this week?', 'Which subject needs more revision?'],
    };
  }

  if (q.includes('timer') || q.includes('pomodoro') || q.includes('focus')) {
    return {
      mode: 'local',
      text: 'Open Focus Timer from the navigation rail (or use the timer panel inside Study Logger). Choose a preset block or live stopwatch, run your session, and save the completed duration with subject & confidence. Completing 5 Focus Timer sessions unlocks the FOCUS MASTER badge.',
      suggestions: ['How do I unlock badges?', 'What should I focus on next?'],
    };
  }

  // B. STUDY DATA ASSISTANT INTENTS
  if (
    q.includes('how many hours') ||
    q.includes('studied this week') ||
    q.includes('study time') ||
    q.includes('weekly total') ||
    q.includes('progressing') ||
    q.includes('progress this week')
  ) {
    if (ctx.sessionCount === 0) {
      return {
        mode: 'local',
        text: 'You have not logged any study sessions yet. Add your first session in Study Logger to start tracking your rolling 7-day hours.',
        suggestions: ['How do I log a study session?', 'How do I set my weekly goal?'],
      };
    }
    const streakNote =
      ctx.streak.currentStreak > 0 ? ` Current streak: ${ctx.streak.currentStreak} days.` : '';
    return {
      mode: 'local',
      text: `In the rolling 7-day window, you have studied ${formatHoursDecimal(
        ctx.weeklyTotalMinutes
      )} hours (${formatMinutesAsHoursMinutes(ctx.weeklyTotalMinutes)}) across ${
        ctx.activeDaysThisWeek
      } active ${ctx.activeDaysThisWeek === 1 ? 'day' : 'days'}, which is ${
        ctx.weeklyGoalProgress
      }% of your ${formatHoursDecimal(ctx.weeklyTargetMinutes)}-hour weekly target.${streakNote}`,
      suggestions: ['Which subject needs revision?', 'How close am I to my weekly goal?', 'Explain my Revision Radar.'],
    };
  }

  if (
    q.includes('close') && (q.includes('goal') || q.includes('target')) ||
    q.includes('weekly goal') ||
    q.includes('remaining')
  ) {
    if (ctx.weeklyTargetMinutes <= 0) {
      return {
        mode: 'local',
        text: 'Your weekly goal is not set yet. Visit Weekly Goals to configure a target.',
        suggestions: ['How do I set my weekly goal?'],
      };
    }
    if (ctx.weeklyRemainingMinutes === 0) {
      return {
        mode: 'local',
        text: `You have already reached your ${formatHoursDecimal(
          ctx.weeklyTargetMinutes
        )}-hour weekly goal with ${formatHoursDecimal(
          ctx.weeklyTotalMinutes
        )} hours logged in the last 7 days!`,
        suggestions: ['What should I focus on next?', 'What is my current study streak?'],
      };
    }
    return {
      mode: 'local',
      text: `You are ${formatHoursDecimal(
        ctx.weeklyRemainingMinutes
      )} hours (${formatMinutesAsHoursMinutes(
        ctx.weeklyRemainingMinutes
      )}) away from this week's ${formatHoursDecimal(
        ctx.weeklyTargetMinutes
      )}-hour target (currently at ${ctx.weeklyGoalProgress}%).`,
      suggestions: ['What should I focus on next?', 'How many hours did I study this week?'],
    };
  }

  if (q.includes('neglect') || q.includes('missed') || q.includes('overdue') || q.includes('haven\'t studied')) {
    const neglected = ctx.alerts.filter(
      (a) => a.type === 'neglected_subject' && a.daysSinceLast !== undefined
    );
    if (neglected.length === 0) {
      return {
        mode: 'local',
        text:
          ctx.sessionCount === 0
            ? 'No subjects have been logged yet, so there are no neglected-subject alerts.'
            : 'Great balance — none of your studied subjects have gone 3 or more days without a session.',
        suggestions: ['What should I focus on next?', 'Which subject needs more revision?'],
      };
    }
    const list = neglected
      .map((a) => `${a.subject} (${a.daysSinceLast} days ago)`)
      .join(', ');
    return {
      mode: 'local',
      text: `Neglected subjects (3+ calendar days since last study): ${list}. Logging even a 30-minute refresher session will clear this alert and raise recency.`,
      suggestions: ['What should I focus on next?', 'How many hours did I study this week?'],
    };
  }

  if (
    q.includes('weakest') ||
    q.includes('lowest confidence') ||
    q.includes('more revision') ||
    q.includes('need revision') ||
    q.includes('needs revision') ||
    q.includes('should i revise')
  ) {
    if (!ctx.weakestSubject && ctx.signals.length === 0) {
      return {
        mode: 'local',
        text: 'Log at least one study session with a 1–5 confidence rating so I can identify which subject needs revision most.',
        suggestions: ['How do I log a study session?'],
      };
    }
    const topSignal = ctx.signals[0];
    if (topSignal && ctx.weakestSubject && topSignal.subject !== ctx.weakestSubject.subject) {
      return {
        mode: 'local',
        text: `Top Revision Radar priority is ${topSignal.subject} (${topSignal.priorityScore}/100 · ${topSignal.priorityLabel}): ${topSignal.recommendedAction} Meanwhile, your lowest recorded confidence is in ${ctx.weakestSubject.subject}: ${ctx.weakestSubject.explanation}`,
        suggestions: ['Explain my Revision Radar.', 'How am I progressing this week?'],
      };
    }
    if (ctx.weakestSubject) {
      return {
        mode: 'local',
        text: `${ctx.weakestSubject.subject} currently needs the most revision support: ${ctx.weakestSubject.explanation}`,
        suggestions: ['Explain my Revision Radar.', 'Which subject have I neglected?'],
      };
    }
    return {
      mode: 'local',
      text: `${topSignal.subject} needs revision next (Priority ${topSignal.priorityScore}/100): ${topSignal.recommendedAction}`,
      suggestions: ['Explain my Revision Radar.', 'How am I progressing this week?'],
    };
  }

  if (q.includes('streak') || q.includes('consecutive')) {
    const msg =
      ctx.streak.currentStreak === 0
        ? `Your active streak is 0 days (longest recorded: ${ctx.streak.longestStreak} days). Log a session today to start a new streak!`
        : `Your current study streak is ${ctx.streak.currentStreak} consecutive ${
            ctx.streak.currentStreak === 1 ? 'day' : 'days'
          } (longest streak: ${ctx.streak.longestStreak} days). ${
            ctx.streak.studiedToday
              ? 'You have already logged a session today.'
              : 'Log a session today to extend your streak!'
          }`;
    return {
      mode: 'local',
      text: msg,
      suggestions: ['How many hours did I study this week?', 'How do I unlock badges?'],
    };
  }

  if (
    q.includes('focus on next') ||
    q.includes('what next') ||
    q.includes('priorit') ||
    q.includes('recommend') ||
    q.includes('motivat')
  ) {
    if (ctx.signals.length === 0) {
      return {
        mode: 'local',
        text: 'Start by logging your first study session in Study Logger. Once you have at least one record, Revision Radar and I will calculate your exact priority subject.',
        suggestions: ['How do I add a study session?', 'How are XP points calculated?'],
      };
    }
    const top = ctx.signals[0];
    const parts: string[] = [
      `You have made steady progress this week (${formatHoursDecimal(
        ctx.weeklyTotalMinutes
      )}h logged, Level ${ctx.levelInfo.level} ${ctx.levelInfo.title}).`,
      `Your top priority right now is ${top.subject} (Priority ${top.priorityScore}/100 · ${top.priorityLabel}): ${top.recommendedAction}`,
    ];
    if (ctx.weakestSubject && ctx.weakestSubject.subject !== top.subject) {
      parts.push(
        `Also keep an eye on ${ctx.weakestSubject.subject}, which has your lowest recorded confidence (${ctx.weakestSubject.lowestConfidence}/5).`
      );
    }
    return {
      mode: 'local',
      text: parts.join(' '),
      suggestions: ['Which subject have I neglected?', 'How close am I to my weekly goal?'],
    };
  }

  // Fallback helpful summary grounded in real data & available guides
  if (ctx.sessionCount === 0) {
    return {
      mode: 'local',
      text: 'I am SprintBot, your StudySprint guide and learning assistant. You have 0 saved sessions so far — open Study Logger to record your first session, or ask me how Weekly Goals, Revision Radar, Focus Timer, or XP Badges work.',
      suggestions: DEFAULT_SPRINTBOT_SUGGESTIONS,
    };
  }

  const topSignal = ctx.signals[0];
  return {
    mode: 'local',
    text: `Here is your live snapshot: ${formatHoursDecimal(
      ctx.weeklyTotalMinutes
    )}h studied in the last 7 days (${ctx.weeklyGoalProgress}% of goal), ${
      ctx.streak.currentStreak
    }-day streak, and Level ${ctx.levelInfo.level} (${ctx.levelInfo.totalXp} XP).${
      topSignal
        ? ` Top revision priority: ${topSignal.subject} (${topSignal.priorityScore}/100).`
        : ''
    } Ask me about your hours, weakest subject, neglected topics, or how any StudySprint feature works.`,
    suggestions: DEFAULT_SPRINTBOT_SUGGESTIONS,
  };
}
