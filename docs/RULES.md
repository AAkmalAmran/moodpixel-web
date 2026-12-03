# RULES.md — MoodPixel

These are the hard rules for anyone — human or AI agent — changing MoodPixel. They are not suggestions. If a change would break a rule in this file, do not make the change; update the documents first and get approval, in the order described at the end of this file.

Read this file together with the other documents, in this order: `docs/PRD.md`, `docs/FR.md`, `docs/DESIGN.md`, then this file. `AGENTS.md` at the repo root is the entry point.

If an instruction in chat conflicts with these documents, the documents win. Stop, point out the conflict, and ask before proceeding.

## Product rules

### One day, one pixel, one entry

- MoodPixel is a monthly pixel calendar: each day of the displayed month is one colored box (pixel), and the box color is that day's mood.

- One date holds at most one entry. Adding a mood to a date that already has an entry edits that entry — it never creates a second entry for the same date.

- An entry is exactly three things: a date, one mood, and one short note. Do not add extra fields (tags, photos, ratings, multiple moods per day) unless `docs/FR.md` is updated first.

- A day with no entry stays empty and neutral, as in the reference design. Do not auto-fill empty days, and do not carry yesterday's mood forward.

- Filled days show the small marker dot from the reference design. Empty days show no dot.

### The 140-character note limit

- A note is a micro-journal entry of **at most 140 characters per day**. This limit is a product rule, not a display preference.

- The user must never be able to type or paste past 140 characters. Enforce it in the input itself (for example `maxlength` plus an input handler), not only with an error message after the fact.

- Show a live character counter near the note field so the user can see the remaining characters while typing.

- Enforce the same limit again in the save logic, independently of the UI. A note longer than 140 characters that reaches the logic layer — pasted, injected, or loaded from storage — must be rejected, never saved as-is.

- Count characters the way the user sees them. Do not silently trim a long note down to 140 and save it without telling the user; silent truncation changes what the user wrote.

### No entries for future dates

- A user can only fill in today and past dates. **A note or mood for a future date must never be created or saved.**

- Future days in the calendar are visibly disabled and not clickable, following the disabled state in `docs/DESIGN.md`.

- Enforce the same rule again in the logic layer: saving an entry whose date is after today must fail, even if the UI check is bypassed.

- Compare dates by calendar day in the user's local time, not by raw timestamp. Today is always allowed, at any time of day.

### Calendar behaviour

- The week starts on Monday. The weekday header follows the reference design: SEN, SEL, RAB, KAM, JUM, SAB, MIN, with Sunday shown in red.

- Previous and next buttons move one month at a time. The "Hari Ini" (Today) button returns the calendar to the current month.

- The header always shows today's date ("Hari ini: …"), and today's cell is visually distinguished from the other cells, as in the reference design.

- Selecting or hovering a filled day shows its detail: the full date, the mood label, and the note. Example from the reference design: Wednesday, 4 November 2026, mood "Lelah", note "Kurang tidur karena begadang beresin dokumentasi teknis."

- Keep the existing UI labels as they are in the reference design. Do not translate or reword labels across the app as a side effect of another change.

### Demo data

- The "Reset Demo Data" button is a demo feature. It runs only when the user clicks it, and it restores the demo dataset defined for the demo.

- Never reset, reseed, or overwrite the user's saved entries automatically on page load.

## Data rules

- Data lives only in the browser's `localStorage`. No backend, no database, no external API, no account, and no sync.

- Store all entries under one `localStorage` key, as a JSON object keyed by date:

```json
{
  "2026-11-04": {
    "mood": "lelah",
    "note": "Kurang tidur karena begadang beresin dokumentasi teknis."
  }
}
```

- Date keys always use the local `YYYY-MM-DD` format. Never use a full ISO timestamp as a key — a timestamp can shift an entry to the neighbouring day in another timezone.

- The `mood` value must be one of the mood values defined in `docs/DESIGN.md` and `docs/FR.md`. Do not invent a new mood value in code.

- Validate data when it is loaded, not only when it is saved. An entry stored with a future date, a note over 140 characters, or an unknown mood value is invalid and must not be rendered as a normal entry.

- A corrupt or unparseable stored value must not break the calendar. Fall back to an empty calendar for that data instead of throwing an error the user sees.

## Design rules

- `docs/DESIGN.md` is the only source of truth for colors, mood colors, typography, spacing, components, and layout. Do not introduce a new color, font, or component in code first.

- If a mood or a design state is missing, add it to `docs/DESIGN.md` first, then use it in code.

- Every state the calendar needs must come from `docs/DESIGN.md`: filled, empty, today, selected, hover, disabled (future days), and the note field at or near the character limit.

- Color is never the only signal. A filled day must also be understandable through its date, mood label, and note in the detail view, so the calendar still works for a user who cannot distinguish the mood colors.

## Code rules

- Vanilla HTML, CSS, and JavaScript only: `index.html`, `style.css`, `app.js`. No framework, no library, and no build step without approval.

- Keep pure logic in `app.js` separate from DOM manipulation, and export the logic functions that `tests/mood.test.js` tests.

- Validation for the 140-character limit and the future-date ban lives in that pure logic, not only in event handlers, so it can be unit-tested.

- Keep the existing file names and function names. Do not rename a file or a stored `mood` value as part of an unrelated change — renaming a mood value orphans entries already saved in `localStorage`.

- Work in small steps. Do not rewrite a whole file to make a small change.

## Testing rules

These cases must always be covered by tests in `tests/mood.test.js`, and they must pass:

- A note of exactly 140 characters can be saved.
- A note of 141 characters cannot be saved.
- An entry for today can be saved, and an entry for a past date can be saved.
- An entry for a future date cannot be saved.
- Saving a second entry for a date that already has one updates that entry instead of creating a duplicate.
- Entries survive a save-and-reload round trip through `localStorage`.

Before calling any change done:

- Run `node --check app.js` — it must be clean.
- Run `npm test` — every test must pass.

Never edit, weaken, or delete a test just to make it pass. If a test fails, fix the code, or stop and explain why the test itself is wrong.

## Workflow rules

- Do not work directly on `main`. Create a feature branch, open a pull request into `develop`, and let `develop` be merged into `main` only when it is stable.

- Make a checkpoint commit of working code before running an agent on a large change, so a bad result can be rolled back.

- Commit in small steps with messages that say what changed.

- A pull request with failing CI must not be merged. CI runs the syntax check and `npm test` on every push and pull request.

- Never commit `.env` files, API keys, tokens, `node_modules/`, or other secrets. They belong in `.gitignore`.

## Changing these rules

- A rule in this file changes only by editing this file in its own commit, together with the matching change in `docs/PRD.md`, `docs/FR.md`, or `docs/DESIGN.md` when the rule comes from there.

- Never break a rule silently to finish a task faster. If a task seems to require breaking one, stop, name the rule, and ask first.

## Verification checklist

Run through this list before reporting any MoodPixel change as done:

- [ ] No note can be typed, pasted, or saved beyond 140 characters, and the counter is visible while typing.
- [ ] No mood or note can be added to a future date, in the UI or through the logic layer.
- [ ] Each date still holds at most one entry, and editing a day updates that entry.
- [ ] Colors, moods, and labels match `docs/DESIGN.md` — nothing new was invented in code.
- [ ] Data is still stored only in `localStorage`, keyed by local `YYYY-MM-DD` dates.
- [ ] `node --check app.js` is clean and `npm test` passes, including the 140-character and future-date tests.
- [ ] The change is on a branch, in small commits, with CI green.
