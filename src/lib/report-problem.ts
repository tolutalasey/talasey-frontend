import { addStep, recentSteps } from './problems/trail';
import { newRequestId, referenceOf } from './problems/wording';

export interface Problem {
  area: 'shop' | 'admin';
  message: string;
  detail?: string;
  digest?: string;
  requestId?: string;
}

const sent = new Set<string>();

// Adds a problem to the error log staff can read in the admin, once per page, and gives back
// a short reference for it. Never gets in the visitor's way.
export function reportProblem(problem: Problem): string {
  const requestId = problem.requestId ?? newRequestId();
  if (typeof window === 'undefined') return referenceOf(requestId);
  const page = window.location.pathname + window.location.search;
  const key = `${page}|${problem.message}`;
  addStep(`Hit a problem: ${problem.message}`);
  if (sent.has(key)) return referenceOf(requestId);
  sent.add(key);
  const body = JSON.stringify({
    ...problem,
    page,
    requestId,
    detail: problem.detail?.slice(0, 8000),
    trail: recentSteps(),
  });
  void fetch('/api/report-error', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => undefined);
  return referenceOf(requestId);
}
