import { z } from 'zod';
import { getTodayLocalDate, parseLocalDate, calendarDaysBetween } from './dateUtils';
import type { ConfidenceRating, SessionFormValues, SubjectItem } from '../types/study';

export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  errors: Record<string, string>;
}

export interface ValidatedSessionPayload {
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
}

export function createSessionSchema(referenceDate: string = getTodayLocalDate()) {
  return z.object({
    date: z
      .string({ error: 'Please enter a study date.' })
      .trim()
      .min(1, 'Study date is required.')
      .refine((val) => parseLocalDate(val) !== null, {
        message: 'Enter a valid calendar date (YYYY-MM-DD).',
      })
      .refine((val) => calendarDaysBetween(val, referenceDate) >= 0, {
        message: 'Study date cannot be in the future.',
      }),
    subject: z
      .string({ error: 'Subject name is required.' })
      .trim()
      .min(1, 'Subject name cannot be blank.')
      .max(60, 'Subject name must be 60 characters or fewer.'),
    subjectId: z.string().trim().optional(),
    chapterId: z.string().trim().optional(),
    chapterName: z
      .string()
      .trim()
      .max(80, 'Chapter name must be 80 characters or fewer.')
      .optional(),
    topicId: z.string().trim().optional(),
    topicName: z
      .string()
      .trim()
      .max(80, 'Topic name must be 80 characters or fewer.')
      .optional(),
    minutes: z.preprocess(
      (val) => {
        if (typeof val === 'string') {
          const trimmed = val.trim();
          if (trimmed === '') return NaN;
          return Number(trimmed);
        }
        return val;
      },
      z
        .number({ error: 'Minutes studied must be a valid number.' })
        .finite('Minutes studied must be a finite number.')
        .positive('Minutes studied must be greater than 0.')
        .max(1440, 'A single session cannot exceed 1,440 minutes (24 hours).')
        .transform((val) => Math.round(val))
    ),
    confidence: z.preprocess(
      (val) => (typeof val === 'string' ? Number(val) : val),
      z
        .number({ error: 'Confidence rating is required.' })
        .int('Confidence rating must be a whole number from 1 to 5.')
        .min(1, 'Confidence rating must be between 1 and 5.')
        .max(5, 'Confidence rating must be between 1 and 5.')
    ),
    notes: z
      .string()
      .trim()
      .max(240, 'Notes must be 240 characters or fewer.')
      .optional(),
  });
}

export function validateSessionInput(
  input: SessionFormValues,
  referenceDate: string = getTodayLocalDate()
): ValidationResult<ValidatedSessionPayload> {
  const schema = createSessionSchema(referenceDate);
  const parsed = schema.safeParse(input);

  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0] ?? 'form');
      if (!errors[field]) {
        errors[field] = issue.message;
      }
    }
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      date: parsed.data.date,
      subject: parsed.data.subject,
      subjectId: parsed.data.subjectId || undefined,
      chapterId: parsed.data.chapterId || undefined,
      chapterName: parsed.data.chapterName || undefined,
      topicId: parsed.data.topicId || undefined,
      topicName: parsed.data.topicName || undefined,
      minutes: parsed.data.minutes,
      confidence: parsed.data.confidence as ConfidenceRating,
      notes: parsed.data.notes ? parsed.data.notes : undefined,
    },
    errors: {},
  };
}

export function validateSubjectName(
  rawName: string,
  existingSubjects: SubjectItem[],
  excludeSubjectId?: string
): ValidationResult<string> {
  const clean = rawName.trim();
  if (!clean) {
    return { success: false, errors: { name: 'Subject name cannot be blank.' } };
  }
  if (clean.length > 60) {
    return {
      success: false,
      errors: { name: 'Subject name must be 60 characters or fewer.' },
    };
  }
  const duplicate = existingSubjects.find(
    (s) => s.id !== excludeSubjectId && s.name.trim().toLowerCase() === clean.toLowerCase()
  );
  if (duplicate) {
    return {
      success: false,
      errors: {
        name:
          duplicate.status === 'archived'
            ? `"${duplicate.name}" already exists in Archived Subjects. Restore it instead.`
            : `"${duplicate.name}" already exists in your subjects.`,
      },
    };
  }
  return { success: true, data: clean, errors: {} };
}

export function validateHierarchyName(
  rawName: string,
  existingNames: string[],
  label: 'Chapter' | 'Topic'
): ValidationResult<string> {
  const clean = rawName.trim();
  if (!clean) {
    return { success: false, errors: { name: `${label} name cannot be blank.` } };
  }
  if (clean.length > 80) {
    return {
      success: false,
      errors: { name: `${label} name must be 80 characters or fewer.` },
    };
  }
  if (existingNames.some((n) => n.trim().toLowerCase() === clean.toLowerCase())) {
    return {
      success: false,
      errors: { name: `This ${label.toLowerCase()} already exists.` },
    };
  }
  return { success: true, data: clean, errors: {} };
}

export const weeklyGoalHoursSchema = z.preprocess(
  (val) => {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed === '') return NaN;
      return Number(trimmed);
    }
    return val;
  },
  z
    .number({ error: 'Weekly target hours must be a valid number.' })
    .finite('Weekly target hours must be a finite number.')
    .min(0.5, 'Weekly target must be at least 0.5 hours (30 minutes).')
    .max(112, 'Weekly target cannot exceed 112 hours.')
);

export function validateWeeklyGoalHours(hoursInput: string | number): ValidationResult<number> {
  const parsed = weeklyGoalHoursSchema.safeParse(hoursInput);
  if (!parsed.success) {
    return {
      success: false,
      errors: {
        weeklyTargetHours: parsed.error.issues[0]?.message ?? 'Invalid weekly target hours.',
      },
    };
  }
  return {
    success: true,
    data: Math.round(parsed.data * 60),
    errors: {},
  };
}
