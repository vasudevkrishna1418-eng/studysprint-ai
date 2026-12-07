import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateRemainingMinutes,
  calculateStudyStreak,
  calculateSubjectDistribution,
  calculateWeeklyGoalProgress,
  calculateWeeklyTotalMinutes,
  computeStudySignals,
  filterSessions,
  generateCoachInsights,
  generateSmartAlerts,
  getSessionCountBySubject,
  identifyWeakestSubject,
  renameSubjectInData,
  sortSessionsNewestFirst,
} from './calculations';
import { createDemoState, createEmptyUserState } from './demoData';
import {
  buildPageUrl,
  getPageFromUrlSearch,
  getSubjectFromUrlSearch,
  popNavigationEntry,
  pushNavigationEntry,
} from './navigation';
import { loadAppState, parseStoredState, saveAppState, STORAGE_KEY, type StorageLike } from './storage';
import { validateSessionInput, validateWeeklyGoalHours } from './validation';
import {
  calculateTotalXp,
  computeLevelInfo,
  createEmptyGamificationState,
  evaluateAchievementBadges,
  reconcileGamificationState,
} from './gamification';
import { buildStudyContextSummary, generateLocalSprintBotReply } from './sprintbot';
import type { StudyGoal, StudySession } from '../types/study';

const REF_DATE = '2026-12-06';

function makeMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
}

function makeSession(overrides: Partial<StudySession>): StudySession {
  return {
    id: overrides.id ?? 's-1',
    date: overrides.date ?? REF_DATE,
    subject: overrides.subject ?? 'Mathematics',
    minutes: overrides.minutes ?? 45,
    confidence: overrides.confidence ?? 3,
    notes: overrides.notes,
    source: overrides.source,
    createdAt: overrides.createdAt ?? '2026-12-06T10:00:00.000Z',
    updatedAt: overrides.updatedAt ?? '2026-12-06T10:00:00.000Z',
  };
}

test('1. Adding a valid session passes validation', () => {
  const result = validateSessionInput(
    { date: REF_DATE, subject: 'Mathematics', minutes: 45, confidence: 3 },
    REF_DATE
  );
  assert.equal(result.success, true);
  assert.equal(result.data?.subject, 'Mathematics');
  assert.equal(result.data?.minutes, 45);
  assert.equal(result.data?.confidence, 3);
});

test('2. Rejecting blank required fields', () => {
  const result = validateSessionInput(
    { date: '', subject: '   ', minutes: '', confidence: 3 },
    REF_DATE
  );
  assert.equal(result.success, false);
  assert.ok(result.errors.date);
  assert.ok(result.errors.subject);
  assert.ok(result.errors.minutes);
});

test('3. Rejecting zero and negative study minutes', () => {
  const zeroRes = validateSessionInput(
    { date: REF_DATE, subject: 'Physics', minutes: 0, confidence: 4 },
    REF_DATE
  );
  assert.equal(zeroRes.success, false);
  assert.ok(zeroRes.errors.minutes);

  const negRes = validateSessionInput(
    { date: REF_DATE, subject: 'Physics', minutes: -20, confidence: 4 },
    REF_DATE
  );
  assert.equal(negRes.success, false);
  assert.ok(negRes.errors.minutes);
});

test('4. Rejecting invalid or impossible dates and future dates', () => {
  const badCal = validateSessionInput(
    { date: '2026-02-30', subject: 'Chemistry', minutes: 30, confidence: 3 },
    REF_DATE
  );
  assert.equal(badCal.success, false);
  assert.ok(badCal.errors.date);

  const future = validateSessionInput(
    { date: '2026-12-08', subject: 'Chemistry', minutes: 30, confidence: 3 },
    REF_DATE
  );
  assert.equal(future.success, false);
  assert.ok(future.errors.date);
});

test('5. Rejecting confidence outside 1-5', () => {
  const low = validateSessionInput(
    { date: REF_DATE, subject: 'English', minutes: 30, confidence: 0 },
    REF_DATE
  );
  assert.equal(low.success, false);
  assert.ok(low.errors.confidence);

  const high = validateSessionInput(
    { date: REF_DATE, subject: 'English', minutes: 30, confidence: 6 },
    REF_DATE
  );
  assert.equal(high.success, false);
  assert.ok(high.errors.confidence);
});

