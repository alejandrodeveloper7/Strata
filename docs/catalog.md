# Catalog

Check this before creating anything. Update it in the same commit that adds, changes or removes something.

## Public files
`LICENSE` (MIT), `README.md` (for people who find the repository), `docs/images/hero.gif` (made by `scripts/hero`) and
`screenshot.png` (made with the sample plan).

## `scripts/hero/` – README animation
`plan.js` (`heroPlan()`, a small game, and `FOCUS`, the box whose text is shown), `hero.js` (`draw(t)`, on a canvas; opens in a browser too),
`render.mjs` (frames with Playwright, GIF with ffmpeg; `--at=1,2.5` writes stills). The text shown comes from `briefText`.

## Dependencies
| Where | Dependency | Why |
|---|---|---|
| Rust | `tauri` 2 (`custom-protocol`) | Window, IPC (D-001) |
| Rust | `tauri-plugin-dialog` 2 | Open / save dialogs |
| Rust build | `tauri-build` 2 | Version info + manifest (`build.rs`) |
| JS | none | Zero dependencies on purpose. Tests use `node:test`; `tests/ui` uses a global Playwright |
| CI | `actions/checkout`, `setup-node`, `dtolnay/rust-toolchain`, `Swatinem/rust-cache`, `upload-artifact`, `softprops/action-gh-release`, `rcedit` 2.0.0 | Build & release |

## `src/plan.js` (pure) – data model and rules
| Export | What |
|---|---|
| `VERSION`, `FILE_EXT`, `KINDS`, `LINKS`, `STATUS`, `LAYERS` | Format version, ".strata.json" and the names shown for each value |
| `uid`, `newBox(fields)`, `emptyPlan(name)` | Build |
| `boxOf`, `dataOf`, `itemOf(plan, { k, id })` | Find; `k` is box, so, link, scene or row |
| `sceneNames`, `endName` | Text for scenes and for the end of a link ("Player / WeaponHolder") |
| `inUi`, `rowsOf`, `rowOf`, `lanesOf`, `tiersOf` | Where a box goes on the board |
| `problemOf(plan, link)`, `problems(plan)` | Lifetime warnings |
| `creationSteps`, `readsOf` | Start-up order; data assets of a box and its components |
| `setLayer`, `toggleScene`, `moveBox`, `addRow`, `moveRow`, `moveScene`, `connect`, `flip`, `removeComp`, `removeItem` | Edits, in place |
| `normalize(raw)`, `loadText(text)` | → `{ plan, dropped }`; throws a message for the user |
| `saveText(plan)` | One item per line, without empty fields |

## `src/brief.js` (pure) – text for agents
`MARK` (first line of generated files), `briefText(plan, fileName)`, `agentText(fileName, briefName)`.

## `src/sample.js` (pure)
`samplePlan()`: the example game. Also the data of most tests.

## `src/io.js` – files and dialogs (only module that knows Tauri)
`IS_TAURI`, `fileName`, `dirOf`, `join`, `readBytes`, `writeText`, `exists`, `removeFile`, `dataDir`, `pickFiles`, `pickSave`,
`onDrop`, `onClose`, `setTitle`.

## UI (`src/ui/`)
| Module | What |
|---|---|
| `dom.js` | `$`, `esc` (text → safe HTML), `h(spec, props, ...kids)`, `toast` |
| `modal.js` | `modal`, `confirm`, `prompt`, `modalOpen` |
| `board.js` | `MODES`, `modeOf(linkType)`, `renderBoard`, `drawLines`, `drawWire`, `layout`, `zoomTo`, `zoomFit`, `isSel`, `LOLLIPOP` |
| `panel.js` | `panelHTML(S)`; inside: `seg` (choice buttons), `field` (text bound to a key), `line`, `warnHTML`, `addData` |

## `src/app.js` – main pieces
`edit(fn, key)` (every change), `create`, `remove`, `connect`, `setField`, `ACTIONS` (what each `data-*` button does),
`select`, `setMode`, `startPlan`, `touch` / `saveNow` / `save`, `takeDiskChanges`, `writeBrief`, `leave`, `openSource`, `boot`.

## Rust commands (`src-tauri/src/main.rs`)
`read_bytes`, `write_text` (temp file + rename), `file_exists`, `remove_file`, `data_dir`.
