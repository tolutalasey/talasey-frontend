export interface Problem {
  area: 'shop' | 'admin';
  message: string;
  detail?: string;
  digest?: string;
}

// Adds a problem to the error log staff can read in the admin. Never gets in the visitor's way.
export function reportProblem(problem: Problem) {
  if (typeof window === 'undefined') return;
  const body = JSON.stringify({
    ...problem,
    page: window.location.pathname + window.location.search,
    detail: problem.detail?.slice(0, 8000),
  });
  void fetch('/api/report-error', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => undefined);
}