test('6 & 7. Saving records to localStorage and restoring after reload', () => {
  const storage = makeMemoryStorage();
  const state = createEmptyUserState();
  state.sessions = [makeSession({ id: 'abc', subject: 'Biology', minutes: 50, confidence: 4 })];
  state.goal.weeklyTargetMinutes = 600;

  const saved = saveAppState(state, storage);
  assert.equal(saved, true);

  const loaded = loadAppState(storage, REF_DATE);
  assert.equal(loaded.recoveredFromCorruption, false);
  assert.equal(loaded.state.sessions.length, 1);
  assert.equal(loaded.state.sessions[0].subject, 'Biology');
  assert.equal(loaded.state.goal.weeklyTargetMinutes, 600);
});

test('8. Sorting history newest first', () => {
  const sorted = sortSessionsNewestFirst([
    makeSession({ id: 'old', date: '2026-12-01', createdAt: '2026-12-01T08:00:00Z' }),
    makeSession({ id: 'new-1', date: '2026-12-06', createdAt: '2026-12-06T08:00:00Z' }),
    makeSession({ id: 'new-2', date: '2026-12-06', createdAt: '2026-12-06T12:00:00Z' }),
  ]);
  assert.deepEqual(
    sorted.map((s) => s.id),
    ['new-2', 'new-1', 'old']
  );
});

test('9 & 10. Editing and deleting records updates dependent calculations', () => {
  const goal: StudyGoal = { weeklyTargetMinutes: 120, updatedAt: REF_DATE };
  let sessions = [
    makeSession({ id: 's1', date: '2026-12-02', subject: 'Science', minutes: 60, confidence: 2 }),
    makeSession({ id: 's2', date: '2026-12-06', subject: 'Math', minutes: 30, confidence: 5 }),
  ];

  // Edit s1 to 90 mins and confidence 4, today
  sessions = sessions.map((s) =>
    s.id === 's1' ? { ...s, date: REF_DATE, minutes: 90, confidence: 4 } : s
  );
  assert.equal(calculateWeeklyTotalMinutes(sessions, REF_DATE), 120);
  assert.equal(calculateWeeklyGoalProgress(120, goal.weeklyTargetMinutes), 100);
  assert.equal(identifyWeakestSubject(sessions)?.subject, 'Science');

  // Delete s1
  sessions = sessions.filter((s) => s.id !== 's1');
  assert.equal(calculateWeeklyTotalMinutes(sessions, REF_DATE), 30);
  assert.equal(identifyWeakestSubject(sessions)?.subject, 'Math');
});

test('11, 12 & 13. Searching records, filtering by subject, and filtering by date range', () => {
  const sessions = [
    makeSession({ id: '1', date: '2026-12-01', subject: 'Mathematics', notes: 'Algebra' }),
    makeSession({ id: '2', date: '2026-12-04', subject: 'Physics', notes: 'Optics' }),
    makeSession({ id: '3', date: '2026-12-06', subject: 'Mathematics', notes: 'Calculus' }),
  ];

  assert.equal(
    filterSessions(sessions, { search: 'optics', subject: 'all', startDate: '', endDate: '' }).length,
    1
  );
  assert.equal(
    filterSessions(sessions, { search: '', subject: 'Mathematics', startDate: '', endDate: '' }).length,
    2
  );
  const ranged = filterSessions(sessions, {
    search: '',
    subject: 'all',
    startDate: '2026-12-02',
    endDate: '2026-12-05',
  });
  assert.deepEqual(
    ranged.map((s) => s.id),
    ['2']
  );
});

test('14. Rolling seven-day total includes today + 6 prior days and excludes day 7', () => {
  const sessions = [
    makeSession({ id: 'today', date: '2026-12-06', minutes: 60 }),
    makeSession({ id: 'six-ago', date: '2026-11-30', minutes: 45 }),
    makeSession({ id: 'seven-ago', date: '2026-11-29', minutes: 120 }),
  ];
  assert.equal(calculateWeeklyTotalMinutes(sessions, REF_DATE), 105);
});

