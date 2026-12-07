export type PageId =
  | 'dashboard'
  | 'logger'
  | 'subjects'
  | 'history'
  | 'analytics'
  | 'radar'
  | 'coach'
  | 'timer'
  | 'goals'
  | 'achievements'
  | 'settings';

export type ConfidenceRating = 1 | 2 | 3 | 4 | 5;

export type SessionSource = 'manual' | 'timer' | 'recommendation';

export type SubjectIconId =
  | 'book'
  | 'atom'
  | 'flask'
  | 'calculator'
  | 'cpu'
  | 'globe'
  | 'landmark'
  | 'languages'
  | 'briefcase'
  | 'target'
  | 'dna'
  | 'sparkles';

export type SubjectStatus = 'active' | 'archived';

export interface TopicItem {
  id: string;
  name: string;
}

export interface ChapterItem {
  id: string;
  name: string;
  topics: TopicItem[];
}

export interface SubjectItem {
  id: string;
  name: string;
  category: string;
  color: string;
  icon: SubjectIconId;
  chapters: ChapterItem[];
  status: SubjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface LearningProfile {
  educationLevel?: string;
  classOrYear?: string;
  examPreparation?: string;
  learningCategory?: string;
  skipped?: boolean;
  updatedAt?: string;
}

export interface StudySession {
  id: string;
  date: string; // Local calendar date YYYY-MM-DD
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
  createdAt: string;
  updatedAt: string;
}

export interface StudyGoal {
  weeklyTargetMinutes: number;
  updatedAt: string;
}

export type DataOrigin = 'demo' | 'user';

export type XpEventType =
  | 'session_complete'
  | 'first_session_bonus'
  | 'weekly_goal_reached'
  | 'three_days_week'
  | 'recommendation_complete'
  | 'seven_day_streak';

export interface XpTransaction {
  id: string;
  type: XpEventType;
  amount: number;
  description: string;
  date: string;
  timestamp: string;
  sourceKey: string;
  active: boolean;
}

export type BadgeId =
  | 'first_step'
  | 'study_explorer'
  | 'consistency_starter'
  | 'weekly_champion'
  | 'revision_master'
  | 'seven_day_streak'
  | 'focus_master';

export interface AchievementBadge {
  id: BadgeId;
  title: string;
  description: string;
  earned: boolean;
  unlockedAt: string | null;
  progressCurrent: number;
  progressTarget: number;
  progressText: string;
  accent: 'violet' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'indigo' | 'teal';
}

export interface GamificationState {
  xpTransactions: XpTransaction[];
  revokedFingerprints: string[];
  badgeUnlockDates: Partial<Record<BadgeId, string>>;
  completedRecommendationKeys: string[];
}

export interface UserPreferences {
  railCollapsed: boolean;
}

export interface AppStorageState {
  version: number;
  dataOrigin: DataOrigin;
  sessions: StudySession[];
  goal: StudyGoal;
  trackedSubjects: string[];
  subjects: SubjectItem[];
  learningProfile: LearningProfile;
  gamification: GamificationState;
  preferences: UserPreferences;
}

export interface LevelInfo {
  level: number;
  title: string;
  totalXp: number;
  currentLevelMinXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpNeededForNextLevel: number;
  progressPercent: number;
}

export interface GamificationNotification {
  id: string;
  xpGained: number;
  leveledUpTo?: LevelInfo;
  unlockedBadges: AchievementBadge[];
  summary: string;
}

export interface SessionFormValues {
  date: string;
  subject: string;
  subjectId?: string;
  chapterId?: string;
  chapterName?: string;
  topicId?: string;
  topicName?: string;
  minutes: string | number;
  confidence: number;
  notes?: string;
}

export interface HistoryFilters {
  search: string;
  subject: string;
  startDate: string;
  endDate: string;
}

export type PriorityLevel = 'high' | 'medium' | 'on_track';

export type DataSufficiency = 'sufficient' | 'limited' | 'no_data';

export interface SubjectSignal {
  subject: string;
  subjectId?: string;
  category?: string;
  color?: string;
  icon?: SubjectIconId;
  chaptersStudied?: string[];
  availableChapters?: string[];
  priorityScore: number; // 0 to 100
  priorityLevel: PriorityLevel;
  priorityLabel: 'High priority' | 'Medium priority' | 'On track';
  dataSufficiency: DataSufficiency;
  latestStudyDate: string | null;
  daysSinceLastStudy: number | null;
  minutesLast7Days: number;
  totalMinutesAllTime: number;
  sessionCountLast14Days: number;
  totalSessionCount: number;
  lowestConfidence: number | null;
  averageConfidence: number | null;
  latestConfidence: number | null;
  confidenceRatings: number[];
  factorBreakdown: {
    confidencePoints: number; // Max 40
    recencyPoints: number; // Max 35
    frequencyPoints: number; // Max 25
  };
  reasons: string[];
  recommendedAction: string;
  supportingSessions: StudySession[];
}

export interface SmartAlert {
  id: string;
  type: 'neglected_subject' | 'weekly_goal' | 'goal_achieved';
  severity: 'warning' | 'info' | 'success';
  title: string;
  message: string;
  subject?: string;
  daysSinceLast?: number;
  remainingMinutes?: number;
  actionLabel: string;
  actionPage: PageId;
  actionSubject?: string;
}

export interface WeakestSubjectResult {
  subject: string;
  lowestConfidence: number;
  averageConfidence: number;
  ratings: number[];
  tiedSubjects: string[];
  explanation: string;
}

export interface SubjectDistributionItem {
  subject: string;
  subjectId?: string;
  category?: string;
  color?: string;
  minutes: number;
  hours: number;
  percentage: number;
  sessionsCount: number;
}

export interface CategoryDistributionItem {
  category: string;
  minutes: number;
  hours: number;
  percentage: number;
  sessionsCount: number;
  subjectsCount: number;
  color: string;
}

export interface ChapterDistributionItem {
  subject: string;
  chapterName: string;
  minutes: number;
  hours: number;
  sessionsCount: number;
  averageConfidence: number;
  lowestConfidence: number;
}

export interface DailyTrendPoint {
  date: string;
  label: string;
  shortDay: string;
  minutes: number;
  hours: number;
  sessionsCount: number;
}

export interface CoachInsight {
  id: string;
  category: 'confidence' | 'neglect' | 'distribution' | 'goal' | 'consistency';
  priority: 'high' | 'medium' | 'positive';
  title: string;
  recommendation: string;
  evidence: string;
  suggestedSubject?: string;
  suggestedMinutes?: number;
}

export interface StudyMilestone {
  id: string;
  title: string;
  description: string;
  achieved: boolean;
  progressText: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  mode?: 'ai' | 'local';
  suggestions?: string[];
}
