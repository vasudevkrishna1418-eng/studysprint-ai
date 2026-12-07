import type { AppStorageState, StudyGoal, StudySession, SubjectItem } from '../types/study';
import { getTodayLocalDate, shiftLocalDate } from './dateUtils';
import {
  createEmptyGamificationState,
  seedGamificationForSessions,
} from './gamification';
import { createSubjectItem } from './subjectLibrary';

export const DEFAULT_WEEKLY_TARGET_MINUTES = 840; // 14 hours

export const DEFAULT_TRACKED_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'English',
  'Computer Science',
];

export function createDefaultDemoSubjects(nowIso: string = new Date().toISOString()): SubjectItem[] {
  return [
    createSubjectItem({
      id: 'demo-subj-math',
      name: 'Mathematics',
      category: 'Mathematics',
      color: '#8B5CF6',
      icon: 'calculator',
      chapters: [
        {
          id: 'demo-chap-calc',
          name: 'Calculus',
          topics: [
            { id: 'demo-top-ibp', name: 'Integration by Parts' },
            { id: 'demo-top-de', name: 'Differential Equations' },
          ],
        },
        {
          id: 'demo-chap-linalg',
          name: 'Linear Algebra',
          topics: [{ id: 'demo-top-mat', name: 'Eigenvalues & Matrices' }],
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    }),
    createSubjectItem({
      id: 'demo-subj-phys',
      name: 'Physics',
      category: 'Science',
      color: '#22D3EE',
      icon: 'atom',
      chapters: [
        {
          id: 'demo-chap-em',
          name: 'Electromagnetism',
          topics: [{ id: 'demo-top-faraday', name: 'Faraday Law & Induction' }],
        },
        {
          id: 'demo-chap-optics',
          name: 'Optics & Waves',
          topics: [{ id: 'demo-top-diff', name: 'Interference & Diffraction' }],
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    }),
    createSubjectItem({
      id: 'demo-subj-chem',
      name: 'Chemistry',
      category: 'Science',
      color: '#14B8A6',
      icon: 'flask',
      chapters: [
        {
          id: 'demo-chap-eq',
          name: 'Chemical Equilibrium',
          topics: [{ id: 'demo-top-lec', name: 'Le Chatelier Principle' }],
        },
        {
          id: 'demo-chap-thermo',
          name: 'Thermodynamics',
          topics: [{ id: 'demo-top-enth', name: 'Enthalpy Cycles' }],
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    }),
    createSubjectItem({
      id: 'demo-subj-eng',
      name: 'English',
      category: 'Languages',
      color: '#EC4899',
      icon: 'languages',
      chapters: [
        {
          id: 'demo-chap-essay',
          name: 'Essay & Rhetoric',
          topics: [{ id: 'demo-top-thesis', name: 'Thesis Critique' }],
        },
        {
          id: 'demo-chap-lit',
          name: 'Literature Analysis',
          topics: [{ id: 'demo-top-comp', name: 'Comparative Reading' }],
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    }),
    createSubjectItem({
      id: 'demo-subj-cs',
      name: 'Computer Science',
      category: 'Computer Studies',
      color: '#6366F1',
      icon: 'cpu',
      chapters: [
        {
          id: 'demo-chap-algo',
          name: 'Algorithms & Recursion',
          topics: [
            { id: 'demo-top-dp', name: 'Dynamic Programming' },
            { id: 'demo-top-graph', name: 'BFS / DFS Traversal' },
          ],
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    }),
  ];
}

/**
 * Generates a fictional demonstration profile anchored to `referenceDate`
 * so the rolling 7-day window, weakest subject, neglected-subject alert (>= 3 days),
 * and weekly goal alert are always demonstrably active and realistic.
 */
export function createDemoState(referenceDate: string = getTodayLocalDate()): AppStorageState {
  const nowIso = new Date().toISOString();
  const subjects = createDefaultDemoSubjects(nowIso);

  // Rolling 7-day total = 60 + 50 + 45 + 75 + 40 + 55 + 90 + 35 = 450 mins (7.5 hours)
  // Target = 840 mins (14.0 hours) -> 6.5 hours short of this week's goal (Alert B)
  // Chemistry last studied 5 days ago -> Neglected subject alert >= 3 days (Alert A)
  // Mathematics has confidence ratings [2, 1] -> Weakest subject (lowest confidence = 1)
  const sessions: StudySession[] = [
    {
      id: 'demo-session-1',
      date: referenceDate,
      subject: 'Computer Science',
      subjectId: 'demo-subj-cs',
      chapterId: 'demo-chap-algo',
      chapterName: 'Algorithms & Recursion',
      topicId: 'demo-top-dp',
      topicName: 'Dynamic Programming',
      minutes: 60,
      confidence: 4,
      source: 'manual',
      notes: 'Dynamic programming recursion trees and memoization.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-session-2',
      date: shiftLocalDate(referenceDate, -1),
      subject: 'Mathematics',
      subjectId: 'demo-subj-math',
      chapterId: 'demo-chap-calc',
      chapterName: 'Calculus',
      topicId: 'demo-top-ibp',
      topicName: 'Integration by Parts',
      minutes: 45,
      confidence: 1,
      source: 'manual',
      notes: 'Integration by parts and trigonometric substitutions — struggling with edge cases.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-session-3',
      date: shiftLocalDate(referenceDate, -1),
      subject: 'English',
      subjectId: 'demo-subj-eng',
      chapterId: 'demo-chap-essay',
      chapterName: 'Essay & Rhetoric',
      topicId: 'demo-top-thesis',
      topicName: 'Thesis Critique',
      minutes: 40,
      confidence: 5,
      source: 'manual',
      notes: 'Analytical essay outline and thesis critique.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-session-4',
      date: shiftLocalDate(referenceDate, -2),
      subject: 'Physics',
      subjectId: 'demo-subj-phys',
      chapterId: 'demo-chap-em',
      chapterName: 'Electromagnetism',
      topicId: 'demo-top-faraday',
      topicName: 'Faraday Law & Induction',
      minutes: 55,
      confidence: 3,
      source: 'manual',
      notes: 'Electromagnetic induction and Faraday law practice problems.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-session-5',
      date: shiftLocalDate(referenceDate, -3),
      subject: 'Mathematics',
      subjectId: 'demo-subj-math',
      chapterId: 'demo-chap-calc',
      chapterName: 'Calculus',
      topicId: 'demo-top-de',
      topicName: 'Differential Equations',
      minutes: 50,
      confidence: 2,
      source: 'manual',
      notes: 'Differential equations slope fields.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-session-6',
      date: shiftLocalDate(referenceDate, -5),
      subject: 'Chemistry',
      subjectId: 'demo-subj-chem',
      chapterId: 'demo-chap-eq',
      chapterName: 'Chemical Equilibrium',
      topicId: 'demo-top-lec',
      topicName: 'Le Chatelier Principle',
      minutes: 35,
      confidence: 2,
      source: 'manual',
      notes: 'Chemical equilibrium Kc and Le Chatelier principle.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-session-7',
      date: shiftLocalDate(referenceDate, -4),
      subject: 'Computer Science',
      subjectId: 'demo-subj-cs',
      chapterId: 'demo-chap-algo',
      chapterName: 'Algorithms & Recursion',
      topicId: 'demo-top-graph',
      topicName: 'BFS / DFS Traversal',
      minutes: 75,
      confidence: 5,
      source: 'manual',
      notes: 'Graph traversal BFS/DFS implementation drills.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-session-8',
      date: shiftLocalDate(referenceDate, -5),
      subject: 'Physics',
      subjectId: 'demo-subj-phys',
      chapterId: 'demo-chap-optics',
      chapterName: 'Optics & Waves',
      topicId: 'demo-top-diff',
      topicName: 'Interference & Diffraction',
      minutes: 90,
      confidence: 4,
      source: 'manual',
      notes: 'Wave optics interference and diffraction derivations.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-session-9',
      date: shiftLocalDate(referenceDate, -9),
      subject: 'English',
      subjectId: 'demo-subj-eng',
      chapterId: 'demo-chap-lit',
      chapterName: 'Literature Analysis',
      topicId: 'demo-top-comp',
      topicName: 'Comparative Reading',
      minutes: 50,
      confidence: 4,
      source: 'manual',
      notes: 'Comparative literature reading notes (prior week).',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-session-10',
      date: shiftLocalDate(referenceDate, -15),
      subject: 'Chemistry',
      subjectId: 'demo-subj-chem',
      chapterId: 'demo-chap-thermo',
      chapterName: 'Thermodynamics',
      topicId: 'demo-top-enth',
      topicName: 'Enthalpy Cycles',
      minutes: 45,
      confidence: 2,
      source: 'manual',
      notes: 'Thermodynamics enthalpy cycles (prior week).',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const goal: StudyGoal = {
    weeklyTargetMinutes: DEFAULT_WEEKLY_TARGET_MINUTES,
    updatedAt: nowIso,
  };

  return {
    version: 2,
    dataOrigin: 'demo',
    sessions,
    goal,
    trackedSubjects: [...DEFAULT_TRACKED_SUBJECTS],
    subjects,
    learningProfile: {},
    gamification: seedGamificationForSessions(sessions, goal, referenceDate),
    preferences: {
      railCollapsed: false,
    },
  };
}

export function createEmptyUserState(): AppStorageState {
  return {
    version: 2,
    dataOrigin: 'user',
    sessions: [],
    goal: {
      weeklyTargetMinutes: DEFAULT_WEEKLY_TARGET_MINUTES,
      updatedAt: new Date().toISOString(),
    },
    trackedSubjects: [],
    subjects: [],
    learningProfile: {},
    gamification: createEmptyGamificationState(),
    preferences: {
      railCollapsed: false,
    },
  };
}
