export const SCORING_VERSION = 1;
export const MAX_ATTEMPTS = 2000;
export const MAX_HINTS = 32;
export const MAX_ACTIVE_MS = 7 * 24 * 60 * 60 * 1000;

// Bands are inclusive. Moving beyond each band costs the configured step.
export const scoringRules = {
  wordle:       { minutes: 3, attempts: 'valid words', step: 3, bands: null },
  connections:  { minutes: 4, attempts: 'submitted groups of four', mistakes: true },
  crossword:    { minutes: 5, attempts: 'complete grid checks', mistakes: true },
  semantle:     { minutes: 8, attempts: 'distinct recognized guesses', step: 4, bands: [8, 18, 30, 50] },
  scramble:     { minutes: 2, attempts: 'complete arrangements', mistakes: true },
  hints:        { minutes: 3, attempts: 'submitted answers', mistakes: true, hints: 'extra clue cards' },
  spotle:       { minutes: 5, attempts: 'distinct recognized artists', step: 4, bands: [3, 6, 10, 16] },
  cryptic:      { minutes: 12, attempts: 'complete grid checks', mistakes: true },
  strands:      { minutes: 6, attempts: 'submitted paths', mistakes: true },
  queens:       { minutes: 6, attempts: 'checks with the full number of pieces', mistakes: true },
  nonogram:     { minutes: 7, attempts: 'picture checks', mistakes: true },
  rebus:        { minutes: 3, attempts: 'submitted answers', mistakes: true },
  wordladder:   { minutes: 5, attempts: 'valid ladder moves' },
  worldle:      { minutes: 4, attempts: 'distinct valid countries', step: 3, bands: [2, 5, 9, 15] },
  mastermind:   { minutes: 5, attempts: 'complete code guesses', step: 4, bands: [3, 5, 8, 12] },
  sudoku:       { minutes: 6, attempts: 'complete grid checks', mistakes: true },
  cryptogram:   { minutes: 6, attempts: 'complete substitution checks', mistakes: true },
  globle:       { minutes: 5, attempts: 'distinct valid countries', step: 3, bands: [2, 5, 9, 15] },
  songguess:    { minutes: 5, attempts: 'submitted song titles', step: 3, bands: null, hints: 'explicitly requested clue cards' },
  spellingbee:  { minutes: 8, attempts: 'valid distinct words' },
  waffle:       { minutes: 7, attempts: 'completed swaps', step: 3, bands: [10, 13, 17, 22] },
  pinpoint:     { minutes: 4, attempts: 'submitted answers', mistakes: true, hints: 'extra clue cards' },
  mysterysearch:{ minutes: 6, attempts: 'submitted paths and final answers', mistakes: true },
  airdraw:      { minutes: 8, attempts: 'saved drawings' },
};

const integer = (value, max) => Number.isFinite(value) ? Math.min(max, Math.max(0, Math.trunc(value))) : 0;

export function calculateScore(type, activity) {
  const rule = Object.hasOwn(scoringRules, type) ? scoringRules[type] : null;
  if (!rule || activity.status !== 'completed') return { points: 0, accuracy: 0, speed: 0 };
  const attempts = integer(activity.attempts, MAX_ATTEMPTS);
  const hints = integer(activity.hints, MAX_HINTS);
  const mistakes = rule.mistakes ? integer(activity.mistakes, attempts) : 0;
  const steps = rule.bands ? rule.bands.filter(limit => attempts > limit).length : Math.max(0, attempts - 1);
  const accuracy = Math.max(0, 70 - hints * 8 - mistakes * 4 - steps * (rule.step ?? 0));
  const elapsed = integer(activity.elapsedMs, MAX_ACTIVE_MS);
  const speed = activity.offline || elapsed === 0 ? 0 : Math.round(30 * Math.min(1, rule.minutes * 60_000 / elapsed));
  return { points: accuracy + speed, accuracy, speed };
}
