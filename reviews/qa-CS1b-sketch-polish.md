# QA: CS1b sketch tool polish (PR #168)

- SHA 093b305 (`dev/CS1b-sketch-polish`). Level: LIGHT (about 15 min). Chrome headless 1440x900, Playwright with real mouse and keyboard, `python3 -m http.server`. Stand-alone page, so no baseline / menu-check / perf-check / node --test (as agreed with the PM).

| # | Item | Result |
|---|------|--------|
| 1 | No console errors (the only one is a 404 for `/favicon.ico`, harmless). Biome switch changes the canvas colour (meadow 82,117,72 / alpine 78,118,73 / island 66,131,69). Lock list: Meadow = windmill (Landmark), cow (Animals); Alpine = chalet, chaletTall (Building); Island = beachHut (Building). Roles with no piece show only "Designer picks" | PASS |
| 2 | All five markers place, default "Designer picks"; lock to windmill works. Radii: windmill 17.3 m, building default 4 m (Meadow has none, says so), tree 3.4 m, clump 8 m. `?hole=mdw-04`: 4 cows locked to `cow` (Animals, count 1) + windmill locked. mdw-04 has no trees, so the tree conversion was checked with a v1 file (see 5) | PASS |
| 3 | Reach: tee click gives Driver 215 on the tee/fairway; inside the bunker the panel says "Bunker, power cap 50%" and the rings are driver 108 ... sw 56 (checked with `reachFor('sand')`). Chain 1 -> 2 -> 3 works (tee, fairway, fairway). Club picker shows a single ring. Esc clears the chain, "Clear shots" clears. Eye toggles for Reach rings and Opened hole each change the canvas | PASS |
| 4 | B1: double-click on the exact edge of a selected shape inserts a point (4 -> 5). Hint line differs for closed pen, open pen, select, reach. Drag inside the selected shape moves all of it; Shift+drag moves it too. Note and arrow-drop use the inline box (`#ask`); 0 browser dialogs; note text and `drop: 3` saved | PASS |
| 5 | Export -> New -> import is byte-identical; reload restores the autosave (identical). A hand-made v1 file imports: oak/pine become Tree markers (s 1.2 and 0.76), windmill locked + scale kept, cow locked with pose, count 1; re-exports as version 2 | PASS |
| 6 | `/golfgame/tools/sketch/?hole=mdw-03` (served through a /golfgame symlink root) loads mdw-03 with 5 shapes, no errors | PASS |

Phone portrait: NOT TESTED (desktop-only page, not asked).

## Bugs
None blocking. Low L1: at 1440x900 the left panel's Legend list sits below the fold (the legend header is cut off at the bottom; you scroll the panel to reach the eyes). Not a regression.

Screenshot (one per viewport): `reviews/qa-screenshots/CS1b-sketch-reach-1440x900.png` (mdw-04, driver rings, 3-shot chain).

## Feel notes for the game designer
- The reach rings are clear: one big white driver circle with a label, fainter inner rings and a soft band for the roll. Beside a 480 m hole it instantly shows a par 5 is about 2.3 drivers.
- Chaining shots (numbered dots 1, 2, 3 on the red play line) is intuitive; the club dropdown to isolate one ring is handy.
- Markers read well: the windmill is a big red disc with a label, the cows a dashed herd area. The windmill's size (35 m across) is surprising at first but tells the truth about the space it needs.
- The faint rings of the shorter clubs are hard to read at the default zoom; zooming in helps.

## Verdict: READY TO MERGE

— Agent: qa
