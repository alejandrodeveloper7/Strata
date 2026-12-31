# Architecture

```
Strata.exe (Rust, Tauri 2)            WebView2 window (src/)
┌──────────────────────────┐   IPC   ┌──────────────────────────────────────────────────────┐
│ main.rs                  │◄───────►│ io.js ◄── app.js  state S, edit(), ACTIONS, files     │
│  read_bytes / write_text │ invoke  │             │                │                        │
│  file_exists / remove    │         │  pure: plan brief sample route  ui/: board panel image …│
│  data_dir, open_url      │         └──────────────────────────────────────────────────────┘
└──────────────────────────┘
```

## Layers
| Layer | File | Responsibility | Must not |
|---|---|---|---|
| Native shell | `src-tauri/src/main.rs` | Files, window, portable data folder | Know about plans |
| Plan | `src/plan.js` | Data model, rules, edits, `.strata.json` | Touch DOM, Tauri |
| Text version | `src/brief.js` | Plan → Markdown, instructions for agents | Touch DOM, Tauri; decide rules |
| Paths | `src/route.js` | Where each line goes | Touch DOM |
| Common base | `src/common/`, `src/setup.js`, `src/i18n.js` | Settings, languages, colors, new versions | Know about plans; be edited for one app |
| Files | `src/io.js` | Dialogs, read / write, drop, close; browser fallback | Know about plans |
| Drawing | `src/ui/board.js`, `panel.js`, `image.js` | State → HTML, lines, zoom, PNG | Change the plan |
| App | `src/app.js` | State `S`, undo, commands, pointer, saving | Re-implement rules of `plan.js` |

## Plan format (`.strata.json`, version 1)
```
{ version, name,
  scenes: [{ id, name }],                      order = columns
  rows:   [{ id, name, layer, sc: [scene], ui }],  named rows of one block
  data:   [{ id, name, what, mut }],           ScriptableObjects; mut = changes while playing
  boxes:  [{ id, name, k: plain|mono|obj, layer: app|logic|scene, scenes, row, what, iface, impls,
             so: [data], state: [{ n, s: saved }], comps: [{ id, name, k: mono|unity, so }],
             status: planned|doing|done, entry, runtime, ui }],
  links:  [{ id, t: uses|creates|event, from, fc, to, tc, why }] }   fc / tc = component ids
```
Empty fields are left out of the file and restored by `normalize()`, which also accepts names instead of ids.

## Data flow
1. **Draw**: `render()` → `renderBoard(S)` writes the whole board as HTML, then `drawLines(S)`. Hover only redraws lines.
   Lines: ends of each box → `route` → `separate` → `pathOf`, and `labelAt` for the texts. `S.only` (one scene) and `S.folded`
   (parts as names) change how it is drawn; `S.folded` is kept in `localStorage` for each plan path.
2. **Blocks**: `lanesOf` groups boxes by set of scenes and packs the blocks; `rowsOf` / `rowOf` split a block in rows;
   `tiersOf` orders each row. Nothing about position is stored except the row and the order of `boxes`.
3. **Edit**: click → `ACTIONS` → `edit(fn)`: JSON snapshot to `S.undo`, change in place, `touch()` (autosave), redraw.
4. **Save**: `saveNow` checks the file on disk first (`takeDiskChanges`), writes the plan, then `writeBrief` writes the `.md`.
   Without a path it writes `recovery.strata.json` in the data folder, offered at the next start.
5. **Agents**: when the window gets the focus, `takeDiskChanges` loads what changed on disk, or asks if both changed.

## File layout
```
src/            index.html, styles.css, app.js, setup.js, i18n.js, io.js, plan.js, route.js, brief.js, sample.js
src/common/     common base, copied as it is to several apps
src/ui/         dom.js, modal.js, board.js, panel.js, image.js
src-tauri/      Cargo.toml, Cargo.lock, build.rs, tauri.conf.json, windows-app-manifest.xml, capabilities/, icons/, src/main.rs
tests/          *.test.mjs (npm test), ui/run.mjs (Playwright, fake Tauri)
packaging/      README.txt shipped in the zip, licenses/
scripts/        hero/ and screenshot.mjs (README images), notices.mjs (licenses in the zip)
```
