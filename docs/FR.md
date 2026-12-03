# FR — MoodPixel

Functional Requirements for MoodPixel version 1.0. This document expands
`docs/PRD.md` into requirements that can be built and tested one by one.
Design — including the definitive list of moods, labels, and colors —
lives in `docs/DESIGN.md`, and binding constraints live in `docs/RULES.md`.
If this document and `RULES.md` ever disagree, `RULES.md` wins.

- Product: MoodPixel — a daily mood journal in a single pixel of color
- Version: 1.0 — demo project for the "Vibe Coding Tanpa Gacha" webinar
- Stack: vanilla HTML, CSS, and JavaScript — no framework, no build step
- Data: browser `localStorage` only — no backend, no account

## How to read this document

Each requirement has:

- A stable ID (`FR-01`, `FR-02`, …) that never changes once assigned, so
  commits, pull requests, and tests can refer to it.
- A module, so work can be split per area of the app.
- A MoSCoW priority (see below).
- Acceptance criteria — checks a tester or an automated test can pass or
  fail, with no judgement call in between.

## Priorities (MoSCoW)

| Priority | Meaning in MoodPixel v1.0 |
| --- | --- |
| Must have | Version 1.0 is not done without it |
| Should have | Expected in v1.0; slip only with an agreed reason |
| Could have | Include only if the Must and Should items are done |
| Won't have | Explicitly out of scope for v1.0 (see the end) |

## User story format

Requirements that come from a user action are written as user stories:

> As a MoodPixel user, I want to record one mood for today, so that I can
> keep a daily record without writing a long journal entry.

MoodPixel has one user type — the single user keeping their own journal
on their own device — so every story starts from that user. System-level
requirements (persistence, validation) are stated directly, without a
forced story.

## Module map

| Module | What it covers | Requirements |
| --- | --- | --- |
| A. Pixel calendar | The monthly grid and month navigation | FR-01 – FR-04 |
| B. Entry logging | Creating, editing, and deleting a day's entry | FR-05 – FR-08 |
| C. Day detail | Seeing what a filled day contains | FR-09 |
| D. Persistence and demo data | `localStorage`, reload, demo reset | FR-10 – FR-11 |
| E. Validation | The 140-character limit and no future dates | FR-12 – FR-13 |

## FR table

| ID | Module | Requirement | Priority |
| --- | --- | --- | --- |
| FR-01 | A. Calendar | Show one month as a pixel grid, one pixel per day | Must have |
| FR-02 | A. Calendar | Mark today and show the current date in the header | Must have |
| FR-03 | A. Calendar | Navigate to the previous and next month | Must have |
| FR-04 | A. Calendar | Jump back to the current month with "Hari Ini" | Should have |
| FR-05 | B. Logging | Create an entry: one mood, plus an optional note | Must have |
| FR-06 | B. Logging | Edit the existing entry for a day instead of duplicating it | Must have |
| FR-07 | B. Logging | Delete the entry for a day, returning it to empty | Should have |
| FR-08 | B. Logging | Fill a day's pixel with its mood color once saved | Must have |
| FR-09 | C. Day detail | Show date, mood label, and note for a filled day | Must have |
| FR-10 | D. Persistence | Save entries in `localStorage` so they survive a reload | Must have |
| FR-11 | D. Demo data | Seed demo data and restore it with "Reset Demo Data" | Should have |
| FR-12 | E. Validation | Reject any note longer than 140 characters | Must have |
| FR-13 | E. Validation | Reject any entry for a future date | Must have |

## Module A — Pixel calendar

### FR-01 — Monthly pixel grid

As a MoodPixel user, I want to see a whole month as a grid of colored
pixels, so that I can read how the month felt at a glance, without opening
a single entry.

Acceptance criteria:

- Opening the app shows the current month as a grid with exactly one
  pixel (square cell) per day of that month.
- Weeks start on Monday, with Indonesian weekday headers in this order:
  SEN, SEL, RAB, KAM, JUM, SAB, MIN.
- The month and year are shown as a heading using Indonesian month names,
  for example "November 2026".
- A day with an entry is filled with that entry's mood color and shows a
  small marker; a day with no entry stays empty (unfilled, no marker).

### FR-02 — Today is identified

As a MoodPixel user, I want today to stand out on the calendar, so that I
can log today's mood without hunting for the date.

Acceptance criteria:

- The header shows the current date, for example "Hari ini: 1 Des 2026".
- Today's pixel is visually marked as today, in a way that still works
  when today's pixel is filled with a mood color.

### FR-03 — Month navigation

As a MoodPixel user, I want to move to the previous and next month, so
that I can review earlier entries or check a past month.

Acceptance criteria:

- Previous and next controls change the displayed month by exactly one
  month and update the month heading.
- Entries already saved in the newly displayed month appear filled,
  without a page reload.
- Navigation has no date limit: any past or future month can be viewed,
  even though future days cannot be logged (FR-13).

### FR-04 — Back to today

As a MoodPixel user, I want a "Hari Ini" button that returns me to the
current month, so that I do not have to step month by month after
browsing.

Acceptance criteria:

- Activating "Hari Ini" displays the current month and marks today, from
  any other displayed month.

## Module B — Entry logging

### FR-05 — Create an entry

As a MoodPixel user, I want to pick one mood for today or a past day and
optionally add a short note, so that the day is recorded in a few seconds.

Acceptance criteria:

