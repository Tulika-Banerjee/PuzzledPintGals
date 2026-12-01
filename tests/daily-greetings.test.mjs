import assert from 'node:assert/strict';
import test from 'node:test';
import { dailyGreetingFor, dailyGreetings, readGreetingPreviewDate } from '../src/data/dailyGreetings.js';

const schedule = [[1, 0], [2, 1], [10, 9], [11, 0], [20, 9], [21, 0], [24, 3]];

test('all five friends have ten greetings that repeat across Advent 2026', () => {
  assert.deepEqual(Object.keys(dailyGreetings).sort(), ['priya', 'ramyani', 'savani', 'shreya', 'upasana']);
  for (const [friend, greetings] of Object.entries(dailyGreetings)) {
    assert.equal(greetings.length, 10, friend);
    assert.equal(new Set(greetings).size, 10, friend);
    for (const [day, index] of schedule) {
      const date = new Date(Date.UTC(2026, 11, day, 5));
      assert.equal(dailyGreetingFor(friend, date), greetings[index], `${friend} on December ${day}`);
    }
  }
});

test('the greeting changes at Eastern midnight and stays fixed across the UTC date boundary', () => {
  const messages = dailyGreetings.upasana;
  assert.equal(dailyGreetingFor(' UpAsAnA ', new Date('2026-12-02T00:00:00Z')), messages[0]);
  assert.equal(dailyGreetingFor('upasana', new Date('2026-12-02T04:59:59.999Z')), messages[0]);
  assert.equal(dailyGreetingFor('upasana', new Date('2026-12-02T05:00:00Z')), messages[1]);
  assert.equal(dailyGreetingFor('upasana', new Date('2026-12-03T04:59:59.999Z')), messages[1]);
});

test('dates outside Advent and invalid names or dates have stable fallbacks', () => {
  for (const date of ['2026-11-30T17:00:00Z', '2026-12-25T05:00:00Z', '2027-12-02T17:00:00Z', 'invalid']) {
    assert.equal(dailyGreetingFor('priya', new Date(date)), dailyGreetings.priya[0]);
  }
  assert.equal(dailyGreetingFor('priya', null), dailyGreetings.priya[0]);
  assert.equal(dailyGreetingFor('unknown'), 'Welcome to the Advent Calendar.');
});

test('the preview date accepts real calendar dates only', () => {
  assert.equal(dailyGreetingFor('savani', readGreetingPreviewDate('2026-12-24')), dailyGreetings.savani[3]);
  for (const invalid of [null, '', '2026-12-2', '2026-02-30', '2026-13-03']) {
    assert.equal(readGreetingPreviewDate(invalid), undefined);
  }
});
