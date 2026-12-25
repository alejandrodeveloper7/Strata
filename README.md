# Strata

Portable Windows desktop tool to plan the architecture of a Unity game before (and while) coding it.

- **Height is lifetime**: whole app, scene logic, scene. **Columns are scenes**, and something shared by several scenes
  gets a row that spans them.
- Views for structure, creation, events, data and progress. Lines show only for the box you point at.
- Warns when something keeps a direct reference to something that may already be gone.
- Saves `architecture.strata.json` and, next to it, `architecture.md`: the same plan as text for people and coding agents.

Download the portable zip from [Releases](https://github.com/alejandrodeveloper7/Strata/releases), unzip and run
`Strata.exe`. Requires WebView2 (preinstalled on Windows 11).

Developer docs live in [`docs/`](docs/): start with [`CLAUDE.md`](CLAUDE.md) and [`docs/progress.md`](docs/progress.md).
