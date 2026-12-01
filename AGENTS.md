# AGENTS.md — MoodPixel

This file is the entry point for AI agents working in this repo. Read this file first before changing any code, then follow the reading order and working rules below.

## About this project

MoodPixel is a pixel grid-based web mood tracker: users record their daily mood, and each day appears as one colored pixel in the grid.

- Stack: vanilla HTML, CSS, and JavaScript — no framework and no build step
- Data: stored in browser `localStorage`, no backend and no database
- Target: a static app that can be deployed directly to GitHub Pages

## Read this first

Before starting work, read the documents in the `docs/` folder in this order:

1. `docs/PRD.md` — product goals, the problem it solves, target users, and scope
2. `docs/FR.md` — feature list, user stories, and feature priorities that are allowed to be worked on
3. `docs/DESIGN.md` — source of truth for design: colors, typography, spacing, components, and layout rules
4. `docs/RULES.md` — detailed rules and constraints that must not be violated

If instructions in chat conflict with the documents above, follow the documents and ask first before proceeding.

## Project structure

```text
moodpixel-web/
├── .github/
│   └── workflows/
│       ├── ci.yml          # CI: automated tests on every push and pull request
│       └── deploy.yml      # Automatic deploy to GitHub Pages
├── docs/
│   ├── DESIGN.md           # Design from Google Stitch
│   ├── PRD.md              # Goals, target users, scope, and NFR
│   ├── FR.md               # Features, user stories, and priorities
│   └── RULES.md            # Rules and constraints for agents
├── tests/
│   └── mood.test.js        # Unit tests for the logic in app.js
├── AGENTS.md               # This file
├── index.html
├── style.css
├── app.js                  # MoodPixel logic and localStorage
├── package.json            # Test script: "node --test"
├── README.md
└── .gitignore
```

## How to run and test

- Run: open `index.html` directly in the browser, or serve this folder with any static server
- Syntax check: `node --check app.js`
- Run tests: `npm test`

All tests must pass before the work is considered done. If a test fails, fix the code — do not modify or delete tests just to make them pass.

## Working rules for agents

- Do not change colors, typography, spacing, or components outside what is written in `docs/DESIGN.md`. If the design needs to change, update `DESIGN.md` first, then the code.
- Do not add features outside `docs/FR.md`. If a feature is not in the FR, do not build it.
- Keep using vanilla HTML, CSS, and JavaScript. Do not add a framework, library, or build step without approval.
- Store data only in `localStorage`. Do not add a backend, database, or external API calls.
- Separate pure logic in `app.js` from DOM manipulation so the logic can be unit-tested, and export the functions tested by `tests/mood.test.js`.
- Keep file and function names consistent with the existing ones. Do not rename files without a clear reason.
- Work on one small change at a time. Do not rewrite an entire file for a small change.

## Workflow and commits

- Create a checkpoint first: commit the working code before starting a major change.
- Work on changes in a separate branch, not directly on `main`.
- Commit in small steps, with commit messages that explain the change.
- Push and open a pull request. CI in `.github/workflows/ci.yml` will run the tests automatically.
- A pull request with failing tests must not be merged into `main`.
- After merging to `main` and CI passes, `deploy.yml` automatically deploys the web app to GitHub Pages.
- Never commit `.env` files, API keys, tokens, or other secrets. Files like that must be in `.gitignore`.

## Done means

- The feature matches `docs/FR.md` and the appearance matches `docs/DESIGN.md`
- `node --check app.js` is clean and `npm test` passes
- Changes are recorded in small commits with clear messages
