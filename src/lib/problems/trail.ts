const LIMIT = 20;
let steps: string[] = [];

const time = () => new Date().toTimeString().slice(0, 8);

// The last few things someone did before a problem: pages opened, buttons pressed, requests
// that failed. Never what they typed.
export function addStep(what: string) {
  const clean = what.replace(/\s+/g, ' ').trim().slice(0, 140);
  if (!clean || steps.at(-1)?.endsWith(clean)) return;
  steps = [...steps, `${time()} ${clean}`].slice(-LIMIT);
}

export const recentSteps = () => [...steps];

function labelOf(target: EventTarget | null): string | null {
  const element = (target as Element | null)?.closest?.(
    'button, a, [role="button"], [role="menuitem"], [role="tab"]',
  );
  if (!element) return null;
  const label = element.getAttribute('aria-label') ?? element.textContent ?? '';
  return label.trim() ? label.trim().slice(0, 60) : null;
}

export function startTrail(): () => void {
  addStep(`Opened ${window.location.pathname}`);
  const pressed = (event: Event) => {
    const label = labelOf(event.target);
    if (label) addStep(`Pressed "${label}"`);
  };
  document.addEventListener('click', pressed, { capture: true });
  return () => document.removeEventListener('click', pressed, { capture: true });
}
