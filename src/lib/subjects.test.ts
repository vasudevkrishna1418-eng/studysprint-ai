import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateCategoryDistribution,
  calculateChapterDistribution,
  calculateSubjectDistribution,
  computeStudySignals,
  filterSessions,
  generateSmartAlerts,
  renameSubjectWithCatalog,
} from './calculations';
import { createDemoState, createEmptyUserState } from './demoData';
import { loadAppState, parseStoredState, saveAppState, STORAGE_KEY, type StorageLike } from './storage';
import {
  createSubjectItem,
  PREBUILT_SUBJECT_LIBRARY,
  searchSubjectLibrary,
  SUBJECT_CATEGORIES,
} from './subjectLibrary';
import { validateHierarchyName, validateSessionInput, validateSubjectName } from './validation';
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
    id: overrides.id ?? 'sess-1',
    date: overrides.date ?? REF_DATE,
    subject: overrides.subject ?? 'Constitutional Law',
    subjectId: overrides.subjectId,
    chapterId: overrides.chapterId,
    chapterName: overrides.chapterName,
    topicId: overrides.topicId,
    topicName: overrides.topicName,
    minutes: overrides.minutes ?? 45,
    confidence: overrides.confidence ?? 3,
    notes: overrides.notes,
    source: overrides.source ?? 'manual',
    createdAt: overrides.createdAt ?? '2026-12-06T10:00:00.000Z',
    updatedAt: overrides.updatedAt ?? '2026-12-06T10:00:00.000Z',
  };
}

test('Prebuilt Subject Library covers all 7 required categories and supports search', () => {
  for (const cat of SUBJECT_CATEGORIES.filter((c) => c !== 'Custom')) {
    const items = searchSubjectLibrary('', cat);
    assert.ok(items.length >= 4, `Expected category ${cat} to have starter subjects`);
  }
  assert.ok(PREBUILT_SUBJECT_LIBRARY.length >= 30);

  const searchResults = searchSubjectLibrary('accountancy');
  assert.equal(searchResults.length, 1);
  assert.equal(searchResults[0].category, 'Commerce');
});

test('Duplicate subject validation rejects case-insensitive duplicates and allows same-ID rename', () => {
  const existing = [
    createSubjectItem({ id: 'subj-1', name: 'Indian Polity', category: 'Humanities' }),
    createSubjectItem({
      id: 'subj-2',
      name: 'Macroeconomics',
      category: 'Commerce',
      status: 'archived',
    }),
  ];

  const blankRes = validateSubjectName('   ', existing);
  assert.equal(blankRes.success, false);

  const dupActive = validateSubjectName('indian polity', existing);
  assert.equal(dupActive.success, false);
  assert.match(dupActive.errors.name, /already exists/i);

  const dupArchived = validateSubjectName('macroeconomics', existing);
  assert.equal(dupArchived.success, false);
  assert.match(dupArchived.errors.name, /Archived/i);

  // Renaming subj-1 to its own case variation succeeds
  const selfRename = validateSubjectName('Indian Polity & Governance', existing, 'subj-1');
  assert.equal(selfRename.success, true);

  // Duplicate chapter/topic validation
  assert.equal(validateHierarchyName('Chapter 1', ['chapter 1'], 'Chapter').success, false);
  assert.equal(validateHierarchyName('Chapter 2', ['Chapter 1'], 'Chapter').success, true);
});

test('Adding chapters and topics works cleanly while subjects with zero chapters remain valid', () => {
  const simpleSubject = createSubjectItem({
    name: 'Organic Chemistry',
    category: 'Science',
  });
  assert.equal(simpleSubject.chapters.length, 0);

  const structuredSubject = createSubjectItem({
    name: 'UPSC Ethics',
    category: 'Competitive Exam Preparation',
    chapters: [
      {
        name: 'Emotional Intelligence',
        topics: [{ name: 'Administrative Empathy' }, { name: 'Conflict Resolution' }],
      },
    ],
  });
  assert.equal(structuredSubject.chapters.length, 1);
  assert.equal(structuredSubject.chapters[0].topics.length, 2);

  // Logging session without chapter/topic remains valid (only 4 IAIB fields mandatory)
  const minimalSession = validateSessionInput(
    { date: REF_DATE, subject: 'UPSC Ethics', minutes: 40, confidence: 3 },
    REF_DATE
  );
  assert.equal(minimalSession.success, true);
  assert.equal(minimalSession.data?.chapterName, undefined);

  // Logging session with optional chapter & topic preserves both
  const detailedSession = validateSessionInput(
    {
      date: REF_DATE,
      subject: 'UPSC Ethics',
      subjectId: structuredSubject.id,
      chapterName: 'Emotional Intelligence',
      topicName: 'Administrative Empathy',
      minutes: 50,
      confidence: 4,
    },
    REF_DATE
  );
  assert.equal(detailedSession.success, true);
  assert.equal(detailedSession.data?.chapterName, 'Emotional Intelligence');
  assert.equal(detailedSession.data?.topicName, 'Administrative Empathy');
});