test('15. Subject-wise minutes distribution groups accurately', () => {
  const dist = calculateSubjectDistribution([
    makeSession({ id: '1', subject: 'Physics', minutes: 60 }),
    makeSession({ id: '2', subject: 'Physics', minutes: 30 }),
    makeSession({ id: '3', subject: 'English', minutes: 30 }),
  ]);
  assert.equal(dist[0].subject, 'Physics');
  assert.equal(dist[0].minutes, 90);
  assert.equal(dist[0].percentage, 75);
  assert.equal(dist[1].subject, 'English');
  assert.equal(dist[1].minutes, 30);
});

test('16. Lowest recorded confidence identifies weakest subject and explains ties', () => {
  const weakest = identifyWeakestSubject([
    makeSession({ id: '1', subject: 'Math', confidence: 2 }),
    makeSession({ id: '2', subject: 'Math', confidence: 5 }),
    makeSession({ id: '3', subject: 'Physics', confidence: 2 }),
    makeSession({ id: '4', subject: 'Physics', confidence: 2 }),
  ]);
  assert.ok(weakest);
  assert.equal(weakest.lowestConfidence, 2);
  assert.equal(weakest.subject, 'Physics'); // lower average breaks tie
  assert.equal(weakest.tiedSubjects.length, 2);
});

test('17 & 18. Weekly goal progress prevents division by zero, caps at 100%, and computes remaining', () => {
  assert.equal(calculateWeeklyGoalProgress(120, 0), 0);
  assert.equal(calculateWeeklyGoalProgress(900, 600), 100);
  assert.equal(calculateRemainingMinutes(900, 600), 0);
  assert.equal(calculateRemainingMinutes(450, 840), 390);
});

test('19 & 20. Neglect detection triggers at >=3 days and clears when a new session is logged', () => {
  const goal: StudyGoal = { weeklyTargetMinutes: 600, updatedAt: REF_DATE };
  const initialSessions = [
    makeSession({ id: '1', date: '2026-12-03', subject: 'Science', minutes: 40, confidence: 3 }),
  ];

  const alertsBefore = generateSmartAlerts(initialSessions, goal, REF_DATE);
  const scienceAlert = alertsBefore.find((a) => a.type === 'neglected_subject');
  assert.ok(scienceAlert);
  assert.match(scienceAlert.message, /Science/);
  assert.match(scienceAlert.message, /3 days/);

  // Log Science today
  const updatedSessions = [
    ...initialSessions,
    makeSession({ id: '2', date: REF_DATE, subject: 'Science', minutes: 45, confidence: 4 }),
  ];
  const alertsAfter = generateSmartAlerts(updatedSessions, goal, REF_DATE);
  assert.equal(
    alertsAfter.some((a) => a.type === 'neglected_subject' && a.subject === 'Science'),
    false
  );
});

test('21 & 22. Handles empty data safely across signals, coach, and alerts', () => {
  const goal: StudyGoal = { weeklyTargetMinutes: 600, updatedAt: REF_DATE };
  assert.equal(calculateWeeklyTotalMinutes([], REF_DATE), 0);
  assert.equal(identifyWeakestSubject([]), null);
  assert.deepEqual(computeStudySignals([], REF_DATE), []);
  const alerts = generateSmartAlerts([], goal, REF_DATE);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].type, 'weekly_goal');
  const insights = generateCoachInsights([], goal, [], REF_DATE);
  assert.equal(insights.length, 1);
});

test('23. Handles malformed localStorage JSON gracefully without crashing', () => {
  const { state, recoveredFromCorruption } = parseStoredState('{bad json!!!', REF_DATE);
  assert.equal(recoveredFromCorruption, true);
  assert.deepEqual(state.sessions, []);

  const storage = makeMemoryStorage();
  storage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 1,
      dataOrigin: 'user',
      sessions: [
        { id: 'bad', date: '2026-02-30', subject: 'Math', minutes: -10, confidence: 9 },
        { id: 'ok', date: REF_DATE, subject: 'History', minutes: 30, confidence: 4 },
      ],
      goal: { weeklyTargetMinutes: 600 },
    })
  );
  const loaded = loadAppState(storage, REF_DATE);
  assert.equal(loaded.recoveredFromCorruption, true);
  assert.equal(loaded.state.sessions.length, 1);
  assert.equal(loaded.state.sessions[0].id, 'ok');
});

