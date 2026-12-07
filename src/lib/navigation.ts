import type { PageId } from '../types/study';

export const VALID_PAGE_IDS: readonly PageId[] = [
  'dashboard',
  'logger',
  'subjects',
  'history',
  'analytics',
  'radar',
  'coach',
  'timer',
  'goals',
  'achievements',
  'settings',
] as const;

export interface NavigationEntry {
  page: PageId;
  subject?: string;
}

export function isValidPageId(value: string | null | undefined): value is PageId {
  if (!value) return false;
  return (VALID_PAGE_IDS as readonly string[]).includes(value);
}

export function getPageFromUrlSearch(search: string): PageId {
  try {
    const params = new URLSearchParams(search);
    const page = params.get('page');
    return isValidPageId(page) ? page : 'dashboard';
  } catch {
    return 'dashboard';
  }
}

export function getSubjectFromUrlSearch(search: string): string | undefined {
  try {
    const params = new URLSearchParams(search);
    const subject = params.get('subject')?.trim();
    return subject ? subject : undefined;
  } catch {
    return undefined;
  }
}

export function buildPageUrl(
  page: PageId,
  subject?: string,
  currentSearch: string = ''
): string {
  const params = new URLSearchParams(currentSearch);

  if (page === 'dashboard') {
    params.delete('page');
    params.delete('subject');
  } else {
    params.set('page', page);
    const cleanSubject = subject?.trim();
    if (page === 'logger' && cleanSubject) {
      params.set('subject', cleanSubject);
    } else {
      params.delete('subject');
    }
  }

  const query = params.toString();
  return query ? `?${query}` : windowLocationPathnameFallback();
}

function windowLocationPathnameFallback(): string {
  if (typeof window !== 'undefined' && window.location?.pathname) {
    return window.location.pathname;
  }
  return '/';
}

export function pushNavigationEntry(
  stack: NavigationEntry[],
  next: NavigationEntry
): NavigationEntry[] {
  const normalizedNext: NavigationEntry = {
    page: next.page,
    subject: next.page === 'logger' && next.subject?.trim() ? next.subject.trim() : undefined,
  };

  if (stack.length === 0) {
    return [normalizedNext];
  }

  const top = stack[stack.length - 1];
  if (top.page === normalizedNext.page && top.subject === normalizedNext.subject) {
    return stack;
  }

  return [...stack, normalizedNext];
}

export function popNavigationEntry(stack: NavigationEntry[]): {
  target: NavigationEntry;
  nextStack: NavigationEntry[];
} {
  if (stack.length <= 1) {
    const fallback: NavigationEntry = { page: 'dashboard' };
    return { target: fallback, nextStack: [fallback] };
  }

  const nextStack = stack.slice(0, -1);
  const target = nextStack[nextStack.length - 1];
  return { target, nextStack };
}
