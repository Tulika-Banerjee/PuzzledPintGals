import assert from 'node:assert/strict';
import test from 'node:test';
import { validateCalendarPhotos } from '../scripts/validate-calendar-photos.mjs';

test('calendar photo edits keep all 24 original photo slots and bound the crop', () => {
  const order = Array.from({ length: 24 }, (_, index) => index + 1);
  [order[0], order[4]] = [order[4], order[0]];
  assert.equal(validateCalendarPhotos({ order, crops: { 5: { x: .33, y: .12, zoom: 1.53 } } }), true);
  assert.equal(validateCalendarPhotos({ order: [1, ...order.slice(1)], crops: {} }), false);
  assert.equal(validateCalendarPhotos({ order, crops: { 5: { x: 2, y: 0, zoom: 1 } } }), false);
  assert.equal(validateCalendarPhotos({ order, crops: { 25: { x: 0, y: 0, zoom: 1 } } }), false);
  assert.equal(validateCalendarPhotos({ order, crops: { 5: { x: 0, y: 0, zoom: .5 } } }), false);
});
