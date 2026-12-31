Strata {{VERSION}} - portable
=============================

Run Strata.exe. No install needed, nothing else to copy.
App data is stored in "Strata_data" next to the exe (when the folder is writable).

First launch: Windows SmartScreen may say "Windows protected your PC" because the
exe isn't digitally signed. Click "More info" > "Run anyway".

Requires Microsoft Edge WebView2 Runtime (already included in Windows 11). If the app doesn't open, install it from:
https://developer.microsoft.com/microsoft-edge/webview2/

To update without losing your data
1. Close Strata.
2. Put the new Strata.exe in the place of the old one.
Your settings are in "Strata_data", next to the exe: leave that folder where it is. Your plans are wherever you saved them.

Connections: once a day at most, Strata asks GitHub whether there is a new version. It sends nothing about you or
your files, and you can turn it off in Settings. There are no other connections.

License: free to use, also at work. Selling Strata is not allowed. See LICENSE.txt and THIRD-PARTY-NOTICES.txt.

How to use
- "+" adds a box. Only the name is needed; everything else in the panel on the right is optional.
- Point at a box to see its connections. Click to keep them. Drag the dot under a box, or a component, to connect it.
- Drag boxes between layers, scenes and rows. Select a box and add scenes to it to make its row wider.
- Keys 1 to 5 change the view, and C shows only the names. Ctrl + wheel zooms. Drag the background to move around. Ctrl+Z / Ctrl+Y undo and redo.
- The button at the right of a scene name shows only that scene. The arrows next to layers and rows fold them.
- "Image" copies or saves the board as a PNG.
- Ctrl+S saves a .strata.json and then it saves by itself. Next to it, Strata keeps a .md with the same plan as text.

With a coding agent
1. Save the plan in the docs folder of your game's repository.
2. Press "Agents" and paste the instructions in the game's CLAUDE.md.
3. The agent marks boxes as in progress or done in the .strata.json, and Strata picks it up when you come back to it.