test('Demo data triggers both alerts and Study Signal Engine stays deterministic 0-100', () => {
  const demo = createDemoState(REF_DATE);
  const alerts = generateSmartAlerts(demo.sessions, demo.goal, REF_DATE, demo.trackedSubjects);
  assert.ok(alerts.some((a) => a.type === 'neglected_subject'));
  assert.ok(alerts.some((a) => a.type === 'weekly_goal'));

  const signals = computeStudySignals(demo.sessions, REF_DATE, demo.trackedSubjects);
  assert.equal(signals.length, 5);
  for (const sig of signals) {
    assert.ok(sig.priorityScore >= 0 && sig.priorityScore <= 100);
    assert.ok(sig.reasons.length >= 2);
  }
  // Mathematics (lowest confidence 1, avg 1.5) or Chemistry (4 days neglected) should be top priority
  assert.equal(signals[0].priorityLevel, 'high');
});

test('Streak & weekly goal validation edge cases', () => {
  const streak = calculateStudyStreak(
    [
      makeSession({ id: '1', date: '2026-12-06' }),
      makeSession({ id: '2', date: '2026-12-05' }),
      makeSession({ id: '3', date: '2026-12-04' }),
      makeSession({ id: '4', date: '2026-12-01' }),
    ],
    REF_DATE
  );
  assert.equal(streak.currentStreak, 3);
  assert.equal(streak.studiedToday, true);
  assert.equal(streak.longestStreak, 3);

  assert.equal(validateWeeklyGoalHours(0).success, false);
  assert.equal(validateWeeklyGoalHours(14).data, 840);
});

test('Subject rename updates sessions and deduplicates tracked subjects without data loss', () => {
  const sessions = [
    makeSession({ id: 's1', date: '2026-12-01', subject: 'Math', minutes: 45, confidence: 3 }),
    makeSession({ id: 's2', date: '2026-12-03', subject: 'math', minutes: 60, confidence: 4 }),
    makeSession({ id: 's3', date: '2026-12-04', subject: 'Physics', minutes: 50, confidence: 5 }),
  ];
  const tracked = ['Math', 'Physics', 'Mathematics'];

  const counts = getSessionCountBySubject(sessions);
  assert.equal(counts.math, 2);
  assert.equal(counts.physics, 1);

  const renamed = renameSubjectInData(sessions, tracked, 'Math', 'Mathematics', '2026-12-06T12:00:00Z');
  assert.equal(renamed.renamedCount, 2);
  assert.equal(renamed.sessions[0].subject, 'Mathematics');
  assert.equal(renamed.sessions[0].minutes, 45);
  assert.equal(renamed.sessions[1].subject, 'Mathematics');
  assert.equal(renamed.sessions[2].subject, 'Physics');
  assert.deepEqual(renamed.trackedSubjects, ['Mathematics', 'Physics']);
});

test('Navigation history stack pushes without consecutive duplicates and falls back to dashboard', () => {
  assert.equal(getPageFromUrlSearch('?page=radar'), 'radar');
  assert.equal(getPageFromUrlSearch('?page=invalid_route'), 'dashboard');
  assert.equal(getSubjectFromUrlSearch('?page=logger&subject=Chemistry'), 'Chemistry');
  assert.equal(buildPageUrl('dashboard'), '/');
  assert.equal(buildPageUrl('logger', 'Chemistry'), '?page=logger&subject=Chemistry');

  let stack = pushNavigationEntry([{ page: 'dashboard' }], { page: 'logger', subject: 'Physics' });
  // Consecutive duplicate is ignored
  stack = pushNavigationEntry(stack, { page: 'logger', subject: 'Physics' });
  stack = pushNavigationEntry(stack, { page: 'history' });
  assert.equal(stack.length, 3);

  const step1 = popNavigationEntry(stack);
  assert.equal(step1.target.page, 'logger');
  assert.equal(step1.target.subject, 'Physics');

  const step2 = popNavigationEntry(step1.nextStack);
  assert.equal(step2.target.page, 'dashboard');

  // Direct internal page entry falls back cleanly to dashboard
  const directEntryFallback = popNavigationEntry([{ page: 'radar' }]);
  assert.equal(directEntryFallback.target.page, 'dashboard');
});