test('Renaming a subject by stable ID preserves ID and updates all historical sessions without losing chapters', () => {
  const subj = createSubjectItem({
    id: 'subj-law',
    name: 'Business Law',
    category: 'Commerce',
    color: '#F59E0B',
  });
  const sessions = [
    makeSession({
      id: 's1',
      subject: 'Business Law',
      subjectId: 'subj-law',
      chapterName: 'Contract Act',
      minutes: 60,
      confidence: 2,
    }),
    makeSession({
      id: 's2',
      subject: 'business law',
      chapterName: 'Company Law',
      minutes: 45,
      confidence: 4,
    }),
    makeSession({
      id: 's3',
      subject: 'Accountancy',
      minutes: 30,
      confidence: 5,
    }),
  ];

  const renamed = renameSubjectWithCatalog(
    [subj],
    sessions,
    'subj-law',
    'Corporate & Business Law',
    '2026-12-06T12:00:00Z'
  );

  assert.equal(renamed.renamedCount, 2);
  assert.equal(renamed.subjects[0].id, 'subj-law');
  assert.equal(renamed.subjects[0].name, 'Corporate & Business Law');
  assert.equal(renamed.sessions[0].subject, 'Corporate & Business Law');
  assert.equal(renamed.sessions[0].subjectId, 'subj-law');
  assert.equal(renamed.sessions[0].chapterName, 'Contract Act');
  assert.equal(renamed.sessions[1].subject, 'Corporate & Business Law');
  assert.equal(renamed.sessions[1].subjectId, 'subj-law');
  assert.equal(renamed.sessions[2].subject, 'Accountancy');
});

test('Archiving hides subject from active Revision Radar & alerts while preserving historical sessions and category analytics', () => {
  const goal: StudyGoal = { weeklyTargetMinutes: 300, updatedAt: REF_DATE };
  const activeSubj = createSubjectItem({
    id: 'subj-active',
    name: 'Modern History',
    category: 'Humanities',
    status: 'active',
  });
  const archivedSubj = createSubjectItem({
    id: 'subj-arch',
    name: 'Quantitative Aptitude',
    category: 'Competitive Exam Preparation',
    status: 'archived',
  });

  const sessions = [
    makeSession({
      id: 'h1',
      date: '2026-12-01', // 5 days ago
      subject: 'Quantitative Aptitude',
      subjectId: 'subj-arch',
      minutes: 90,
      confidence: 2,
    }),
    makeSession({
      id: 'h2',
      date: REF_DATE,
      subject: 'Modern History',
      subjectId: 'subj-active',
      minutes: 60,
      confidence: 4,
    }),
  ];

  const catalog = [activeSubj, archivedSubj];

  // Revision Radar excludes archived subject
  const signals = computeStudySignals(sessions, REF_DATE, [activeSubj.name], catalog);
  assert.equal(signals.length, 1);
  assert.equal(signals[0].subject, 'Modern History');

  // Smart Alerts exclude archived subject
  const alerts = generateSmartAlerts(sessions, goal, REF_DATE, [activeSubj.name], catalog);
  assert.equal(
    alerts.some((a) => a.subject === 'Quantitative Aptitude'),
    false
  );

  // Historical analytics still include archived subject's 90 minutes!
  const subjectDist = calculateSubjectDistribution(sessions, catalog);
  assert.equal(subjectDist.length, 2);
  assert.equal(subjectDist[0].subject, 'Quantitative Aptitude');
  assert.equal(subjectDist[0].minutes, 90);

  const categoryDist = calculateCategoryDistribution(sessions, catalog);
  assert.equal(categoryDist.length, 2);
  assert.equal(
    categoryDist.find((c) => c.category === 'Competitive Exam Preparation')?.minutes,
    90
  );

  // Restoring archived subject brings it back into Revision Radar
  const restoredCatalog = catalog.map((s) =>
    s.id === 'subj-arch' ? { ...s, status: 'active' as const } : s
  );
  const restoredSignals = computeStudySignals(
    sessions,
    REF_DATE,
    restoredCatalog.map((s) => s.name),
    restoredCatalog
  );
  assert.equal(restoredSignals.length, 2);
  assert.equal(restoredSignals[0].subject, 'Quantitative Aptitude');
});

