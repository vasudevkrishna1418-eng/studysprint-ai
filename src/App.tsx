/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { CommandDashboard } from './components/features/dashboard/CommandDashboard';
import { StudyLoggerPage } from './components/features/sessions/StudyLoggerPage';
import { SubjectsPage } from './components/features/subjects/SubjectsPage';
import { StudyHistoryPage } from './components/features/history/StudyHistoryPage';
import { LearningAnalyticsPage } from './components/features/analytics/LearningAnalyticsPage';
import { RevisionRadarPage } from './components/features/intelligence/RevisionRadarPage';
import { StudyCoachPage } from './components/features/coach/StudyCoachPage';
import { FocusTimerPage } from './components/features/timer/FocusTimerPage';
import { WeeklyGoalsPage } from './components/features/goals/WeeklyGoalsPage';
import { AchievementsPage } from './components/features/achievements/AchievementsPage';
import { SettingsPage } from './components/features/settings/SettingsPage';
import { GamificationToast } from './components/ui/GamificationToast';
import { SprintBotWidget } from './components/features/assistant/SprintBotWidget';
import { useStudySprint } from './hooks/useStudySprint';
import {
  buildPageUrl,
  getPageFromUrlSearch,
  getSubjectFromUrlSearch,
  isValidPageId,
  pushNavigationEntry,
  type NavigationEntry,
} from './lib/navigation';
import { buildStudyContextSummary } from './lib/sprintbot';
import type { PageId, SessionSource } from './types/study';

function getInitialNavigationEntry(): NavigationEntry {
  if (typeof window === 'undefined') {
    return { page: 'dashboard' };
  }
  const page = getPageFromUrlSearch(window.location.search);
  const subject = page === 'logger' ? getSubjectFromUrlSearch(window.location.search) : undefined;
  return { page, subject };
}

