# Progress

_Last updated: 2026-12-31 · Version: 0.3.0_

## State
Version 0.3.0. Tested in Node and in headless Chromium with a fake Tauri; CI builds it on Windows. Still to
check by hand on a Windows desktop: saving a plan and getting both files, copying and saving the image, opening the download page.

## Done (v0.1.0)
- Three layers, scene columns, blocks that span several scenes (with gaps), rows with a name, additive UI area.
- Boxes: Mono, plain C#, gameplay object with components; interface, data assets, owned values, marks, status.
- Automatic order inside a row; five views; lines only on hover or selection; warnings about lifetimes.
- Add, drag, connect, rename, delete, undo / redo, find, zoom, move around.
- `.strata.json` with autosave and recovery copy; `.md` for agents on every save; changes made on disk are picked up.
- A plan can be pasted as JSON with Ctrl+V.

## Done (v0.2.0)
- One scene alone, a color for each scene, folding of layers and rows (and "Compact" for everything).
- Lines go around the boxes. The board can be copied or saved as an image.
- Common base: settings, English and Spanish, app color, notice of new versions, link for bugs and ideas.
- MIT with the Commons Clause, licenses of the libraries in the zip, forms for issues.
- README opens with an animation: layers, the five views and the text for agents.

## Done (v0.3.0)
- Background color, besides the accent: six dark backgrounds from the common base (D-018).

## Next steps
- Compare the plan with the C# code of the project (classes and interfaces first; lifetime is harder to know).

## Known limits
- A creator goes above what it creates only inside the same row. What spans more scenes is always drawn higher.
- The text version changes on disk only when Strata saves or opens the plan, not when an agent edits the JSON.