test('Study Signal Engine evaluates custom subjects dynamically and keeps 0-session confidence null', () => {
  const customSubj = createSubjectItem({
    id: 'subj-anatomy',
    name: 'Human Anatomy',
    category: 'Science',
    color: '#10B981',
    icon: 'dna',
    chapters: [{ name: 'Neuroanatomy', topics: [] }],
  });

  // 0 sessions -> confidence stays null (never misleading!)
  const baselineSignals = computeStudySignals([], REF_DATE, [customSubj.name], [customSubj]);
  assert.equal(baselineSignals.length, 1);
  assert.equal(baselineSignals[0].lowestConfidence, null);
  assert.equal(baselineSignals[0].averageConfidence, null);
  assert.equal(baselineSignals[0].dataSufficiency, 'no_data');
  assert.equal(baselineSignals[0].category, 'Science');
  assert.equal(baselineSignals[0].color, '#10B981');

  // After logging sessions on custom subject, Study Signal Engine computes full priority
  const sessions = [
    makeSession({
      id: 'anat-1',
      date: '2026-12-01',
      subject: 'Human Anatomy',
      subjectId: 'subj-anatomy',
      chapterName: 'Neuroanatomy',
      minutes: 40,
      confidence: 1,
    }),
    makeSession({
      id: 'anat-2',
      date: '2026-12-02',
      subject: 'Human Anatomy',
      subjectId: 'subj-anatomy',
      chapterName: 'Cardiovascular System',
      minutes: 35,
      confidence: 2,
    }),
  ];

  const activeSignals = computeStudySignals(sessions, REF_DATE, [customSubj.name], [customSubj]);
  assert.equal(activeSignals[0].subject, 'Human Anatomy');
  assert.equal(activeSignals[0].priorityLevel, 'high');
  assert.equal(activeSignals[0].lowestConfidence, 1);
  assert.deepEqual(activeSignals[0].chaptersStudied?.sort(), [
    'Cardiovascular System',
    'Neuroanatomy',
  ]);
  assert.deepEqual(activeSignals[0].availableChapters?.sort(), [
    'Cardiovascular System',
    'Neuroanatomy',
  ]);
});

test('Chapter-wise distribution and history search work across chapters and topics', () => {
  const sessions = [
    makeSession({
      id: 'c1',
      subject: 'Economics',
      chapterName: 'Macroeconomics',
      topicName: 'Monetary Policy',
      minutes: 60,
      confidence: 2,
    }),
    makeSession({
      id: 'c2',
      subject: 'Economics',
      chapterName: 'Macroeconomics',
      topicName: 'Fiscal Deficit',
      minutes: 30,
      confidence: 4,
    }),
    makeSession({
      id: 'c3',
      subject: 'Economics',
      minutes: 45,
      confidence: 5,
    }),
  ];

  const chapterDist = calculateChapterDistribution(sessions);
  assert.equal(chapterDist.length, 1);
  assert.equal(chapterDist[0].chapterName, 'Macroeconomics');
  assert.equal(chapterDist[0].minutes, 90);
  assert.equal(chapterDist[0].averageConfidence, 3);
  assert.equal(chapterDist[0].lowestConfidence, 2);

  const searchByTopic = filterSessions(sessions, {
    search: 'monetary',
    subject: 'all',
    startDate: '',
    endDate: '',
  });
  assert.deepEqual(
    searchByTopic.map((s) => s.id),
    ['c1']
  );
});

test('v1 localStorage seamlessly migrates to universal SubjectItem[] and persists LearningProfile', () => {
  const storage = makeMemoryStorage();
  storage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 1,
      dataOrigin: 'user',
      trackedSubjects: ['Sanskrit', 'Data Structures & Algorithms'],
      sessions: [
        {
          id: 'legacy-1',
          date: REF_DATE,
          subject: 'Sanskrit',
          minutes: 45,
          confidence: 4,
        },
      ],
      goal: { weeklyTargetMinutes: 600 },
    })
  );

  const loaded = loadAppState(storage, REF_DATE);
  assert.equal(loaded.recoveredFromCorruption, false);
  assert.equal(loaded.state.subjects.length, 2);
  const sanskrit = loaded.state.subjects.find((s) => s.name === 'Sanskrit');
  assert.ok(sanskrit);
  assert.equal(loaded.state.sessions[0].subjectId, sanskrit.id);

  // Persist optional skipped or populated LearningProfile
  loaded.state.learningProfile = {
    educationLevel: 'College / University',
    classOrYear: 'Undergraduate',
    examPreparation: 'None / General',
    learningCategory: 'Computing & Technology',
    skipped: false,
    updatedAt: '2026-12-06T12:00:00.000Z',
  };
  saveAppState(loaded.state, storage);

  const reloaded = loadAppState(storage, REF_DATE);
  assert.equal(reloaded.state.learningProfile.educationLevel, 'College / University');
  assert.equal(reloaded.state.learningProfile.classOrYear, 'Undergraduate');

  // Corrupted learningProfile or subjects gracefully recover
  const corrupted = parseStoredState(
    JSON.stringify({
      version: 2,
      dataOrigin: 'user',
      sessions: [],
      subjects: [null, { name: '' }, { name: 'Valid Subject', status: 'archived' }],
      learningProfile: 'invalid',
    }),
    REF_DATE
  );
  assert.equal(corrupted.state.subjects.length, 1);
  assert.equal(corrupted.state.subjects[0].status, 'archived');
  assert.deepEqual(corrupted.state.learningProfile, {});

  // Demo & empty creators produce valid v2 structures
  const demo = createDemoState(REF_DATE);
  assert.equal(demo.subjects.length, 5);
  const empty = createEmptyUserState();
  assert.deepEqual(empty.subjects, []);
});
