# PRD — MoodPixel

Product Requirements Document for MoodPixel. This document defines what
MoodPixel is, who it is for, and what version 1.0 must do. Feature detail
lives in `docs/FR.md`, design in `docs/DESIGN.md`, and binding constraints
in `docs/RULES.md`.

## Overview

MoodPixel is a daily mood journal in which each day is represented by a
single pixel of color. The user records one mood per day on a monthly pixel
calendar and may attach a short micro-journal note of at most 140
characters to that day.

- Tagline: "Jurnal suasana hati harian dalam satu piksel warna" (a daily
  mood journal in a single pixel of color)
- Version: 1.0 — demo project for the "Vibe Coding Tanpa Gacha" webinar
- Stack: vanilla HTML, CSS, and JavaScript — no framework, no build step
- Data: browser `localStorage` only — no backend, no database, no account

## Problem

Keeping a daily journal is hard to sustain. Writing long entries takes
time and motivation, so most people stop after a few days and lose the
record of how their days actually felt.

MoodPixel lowers the effort to almost zero: one tap to choose a mood, one
short line if the user wants to say more. A full month then reads at a
glance as a grid of colors, so patterns — a hard week, a good stretch —
are visible without reading a single entry.

## Goals

1. Let a user log today's mood in a few seconds.
2. Show a whole month of moods at a glance as colored pixels.
3. Keep every entry valid by construction: a note never exceeds 140
   characters, and an entry can never be created for a future date.
4. Work as a self-contained static web app that deploys directly to
   GitHub Pages.

Success for version 1.0 means all four goals hold in the live demo,
including on the seeded demo data.

## Target users

MoodPixel is a single-user product. The target user is one person who
wants a lightweight daily record of their own mood on their own device —
for example a student or worker who will not keep up a written diary but
will tap one pixel a day.

There are no accounts, no login, and no sharing in version 1.0. All data
belongs to the browser the user opens the app in.

## User journey

1. The user opens MoodPixel and sees the pixel calendar for the current
   month, with the current date shown in the header (for example,
   "Hari ini: 1 Des 2026").
2. The user taps a day — today or any past day in the visible month.
3. The user picks one mood and, optionally, writes a note of up to 140
   characters.
4. The user saves. That day's pixel takes the mood's color.
5. Hovering or tapping a filled pixel shows its detail: the full date,
   the mood label, and the note — for example, Wednesday 4 November 2026,
   mood "Lelah", note "Kurang tidur karena begadang beresin dokumentasi
   teknis."
6. The user can move between months with the previous and next controls,
   or jump back with the "Hari Ini" (today) button.

## Core features

Feature detail, user stories, and priorities are defined in `docs/FR.md`.
In summary, version 1.0 includes:

- A monthly pixel calendar: one square pixel per day, weeks starting on
  Monday, with Indonesian weekday headers (SEN, SEL, RAB, KAM, JUM, SAB,
  MIN) and Indonesian month names
- Month navigation (previous and next) and a "Hari Ini" shortcut back to
  the current month, with today's pixel clearly marked
- Creating, editing, and deleting the entry for a selected day
- A day-detail view (tooltip or panel) showing date, mood label, and note
- Persistence in `localStorage`, so entries survive a page reload
- Seeded demo data for the demo, plus a "Reset Demo Data" button in the
  header that restores that seeded state

## Mood and color

Each entry carries exactly one mood. Each mood has one fixed label and one
fixed color; the definitive list of moods, labels, and colors is defined
in `docs/DESIGN.md` and must not be extended or recolored in code.

A day with no entry is shown as an empty (unfilled) pixel. A day with an
entry is filled entirely with its mood color and shows a small marker
indicating that a note or detail is available.

## Data model

There is at most one entry per calendar date.

| Field | Meaning |
| --- | --- |
| `date` | The entry's day, used as the unique key (`YYYY-MM-DD`) |
| `mood` | The mood identifier chosen from the list in `DESIGN.md` |
| `note` | Optional micro-journal text, 0–140 characters |
| `updatedAt` | When the entry was last created or edited |

Entries are stored in `localStorage` under a single MoodPixel key. No
entry data ever leaves the user's browser.

## Key product rules

`docs/RULES.md` is the authoritative list. The two rules that define this
product are:

- **140 characters is a hard limit.** The note field must enforce the
  limit while typing and again when saving. An entry longer than 140
  characters must never be stored.
- **No future dates.** An entry can only be created or edited for today
  or a past date. Future days are visible on the calendar but cannot be
  selected for logging.

Both rules are enforced in the interface and in the save logic, and both
are covered by automated tests.

## Non-functional requirements

- **Technology:** vanilla HTML, CSS, and JavaScript only. No framework,
  library, or build step may be added without approval.
- **Hosting:** a static site deployable to GitHub Pages straight from the
  repository root.
- **Storage:** `localStorage` only. No backend, database, analytics, or
  external API calls.
- **Availability:** after the first load, the app works fully offline.
- **Interface language:** Indonesian, matching the calendar headers, the
  "Hari Ini" control, and the mood labels.
- **Accessibility:** every pixel is reachable and operable by keyboard as
  well as by mouse or touch, and a mood is never conveyed by color alone —
  the day detail always names the mood in text.
- **Testing:** the core logic in `app.js` is covered by unit tests in
  `tests/mood.test.js`, run in CI with `npm test` on every push and pull
  request.

## Scope

In scope for version 1.0:

- The monthly pixel calendar, entry create / edit / delete, day detail,
  `localStorage` persistence, demo data, and demo reset listed above

Out of scope for version 1.0:

- Accounts, login, cloud sync, or any multi-device behavior
- Statistics, charts, streaks, or mood summaries
- Reminders, notifications, import, or export
- Sharing entries with other people
- Any backend, database, or third-party service

## Acceptance criteria

Version 1.0 is accepted when all of the following are true:

- Opening the app shows the current month as a pixel calendar, with
  today's date in the header and today's pixel marked.
- Selecting today or a past day lets the user save a mood with an
  optional note, and the pixel immediately shows the mood color.
- The note field shows a character counter and cannot produce a saved
  entry longer than 140 characters.
- A future date cannot be selected for logging, and the save logic
  rejects a future date even if it is called directly.
- Saving an entry for a date that already has one updates that entry
  instead of creating a second one.
- Entries survive a reload, and "Reset Demo Data" restores the seeded
  demo state.
- `node --check app.js` is clean and `npm test` passes in CI.
