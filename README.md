# Strata

![The scripts of a game on three layers by how long they live, seen through five views, while the matching line of the plan is written as text for a coding agent](docs/images/hero.gif)

**Design your Unity architecture before you code it.** Strata is a portable Windows app that lays out the scripts of a Unity game by the two things that cause the most trouble: how long each one lives and which scenes it belongs to. Plan it on a board, and your coding agent reads the same plan as text.

![The Hud box selected: only its connections are drawn, and its details are in the side panel](docs/images/screenshot.png)

**Download:** get the latest `Strata-<version>-portable-win64.zip` from [Releases](../../releases), unzip it and run `Strata.exe`. There is nothing to install.

## Highlights

- **Height is lifetime, columns are scenes.** See at a glance what lives for the whole game, what dies with a scene and what is shared by several.
- **No spaghetti.** Connections appear only for the box you point at and go around the others, and the board keeps itself in order.
- **Catches lifetime mistakes.** It warns when something long-lived keeps a direct reference to something that may already be gone.
- **Made for coding agents.** Every save also writes the plan as Markdown, and Strata picks up the progress your agent marks in the plan file.
- **As simple as you want.** A box only needs a name. Portable, under 2 MB to download, dark interface.

## All features

- **Three layers:** whole app, scene logic and scene, with a separate area for additive UI scenes.
- **Shared rows:** something that lives in several scenes gets a row that spans them, even when they are not next to each other. Add your own named rows to group boxes by topic.
- **Boxes:**
  - MonoBehaviours, plain C# classes and gameplay objects with their components.
  - Optional details: what it does, its interface and implementations, the ScriptableObjects it reads, the values it owns and which ones are saved.
  - Marks for entry points, UI and things created while playing.
- **Five views of the same board:**
  - **Structure:** who needs whom.
  - **Creation:** who creates whom, numbered by start-up order.
  - **Events:** who tells whom that something happened.
  - **Data:** which ScriptableObjects each script reads, and who owns the values that change.
  - **Status:** planned, in progress or done.
- **Automatic order:** entry points first, then plain classes, MonoBehaviours and gameplay objects. Inside a row, a creator always sits above what it creates.
- **One scene at a time:** see a single scene with the whole app layer above it. What it shares with other scenes stays and says where else it lives.
- **A color for each scene**, also in the rows that several scenes share.
- **Fold what you do not need:** show only the names in a layer, in a row or in the whole board. Each plan remembers it.
- **Export the board as an image:** copy it or save it as a PNG, exactly as you are seeing it.
- **Editing:** drag boxes between layers, scenes and rows, drag from a box or a component to connect it, undo and redo, find, zoom and pan.
- **Files:** a readable `.strata.json` that works well with Git, saved automatically, and a `.md` with the same plan next to it. A copy of unsaved work is recovered at the next start.
- **Interface:** English and Spanish, dark theme, and the background and accent colors of your choice.
- **New versions:** a notice inside the app when there is one. It can be turned off.
- **Private:** your plans stay on your PC. The only connection asks GitHub, once a day at most, whether there is a new version.

Requirements: Windows 10 or 11 with Microsoft Edge WebView2, which Windows 11 already includes. The .exe is not signed, so SmartScreen may warn the first time. Choose "More info" and then "Run anyway".

To update, close Strata and put the new `Strata.exe` in the place of the old one. Your settings are in the `Strata_data` folder next to it, so leave that folder where it is.

Something does not work, or you have an idea? [Open an issue](../../issues/new/choose).

## Using it with a coding agent

1. Save the plan in your game's repository, for example as `docs/architecture.strata.json`. Strata keeps `docs/architecture.md` next to it.
2. Press **Agents** and paste the instructions into the file your agent reads, such as `CLAUDE.md`.
3. The agent follows the plan and updates the status of each box in the `.strata.json`. Strata loads the changes when you return to it, and asks which version to keep if you both edited the plan.

Strata is built with Tauri 2 (Rust) and plain JavaScript modules, with no JS dependencies.

## Building on Windows

1. Install [Rust](https://rustup.rs) with the Visual Studio Build Tools ("Desktop development with C++" workload).
2. In `src-tauri/`, run `cargo build --release`. The executable is written to `src-tauri/target/release/strata.exe`.

You can also try the interface in a browser: serve `src/` with any static server (for example `npx http-server src`). In the browser, plans are opened with the file picker and saved as downloads.

## Tests

- `npm test`: the plan rules, the file format, the text version, the paths of the lines and both languages. Needs [Node.js](https://nodejs.org) 22 and installs nothing.
- `node tests/ui/run.mjs`: the interface in headless Chromium. Needs [Playwright](https://playwright.dev) installed globally and `NODE_PATH` set to the output of `npm root -g`.

## License

Strata is source available under the [MIT License with the Commons Clause](LICENSE). You can use it for free, also at work, read the code and change it. You cannot sell Strata, or a product or service whose value comes mostly from it.

What you make with Strata is yours: use your plans, texts and images in commercial games with no conditions. The libraries inside the app keep their own licenses, listed in `THIRD-PARTY-NOTICES.txt` in the download.