- Selecting today or a past day opens the entry form for that exact date.
- The form offers the moods defined in `DESIGN.md` — no mood may be added,
  renamed, or recolored in code — and exactly one mood can be chosen.
- A mood is required; a note is optional and may be empty.
- The note field shows a live character counter against the 140-character
  limit (FR-12).
- Saving closes the form and applies FR-08 immediately.

Worked example: for Wednesday, 4 November 2026, the user picks the mood
"Lelah" and writes "Kurang tidur karena begadang beresin dokumentasi
teknis." — the entry saves and that day's pixel takes the "Lelah" color.

### FR-06 — Edit an entry

As a MoodPixel user, I want to change the mood or note of a day I already
filled, so that a mistake does not stay in my journal.

Acceptance criteria:

- Selecting a filled day opens the form pre-filled with its current mood
  and note.
- Saving updates that date's single entry. There is never more than one
  entry per date, and no second pixel or record is created.
- The entry's `updatedAt` timestamp is refreshed on every edit.

### FR-07 — Delete an entry

As a MoodPixel user, I want to remove a day's entry, so that a day logged
by accident does not stay colored.

Acceptance criteria:

- The entry form for a filled day offers a delete action.
- After deletion, that day's pixel is empty again and its stored entry is
  gone, including after a reload.
- Deleting one day does not change any other day's entry.

### FR-08 — Pixel reflects the saved mood

As a MoodPixel user, I want a saved day's pixel to take its mood's color
right away, so that I can see the save worked without reopening the day.

Acceptance criteria:

- On save, the day's pixel is filled entirely with the color `DESIGN.md`
  assigns to the chosen mood, and shows the filled-day marker.
- On edit, the pixel changes to the new mood's color.
- Color is never the only signal: the mood is also named in text in the
  day detail (FR-09).

## Module C — Day detail

### FR-09 — Day detail view

As a MoodPixel user, I want to see the full date, mood label, and note of
a filled day, so that I can recall what that pixel means.

Acceptance criteria:

- Hovering or tapping a filled pixel shows its detail: the full date
  (for example, "Rabu, 4 November 2026"), the mood label in text (for
  example, "Lelah"), and the note exactly as saved.
- A day with no entry shows no detail content beyond its date.
- The detail is reachable by keyboard as well as by mouse or touch.

## Module D — Persistence and demo data

### FR-10 — Entries persist in localStorage

As a MoodPixel user, I want my entries to still be there when I reopen
the app, so that the journal is a record, not a one-session sketch.

Acceptance criteria:

- Entries are stored in browser `localStorage` under a single MoodPixel
  key, keyed by date (`YYYY-MM-DD`), with the fields defined in the PRD
  data model: `mood`, `note`, and `updatedAt`.
- After a page reload, every saved entry reappears on its pixel with the
  same mood and note.
- No entry data is sent to a server or a third-party service. Clearing
  the browser's site data is the only way entries disappear outside
  FR-07 and FR-11.

### FR-11 — Demo data and reset

As a webinar participant, I want the demo to start from known data and be
restorable in one click, so that the live demo is repeatable.

Acceptance criteria:

- The app can be seeded with demo entries for the demo.
- The "Reset Demo Data" button in the header restores exactly that seeded
  state, replacing whatever is currently stored.
- Reset only runs when the button is activated — loading the page never
  resets stored entries by itself.

## Module E — Validation

These two requirements are the product's defining rules. The full,
binding wording is in `docs/RULES.md`; both are enforced twice — in the
interface and in the save logic — so bypassing the interface cannot
create an invalid entry.

### FR-12 — Notes never exceed 140 characters

As a MoodPixel user, I want the note kept to 140 characters, so that every
entry stays a micro-journal line I can write and read quickly.

Acceptance criteria:

- Typing or pasting into the note field cannot take the note past 140
  characters, and the counter shows the count as the user types.
- The save logic independently rejects a note of 141 characters or more,
  even if it is called directly, outside the form.
- A note of exactly 140 characters saves successfully.
- Nothing is ever truncated silently and stored as if it were the user's
  text: an over-limit note is prevented or rejected, never cut down.

### FR-13 — No entries for future dates

As a MoodPixel user, I want future days to be unloggable, so that the
journal only ever records days that have actually happened.

Acceptance criteria:

- Future days are visible on the calendar but cannot be selected for
  logging.
- The save logic independently rejects a date after today, even if it is
  called directly, outside the interface.
- Today and every past date can be logged.
- "Today" is decided by the local calendar date, not by a rolling
  24-hour window.

## Traceability — rules to tests

Each validation requirement maps to automated tests in
`tests/mood.test.js`, run with `npm test` in CI on every push and pull
request. A requirement is not done while its test is failing, and a test
must never be weakened just to make it pass.

| Requirement | Minimum test coverage |
| --- | --- |
| FR-12 | 140 characters saves; 141 characters is rejected by the save logic |
| FR-13 | Today saves; tomorrow is rejected by the save logic |
| FR-06 | Saving an existing date updates it — one entry per date |
| FR-10 | A saved entry is read back from storage unchanged |

## Won't have (out of scope for v1.0)

These are not functional requirements in version 1.0 and must not be
built under this document:

- Accounts, login, cloud sync, or multi-device behavior
- Statistics, charts, streaks, or mood summaries
- Reminders, notifications, import, or export
- Sharing entries with other people
- Any backend, database, or third-party service
