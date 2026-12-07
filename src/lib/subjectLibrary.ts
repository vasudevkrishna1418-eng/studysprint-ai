import type {
  ChapterItem,
  SubjectIconId,
  SubjectItem,
  TopicItem,
} from '../types/study';

export const SUBJECT_CATEGORIES = [
  'Science',
  'Mathematics',
  'Humanities',
  'Languages',
  'Commerce',
  'Computer Studies',
  'Competitive Exam Preparation',
  'Custom',
] as const;

export const SUBJECT_COLOR_PALETTE: ReadonlyArray<{ label: string; hex: string }> = [
  { label: 'Violet', hex: '#8B5CF6' },
  { label: 'Cyan', hex: '#22D3EE' },
  { label: 'Emerald', hex: '#10B981' },
  { label: 'Amber', hex: '#F59E0B' },
  { label: 'Indigo', hex: '#6366F1' },
  { label: 'Rose', hex: '#F43F5E' },
  { label: 'Sky', hex: '#38BDF8' },
  { label: 'Teal', hex: '#14B8A6' },
  { label: 'Orange', hex: '#FB923C' },
  { label: 'Pink', hex: '#EC4899' },
];

export const SUBJECT_ICON_OPTIONS: ReadonlyArray<{ id: SubjectIconId; label: string }> = [
  { id: 'book', label: 'Book' },
  { id: 'atom', label: 'Physics / Atom' },
  { id: 'flask', label: 'Chemistry / Lab' },
  { id: 'dna', label: 'Biology / Life' },
  { id: 'calculator', label: 'Mathematics' },
  { id: 'cpu', label: 'Computer / Tech' },
  { id: 'globe', label: 'Geography / World' },
  { id: 'landmark', label: 'History / Civics' },
  { id: 'languages', label: 'Languages' },
  { id: 'briefcase', label: 'Commerce / Law' },
  { id: 'target', label: 'Exam Prep' },
  { id: 'sparkles', label: 'Custom / General' },
];

export const CATEGORY_DEFAULT_COLORS: Record<string, string> = {
  Science: '#22D3EE',
  Mathematics: '#8B5CF6',
  Humanities: '#F59E0B',
  Languages: '#EC4899',
  Commerce: '#10B981',
  'Computer Studies': '#6366F1',
  'Competitive Exam Preparation': '#F43F5E',
  Custom: '#14B8A6',
};

export const CATEGORY_DEFAULT_ICONS: Record<string, SubjectIconId> = {
  Science: 'atom',
  Mathematics: 'calculator',
  Humanities: 'landmark',
  Languages: 'languages',
  Commerce: 'briefcase',
  'Computer Studies': 'cpu',
  'Competitive Exam Preparation': 'target',
  Custom: 'book',
};

export interface LibrarySubjectTemplate {
  name: string;
  category: string;
  color: string;
  icon: SubjectIconId;
  description: string;
  suggestedChapters?: string[];
}

