# QA: CS1 course sketch tool (PR #166)

- SHA: c30fb51 (dev/CS1-course-sketch-tool). Level: LIGHT. Chromium headless via Playwright, 1440x900 desktop, real mouse/keyboard events, `window.__sketch` for state. About 15 min.
- Game code untouched, so node --test / baseline / menu-check / perf-check were NOT run (per PM).

| # | Item | Result |
|---|------|--------|
| 1 | Loads with no console errors; grid, tee, 50 m rings; wheel zoom and drag pan | PASS (0 errors; zoom 1.81 to 2.84 px/m; pan moves the view; grid and rings looked right in the screenshot, not checked pixel by pixel) |
| 2 | Fairway (6 clicks, closed by clicking the first point: 6 pts, no duplicate), green (4 pts, Enter), cup, tree, cow | PASS. Cup [0,-160], tree {20,-80.5,s1.2,oak}, cow {-25.5,-90.5}; x right, z negative toward the hole |
| 3 | Edit: drag point, insert point, delete point, delete shape, Ctrl+Z / Ctrl+Y | PASS with one Low bug (B1). Drag moved a point to [-18,-60]; Alt+click on an edge inserted (6 to 7 pts); Delete removed a point (7 to 6), undo gave 7, redo 6; Delete on a bunker removed it, undo restored it |
| 4 | Note pin with text, slope arrow with drop | PASS: note "green tilts left"; arrow from [10,-140] to [-10.5,-140], drop 3.5 |
| 5 | Tee to cup readout | PASS: footer "Tee -> cup 160 m" for a cup at z -160 |
| 6 | Open `?hole=mdw-06`, dropdown mdw-01 and mtn-05; edit a point | PASS. mdw-06 (1 fairway, green, cup [12,-188], 2 bunkers), mdw-01 (cup [3,-348]), mtn-05 (2 fairways, 4 bunkers) all open with no errors. Moving a green point drops the exact `blob` and adds `fit`, as the format doc says |
| 7 | Copy / Download JSON match the format; Import into a fresh browser context gives the same sketch; reload restores autosave | PASS. Clipboard text equals the downloaded file (`sketch-new.json`); top-level keys match SKETCH_FORMAT.md; import and autosave compare equal on the full exported JSON |
| 8 | Served under a subfolder (`/golfgame/tools/sketch/?hole=mdw-06`-style, tested with `?hole=mdw-03`) | PASS: hole loads, no errors |

## Bugs
- **B1 (Low): double-click to insert a point only works if the first click lands inside the shape.** Select a green (4 pts), then double-click right on an edge (z -170, or just outside it): nothing is inserted and the shape is deselected, because the first click misses the rounded outline and clears the selection. Double-click about 1 m inside the edge works (point inserted); Alt+click on the edge always works. Expected: double-click on an edge of the selected shape inserts a point, as the help text says. No screenshot (state check only).

Test notes (not bugs): my first scripted run had false alarms from my own script (the tool search "Tree" matched "Open view (no trees)"; a click inside the green hit the cup first). Only the oak tree is offered, no pine; fine for Meadow, may matter for Mountain holes. Clicks snap to 0.5 m, so a click meant for "z -10" can land on -10.5.

## Feel notes for the game designer
- Mostly obvious: coloured pen list on the left, a short "How" box under it, and the footer shows live metres from the tee. A non-programmer should manage after one read of the help text.
- Closing a shape is the one hidden idea: click back on the first point, press Enter, or double-click. A visible "click the first dot to close" hint while drawing would help.
- Select mode: dragging empty space pans, and clicking an area selects the shape but does not move it (points move one by one). Safe, but a first-timer may try to drag a whole bunker and see nothing happen.
- Double-click on an edge to add a point is fiddly (see B1); Alt+click is more reliable, but few people will guess Alt.
- Note pin and slope arrow use the browser's pop-up prompt for text and drop. Works, slightly crude.

## Verdict: READY TO MERGE (B1 is Low, can follow later)

— Agent: qa