export default function App() {
  const [initialEntry] = useState<NavigationEntry>(() => getInitialNavigationEntry());
  const [activePage, setActivePage] = useState<PageId>(initialEntry.page);
  const [preselectedSubject, setPreselectedSubject] = useState<string | undefined>(
    initialEntry.subject
  );
  const [preselectedSource, setPreselectedSource] = useState<SessionSource>('manual');
  const [historySubjectFilter, setHistorySubjectFilter] = useState<string | undefined>(undefined);
  const [assistantOpen, setAssistantOpen] = useState<boolean>(false);
  const [navStack, setNavStack] = useState<NavigationEntry[]>(() => [initialEntry]);
  const navStackRef = useRef<NavigationEntry[]>([initialEntry]);

  const {
    todayDate,
    state,
    sortedSessions,
    subjects,
    activeSubjects,
    archivedSubjects,
    learningProfile,
    knownSubjects,
    subjectSessionCounts,
    weeklyTotalMinutes,
    weeklyGoalProgress,
    weeklyRemainingMinutes,
    weeklySubjectDistribution,
    allTimeSubjectDistribution,
    weeklyCategoryDistribution,
    allTimeCategoryDistribution,
    weeklyChapterDistribution,
    allTimeChapterDistribution,
    dailySevenDayTrend,
    activeDaysThisWeek,
    streak,
    weakestSubject,
    smartAlerts,
    studySignals,
    coachInsights,
    milestones,
    levelInfo,
    badges,
    earnedBadgesCount,
    xpTransactions,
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
    dismissCorruptionBanner,
    dismissGamificationNotification,
  } = useStudySprint();

  useEffect(() => {
    const initialStack = [initialEntry];
    navStackRef.current = initialStack;
    window.history.replaceState(
      {
        page: initialEntry.page,
        subject: initialEntry.subject,
        stack: initialStack,
        internalNav: true,
      },
      '',
      buildPageUrl(initialEntry.page, initialEntry.subject, window.location.search)
    );
  }, [initialEntry]);

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const historyState = event.state as {
        internalNav?: boolean;
        page?: string;
        subject?: string;
        stack?: NavigationEntry[];
      } | null;

      let nextPage: PageId;
      let nextSubject: string | undefined;
      let nextStack: NavigationEntry[];

      if (historyState?.internalNav) {
        nextPage = isValidPageId(historyState.page)
          ? historyState.page
          : getPageFromUrlSearch(window.location.search);
        nextSubject =
          nextPage === 'logger' && typeof historyState.subject === 'string' && historyState.subject.trim()
            ? historyState.subject.trim()
            : nextPage === 'logger'
              ? getSubjectFromUrlSearch(window.location.search)
              : undefined;
        nextStack =
          Array.isArray(historyState.stack) && historyState.stack.length > 0
            ? historyState.stack
            : [{ page: nextPage, subject: nextSubject }];
      } else {
        nextPage = getPageFromUrlSearch(window.location.search);
        nextSubject =
          nextPage === 'logger' ? getSubjectFromUrlSearch(window.location.search) : undefined;
        nextStack = [{ page: nextPage, subject: nextSubject }];
      }

      navStackRef.current = nextStack;
      setNavStack(nextStack);
      setActivePage(nextPage);
      setPreselectedSubject(nextSubject);
      setPreselectedSource('manual');
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigate = useCallback(
    (page: PageId, subject?: string, source?: SessionSource) => {
      const cleanSubject =
        page === 'logger' && subject && subject.trim() ? subject.trim() : undefined;
      const nextSource: SessionSource = page === 'logger' ? source ?? 'manual' : 'manual';

      if (page === 'history') {
        setHistorySubjectFilter(undefined);
      }

      if (
        page === activePage &&
        cleanSubject === preselectedSubject &&
        nextSource === preselectedSource
      ) {
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      const nextStack = pushNavigationEntry(navStackRef.current, {
        page,
        subject: cleanSubject,
      });
      navStackRef.current = nextStack;
      setNavStack(nextStack);
      setPreselectedSubject(cleanSubject);
      setPreselectedSource(nextSource);
      setActivePage(page);

      window.history.pushState(
        {
          page,
          subject: cleanSubject,
          stack: nextStack,
          internalNav: true,
        },
        '',
        buildPageUrl(page, cleanSubject, window.location.search)
      );
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [activePage, preselectedSubject, preselectedSource]
  );

  const handleViewSubjectHistory = useCallback(
    (subjectName: string) => {
      const clean = subjectName.trim();
      setHistorySubjectFilter(clean || undefined);

      const nextStack = pushNavigationEntry(navStackRef.current, { page: 'history' });
      navStackRef.current = nextStack;
      setNavStack(nextStack);
      setPreselectedSubject(undefined);
      setPreselectedSource('manual');
      setActivePage('history');

      window.history.pushState(
        {
          page: 'history',
          stack: nextStack,
          internalNav: true,
        },
        '',
        buildPageUrl('history', undefined, window.location.search)
      );
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    []
  );

  const handleGoBack = useCallback(() => {
    if (navStackRef.current.length > 1) {
      window.history.back();
      return;
    }
    handleNavigate('dashboard');
  }, [handleNavigate]);

  const previousPage =
    navStack.length > 1 ? navStack[navStack.length - 2].page : undefined;

  const sprintBotContext = useMemo(
    () =>
      buildStudyContextSummary(
        sortedSessions,
        state.goal,
        weeklyTotalMinutes,
        weeklyGoalProgress,
        weeklyRemainingMinutes,
        activeDaysThisWeek,
        streak,
        weakestSubject,
        studySignals,
        smartAlerts,
        coachInsights,
        levelInfo,
        badges,
        todayDate
      ),
    [
      sortedSessions,
      state.goal,
      weeklyTotalMinutes,
      weeklyGoalProgress,
      weeklyRemainingMinutes,
      activeDaysThisWeek,
      streak,
      weakestSubject,
      studySignals,
      smartAlerts,
      coachInsights,
      levelInfo,
      badges,
      todayDate,
    ]
  );

  return (
    <>
      <AppShell
        activePage={activePage}
        onNavigate={(page) => handleNavigate(page)}
        onGoBack={handleGoBack}
        previousPage={previousPage}
        onQuickLog={() => handleNavigate('logger')}
        todayDate={todayDate}
        dataOrigin={state.dataOrigin}
        onSwitchToCleanWorkspace={switchToCleanWorkspace}
        recoveredFromCorruption={recoveredFromCorruption}
        onDismissCorruptionBanner={dismissCorruptionBanner}
        storageAvailable={storageAvailable}
        railCollapsed={state.preferences.railCollapsed}
        onToggleRailCollapsed={() => setRailCollapsed(!state.preferences.railCollapsed)}
        levelInfo={levelInfo}
        earnedBadgesCount={earnedBadgesCount}
      >
        {activePage === 'dashboard' && (
          <CommandDashboard
            todayDate={todayDate}
            dataOrigin={state.dataOrigin}
            sessions={sortedSessions}
            knownSubjects={knownSubjects}
            activeSubjects={activeSubjects}
            allSubjects={subjects}
            goal={state.goal}
            weeklyTotalMinutes={weeklyTotalMinutes}
            weeklyGoalProgress={weeklyGoalProgress}
            weeklyRemainingMinutes={weeklyRemainingMinutes}
            activeDaysThisWeek={activeDaysThisWeek}
            knownSubjectsCount={activeSubjects.length}
            streak={streak}
            levelInfo={levelInfo}
            earnedBadgesCount={earnedBadgesCount}
            totalBadgesCount={badges.length}
            weeklySubjectDistribution={weeklySubjectDistribution}
            dailySevenDayTrend={dailySevenDayTrend}
            weakestSubject={weakestSubject}
            smartAlerts={smartAlerts}
            studySignals={studySignals}
            coachInsights={coachInsights}
            onNavigate={handleNavigate}
            onUpdateSession={updateSession}
            onSwitchToCleanWorkspace={switchToCleanWorkspace}
          />
        )}

        {activePage === 'logger' && (
          <StudyLoggerPage
            knownSubjects={knownSubjects}
            activeSubjects={activeSubjects}
            allSubjects={subjects}
            preselectedSubject={preselectedSubject}
            preselectedSource={preselectedSource}
            signals={studySignals}
            onAddSession={addSession}
            onQuickCreateSubject={addSubject}
            onClearPreselectedSource={() => setPreselectedSource('manual')}
            onViewHistory={() => handleNavigate('history')}
            onManageSubjects={() => handleNavigate('subjects')}
          />
        )}

        {activePage === 'subjects' && (
          <SubjectsPage
            subjects={subjects}
            activeSubjects={activeSubjects}
            archivedSubjects={archivedSubjects}
            sessions={sortedSessions}
            learningProfile={learningProfile}
            onUpdateLearningProfile={updateLearningProfile}
            onAddSubject={addSubject}
            onUpdateSubjectDetails={updateSubjectDetails}
            onArchiveSubject={archiveSubject}
            onRestoreSubject={restoreSubject}
            onDeleteSubjectPermanently={deleteSubjectPermanently}
            onAddChapter={addChapterToSubject}
            onRemoveChapter={removeChapterFromSubject}
            onAddTopic={addTopicToChapter}
            onRemoveTopic={removeTopicFromChapter}
            onLogSubject={(subjectName) => handleNavigate('logger', subjectName, 'manual')}
            onViewSubjectHistory={handleViewSubjectHistory}
          />
        )}

        {activePage === 'history' && (
          <StudyHistoryPage
            sessions={sortedSessions}
            knownSubjects={knownSubjects}
            activeSubjects={activeSubjects}
            allSubjects={subjects}
            initialSubjectFilter={historySubjectFilter}
            onUpdateSession={updateSession}
            onDeleteSession={deleteSession}
            onNavigateToLogger={() => handleNavigate('logger')}
          />
        )}

        {activePage === 'analytics' && (
          <LearningAnalyticsPage
            weeklySubjectDistribution={weeklySubjectDistribution}
            allTimeSubjectDistribution={allTimeSubjectDistribution}
            weeklyCategoryDistribution={weeklyCategoryDistribution}
            allTimeCategoryDistribution={allTimeCategoryDistribution}
            weeklyChapterDistribution={weeklyChapterDistribution}
            allTimeChapterDistribution={allTimeChapterDistribution}
            dailySevenDayTrend={dailySevenDayTrend}
            studySignals={studySignals}
            weeklyTotalMinutes={weeklyTotalMinutes}
            weeklyGoalProgress={weeklyGoalProgress}
            weeklyRemainingMinutes={weeklyRemainingMinutes}
            activeDaysThisWeek={activeDaysThisWeek}
            streak={streak}
            milestones={milestones}
            goal={state.goal}
          />
        )}

        {activePage === 'radar' && (
          <RevisionRadarPage
            signals={studySignals}
            onLogSubject={(subject) =>
              handleNavigate('logger', subject, subject ? 'recommendation' : 'manual')
            }
          />
        )}

        {activePage === 'coach' && (
          <StudyCoachPage
            insights={coachInsights}
            weeklyTotalMinutes={weeklyTotalMinutes}
            weeklyGoalProgress={weeklyGoalProgress}
            goal={state.goal}
            weeklyDistribution={weeklySubjectDistribution}
            onLogSubject={(subject) =>
              handleNavigate('logger', subject, subject ? 'recommendation' : 'manual')
            }
          />
        )}

        {activePage === 'timer' && (
          <FocusTimerPage
            todayDate={todayDate}
            sessions={sortedSessions}
            knownSubjects={knownSubjects}
            activeSubjects={activeSubjects}
            onAddSession={addSession}
            onNavigateToAchievements={() => handleNavigate('achievements')}
          />
        )}

        {activePage === 'goals' && (
          <WeeklyGoalsPage
            todayDate={todayDate}
            goal={state.goal}
            weeklyTotalMinutes={weeklyTotalMinutes}
            weeklyGoalProgress={weeklyGoalProgress}
            weeklyRemainingMinutes={weeklyRemainingMinutes}
            activeDaysThisWeek={activeDaysThisWeek}
            dailySevenDayTrend={dailySevenDayTrend}
            streak={streak}
            onUpdateWeeklyTargetMinutes={updateWeeklyTargetMinutes}
            onNavigate={(page) => handleNavigate(page)}
          />
        )}

        {activePage === 'achievements' && (
          <AchievementsPage
            levelInfo={levelInfo}
            badges={badges}
            earnedBadgesCount={earnedBadgesCount}
            streak={streak}
            xpTransactions={xpTransactions}
            onNavigate={(page) => handleNavigate(page)}
          />
        )}

        {activePage === 'settings' && (
          <SettingsPage
            state={state}
            goal={state.goal}
            dataOrigin={state.dataOrigin}
            trackedSubjects={state.trackedSubjects}
            knownSubjects={knownSubjects}
            activeSubjects={activeSubjects}
            archivedSubjects={archivedSubjects}
            learningProfile={learningProfile}
            subjectSessionCounts={subjectSessionCounts}
            onUpdateWeeklyTargetMinutes={updateWeeklyTargetMinutes}
            onAddTrackedSubject={addTrackedSubject}
            onRemoveTrackedSubject={removeTrackedSubject}
            onRenameSubject={renameSubject}
            onRestoreSubject={restoreSubject}
            onOpenSubjects={() => handleNavigate('subjects')}
            onResetToDemoData={resetToDemoData}
            onSwitchToCleanWorkspace={switchToCleanWorkspace}
            onClearAllData={clearAllApplicationData}
          />
        )}
      </AppShell>

      <GamificationToast
        notification={gamificationNotification}
        onDismiss={dismissGamificationNotification}
        onOpenAchievements={() => handleNavigate('achievements')}
      />

      <SprintBotWidget
        open={assistantOpen}
        onOpenChange={setAssistantOpen}
        studyContext={sprintBotContext}
      />
    </>
  );
}