export const PREBUILT_SUBJECT_LIBRARY: ReadonlyArray<LibrarySubjectTemplate> = [
  // SCIENCE
  {
    name: 'Physics',
    category: 'Science',
    color: '#22D3EE',
    icon: 'atom',
    description: 'Mechanics, waves, electromagnetism, optics & modern physics.',
    suggestedChapters: ['Mechanics & Kinematics', 'Electromagnetism', 'Optics & Waves'],
  },
  {
    name: 'Chemistry',
    category: 'Science',
    color: '#14B8A6',
    icon: 'flask',
    description: 'Physical, organic, inorganic reactions & thermodynamics.',
    suggestedChapters: ['Chemical Equilibrium', 'Thermodynamics', 'Organic Chemistry'],
  },
  {
    name: 'Biology',
    category: 'Science',
    color: '#10B981',
    icon: 'dna',
    description: 'Cell biology, genetics, physiology, ecology & biotechnology.',
    suggestedChapters: ['Cell Biology', 'Genetics & Evolution', 'Human Physiology'],
  },
  {
    name: 'Environmental Science',
    category: 'Science',
    color: '#34D399',
    icon: 'globe',
    description: 'Ecosystems, biodiversity, climate systems & sustainability.',
  },
  {
    name: 'General Science',
    category: 'Science',
    color: '#38BDF8',
    icon: 'flask',
    description: 'Foundational physics, chemistry, and life sciences.',
  },

  // MATHEMATICS
  {
    name: 'Mathematics',
    category: 'Mathematics',
    color: '#8B5CF6',
    icon: 'calculator',
    description: 'Core algebra, geometry, calculus & problem solving.',
    suggestedChapters: ['Calculus', 'Linear Algebra', 'Trigonometry'],
  },
  {
    name: 'Algebra',
    category: 'Mathematics',
    color: '#7C3AED',
    icon: 'calculator',
    description: 'Equations, polynomials, matrices & algebraic structures.',
  },
  {
    name: 'Geometry',
    category: 'Mathematics',
    color: '#A78BFA',
    icon: 'calculator',
    description: 'Euclidean geometry, coordinate geometry & spatial reasoning.',
  },
  {
    name: 'Calculus',
    category: 'Mathematics',
    color: '#6366F1',
    icon: 'calculator',
    description: 'Limits, derivatives, integration & differential equations.',
  },
  {
    name: 'Statistics & Probability',
    category: 'Mathematics',
    color: '#818CF8',
    icon: 'calculator',
    description: 'Distributions, inference, combinatorics & probability models.',
  },

  // HUMANITIES
  {
    name: 'History',
    category: 'Humanities',
    color: '#F59E0B',
    icon: 'landmark',
    description: 'World history, modern history, timelines & primary sources.',
  },
  {
    name: 'Geography',
    category: 'Humanities',
    color: '#FB923C',
    icon: 'globe',
    description: 'Physical geography, human settlement & cartography.',
  },
  {
    name: 'Political Science / Civics',
    category: 'Humanities',
    color: '#FBBF24',
    icon: 'landmark',
    description: 'Constitutional governance, political theory & public institutions.',
  },
  {
    name: 'Economics',
    category: 'Humanities',
    color: '#10B981',
    icon: 'briefcase',
    description: 'Microeconomics, macroeconomics, markets & policy analysis.',
  },
  {
    name: 'Psychology',
    category: 'Humanities',
    color: '#EC4899',
    icon: 'sparkles',
    description: 'Cognitive science, behavioral research & human development.',
  },
  {
    name: 'Sociology',
    category: 'Humanities',
    color: '#F472B6',
    icon: 'globe',
    description: 'Social structures, institutions & cultural dynamics.',
  },

  // LANGUAGES
  {
    name: 'English',
    category: 'Languages',
    color: '#EC4899',
    icon: 'languages',
    description: 'Reading comprehension, grammar, essay writing & literature.',
    suggestedChapters: ['Essay & Rhetoric', 'Literature Analysis', 'Grammar & Vocabulary'],
  },
  {
    name: 'Hindi',
    category: 'Languages',
    color: '#F472B6',
    icon: 'languages',
    description: 'Vyakaran, sahitya, comprehension & composition.',
  },
  {
    name: 'Regional Language',
    category: 'Languages',
    color: '#FB7185',
    icon: 'languages',
    description: 'Regional language reading, writing & literature studies.',
  },
  {
    name: 'Foreign Language',
    category: 'Languages',
    color: '#38BDF8',
    icon: 'languages',
    description: 'Vocabulary, grammar drills, listening & conversation practice.',
  },

  // COMMERCE
  {
    name: 'Accountancy',
    category: 'Commerce',
    color: '#10B981',
    icon: 'briefcase',
    description: 'Financial statements, ledgers, cost & corporate accounting.',
  },
  {
    name: 'Business Studies',
    category: 'Commerce',
    color: '#34D399',
    icon: 'briefcase',
    description: 'Management principles, marketing, operations & finance.',
  },
  {
    name: 'Finance',
    category: 'Commerce',
    color: '#14B8A6',
    icon: 'briefcase',
    description: 'Valuation, corporate finance, taxation & capital markets.',
  },
  {
    name: 'Law',
    category: 'Commerce',
    color: '#F59E0B',
    icon: 'landmark',
    description: 'Constitutional, corporate, contract & statutory principles.',
  },

  // COMPUTER STUDIES
  {
    name: 'Computer Science',
    category: 'Computer Studies',
    color: '#6366F1',
    icon: 'cpu',
    description: 'Algorithms, data structures, systems & software design.',
    suggestedChapters: ['Algorithms & Recursion', 'Data Structures', 'Operating Systems'],
  },
  {
    name: 'Programming',
    category: 'Computer Studies',
    color: '#818CF8',
    icon: 'cpu',
    description: 'Coding practice, debugging & language mastery.',
  },
  {
    name: 'Data Structures & Algorithms',
    category: 'Computer Studies',
    color: '#22D3EE',
    icon: 'cpu',
    description: 'Trees, graphs, dynamic programming & complexity analysis.',
  },
  {
    name: 'Artificial Intelligence',
    category: 'Computer Studies',
    color: '#8B5CF6',
    icon: 'sparkles',
    description: 'Machine learning, neural networks, reasoning & evaluation.',
  },

  // COMPETITIVE EXAM PREPARATION
  {
    name: 'Quantitative Aptitude',
    category: 'Competitive Exam Preparation',
    color: '#F43F5E',
    icon: 'target',
    description: 'Speed arithmetic, number systems, ratios & data interpretation.',
  },
  {
    name: 'Logical Reasoning',
    category: 'Competitive Exam Preparation',
    color: '#FB923C',
    icon: 'target',
    description: 'Analytical puzzles, syllogisms, deduction & pattern logic.',
  },
  {
    name: 'Verbal Ability',
    category: 'Competitive Exam Preparation',
    color: '#EC4899',
    icon: 'languages',
    description: 'Critical reasoning, reading speed & vocabulary precision.',
  },
  {
    name: 'General Knowledge',
    category: 'Competitive Exam Preparation',
    color: '#F59E0B',
    icon: 'globe',
    description: 'Static GK, history, geography, science & polity facts.',
  },
  {
    name: 'Current Affairs',
    category: 'Competitive Exam Preparation',
    color: '#22D3EE',
    icon: 'globe',
    description: 'National, international, economic & policy updates.',
  },
  {
    name: 'Mock Test Analysis',
    category: 'Competitive Exam Preparation',
    color: '#8B5CF6',
    icon: 'target',
    description: 'Error logs, pacing review & timed mock test retrospectives.',
  },
];

