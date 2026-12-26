# Decisions

Format: **ID · date · title** – decision, why, alternatives rejected. Never delete; mark superseded.

**D-001 · 2026-12-25 · Tauri 2 + plain ES modules**
Small portable exe and no build step for the interface. Electron rejected: a much bigger download for the same window.

**D-002 · 2026-12-25 · Height = lifetime, column = scene; positions are derived, not stored**
What is hard in Unity is who outlives whom. Boxes are placed by layer, set of scenes, row and type, so the
board is always tidy and the file has no coordinates. A free canvas was rejected: it needs constant tidying and an agent
cannot read meaning from it.

**D-003 · 2026-12-25 · Plan changed in place, undo keeps JSON snapshots**
Plans have hundreds of items at most, so a snapshot per step is cheap and every edit is undoable without extra code.
Immutable edits rejected: more code, and nothing here caches by object identity.

**D-004 · 2026-12-25 · Board and panel are HTML strings with `esc()`**
The whole board is redrawn on each edit and most of it is structure; strings keep that readable. The cost is that every text
must go through `esc()`; a UI scenario checks it, and the CSP blocks inline scripts anyway.

**D-005 · 2026-12-25 · Lines only for the box under the pointer or selected**
With every line drawn, the board was unreadable even with the sample plan. One view per kind of connection keeps each question separate.

**D-006 · 2026-12-25 · Two files: JSON to edit, Markdown to read**
Agents read the `.md`, which spells out lifetimes, interfaces and both directions of each connection, and change only the
status in the JSON. Strata compares with the disk before writing and when it gets the focus, so an agent's change is never
lost. Reading the Markdown back was rejected: two sources that could disagree. A `.md` without Strata's mark is never
overwritten; `.strata.md` is used instead.

**D-007 · 2026-12-25 · Only direct uses can be wrong**
A long-lived object that listens to an event from a scene is fine; one that keeps a reference to a scene object is not.
Warning about listeners too was rejected: it flagged correct designs.

**D-008 · 2026-12-25 · Order inside a row is automatic**
Entry points, plain classes, MonoBehaviours, objects, and a creator above what it creates. Entry points go
first even when they are MonoBehaviours, because they start the rest. Named rows group boxes by topic.

**D-009 · 2026-12-25 · No `.bak` next to the plan**
The plan lives in the game's Git repository, which already keeps versions, and a `.bak` would be
noise there. Writes still go through a temp file.

**D-010 · 2026-12-26 · README animation drawn by code, with the layers as a stack**
A stack of slabs shows "height = lifetime" at a glance; the flat board needs reading, and the screenshot below already shows it.
The plan and the text go through `plan.js` and `brief.js`, so the animation cannot promise something the app does not write.
A screen recording was rejected: too much small text at README width.
