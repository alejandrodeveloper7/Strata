Strata {{VERSION}} - portable
=============================

Run Strata.exe. No install needed, nothing else to copy.
App data is stored in "Strata_data" next to the exe (when the folder is writable).

First launch: Windows SmartScreen may say "Windows protected your PC" because the
exe isn't digitally signed. Click "More info" > "Run anyway".

Requires Microsoft Edge WebView2 Runtime (already included in Windows 11). If the app doesn't open, install it from:
https://developer.microsoft.com/microsoft-edge/webview2/

How to use
- "+" adds a box. Only the name is needed; everything else in the panel on the right is optional.
- Point at a box to see its connections. Click to keep them. Drag the dot under a box, or a component, to connect it.
- Drag boxes between layers, scenes and rows. Select a box and add scenes to it to make its row wider.
- Keys 1 to 5 change the view. Ctrl + wheel zooms. Drag the background to move around. Ctrl+Z / Ctrl+Y undo and redo.
- Ctrl+S saves a .strata.json and then it saves by itself. Next to it, Strata keeps a .md with the same plan as text.

With a coding agent
1. Save the plan in the docs folder of your game's repository.
2. Press "Agents" and paste the instructions in the game's CLAUDE.md.
3. The agent marks boxes as in progress or done in the .strata.json, and Strata picks it up when you come back to it.