export const LEARNING_PROFILE_OPTIONS = {
  educationLevels: [
    'School',
    'College / University',
    'Competitive Examination',
    'Independent Learning',
  ],
  classesOrYears: [
    'Class 9',
    'Class 10',
    'Class 11',
    'Class 12',
    'Undergraduate',
    'Postgraduate',
    'Other',
  ],
  examPreparations: ['None / General', 'JEE', 'NEET', 'NDA', 'CA', 'UPSC', 'Other'],
  learningCategories: [
    'STEM & Quantitative',
    'Medical & Life Sciences',
    'Commerce & Finance',
    'Humanities & Civil Services',
    'Computing & Technology',
    'General & Multidisciplinary',
  ],
} as const;

export function createStableId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function resolveDefaultCategoryForSubject(name: string): string {
  const match = PREBUILT_SUBJECT_LIBRARY.find(
    (item) => item.name.toLowerCase() === name.trim().toLowerCase()
  );
  return match?.category ?? 'Custom';
}

export function resolveDefaultAppearanceForSubject(
  name: string,
  category?: string
): { color: string; icon: SubjectIconId; category: string } {
  const cleanName = name.trim();
  const libraryMatch = PREBUILT_SUBJECT_LIBRARY.find(
    (item) => item.name.toLowerCase() === cleanName.toLowerCase()
  );
  const resolvedCategory = category?.trim() || libraryMatch?.category || 'Custom';
  return {
    category: resolvedCategory,
    color:
      libraryMatch?.color ??
      CATEGORY_DEFAULT_COLORS[resolvedCategory] ??
      SUBJECT_COLOR_PALETTE[Math.abs(hashString(cleanName)) % SUBJECT_COLOR_PALETTE.length].hex,
    icon:
      libraryMatch?.icon ??
      CATEGORY_DEFAULT_ICONS[resolvedCategory] ??
      'book',
  };
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}

export interface CreateSubjectInput {
  id?: string;
  name: string;
  category?: string;
  color?: string;
  icon?: SubjectIconId;
  chapters?: Array<{ id?: string; name: string; topics?: Array<{ id?: string; name: string }> }>;
  status?: 'active' | 'archived';
  createdAt?: string;
  updatedAt?: string;
}

export function createSubjectItem(input: CreateSubjectInput): SubjectItem {
  const nowIso = new Date().toISOString();
  const cleanName = input.name.trim();
  const defaults = resolveDefaultAppearanceForSubject(cleanName, input.category);

  const chapters: ChapterItem[] = [];
  const seenChapters = new Set<string>();

  for (const ch of input.chapters ?? []) {
    const chName = ch.name.trim();
    if (!chName || seenChapters.has(chName.toLowerCase())) continue;
    seenChapters.add(chName.toLowerCase());

    const topics: TopicItem[] = [];
    const seenTopics = new Set<string>();
    for (const tp of ch.topics ?? []) {
      const tpName = tp.name.trim();
      if (!tpName || seenTopics.has(tpName.toLowerCase())) continue;
      seenTopics.add(tpName.toLowerCase());
      topics.push({
        id: tp.id?.trim() || createStableId('top'),
        name: tpName,
      });
    }

    chapters.push({
      id: ch.id?.trim() || createStableId('chap'),
      name: chName,
      topics,
    });
  }

  return {
    id: input.id?.trim() || createStableId('subj'),
    name: cleanName,
    category: defaults.category,
    color: input.color?.trim() || defaults.color,
    icon: input.icon ?? defaults.icon,
    chapters,
    status: input.status === 'archived' ? 'archived' : 'active',
    createdAt: input.createdAt ?? nowIso,
    updatedAt: input.updatedAt ?? nowIso,
  };
}

export function searchSubjectLibrary(
  query: string,
  categoryFilter: string = 'All'
): LibrarySubjectTemplate[] {
  const q = query.trim().toLowerCase();
  return PREBUILT_SUBJECT_LIBRARY.filter((item) => {
    if (categoryFilter !== 'All' && item.category !== categoryFilter) {
      return false;
    }
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q)
    );
  });
}

export function findSubjectByNameOrId(
  subjects: SubjectItem[],
  nameOrId: { subject?: string; subjectId?: string }
): SubjectItem | undefined {
  if (nameOrId.subjectId) {
    const byId = subjects.find((s) => s.id === nameOrId.subjectId);
    if (byId) return byId;
  }
  const clean = nameOrId.subject?.trim().toLowerCase();
  if (!clean) return undefined;
  return subjects.find((s) => s.name.trim().toLowerCase() === clean);
}
