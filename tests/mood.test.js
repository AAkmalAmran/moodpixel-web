'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  STORAGE_KEY,
  MAX_NOTE_LENGTH,
  MOODS,
  formatDateKey,
  parseDateKey,
  isValidDateKey,
  isFutureDate,
  getNoteLength,
  validateEntry,
  buildMonthGrid,
  formatIndonesianDate,
  formatShortIndonesianDate,
  loadEntries,
  saveEntry,
  deleteEntry,
  resetDemoData,
} = require('../app.js');

/**
 * Creates an in-memory Storage mock matching browser localStorage.
 * @param {Record<string, string>} [initial]
 * @returns {Storage}
 */
function createMockStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
}

const TODAY = '2026-12-03';

test('FR-12: note of exactly 140 characters saves unchanged', () => {
  const storage = createMockStorage();
  const note140 = 'a'.repeat(140);

  const result = saveEntry(
    storage,
    { date: TODAY, mood: 'tenang', note: note140 },
    TODAY
  );

  assert.equal(result.ok, true);
  assert.equal(getNoteLength(result.entry.note), 140);
  assert.equal(result.entry.note, note140);

  const reloaded = loadEntries(storage, TODAY);
  assert.equal(reloaded[TODAY].note, note140);
});

test('FR-12: note of 141 characters is rejected without saving or truncating', () => {
  const storage = createMockStorage();
  const note141 = 'b'.repeat(141);

  const result = saveEntry(
    storage,
    { date: TODAY, mood: 'biasa', note: note141 },
    TODAY
  );

  assert.equal(result.ok, false);
  assert.ok(result.error);
  assert.equal(storage.getItem(STORAGE_KEY), null);
});

test('FR-12: multi-byte emoji characters are counted by Unicode code point', () => {
  const storage = createMockStorage();
  const emoji140 = '😊'.repeat(140);
  const emoji141 = '😊'.repeat(141);

  const validRes = saveEntry(
    storage,
    { date: TODAY, mood: 'sangat_senang', note: emoji140 },
    TODAY
  );
  assert.equal(validRes.ok, true);
  assert.equal(getNoteLength(validRes.entry.note), 140);

  const invalidRes = saveEntry(
    storage,
    { date: '2026-12-02', mood: 'sangat_senang', note: emoji141 },
    TODAY
  );
  assert.equal(invalidRes.ok, false);
  assert.equal(loadEntries(storage, TODAY)['2026-12-02'], undefined);
});

test('FR-05: optional empty note saves cleanly', () => {
  const storage = createMockStorage();
  const result = saveEntry(
    storage,
    { date: TODAY, mood: 'tenang', note: '' },
    TODAY
  );

  assert.equal(result.ok, true);
  assert.equal(result.entry.note, '');
});

test('FR-13: today and past dates save; tomorrow and future dates are rejected', () => {
  const storage = createMockStorage();

  const todayResult = saveEntry(
    storage,
    { date: TODAY, mood: 'sangat_senang', note: 'Hari ini aman.' },
    TODAY
  );
  const pastResult = saveEntry(
    storage,
    { date: '2026-11-04', mood: 'lelah', note: 'Kurang tidur.' },
    TODAY
  );
  const tomorrowResult = saveEntry(
    storage,
    { date: '2026-12-04', mood: 'tenang', note: 'Besok.' },
    TODAY
  );
  const farFutureResult = saveEntry(
    storage,
    { date: '2027-01-01', mood: 'biasa', note: 'Tahun depan.' },
    TODAY
  );

  assert.equal(todayResult.ok, true);
  assert.equal(pastResult.ok, true);
  assert.equal(tomorrowResult.ok, false);
  assert.equal(farFutureResult.ok, false);
  assert.equal(isFutureDate('2026-12-04', TODAY), true);
  assert.equal(isFutureDate(TODAY, TODAY), false);

  const stored = loadEntries(storage, TODAY);
  assert.equal(stored['2026-12-04'], undefined);
  assert.equal(stored['2027-01-01'], undefined);
  assert.equal(Object.keys(stored).length, 2);
});

test('Validation rejects missing mood, unknown mood, and invalid calendar dates', () => {
  const storage = createMockStorage();

  const noMood = saveEntry(storage, { date: TODAY, mood: '', note: 'Tes' }, TODAY);
  const badMood = saveEntry(storage, { date: TODAY, mood: 'marah_banget', note: 'Tes' }, TODAY);
  const feb30 = saveEntry(storage, { date: '2026-02-30', mood: 'biasa', note: 'Tes' }, TODAY);
  const badFormat = saveEntry(storage, { date: '03-12-2026', mood: 'biasa', note: 'Tes' }, TODAY);

  assert.equal(noMood.ok, false);
  assert.equal(badMood.ok, false);
  assert.equal(feb30.ok, false);
  assert.equal(badFormat.ok, false);
  assert.equal(isValidDateKey('2026-02-30'), false);
  assert.equal(parseDateKey('2026-02-29'), null);
  assert.notEqual(parseDateKey('2028-02-29'), null);
  assert.equal(storage.getItem(STORAGE_KEY), null);
});

test('FR-06: saving a second entry for an existing date updates in place and refreshes updatedAt', () => {
  const storage = createMockStorage();

  const first = saveEntry(
    storage,
    { date: '2026-12-01', mood: 'biasa', note: 'Awal' },
    TODAY,
    new Date('2026-12-01T08:00:00.000Z')
  );
  const second = saveEntry(
    storage,
    { date: '2026-12-01', mood: 'sangat_senang', note: 'Berubah membaik' },
    TODAY,
    new Date('2026-12-01T21:00:00.000Z')
  );

  assert.equal(first.ok, true);
  assert.equal(second.ok, true);

  const stored = loadEntries(storage, TODAY);
  assert.deepEqual(Object.keys(stored), ['2026-12-01']);
  assert.equal(stored['2026-12-01'].mood, 'sangat_senang');
  assert.equal(stored['2026-12-01'].note, 'Berubah membaik');
  assert.equal(stored['2026-12-01'].updatedAt, '2026-12-01T21:00:00.000Z');
});

