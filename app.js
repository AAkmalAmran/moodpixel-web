'use strict';

const STORAGE_KEY = 'moodpixel_entries_v1';
const MAX_NOTE_LENGTH = 140;

const MOODS = [
  {
    id: 'sangat_senang',
    label: 'Sangat Senang',
    color: '#109868',
    hoverColor: '#0D7F57',
    softBg: 'rgba(16, 152, 104, 0.08)',
  },
  {
    id: 'tenang',
    label: 'Tenang / Baik',
    color: '#0284C7',
    hoverColor: '#0369A1',
    softBg: 'rgba(2, 132, 199, 0.08)',
  },
  {
    id: 'biasa',
    label: 'Biasa Saja',
    color: '#D97706',
    hoverColor: '#B45309',
    softBg: 'rgba(217, 119, 6, 0.08)',
  },
  {
    id: 'lelah',
    label: 'Lelah',
    color: '#6366F1',
    hoverColor: '#4F46E5',
    softBg: 'rgba(99, 102, 241, 0.08)',
  },
  {
    id: 'stres',
    label: 'Stres / Sedih',
    color: '#E11D48',
    hoverColor: '#BE123C',
    softBg: 'rgba(225, 29, 72, 0.08)',
  },
];

const MOOD_MAP = Object.freeze(
  MOODS.reduce((acc, mood) => {
    acc[mood.id] = mood;
    return acc;
  }, {})
);

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTH_SHORT_NAMES_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const WEEKDAY_HEADERS_ID = ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN'];

const WEEKDAY_FULL_NAMES_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

/**
 * Formats a local Date instance as a YYYY-MM-DD key without UTC shifting.
 * @param {Date} [date]
 * @returns {string}
 */
function formatDateKey(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return '';
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string into a local Date if it represents a real calendar day.
 * @param {string} dateKey
 * @returns {Date|null}
 */
function parseDateKey(dateKey) {
  if (typeof dateKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    return null;
  }
  const [yearStr, monthStr, dayStr] = dateKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

/**
 * Checks whether a string is a valid YYYY-MM-DD local calendar date.
 * @param {string} dateKey
 * @returns {boolean}
 */
function isValidDateKey(dateKey) {
  return parseDateKey(dateKey) !== null;
}

/**
 * Compares two YYYY-MM-DD local dates and returns true if dateKey is after todayKey.
 * @param {string} dateKey
 * @param {string} [todayKey]
 * @returns {boolean}
 */
function isFutureDate(dateKey, todayKey = formatDateKey(new Date())) {
  if (!isValidDateKey(dateKey) || !isValidDateKey(todayKey)) {
    return false;
  }
  return dateKey > todayKey;
}

/**
 * Counts Unicode code points in a note string so multi-byte characters match user expectation.
 * @param {string} note
 * @returns {number}
 */
function getNoteLength(note) {
  if (typeof note !== 'string') {
    return 0;
  }
  return Array.from(note).length;
}

/**
 * Validates a mood entry against date, mood, and 140-character note rules.
 * @param {object} entry
 * @param {string} [todayKey]
 * @returns {{ valid: boolean, error?: string }}
 */
function validateEntry(entry, todayKey = formatDateKey(new Date())) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    return { valid: false, error: 'Data entri tidak valid.' };
  }

  if (!isValidDateKey(entry.date)) {
    return { valid: false, error: 'Format tanggal tidak valid.' };
  }

  if (isFutureDate(entry.date, todayKey)) {
    return { valid: false, error: 'Tanggal masa depan tidak dapat diisi.' };
  }

  if (!entry.mood) {
    return { valid: false, error: 'Pilih salah satu suasana hati terlebih dahulu.' };
  }

  if (typeof entry.mood !== 'string' || !Object.prototype.hasOwnProperty.call(MOOD_MAP, entry.mood)) {
    return { valid: false, error: 'Suasana hati tidak valid.' };
  }

  if (entry.note !== undefined && entry.note !== null && typeof entry.note !== 'string') {
    return { valid: false, error: 'Catatan harus berupa teks.' };
  }

  const noteText = typeof entry.note === 'string' ? entry.note : '';
  if (getNoteLength(noteText) > MAX_NOTE_LENGTH) {
    return { valid: false, error: 'Catatan tidak boleh lebih dari 140 karakter.' };
  }

  return { valid: true };
}

/**
 * Builds Monday-first calendar grid metadata for a given year and 0-based month index.
 * @param {number} year
 * @param {number} monthIndex
 * @returns {{ year: number, monthIndex: number, monthLabel: string, leadingBlanks: number, trailingBlanks: number, daysInMonth: number, days: Array<{ day: number, dateKey: string, isSunday: boolean }> }}
 */