test('Gamification XP awards, progressive levels, and anti-abuse protection', () => {
  const goal: StudyGoal = { weeklyTargetMinutes: 120, updatedAt: REF_DATE };
  const s1 = makeSession({ id: 'g-1', date: REF_DATE, subject: 'Math', minutes: 45, confidence: 3 });

  // 1. First session awards +10 session_complete and +20 first_session_bonus = 30 XP
  let gState = reconcileGamificationState(
    createEmptyGamificationState(),
    [s1],
    goal,
    REF_DATE,
    { newlyAddedSession: s1, source: 'manual', nowIso: '2026-12-06T10:00:00Z' }
  );
  assert.equal(calculateTotalXp(gState.xpTransactions), 30);

  // 2. Editing the session does NOT mint duplicate session_complete XP
  const editedS1 = { ...s1, minutes: 60 };
  gState = reconcileGamificationState(gState, [editedS1], goal, REF_DATE);
  assert.equal(calculateTotalXp(gState.xpTransactions), 30);

  // 3. Deleting reverses XP and blocks recreating both original and edited session fingerprints
  gState = reconcileGamificationState(gState, [], goal, REF_DATE, {
    deletedSessionId: s1.id,
    deletedSession: editedS1,
  });
  assert.equal(calculateTotalXp(gState.xpTransactions), 0);

  const clonedS1 = makeSession({
    id: 'g-1-clone',
    date: editedS1.date,
    subject: editedS1.subject,
    minutes: editedS1.minutes,
    confidence: editedS1.confidence,
  });
  gState = reconcileGamificationState(gState, [clonedS1], goal, REF_DATE, {
    newlyAddedSession: clonedS1,
    source: 'manual',
  });
  // first_session_bonus restores (+20), but deleted identical fingerprint session_complete (+10) is blocked!
  assert.equal(calculateTotalXp(gState.xpTransactions), 20);

  // 4. Level progression preserves total XP without resetting to 0
  const lv2 = computeLevelInfo(55);
  assert.equal(lv2.level, 2);
  assert.equal(lv2.title, 'Explorer');
  assert.equal(lv2.totalXp, 55);
  assert.equal(lv2.xpIntoLevel, 5);
});

test('All 7 achievement badges evaluate accurately against saved sessions', () => {
  const goal: StudyGoal = { weeklyTargetMinutes: 180, updatedAt: REF_DATE };
  const sessions: StudySession[] = [
    makeSession({ id: 'b1', date: '2026-11-30', subject: 'Math', minutes: 40, source: 'timer' }),
    makeSession({ id: 'b2', date: '2026-12-01', subject: 'Physics', minutes: 40, source: 'timer' }),
    makeSession({ id: 'b3', date: '2026-12-02', subject: 'Chemistry', minutes: 40, source: 'timer' }),
    makeSession({ id: 'b4', date: '2026-12-03', subject: 'Math', minutes: 30, source: 'timer' }),
    makeSession({ id: 'b5', date: '2026-12-04', subject: 'Biology', minutes: 30, source: 'timer' }),
    makeSession({ id: 'b6', date: '2026-12-05', subject: 'Math', minutes: 30, source: 'recommendation' }),
    makeSession({ id: 'b7', date: '2026-12-06', subject: 'Physics', minutes: 30, source: 'recommendation' }),
  ];

  const gState = reconcileGamificationState(
    createEmptyGamificationState(),
    sessions,
    goal,
    REF_DATE
  );
  const badges = evaluateAchievementBadges(sessions, goal, gState, REF_DATE);
  assert.equal(badges.length, 7);

  const earnedMap = Object.fromEntries(badges.map((b) => [b.id, b.earned]));
  assert.equal(earnedMap.first_step, true);
  assert.equal(earnedMap.study_explorer, true);
  assert.equal(earnedMap.consistency_starter, true);
  assert.equal(earnedMap.weekly_champion, true);
  assert.equal(earnedMap.seven_day_streak, true);
  assert.equal(earnedMap.focus_master, true);
  assert.equal(earnedMap.revision_master, false); // only 2/5 recommendations completed
});

