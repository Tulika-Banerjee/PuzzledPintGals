import { calculateScore, MAX_ACTIVE_MS, MAX_ATTEMPTS, MAX_HINTS, SCORING_VERSION } from './competition-scoring.js';

export const pendingPrefix = 'pint:pending-result:';
const volatile = new Map();

function read(key) {
  if (volatile.has(key)) return volatile.get(key);
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

function write(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)); volatile.delete(key); return true; }
  catch { volatile.set(key, data); return false; }
}

const activityKey = (friend, day, testing) => `pint:activity:${testing ? 'preview:' : ''}${friend}:${day}`;

export function clearPreviewActivity(friend, day) {
  const key = activityKey(friend, day, true);
  volatile.delete(key);
  try { localStorage.removeItem(key); } catch {}
}

export function startCompetitionSession({ element, friend, day, type, testing }) {
  const key = activityKey(friend, day, testing);
  const previous = read(key);
  const activity = previous?.version === SCORING_VERSION && !previous.completed
    ? previous : { version: SCORING_VERSION, attempts: 0, hints: 0, mistakes: 0, elapsedMs: 0, offline: false, started: false };
  let since = null;
  let stopped = false;
  const announce = message => {
    if (window.parent !== window) parent.postMessage({ ...message, friend, day, testing }, location.origin);
  };
  function flush() {
    if (since !== null) {
      const now = performance.now();
      activity.elapsedMs = Math.min(MAX_ACTIVE_MS, activity.elapsedMs + Math.max(0, now - since));
      since = now;
    }
    if (activity.started) write(key, activity);
  }
  function resume() {
    if (stopped || document.hidden || since !== null || !activity.started) return;
    since = performance.now();
    if (!navigator.onLine) activity.offline = true;
    flush();
    announce({ type: 'pint-score-start' });
  }
  function begin() { activity.started = true; resume(); }
  function pause() { flush(); since = null; }
  function visibility() { if (document.hidden) pause(); else resume(); }
  function offline() { if (activity.started) { activity.offline = true; flush(); } }
  function interacted(event) {
    if (!event.isTrusted || event.isComposing) return;
    if (event.type === 'keydown' && !/^(?:\w| |Enter|Backspace|Delete|Arrow\w+)$/.test(event.key)) return;
    if (event.target.closest?.('button, input, select, canvas, [contenteditable]') || event.type === 'keydown') begin();
  }
  element.addEventListener('click', interacted, true);
  element.addEventListener('keydown', interacted, true);
  element.addEventListener('pointerdown', interacted, true);
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('offline', offline);
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', resume);
  const timer = setInterval(() => { if (since !== null) flush(); }, 4000);
  resume();

  function close() {
    if (stopped) return;
    pause();
    stopped = true;
    clearInterval(timer);
    element.removeEventListener('click', interacted, true);
    element.removeEventListener('keydown', interacted, true);
    element.removeEventListener('pointerdown', interacted, true);
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('offline', offline);
    window.removeEventListener('pagehide', pause);
    window.removeEventListener('pageshow', resume);
    announce({ type: 'pint-score-end' });
  }

  return {
    begin,
    elapsedMs() {
      const current = since === null ? 0 : Math.max(0, performance.now() - since);
      return Math.min(MAX_ACTIVE_MS, activity.elapsedMs + current);
    },
    hint() { if (!stopped) { begin(); activity.hints = Math.min(MAX_HINTS, activity.hints + 1); flush(); } },
    attempt(wrong = false) {
      if (stopped) return;
      begin();
      activity.attempts = Math.min(MAX_ATTEMPTS, activity.attempts + 1);
      if (wrong) activity.mistakes = Math.min(activity.attempts, activity.mistakes + 1);
      flush();
    },
    complete() {
      if (stopped) return null;
      close();
      const result = { friend, day, type, status: 'completed', version: SCORING_VERSION, attempts: Math.max(1, activity.attempts),
        hints: activity.hints, mistakes: Math.min(activity.mistakes, Math.max(0, activity.attempts - 1)),
        elapsedMs: Math.round(activity.elapsedMs), offline: activity.offline || !navigator.onLine };
      const score = calculateScore(type, result);
      let stored = true;
      if (!testing) {
        const pendingKey = pendingPrefix + friend + ':' + day;
        const existing = read(pendingKey);
        stored = existing ? true : write(pendingKey, result);
        announce({ type: 'pint-score-queued', result });
      }
      write(key, { ...activity, completed: true });
      return { ...result, ...score, testing, stored };
    },
    close,
  };
}
