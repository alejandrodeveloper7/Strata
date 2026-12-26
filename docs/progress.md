# Progress

_Last updated: 2026-12-26 · Version: 0.1.0_

## State
First desktop version, released. Tested in Node and in headless Chromium with a fake Tauri; CI builds it on Windows. Still to
check by hand on a Windows desktop: saving a plan and getting both files.

## Done (v0.1.0)
- Three layers, scene columns, blocks that span several scenes (with gaps), rows with a name, additive UI area.
- Boxes: Mono, plain C#, gameplay object with components; interface, data assets, owned values, marks, status.
- Automatic order inside a row; five views; lines only on hover or selection; warnings about lifetimes.
- Add, drag, connect, rename, delete, undo / redo, find, zoom, move around.
- `.strata.json` with autosave and recovery copy; `.md` for agents on every save; changes made on disk are picked up.
- A plan can be pasted as JSON with Ctrl+V.

## Done after v0.1.0
- README opens with an animation: layers, the five views and the text for agents.

## Next steps
- Planned for 0.2.0, not started:
  - **Show one scene only**: just the column of a scene. To decide: how boxes shared with other scenes look (they should
    stay, marked with the other scenes) and whether the whole app layer stays visible.
  - **Columns easier to tell apart**: a different background color per scene. The colors must not be confused with those
    of the boxes, and rows that span several scenes must still read as shared.
- Fold boxes by system when plans grow.
- Export the board as an image for the GDD.
- Compare the plan with the C# code of the project (classes and interfaces first; lifetime is harder to know).

## Known limits
- A creator goes above what it creates only inside the same row. What spans more scenes is always drawn higher.
- The text version changes on disk only when Strata saves or opens the plan, not when an agent edits the JSON.
