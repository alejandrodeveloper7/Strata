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

**D-011 · 2026-12-31 · MIT with the Commons Clause**
Anyone can use, read and change the app, also at work, but not sell it. It is "source available", not open source. Plain MIT
was replaced because it allows reselling the app. The zip carries the licenses of the libraries inside the exe.

**D-012 · 2026-12-31 · Common base as a copied folder**
Settings, languages, color and the notice of new versions are the same in several apps. `src/common/` is copied unchanged and
has a version number. A package or a submodule was rejected: the apps have no build step, and one repository should be enough to build.

**D-013 · 2026-12-31 · The app tells about new versions, it does not install them**
One request a day at most to the public GitHub API, without data about the person, and it can be turned off. Updating by
itself was rejected: it needs a signature and would replace an exe that is in use.

**D-014 · 2026-12-31 · Lines go around the boxes**
Curves crossed over boxes and covered their text. Paths follow the gaps between boxes (shortest path with a cost for each
turn on a grid made from the edges of the boxes). Drawing curves behind the boxes was rejected: it hides where they go.

**D-015 · 2026-12-31 · One scene is a way of looking, not a filter of the plan**
The whole app layer stays, because every scene uses it, and shared boxes say in which other scenes they live. It is not saved in the plan, so
the file does not change by looking at it. Folding works the same way and keeps the names, so lines and drags still work.

**D-016 · 2026-12-31 · A soft color for each scene, mixed at 13 %**
Strong enough to tell columns apart, weak enough not to be read as a type of box. A shared cell shows the color of each of its
scenes under its own column. After eight scenes the colors repeat.

**D-017 · 2026-12-31 · The image is made from the HTML of the board**
An SVG with the board inside is drawn on a canvas, so the image cannot differ from the screen and needs no library.
Drawing it again by hand on a canvas was rejected: two drawings to keep the same.

**D-018 · 2026-12-31 · The background takes the hue of a color, never its light**
The person chooses among six backgrounds, besides the original colors. Only their hue is used: every grey keeps its place between dark
and light and gets a bit more light, so the hue is seen and the text stays readable. The greys are variables of `:root`, listed in
`GREYS` (`setup.js`). A free color was rejected: a light or strong one would leave text that cannot be read.
The layers of the board were already lighter, so here they rise less (`lift: 0.05`). The kinds of box keep their colors, except the grey
one of objects, which follows the background to stay apart from it. The image of the board carries the same background.