test('SprintBot local assistant handles guide, live data, and empty workspace honestly', () => {
  const emptyCtx = buildStudyContextSummary(
    [],
    { weeklyTargetMinutes: 600, updatedAt: REF_DATE },
    0,
    0,
    600,
    0,
    { currentStreak: 0, longestStreak: 0, studiedToday: false },
    null,
    [],
    [],
    [],
    computeLevelInfo(0),
    evaluateAchievementBadges([], { weeklyTargetMinutes: 600, updatedAt: REF_DATE }, createEmptyGamificationState(), REF_DATE),
    REF_DATE
  );
  const emptyHoursReply = generateLocalSprintBotReply('How many hours did I study this week?', emptyCtx);
  assert.equal(emptyHoursReply.mode, 'local');
  assert.match(emptyHoursReply.text, /have not logged any study sessions/i);

  const demo = createDemoState(REF_DATE);
  const demoSignals = computeStudySignals(demo.sessions, REF_DATE, demo.trackedSubjects);
  const demoAlerts = generateSmartAlerts(demo.sessions, demo.goal, REF_DATE, demo.trackedSubjects);
  const demoCoach = generateCoachInsights(demo.sessions, demo.goal, demoSignals, REF_DATE);
  const demoXp = calculateTotalXp(demo.gamification.xpTransactions);
  const demoCtx = buildStudyContextSummary(
    demo.sessions,
    demo.goal,
    calculateWeeklyTotalMinutes(demo.sessions, REF_DATE),
    50,
    420,
    4,
    calculateStudyStreak(demo.sessions, REF_DATE),
    identifyWeakestSubject(demo.sessions),
    demoSignals,
    demoAlerts,
    demoCoach,
    computeLevelInfo(demoXp),
    evaluateAchievementBadges(demo.sessions, demo.goal, demo.gamification, REF_DATE),
    REF_DATE
  );

  const neglectReply = generateLocalSprintBotReply('Which subject have I neglected?', demoCtx);
  assert.match(neglectReply.text, /Chemistry/i);

  const guideReply = generateLocalSprintBotReply('How do I log a study session?', demoCtx);
  assert.match(guideReply.text, /Study Logger/i);

  const progressReply = generateLocalSprintBotReply('How am I progressing this week?', demoCtx);
  assert.match(progressReply.text, /rolling 7-day window/i);
  assert.match(progressReply.text, /weekly target/i);

  const revisionReply = generateLocalSprintBotReply('Which subject needs revision?', demoCtx);
  assert.match(revisionReply.text, /Chemistry|Mathematics/i);

  const radarReply = generateLocalSprintBotReply('Explain my Revision Radar.', demoCtx);
  assert.match(radarReply.text, /Study Signal Engine/i);
  assert.match(radarReply.text, /40% Confidence Deficit/i);

  const xpReply = generateLocalSprintBotReply('How do XP and achievements work?', demoCtx);
  assert.match(xpReply.text, /XP/i);
  assert.match(xpReply.text, /badges/i);
});

test('Storage persists gamification ledger and railCollapsed preference across reload', () => {
  const storage = makeMemoryStorage();
  const state = createEmptyUserState();
  state.preferences.railCollapsed = true;
  const sess = makeSession({ id: 'st-1', date: REF_DATE, subject: 'History', minutes: 45, confidence: 4 });
  state.sessions = [sess];
  state.gamification = reconcileGamificationState(
    createEmptyGamificationState(),
    state.sessions,
    state.goal,
    REF_DATE,
    { newlyAddedSession: sess, source: 'manual' }
  );

  saveAppState(state, storage);
  const loaded = loadAppState(storage, REF_DATE);
  assert.equal(loaded.state.preferences.railCollapsed, true);
  assert.equal(calculateTotalXp(loaded.state.gamification.xpTransactions), 30);
});