test('FR-07: deleteEntry removes only target date and preserves other entries', () => {
  const storage = createMockStorage();
  saveEntry(storage, { date: '2026-12-01', mood: 'tenang', note: 'Satu' }, TODAY);
  saveEntry(storage, { date: '2026-12-02', mood: 'lelah', note: 'Dua' }, TODAY);

  const delRes = deleteEntry(storage, '2026-12-01', TODAY);
  assert.equal(delRes.ok, true);
  assert.equal(delRes.deleted, true);

  const reloaded = loadEntries(storage, TODAY);
  assert.equal(reloaded['2026-12-01'], undefined);
  assert.equal(reloaded['2026-12-02'].mood, 'lelah');
  assert.equal(reloaded['2026-12-02'].note, 'Dua');
});

test('FR-10: save-and-reload round trip through localStorage key moodpixel_entries_v1', () => {
  const storage = createMockStorage();
  const note = 'Kurang tidur karena begadang beresin dokumentasi teknis.';
  const ts = new Date('2026-11-04T23:15:00.000Z');

  saveEntry(storage, { date: '2026-11-04', mood: 'lelah', note }, TODAY, ts);

  const raw = storage.getItem('moodpixel_entries_v1');
  assert.ok(raw);

  const reloaded = loadEntries(storage, TODAY);
  assert.deepEqual(reloaded['2026-11-04'], {
    mood: 'lelah',
    note,
    updatedAt: '2026-11-04T23:15:00.000Z',
  });
});

test('Storage resilience: corrupt JSON falls back to empty object and invalid records are filtered on load', () => {
  const corruptStorage = createMockStorage({
    [STORAGE_KEY]: '{not valid json',
  });
  assert.deepEqual(loadEntries(corruptStorage, TODAY), {});

  const dirtyStorage = createMockStorage({
    [STORAGE_KEY]: JSON.stringify({
      '2026-12-01': { mood: 'tenang', note: 'Valid', updatedAt: '2026-12-01T10:00:00.000Z' },
      '2026-12-10': { mood: 'tenang', note: 'Future invalid', updatedAt: '2026-12-10T10:00:00.000Z' },
      '2026-12-02': { mood: 'biasa', note: 'x'.repeat(141), updatedAt: '2026-12-02T10:00:00.000Z' },
      '2026-11-30': { mood: 'tidak_ada', note: 'Unknown mood', updatedAt: '2026-11-30T10:00:00.000Z' },
      '2026-02-30': { mood: 'lelah', note: 'Invalid date', updatedAt: '2026-02-30T10:00:00.000Z' },
    }),
  });

  const loaded = loadEntries(dirtyStorage, TODAY);
  assert.deepEqual(Object.keys(loaded), ['2026-12-01']);
});

test('FR-01 & FR-03: buildMonthGrid aligns Monday-first and handles leap years', () => {
  // November 2026 starts on Sunday -> 6 leading blanks (SEN..SAB)
  const nov2026 = buildMonthGrid(2026, 10);
  assert.equal(nov2026.monthLabel, 'November 2026');
  assert.equal(nov2026.leadingBlanks, 6);
  assert.equal(nov2026.daysInMonth, 30);
  assert.equal(nov2026.days[0].dateKey, '2026-11-01');
  assert.equal(nov2026.days[0].isSunday, true);

  // February 2028 is a leap year -> 29 days
  const feb2028 = buildMonthGrid(2028, 1);
  assert.equal(feb2028.monthLabel, 'Februari 2028');
  assert.equal(feb2028.daysInMonth, 29);
  assert.equal(feb2028.days[28].dateKey, '2028-02-29');
});

test('FR-11: resetDemoData restores valid seeded entries <= todayKey and loadEntries never overwrites user data', () => {
  const storage = createMockStorage();
  saveEntry(storage, { date: '2026-10-15', mood: 'biasa', note: 'Entri pengguna' }, TODAY);

  // Loading entries must never overwrite user data
  const loadedBefore = loadEntries(storage, TODAY);
  assert.equal(loadedBefore['2026-10-15'].note, 'Entri pengguna');

  // Explicit reset restores seeded demo data
  const resetRes = resetDemoData(storage, TODAY);
  assert.equal(resetRes.ok, true);

  const loadedAfter = loadEntries(storage, TODAY);
  assert.equal(loadedAfter['2026-10-15'], undefined);
  assert.ok(Object.keys(loadedAfter).length >= 5);

  for (const [dateKey, entry] of Object.entries(loadedAfter)) {
    assert.equal(isFutureDate(dateKey, TODAY), false);
    assert.equal(
      validateEntry({ date: dateKey, mood: entry.mood, note: entry.note }, TODAY).valid,
      true
    );
  }
});

test('Date formatting & mood specification constants match DESIGN.md', () => {
  assert.equal(MAX_NOTE_LENGTH, 140);
  assert.equal(MOODS.length, 5);
  assert.equal(formatIndonesianDate('2026-11-04'), 'Rabu, 4 November 2026');
  assert.equal(formatShortIndonesianDate('2026-12-01'), '1 Des 2026');
  assert.equal(formatDateKey(new Date(2026, 11, 3)), '2026-12-03');
});
