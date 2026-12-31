# Catalog

Check this before creating anything. Update it in the same commit that adds, changes or removes something.

## Public files
`LICENSE` (MIT with the Commons Clause, D-011), `.github/ISSUE_TEMPLATE/` (forms for bugs and ideas), `README.md` (for people who find the repository), `docs/images/hero.gif` (made by `scripts/hero`) and
`screenshot.png` (made by `scripts/screenshot.mjs` with the sample plan).

## `scripts/notices.mjs`
Writes `THIRD-PARTY-NOTICES.txt` for the zip: the license of every Rust library, read with `cargo metadata`, plus
`packaging/licenses/WebView2-loader.txt`. CI runs it.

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

## `src/common/` – common base, the same folder in several apps
See its `README.md`. `core.js` (versions, languages, contrast, `tint`, settings; pure), `texts.js`, `base.js` (`createBase`), `common.css`.

## `src/setup.js` and `src/i18n.js`
`setup.js`: `GREYS` (variables that follow the background color), `REPO`, `base` (the common base of this app), `t(key, ...args)`, `onBaseChange(fn)`. `i18n.js`: `TEXTS`, every text of the interface in both languages.

## `src/route.js` (pure) – paths of the lines
| Export | What |
|---|---|
| `route(from, to, boxes)` | Corners of a path that goes around the boxes |
| `separate(paths)` | Lines in the same gap, side by side |
| `pathOf(points)` | Corners → SVG path with round corners |
| `labelAt(points, width, taken)` | Where the text of a line covers least |

## `src/plan.js` (pure) – data model and rules
| Export | What |
|---|---|
| `VERSION`, `FILE_EXT`, `KINDS`, `LINKS`, `STATUS`, `LAYERS` | Format version, ".strata.json" and the names shown for each value |
| `uid`, `newBox(fields)`, `emptyPlan(name)` | Build |
| `boxOf`, `dataOf`, `itemOf(plan, { k, id })` | Find; `k` is box, so, link, scene or row |
| `sceneNames`, `endName` | Text for scenes and for the end of a link ("Player / WeaponHolder") |
| `inUi`, `rowsOf`, `rowOf`, `lanesOf` (with `only`, one scene), `tiersOf` | Where a box goes on the board |
| `problemOf(plan, link, says)`, `problems(plan, says)` | Lifetime warnings; `says` has the texts in the language of the user |
| `creationSteps`, `readsOf` | Start-up order; data assets of a box and its components |
| `setLayer`, `toggleScene`, `moveBox`, `addRow`, `moveRow`, `moveScene`, `connect`, `flip`, `removeComp`, `removeItem` | Edits, in place |
| `normalize(raw)`, `loadText(text)` | → `{ plan, dropped }`; throws an error with a `key` of `i18n.js` |
| `saveText(plan)` | One item per line, without empty fields |

## `src/brief.js` (pure) – text for agents
`MARK` (first line of generated files), `briefText(plan, fileName)`, `agentText(fileName, briefName)`.

## `src/sample.js` (pure)
`samplePlan()`: the example game. Also the data of most tests.

## `src/io.js` – files and dialogs (only module that knows Tauri)
`IS_TAURI`, `fileName`, `dirOf`, `join`, `readBytes`, `writeText`, `writeBytes`, `appVersion`, `openUrl`, `exists`, `removeFile`, `dataDir`, `pickFiles`, `pickSave`,
`onDrop`, `onClose`, `setTitle`.

## UI (`src/ui/`)
| Module | What |
|---|---|
| `dom.js` | `$`, `esc` (text → safe HTML), `h(spec, props, ...kids)`, `toast` |
| `modal.js` | `modal`, `confirm`, `prompt`, `modalOpen` |
| `image.js` | `boardImage(title, subtitle, scale)` → `{ blob, canvas }`, the board as a PNG |
| `board.js` | `MODES`, `FOLDS`, `modeOf(linkType)`, `renderBoard`, `drawLines`, `drawWire`, `layout`, `zoomTo`, `zoomFit`, `isSel`, `LOLLIPOP` |
| `panel.js` | `panelHTML(S)`; inside: `seg` (choice buttons), `field` (text bound to a key), `line`, `warnHTML`, `addData` |

## `src/app.js` – main pieces
`edit(fn, key)` (every change), `create`, `remove`, `connect`, `setField`, `ACTIONS` (what each `data-*` button does),
`select`, `setMode`, `showOnly`, `fold` / `compact` / `keepFolded`, `openUpdate`, `startPlan`, `touch` / `saveNow` / `save`, `takeDiskChanges`, `writeBrief`, `leave`, `openSource`, `boot`.

## Rust commands (`src-tauri/src/main.rs`)
`read_bytes`, `write_text` and `write_bytes` (temp file + rename), `open_url` (only pages of this repository), `file_exists`, `remove_file`, `data_dir`.
