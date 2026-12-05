'use strict';

const STORAGE_KEY = 'moodpixel_entries_v1';
const MAX_NOTE_LENGTH = 140;

// Kategori mood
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

if (typeof document !== 'undefined') {
  const initMoodPixelApp = () => {
    const todayDateLabelEl = document.getElementById('today-date-label');
    const resetDemoBtn = document.getElementById('reset-demo-btn');
    const monthHeadingEl = document.getElementById('month-heading');
    const prevMonthBtn = document.getElementById('prev-month-btn');
    const todayBtn = document.getElementById('today-btn');
    const nextMonthBtn = document.getElementById('next-month-btn');
    const calendarStageEl = document.getElementById('calendar-stage');
    const calendarGridEl = document.getElementById('calendar-grid');
    const tooltipEl = document.getElementById('day-tooltip');
    const tooltipDateEl = document.getElementById('tooltip-date');
    const tooltipMoodDotEl = document.getElementById('tooltip-mood-dot');
    const tooltipMoodLabelEl = document.getElementById('tooltip-mood-label');
    const tooltipNoteEl = document.getElementById('tooltip-note');
    const editorCardEl = document.getElementById('editor-card');
    const editorDateHeadingEl = document.getElementById('editor-date-heading');
    const entryFormEl = document.getElementById('entry-form');
    const moodOptionsEl = document.getElementById('mood-options');
    const noteInputEl = document.getElementById('note-input');
    const charCounterEl = document.getElementById('char-counter');
    const formErrorEl = document.getElementById('form-error');
    const deleteBtn = document.getElementById('delete-btn');

    if (
      !calendarGridEl ||
      !entryFormEl ||
      !moodOptionsEl ||
      !noteInputEl ||
      !charCounterEl
    ) {
      return;
    }

    const now = new Date();
    const todayKey = formatDateKey(now);
    const todayYear = now.getFullYear();
    const todayMonthIndex = now.getMonth();

    const state = {
      todayKey,
      viewYear: todayYear,
      viewMonthIndex: todayMonthIndex,
      selectedDateKey: todayKey,
      selectedMood: null,
      entries: loadEntries(window.localStorage, todayKey),
      lastValidNote: '',
      activeTooltipDateKey: null,
    };

    const showError = (message) => {
      if (!message) {
        formErrorEl.textContent = '';
        formErrorEl.hidden = true;
        return;
      }
      formErrorEl.textContent = message;
      formErrorEl.hidden = false;
    };

    const updateCharCounter = (text) => {
      const length = getNoteLength(text);
      charCounterEl.textContent = `${length}/${MAX_NOTE_LENGTH}`;
      charCounterEl.classList.toggle('char-counter--warn', length >= 120);
    };

    const hideTooltip = () => {
      state.activeTooltipDateKey = null;
      tooltipEl.classList.remove('is-visible');
      tooltipEl.hidden = true;
    };

    const positionTooltip = (tileEl) => {
      if (!calendarStageEl || !tileEl || tooltipEl.hidden) {
        return;
      }
      const stageRect = calendarStageEl.getBoundingClientRect();
      const tileRect = tileEl.getBoundingClientRect();
      const tooltipWidth = tooltipEl.offsetWidth;
      const tooltipHeight = tooltipEl.offsetHeight;
      const tileCenterX = tileRect.left - stageRect.left + tileRect.width / 2;
      const minLeft = 8;
      const maxLeft = Math.max(minLeft, stageRect.width - tooltipWidth - 8);
      const clampedLeft = Math.min(Math.max(tileCenterX - tooltipWidth / 2, minLeft), maxLeft);

      const spaceAbove = tileRect.top - stageRect.top;
      let placement = 'top';
      let top = tileRect.top - stageRect.top - tooltipHeight - 10;
      if (spaceAbove < tooltipHeight + 14) {
        placement = 'bottom';
        top = tileRect.bottom - stageRect.top + 10;
      }

      const arrowLeft = Math.min(Math.max(tileCenterX - clampedLeft, 18), tooltipWidth - 18);
      tooltipEl.dataset.placement = placement;
      tooltipEl.style.left = `${clampedLeft}px`;
      tooltipEl.style.top = `${top}px`;
      tooltipEl.style.setProperty('--arrow-left', `${arrowLeft}px`);
    };

    const showTooltipForTile = (tileEl, dateKey) => {
      const entry = state.entries[dateKey];
      if (!entry || !MOOD_MAP[entry.mood]) {
        hideTooltip();
        return;
      }
      const moodMeta = MOOD_MAP[entry.mood];
      state.activeTooltipDateKey = dateKey;
      tooltipDateEl.textContent = formatIndonesianDate(dateKey);
      tooltipMoodDotEl.style.backgroundColor = moodMeta.color;
      tooltipMoodLabelEl.textContent = moodMeta.label;

      if (entry.note && entry.note.length > 0) {
        tooltipNoteEl.textContent = `"${entry.note}"`;
        tooltipNoteEl.classList.remove('tooltip-note--empty');
      } else {
        tooltipNoteEl.textContent = 'Tidak ada catatan singkat';
        tooltipNoteEl.classList.add('tooltip-note--empty');
      }

      tooltipEl.hidden = false;
      positionTooltip(tileEl);
      tooltipEl.classList.add('is-visible');
    };

    const renderMoodOptions = () => {
      moodOptionsEl.innerHTML = '';
      MOODS.forEach((mood, index) => {
        const optionBtn = document.createElement('button');
        optionBtn.type = 'button';
        optionBtn.className = 'mood-option';
        optionBtn.setAttribute('role', 'radio');
        optionBtn.dataset.moodId = mood.id;
        optionBtn.dataset.index = String(index);
        optionBtn.style.setProperty('--mood-soft-bg', mood.softBg);
        optionBtn.setAttribute(
          'aria-checked',
          state.selectedMood === mood.id ? 'true' : 'false'
        );

        const mainWrap = document.createElement('span');
        mainWrap.className = 'mood-option-main';

        const swatch = document.createElement('span');
        swatch.className = 'mood-swatch';
        swatch.style.backgroundColor = mood.color;
        swatch.setAttribute('aria-hidden', 'true');

        const label = document.createElement('span');
        label.className = 'mood-label';
        label.textContent = mood.label;

        mainWrap.appendChild(swatch);
        mainWrap.appendChild(label);

        const checkBadge = document.createElement('span');
        checkBadge.className = 'mood-check';
        checkBadge.setAttribute('aria-hidden', 'true');
        checkBadge.innerHTML =
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>';

        optionBtn.appendChild(mainWrap);
        optionBtn.appendChild(checkBadge);

        optionBtn.addEventListener('click', () => {
          state.selectedMood = mood.id;
          showError('');
          syncMoodSelectionUI();
        });

        optionBtn.addEventListener('keydown', (event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
            event.preventDefault();
            const nextIndex = (index + 1) % MOODS.length;
            const nextBtn = moodOptionsEl.children[nextIndex];
            state.selectedMood = MOODS[nextIndex].id;
            showError('');
            syncMoodSelectionUI();
            if (nextBtn) nextBtn.focus();
          } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
            event.preventDefault();
            const prevIndex = (index - 1 + MOODS.length) % MOODS.length;
            const prevBtn = moodOptionsEl.children[prevIndex];
            state.selectedMood = MOODS[prevIndex].id;
            showError('');
            syncMoodSelectionUI();
            if (prevBtn) prevBtn.focus();
          }
        });

        moodOptionsEl.appendChild(optionBtn);
      });
    };

    const syncMoodSelectionUI = () => {
      const buttons = moodOptionsEl.querySelectorAll('.mood-option');
      buttons.forEach((btn) => {
        const isChecked = btn.dataset.moodId === state.selectedMood;
        btn.setAttribute('aria-checked', isChecked ? 'true' : 'false');
      });
    };

    const syncEditor = () => {
      const existing = state.entries[state.selectedDateKey];
      editorDateHeadingEl.textContent = formatIndonesianDate(state.selectedDateKey);
      showError('');

      if (existing) {
        state.selectedMood = existing.mood;
        noteInputEl.value = existing.note || '';
        state.lastValidNote = noteInputEl.value;
        deleteBtn.hidden = false;
      } else {
        state.selectedMood = null;
        noteInputEl.value = '';
        state.lastValidNote = '';
        deleteBtn.hidden = true;
      }

      syncMoodSelectionUI();
      updateCharCounter(noteInputEl.value);
    };

    const scrollToEditorOnMobile = () => {
      if (window.innerWidth >= 1024 || !editorCardEl) {
        return;
      }
      const rect = editorCardEl.getBoundingClientRect();
      const inViewport = rect.top >= 0 && rect.bottom <= window.innerHeight;
      if (!inViewport) {
        editorCardEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    const renderCalendar = () => {
      const grid = buildMonthGrid(state.viewYear, state.viewMonthIndex);
      monthHeadingEl.textContent = grid.monthLabel;

      const isCurrentMonth =
        state.viewYear === todayYear && state.viewMonthIndex === todayMonthIndex;
      todayBtn.disabled = isCurrentMonth;

      calendarGridEl.innerHTML = '';

      for (let i = 0; i < grid.leadingBlanks; i += 1) {
        const spacer = document.createElement('div');
        spacer.className = 'day-spacer';
        spacer.setAttribute('aria-hidden', 'true');
        calendarGridEl.appendChild(spacer);
      }

      for (const cell of grid.days) {
        const isFuture = isFutureDate(cell.dateKey, state.todayKey);
        const isToday = cell.dateKey === state.todayKey;
        const isSelected = cell.dateKey === state.selectedDateKey;
        const entry = isFuture ? null : state.entries[cell.dateKey];
        const moodMeta = entry && MOOD_MAP[entry.mood] ? MOOD_MAP[entry.mood] : null;
        const fullDateLabel = formatIndonesianDate(cell.dateKey);

        if (isFuture) {
          const futureEl = document.createElement('div');
          futureEl.className = 'day-tile day-tile--future';
          futureEl.setAttribute('aria-disabled', 'true');
          futureEl.setAttribute('aria-label', `${fullDateLabel} — Tanggal masa depan terkunci`);

          const numEl = document.createElement('span');
          numEl.className = 'day-number';
          numEl.textContent = String(cell.day);
          futureEl.appendChild(numEl);

          calendarGridEl.appendChild(futureEl);
          continue;
        }

        const tileBtn = document.createElement('button');
        tileBtn.type = 'button';
        tileBtn.dataset.dateKey = cell.dateKey;
        tileBtn.className = 'day-tile';

        if (moodMeta) {
          tileBtn.classList.add('day-tile--filled');
          tileBtn.style.setProperty('--tile-bg', moodMeta.color);
          tileBtn.style.setProperty('--tile-hover', moodMeta.hoverColor);
          tileBtn.setAttribute('aria-label', `${fullDateLabel} — ${moodMeta.label}`);
        } else {
          tileBtn.classList.add('day-tile--empty');
          tileBtn.setAttribute('aria-label', `${fullDateLabel} — Belum ada catatan`);
        }

        if (isToday) {
          tileBtn.classList.add('day-tile--today');
          tileBtn.setAttribute('aria-current', 'date');
        }

        if (isSelected) {
          tileBtn.classList.add('day-tile--selected');
        }
        tileBtn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');

        const numEl = document.createElement('span');
        numEl.className = 'day-number';
        numEl.textContent = String(cell.day);
        tileBtn.appendChild(numEl);

        if (moodMeta) {
          const dotEl = document.createElement('span');
          dotEl.className = 'day-dot';
          dotEl.setAttribute('aria-hidden', 'true');
          tileBtn.appendChild(dotEl);
        }

        tileBtn.addEventListener('mouseenter', () => {
          if (moodMeta) {
            showTooltipForTile(tileBtn, cell.dateKey);
          } else {
            hideTooltip();
          }
        });

        tileBtn.addEventListener('focus', () => {
          if (moodMeta) {
            showTooltipForTile(tileBtn, cell.dateKey);
          } else {
            hideTooltip();
          }
        });

        tileBtn.addEventListener('click', () => {
          state.selectedDateKey = cell.dateKey;
          syncEditor();
          renderCalendar();
          if (moodMeta) {
            const refreshedTile = calendarGridEl.querySelector(
              `[data-date-key="${cell.dateKey}"]`
            );
            if (refreshedTile) {
              showTooltipForTile(refreshedTile, cell.dateKey);
            }
          } else {
            hideTooltip();
          }
          scrollToEditorOnMobile();
        });

        calendarGridEl.appendChild(tileBtn);
      }

      for (let i = 0; i < grid.trailingBlanks; i += 1) {
        const spacer = document.createElement('div');
        spacer.className = 'day-spacer';
        spacer.setAttribute('aria-hidden', 'true');
        calendarGridEl.appendChild(spacer);
      }
    };

    prevMonthBtn.addEventListener('click', () => {
      if (state.viewMonthIndex === 0) {
        state.viewYear -= 1;
        state.viewMonthIndex = 11;
      } else {
        state.viewMonthIndex -= 1;
      }
      hideTooltip();
      renderCalendar();
    });

    nextMonthBtn.addEventListener('click', () => {
      if (state.viewMonthIndex === 11) {
        state.viewYear += 1;
        state.viewMonthIndex = 0;
      } else {
        state.viewMonthIndex += 1;
      }
      hideTooltip();
      renderCalendar();
    });

    todayBtn.addEventListener('click', () => {
      state.viewYear = todayYear;
      state.viewMonthIndex = todayMonthIndex;
      state.selectedDateKey = state.todayKey;
      hideTooltip();
      syncEditor();
      renderCalendar();
    });

    if (calendarStageEl) {
      calendarStageEl.addEventListener('mouseleave', hideTooltip);
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        hideTooltip();
      }
    });

    window.addEventListener('resize', () => {
      if (state.activeTooltipDateKey) {
        const activeTile = calendarGridEl.querySelector(
          `[data-date-key="${state.activeTooltipDateKey}"]`
        );
        if (activeTile) {
          positionTooltip(activeTile);
        } else {
          hideTooltip();
        }
      }
    });

    noteInputEl.addEventListener('paste', (event) => {
      const clipboardData = event.clipboardData || window.clipboardData;
      if (!clipboardData) {
        return;
      }
      const pastedText = clipboardData.getData('text');
      const start = noteInputEl.selectionStart ?? noteInputEl.value.length;
      const end = noteInputEl.selectionEnd ?? noteInputEl.value.length;
      const nextValue =
        noteInputEl.value.slice(0, start) + pastedText + noteInputEl.value.slice(end);

      if (getNoteLength(nextValue) > MAX_NOTE_LENGTH) {
        event.preventDefault();
        showError('Catatan maksimal 140 karakter. Teks yang ditempel melebihi batas.');
      }
    });

    noteInputEl.addEventListener('input', () => {
      const currentValue = noteInputEl.value;
      if (getNoteLength(currentValue) > MAX_NOTE_LENGTH) {
        noteInputEl.value = state.lastValidNote;
        showError('Catatan maksimal 140 karakter.');
        return;
      }
      state.lastValidNote = currentValue;
      updateCharCounter(currentValue);
      if (
        formErrorEl.textContent.includes('140 karakter')
      ) {
        showError('');
      }
    });

    entryFormEl.addEventListener('submit', (event) => {
      event.preventDefault();
      const result = saveEntry(
        window.localStorage,
        {
          date: state.selectedDateKey,
          mood: state.selectedMood,
          note: noteInputEl.value,
        },
        state.todayKey
      );

      if (!result.ok) {
        showError(result.error);
        return;
      }

      state.entries = result.entries;
      showError('');
      syncEditor();
      renderCalendar();
    });

    deleteBtn.addEventListener('click', () => {
      const result = deleteEntry(
        window.localStorage,
        state.selectedDateKey,
        state.todayKey
      );
      if (result.ok) {
        state.entries = result.entries;
        hideTooltip();
        syncEditor();
        renderCalendar();
      }
    });

    resetDemoBtn.addEventListener('click', () => {
      const confirmed = window.confirm(
        'Reset data dengan data demo bawaan? Data yang tersimpan saat ini akan digantikan.'
      );
      if (!confirmed) {
        return;
      }
      const result = resetDemoData(window.localStorage, state.todayKey);
      if (result.ok) {
        state.entries = result.entries;
        state.viewYear = todayYear;
        state.viewMonthIndex = todayMonthIndex;
        state.selectedDateKey = state.todayKey;
        hideTooltip();
        syncEditor();
        renderCalendar();
      }
    });

    todayDateLabelEl.textContent = formatShortIndonesianDate(state.todayKey);
    renderMoodOptions();
    syncEditor();
    renderCalendar();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMoodPixelApp);
  } else {
    initMoodPixelApp();
  }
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

function renderGreetingBanner() {
  const params = new URLSearchParams(window.location.search);
  const userName = params.get('user');
  if (userName) {
    document.body.innerHTML += `<div class="banner">Halo, ${userName}</div>`;
  }
}