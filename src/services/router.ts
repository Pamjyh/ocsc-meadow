import { useCallback, useEffect, useRef, useState } from 'react';

export type AppRoute =
  | { name: 'dashboard' }
  | { name: 'study'; docId: string | null }
  | { name: 'exams'; tab: 'interactive' | 'pdf' | 'review'; subject?: string }
  | { name: 'exam-runner'; examId: string };

export function parseHash(rawHash: string): AppRoute {
  const withoutPrefix = rawHash.replace(/^#\/?/, '').trim();
  if (!withoutPrefix) {
    return { name: 'dashboard' };
  }

  const [pathPart = '', queryPart = ''] = withoutPrefix.split('?');
  const cleaned = pathPart.trim();
  if (!cleaned) {
    return { name: 'dashboard' };
  }

  const segments = cleaned.split('/').filter(Boolean);
  const first = segments[0];
  const second = segments[1] ? decodeURIComponent(segments[1]) : null;
  const params = new URLSearchParams(queryPart);
  const subjectParam = params.get('subject')?.trim() || undefined;

  if (first === 'study') {
    return { name: 'study', docId: second };
  }

  if (first === 'exams') {
    if (!second) {
      return subjectParam
        ? { name: 'exams', tab: 'interactive', subject: subjectParam }
        : { name: 'exams', tab: 'interactive' };
    }
    if (second === 'pdf') {
      return subjectParam
        ? { name: 'exams', tab: 'pdf', subject: subjectParam }
        : { name: 'exams', tab: 'pdf' };
    }
    if (second === 'review') {
      return subjectParam
        ? { name: 'exams', tab: 'review', subject: subjectParam }
        : { name: 'exams', tab: 'review' };
    }
    return { name: 'exam-runner', examId: second };
  }

  return { name: 'dashboard' };
}

export function buildHash(route: AppRoute): string {
  switch (route.name) {
    case 'dashboard':
      return '#/';
    case 'study':
      return route.docId ? `#/study/${encodeURIComponent(route.docId)}` : '#/study';
    case 'exams': {
      const base =
        route.tab === 'pdf'
          ? '#/exams/pdf'
          : route.tab === 'review'
            ? '#/exams/review'
            : '#/exams';
      return route.subject && route.subject !== 'all'
        ? `${base}?subject=${encodeURIComponent(route.subject)}`
        : base;
    }
    case 'exam-runner':
      return `#/exams/${encodeURIComponent(route.examId)}`;
  }
}

export function isSameRoute(a: AppRoute, b: AppRoute): boolean {
  if (a.name !== b.name) return false;
  if (a.name === 'study' && b.name === 'study') return a.docId === b.docId;
  if (a.name === 'exams' && b.name === 'exams') {
    return a.tab === b.tab && (a.subject ?? '') === (b.subject ?? '');
  }
  if (a.name === 'exam-runner' && b.name === 'exam-runner') return a.examId === b.examId;
  return true;
}

export function useHashRoute(): {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
} {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseHash(window.location.hash),
  );
  const routeRef = useRef(route);
  routeRef.current = route;

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHash(window.location.hash);
      setRoute((prev) => (isSameRoute(prev, parsed) ? prev : parsed));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    if (isSameRoute(routeRef.current, next)) return;

    const prevName = routeRef.current.name;
    const targetHash = buildHash(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    routeRef.current = next;
    setRoute((prev) => (isSameRoute(prev, next) ? prev : next));

    // Reset scroll to top cleanly when switching between top-level sections
    if (prevName !== next.name && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  return { route, navigate };
}