function buildMonthGrid(year, monthIndex) {
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  const leadingBlanks = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const trailingBlanks = (7 - ((leadingBlanks + daysInMonth) % 7)) % 7;
  const monthLabel = `${MONTH_NAMES_ID[monthIndex]} ${year}`;
  const days = [];

  for (let day = 1; day <= daysInMonth; day += 1) {
    const cellDate = new Date(year, monthIndex, day);
    days.push({
      day,
      dateKey: formatDateKey(cellDate),
      isSunday: cellDate.getDay() === 0,
    });
  }

  return {
    year,
    monthIndex,
    monthLabel,
    leadingBlanks,
    trailingBlanks,
    daysInMonth,
    days,
  };
}

/**
 * Formats a YYYY-MM-DD key into full Indonesian date, e.g. "Rabu, 4 November 2026".
 * @param {string} dateKey
 * @returns {string}
 */
function formatIndonesianDate(dateKey) {
  const parsed = parseDateKey(dateKey);
  if (!parsed) {
    return '';
  }
  const weekday = WEEKDAY_FULL_NAMES_ID[parsed.getDay()];
  const day = parsed.getDate();
  const month = MONTH_NAMES_ID[parsed.getMonth()];
  const year = parsed.getFullYear();
  return `${weekday}, ${day} ${month} ${year}`;
}

/**
 * Formats a YYYY-MM-DD key into short Indonesian date, e.g. "1 Des 2026".
 * @param {string} dateKey
 * @returns {string}
 */
function formatShortIndonesianDate(dateKey) {
  const parsed = parseDateKey(dateKey);
  if (!parsed) {
    return '';
  }
  const day = parsed.getDate();
  const monthShort = MONTH_SHORT_NAMES_ID[parsed.getMonth()];
  const year = parsed.getFullYear();
  return `${day} ${monthShort} ${year}`;
}

/**
 * Loads and validates stored mood entries from localStorage-compatible storage.
 * Falls back to an empty map on corrupt JSON and filters invalid entries.
 * @param {Storage} storage
 * @param {string} [todayKey]
 * @returns {Record<string, { mood: string, note: string, updatedAt: string }>}
 */
function loadEntries(storage, todayKey = formatDateKey(new Date())) {
  if (!storage || typeof storage.getItem !== 'function') {
    return {};
  }

  let raw = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return {};
  }

  if (!raw) {
    return {};
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }

  const cleanEntries = {};
  for (const [dateKey, record] of Object.entries(parsed)) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      continue;
    }
    const candidate = {
      date: dateKey,
      mood: record.mood,
      note: record.note === undefined || record.note === null ? '' : record.note,
    };
    const check = validateEntry(candidate, todayKey);
    if (!check.valid) {
      continue;
    }
    cleanEntries[dateKey] = {
      mood: candidate.mood,
      note: candidate.note,
      updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : '',
    };
  }

  return cleanEntries;
}

/**
 * Writes the entry map to localStorage-compatible storage.
 * @param {Storage} storage
 * @param {Record<string, { mood: string, note: string, updatedAt: string }>} entries
 */
