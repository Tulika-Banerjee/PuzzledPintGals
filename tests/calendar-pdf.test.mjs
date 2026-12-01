import assert from 'node:assert/strict';
import test from 'node:test';
import { calendarPdfChoices, selectCalendarPhotos, wrapJpegInPdf } from '../public/calendar-pdf.js';

test('the PDF spreads photo faces over the available days and keeps illustrated faces in a full calendar', () => {
  const days = Array.from({ length: 24 }, (_, i) => ({ day: i + 1, photo: 'assigned.jpg' }));
  assert.deepEqual([...selectCalendarPhotos(days)], [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24]);
  const verifiedDays = [2, 5, 10, 13];
  const partial = days.map(day => ({ ...day, photo: verifiedDays.includes(day.day) ? day.photo : null }));
  assert.deepEqual([...selectCalendarPhotos(partial)], verifiedDays);
  assert.equal(selectCalendarPhotos(days.map(day => ({ day: day.day }))).size, 0);
});

test('PDF offsets stay valid after embedding the binary photo page', async () => {
  const jpeg = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], { type: 'image/jpeg' });
  const pdf = wrapJpegInPdf(jpeg, 1600, 2263);
  assert.equal(pdf.type, 'application/pdf');
  const bytes = Buffer.from(await pdf.arrayBuffer()).toString('latin1');
  const xref = Number(bytes.match(/startxref\n(\d+)\n%%EOF/)[1]);
  assert.equal(bytes.slice(xref, xref + 4), 'xref');
  const offsets = bytes.slice(xref).split('\n').slice(3, 8);
  offsets.forEach((offset, index) => {
    const start = Number(offset.slice(0, 10));
    assert.equal(bytes.slice(start, start + 7), `${index + 1} 0 obj`);
  });
});

test('PDF choices honor the creator’s layout and only print photos available to the player', () => {
  const tiles = [{ day: 1, photo: 'day-01.jpg' }, { day: 2 }, { day: 3, photo: 'day-03.jpg' }];
  const preferences = {
    1: { photo: false, caption: false, theme: false },
    2: { photo: true, caption: true, theme: false },
    3: { photo: true, caption: true, theme: true },
  };
  assert.deepEqual(calendarPdfChoices(tiles, preferences), {
    ...preferences,
    2: { ...preferences[2], photo: false },
  });
  assert.equal(calendarPdfChoices(tiles)[1].photo, true);
});
