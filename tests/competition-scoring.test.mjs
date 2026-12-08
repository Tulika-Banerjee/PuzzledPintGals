import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateScore, scoringRules } from '../public/puzzles/competition-scoring.js';
import { puzzleSchedule } from '../public/puzzles/puzzle-schedule.js';
import { rankPlayers } from '../src/competition/standings.js';

test('the city bonus affects final rankings without changing puzzle points or daily ranks', () => {
  const players = [
    { name:'First', bonusPoints:0, days:[{points:80,hints:0,elapsedMs:30000}] },
    { name:'Second', bonusPoints:50, days:[{points:60,hints:0,elapsedMs:30000}] },
  ];
  assert.equal(rankPlayers(players)[0].name,'First');
  const rows = rankPlayers(players,true);
  assert.equal(rows[0].name,'Second');
  assert.equal(rows[0].puzzlePoints,60);
  assert.equal(rows[0].points,110);
});

const completed = { status: 'completed', hints: 0, mistakes: 0, attempts: 1, elapsedMs: 60_000, offline: false };
export const examples = [
  [1, 'wordle', { ...completed, attempts: 2, elapsedMs: 120_000 }, { points: 97, accuracy: 67, speed: 30 }],
  [2, 'connections', { ...completed, attempts: 5, mistakes: 1, hints: 1, elapsedMs: 360_000 }, { points: 78, accuracy: 58, speed: 20 }],
  [8, 'cryptic', { ...completed, elapsedMs: 1_440_000 }, { points: 85, accuracy: 70, speed: 15 }],
  [6, 'hints', { ...completed, attempts: 2, mistakes: 1, hints: 3, elapsedMs: 180_000 }, { points: 72, accuracy: 42, speed: 30 }],
];

test('all 24 puzzle engines have a target and the supplied scoring examples match', () => {
  assert.deepEqual(Object.keys(scoringRules), puzzleSchedule);
  for (const [, type, activity, expected] of examples) assert.deepEqual(calculateScore(type, activity), expected);
  assert.equal(calculateScore('airdraw', completed).points, 100);
});

test('scoring stays bounded, does not double-penalize exploration, and handles failures', () => {
  assert.equal(calculateScore('wordle', { ...completed, attempts: 2, mistakes: 1 }).points, 97);
  assert.equal(calculateScore('semantle', { ...completed, attempts: 8 }).accuracy, 70);
  assert.equal(calculateScore('semantle', { ...completed, attempts: 19 }).accuracy, 62);
  assert.equal(calculateScore('connections', { ...completed, attempts: 5, mistakes: 3 }).accuracy, 58);
  assert.deepEqual(calculateScore('wordle', { ...completed, status: 'failed' }), { points: 0, accuracy: 0, speed: 0 });
  assert.equal(calculateScore('airdraw', { ...completed, offline: true }).points, 70);
  assert.equal(calculateScore('airdraw', { ...completed, elapsedMs: 0 }).speed, 0);
  assert.equal(calculateScore('airdraw', { ...completed, elapsedMs: -100 }).speed, 0);
  assert.equal(calculateScore('wordle', { ...completed, attempts: 2000, hints: 32, offline: true }).points, 0);
  for (const [index, expected] of [30,20,15,10,8].entries()) {
    assert.equal(calculateScore('wordle', { ...completed, elapsedMs: 180000 * [1,1.5,2,3,4][index] }).speed, expected);
  }
});

test('leaderboard sorts by points, finishes, hints and active time and preserves shared rank', () => {
  const make = (name, ...points) => ({ name, days: points.map(([points, hints, elapsedMs], i) => ({ day: i + 1, points, hints, elapsedMs })) });
  const rows = rankPlayers([make('E',[40,1,80]), make('C',[40,0,30]),make('D',[40,0,30]),make('A',[41,3,100]),make('B',[21,1,50],[19,1,60]),make('F',[40,0,80])]);
  assert.deepEqual(rows.map(({name, rank}) => [name,rank]), [['A',1],['B',2],['C',3],['D',3],['F',5],['E',6]]);
  assert.equal(rows[1].best.day,1);
});
