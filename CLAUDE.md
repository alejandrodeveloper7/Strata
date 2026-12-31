# Strata – working rules

Portable Windows 11 desktop app (Tauri 2 + vanilla JS) to plan the scripts of a Unity game as boxes on layers (how long
they live) and columns (in which scenes). It saves a JSON plan plus a Markdown version that coding agents follow.

## Before touching code
1. Read `docs/progress.md` (current state, next steps).
2. Read `docs/catalog.md` before creating **any** function, module, command, dependency or UI pattern.
   If something similar exists, reuse or extend it. Do not duplicate.
3. Skim `docs/mistakes.md` so known errors are not repeated.
4. For structural changes, read `docs/architecture.md` and the relevant entries in `docs/decisions.md`.

## After every change (same commit)
- `docs/progress.md`: update state, done items, next steps.
- `docs/catalog.md`: add / change / remove every module, export, command, dependency or reusable helper you touched.
- `docs/decisions.md`: add an entry for any non-obvious choice (what, why, alternatives rejected).
- `docs/mistakes.md`: add any bug or wrong approach worth not repeating, with the fix.
- `docs/architecture.md`: update if layers, data flow, file layout or the plan format changed.

## Checks and releases
- Run `npm test` (Node 22, no install) before every commit. CI runs it too.
- UI changes: `NODE_PATH=$(npm root -g) node tests/ui/run.mjs [screenshot folder]` (needs Playwright installed globally;
  `ONLY=<part of a name>` runs one scenario). A new flow adds a scenario.
- Optional compile check on Linux: `cargo check --target x86_64-pc-windows-gnu` in `src-tauri` (needs `gcc-mingw-w64-x86-64`).
- Release: bump the version (see below) and merge to `main`. GitHub Actions builds on Windows and, when no release
  `vX.Y.Z` exists yet, creates the tag and publishes the portable zip. Never hand-build release zips.

## Public repo
- Write everything as if the repository were public: README, docs, code, test data, images, commits, PRs and releases in
  English, neutral, without personal details, quotes or notes about who asked for what. No paid assets.
- `README.md` is only for people who use or build the app: title, wide animated GIF, short description, screenshot of the
  app, a few highlights, the rest under "All features". The GIF comes from `scripts/hero/render.mjs` and the screenshot from `scripts/screenshot.mjs`.
  The license is MIT with the Commons Clause: write "source available", never "open source".
  Nothing about these docs or the release process. Update it, and the images if the look changed, with every new feature.

## Code rules
- `src/plan.js`, `brief.js`, `sample.js` are pure: no DOM, no Tauri. Every rule about the plan (order, warnings, blocks,
  edits, file format) lives in `plan.js`. `route.js` is pure too: the paths of the lines.
- Every change to the plan goes through `edit()` in `app.js`, which keeps the undo snapshot and autosaves (D-003).
- `src/ui/board.js` and `panel.js` turn the state into HTML and never change the plan. User text always through `esc()` (D-004).
- A new button gets a `data-<action>` attribute and an entry in `ACTIONS` (`app.js`), not its own listener.
- `src/io.js` is the only module that knows about Tauri. The only address the app contacts is `api.github.com`; `open_url` opens only pages of this repository.
- The plan file is also edited by agents: keep it readable, add fields with defaults in `normalize()`, never rename one
  without migrating it, and never overwrite a change made on disk without asking (D-006).
- Rust (`src-tauri/src/main.rs`) only does what the webview cannot. Keep commands small and generic.
- No new runtime dependency without a decision entry. The JS side has zero dependencies on purpose.
- Every text of the interface lives in `src/i18n.js`, in English and Spanish at the same time. What `brief.js` writes for agents is always English.
- `src/common/` is the common base shared by several apps. Never edit it for Strata only: read its `README.md` first.
- What the board looks like (one scene, folded parts) is state of the view: it never goes in the plan file.
- Dark theme only; colors come from the CSS variables in `src/styles.css`. A new grey (surface, line, dim text) is one more variable there and in `GREYS` (`src/setup.js`), or it ignores the background color. Pressed and main buttons use `--accent`; colors with a meaning never do.
- Bump the version in `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, the root package in `src-tauri/Cargo.lock` and
  the `assemblyIdentity` in `src-tauri/windows-app-manifest.xml` (as X.Y.Z.0) together. CI fails if they differ.