function persistEntries(storage, entries) {
  if (!storage || typeof storage.setItem !== 'function') {
    return;
  }
  storage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

/**
 * Validates and upserts a mood entry for a given date without duplicating or truncating.
 * @param {Storage} storage
 * @param {{ date: string, mood: string, note?: string }} payload
 * @param {string} [todayKey]
 * @param {Date|string|number} [now]
 * @returns {{ ok: boolean, error?: string, entry?: object, entries: Record<string, object>|null }}
 */
function saveEntry(storage, payload, todayKey = formatDateKey(new Date()), now = new Date()) {
  const safePayload = payload && typeof payload === 'object' ? payload : {};
  const normalizedNote =
    safePayload.note === undefined || safePayload.note === null ? '' : safePayload.note;

  const candidate = {
    date: safePayload.date,
    mood: safePayload.mood,
    note: normalizedNote,
  };

  const validation = validateEntry(candidate, todayKey);
  if (!validation.valid) {
    return {
      ok: false,
      error: validation.error,
      entries: null,
    };
  }

  const entries = loadEntries(storage, todayKey);
  const timestamp = now instanceof Date ? now : new Date(now);
  const updatedAt = Number.isNaN(timestamp.getTime())
    ? new Date().toISOString()
    : timestamp.toISOString();

  const savedRecord = {
    mood: candidate.mood,
    note: candidate.note,
    updatedAt,
  };

  entries[candidate.date] = savedRecord;
  persistEntries(storage, entries);

  return {
    ok: true,
    entry: savedRecord,
    entries,
  };
}

/**
 * Deletes the entry for a specific date key and persists the updated map.
 * @param {Storage} storage
 * @param {string} dateKey
 * @param {string} [todayKey]
 * @returns {{ ok: boolean, deleted: boolean, entries: Record<string, object> }}
 */
function deleteEntry(storage, dateKey, todayKey = formatDateKey(new Date())) {
  const entries = loadEntries(storage, todayKey);
  if (!isValidDateKey(dateKey)) {
    return { ok: false, deleted: false, entries };
  }

  const existed = Object.prototype.hasOwnProperty.call(entries, dateKey);
  if (existed) {
    delete entries[dateKey];
    persistEntries(storage, entries);
  }

  return {
    ok: true,
    deleted: existed,
    entries,
  };
}

/**
 * Creates deterministic Indonesian demo entries strictly on or before todayKey.
 * @param {string} [todayKey]
 * @returns {Record<string, { mood: string, note: string, updatedAt: string }>}
 */
function createDemoEntries(todayKey = formatDateKey(new Date())) {
  const baseDate = parseDateKey(todayKey) || new Date();
  const resolvedTodayKey = formatDateKey(baseDate);

  const relativeSamples = [
    {
      offsetDays: 1,
      mood: 'tenang',
      note: 'Kerjaan rapi lebih awal dan sempat jalan sore santai.',
    },
    {
      offsetDays: 2,
      mood: 'sangat_senang',
      note: 'Diskusi tim berjalan lancar, semua target sprint tercapai.',
    },
    {
      offsetDays: 3,
      mood: 'biasa',
      note: 'Hari rutin seperti biasa, fokus menyelesaikan daftar tugas harian.',
    },
    {
      offsetDays: 5,
      mood: 'lelah',
      note: 'Banyak rapat beruntun sejak pagi, perlu istirahat lebih cepat.',
    },
    {
      offsetDays: 6,
      mood: 'stres',
      note: 'Sempat panik mengejar revisi mendadak sebelum batas waktu.',
    },
    {
      offsetDays: 8,
      mood: 'tenang',
      note: '',
    },
    {
      offsetDays: 9,
      mood: 'sangat_senang',
      note: 'Menikmati kopi pagi sambil membaca buku favorit di rumah.',
    },
  ];

  const demoEntries = {};

  for (const sample of relativeSamples) {
    const sampleDate = new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate() - sample.offsetDays
    );
    const key = formatDateKey(sampleDate);
    if (
      validateEntry(
        { date: key, mood: sample.mood, note: sample.note },
        resolvedTodayKey
      ).valid
    ) {
      demoEntries[key] = {
        mood: sample.mood,
        note: sample.note,
        updatedAt: `${key}T19:00:00.000Z`,
      };
    }
  }

  const referenceSamples = [
    {
      date: '2026-11-04',
      mood: 'lelah',
      note: 'Kurang tidur karena begadang beresin dokumentasi teknis.',
      updatedAt: '2026-11-04T23:15:00.000Z',
    },
    {
      date: '2026-11-07',
      mood: 'sangat_senang',
      note: 'Selesai presentasi proyek kampus dan nongkrong bareng teman.',
      updatedAt: '2026-11-07T20:10:00.000Z',
    },
  ];

  for (const ref of referenceSamples) {
    if (
      validateEntry(
        { date: ref.date, mood: ref.mood, note: ref.note },
        resolvedTodayKey
      ).valid
    ) {
      demoEntries[ref.date] = {
        mood: ref.mood,
        note: ref.note,
        updatedAt: ref.updatedAt,
      };
    }
  }

  return demoEntries;
}

/**
 * Replaces stored entries with seeded demo data when explicitly triggered by the user.
 * @param {Storage} storage
 * @param {string} [todayKey]
 * @returns {{ ok: boolean, entries: Record<string, { mood: string, note: string, updatedAt: string }> }}
 */
function resetDemoData(storage, todayKey = formatDateKey(new Date())) {
  const entries = createDemoEntries(todayKey);
  persistEntries(storage, entries);
  return {
    ok: true,
    entries,
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    STORAGE_KEY,
    MAX_NOTE_LENGTH,
    MOODS,
    MOOD_MAP,
    MONTH_NAMES_ID,
    MONTH_SHORT_NAMES_ID,
    WEEKDAY_HEADERS_ID,
    WEEKDAY_FULL_NAMES_ID,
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
    persistEntries,
    saveEntry,
    deleteEntry,
    createDemoEntries,
    resetDemoData,
  };
}
