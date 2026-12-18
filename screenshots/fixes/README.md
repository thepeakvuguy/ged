# Fix proof screenshots (fixes branch)

Live shots: pushed page https://geo.wiki.gd/ (`level.js?v=84` for the first shots, `level.js?v=85` for the re-taken shots, `level.js?v=86` and `game-scene.js?v=58`/`v=59` for the new shots; see each file).
Before shots: old code `a7f84b0` (`level.js?v=82`) served from the local server; for items 4 and 5 the before shots are the live page with the old `game-scene.js?v=56` / `level.js?v=85` (commit `25d686d`) in place of the new file.
Real frames: Geometry Dash 2.1 reference videos. The xStep reference is 854x480 and the Blast Processing reference is 1280x576. Neither is 1080p HD.

## 1. xStep: flat white top-edge line on platforms

Commit: `c185fec` (xStep: draw white top-edge lines on black platforms and blocks), refined in `949ec88` (single glow pass at alpha 1, tinted with the base colour channel).

- `01_xstep_top_edge_compare.png` - BEFORE / AFTER (live) / REAL, zoomed on the pad platform
- `01_xstep_top_edge_before.png`, `01_xstep_top_edge_after_live.png`, `01_xstep_top_edge_real.png`
- `01_xstep_full_before_a7f84b0.png`, `01_xstep_full_after_live.png` - full frames

## 2. Blast Processing: white lines on slopes in the wave sections

Commit: `c3ad3bd` (Blast Processing: draw slope outline lines on top of the slope fill).

- `02_bp_wave_slope_compare.png` - BEFORE / AFTER (live) / REAL, zoomed on the wave slope (15.05%)
- `02_bp_wave_slope_before.png`, `02_bp_wave_slope_after_live.png`, `02_bp_wave_slope_real.png`
- `02_bp_wave_full_before_a7f84b0.png`, `02_bp_wave_full_after_live.png` - full frames

## 3. Blast Processing: blocks (colours and variants)

Code change for block colours: none in this pass. No block defect was found at the anchors compared: the live page matches the real video at the 21 anchors in the sheets below (whole-level scan included).

Commit `949ec88` fixed a glow regression in Blast Processing: black gears had a white halo after `c185fec`; they now use the base colour channel again (green at 10.83%, as in the real frame). It also removed the second glow pass: black glows are one sprite at alpha 1, registered to their colour channel, groups and object id.

- `03_bp_blocks_compare_grid_sheet.png` - 0.99% to 15.05%: start arch, grid blocks (block003), pixel face wall, black hill, gears (live page level.js?v=85)
- `03_bp_blocks_compare_mid_sheet.png` - 31.5% to 73.06%: outlined blocks, step blocks, pixel face block, block001 grid block (live page level.js?v=85)
- `03_bp_blocks_compare_late_sheet.png` - 77.1% to 98.5%: grid blocks, outlined blocks, pixel face wall, lattice pillars, cubes (live page level.js?v=85)
- `03_bp_blocks_zoom_grid_5pct_live_vs_real.png` - zoom: grid block at 5.40% live vs 5.34% real (level.js?v=84)
- `03_bp_blocks_zoom_gear_halo_live_vs_real.png` - zoom: gear halo at 10.83%, live level.js?v=85 vs real
- `03_bp_live_whole_level_scan_00.jpg` ... `_10.jpg` - live scan of the whole level (every 500 px, level.js?v=84)

Known differences that are not level defects: player colours (live P1/P2 are lime/cyan, the video player is pink/white) and the colour-flash phase of channels 1 / 1004 (triggers flash about every 0.2 s).

## 4. Blast Processing: view zooms in after dying (low-FPS 480p mode)

Commits: `653c21c` (Keep the full game view in 480p mode and reset render quality on respawn), `1c2e263` (Re-apply the full game projection in 480p mode after dynamic texture draws), `8e7d2c1` (Refactor 480p projection sync and skip 480p mode on the Canvas renderer).

Cause: the low-FPS 480p switch (`_updateAutoRenderQuality`) resized the canvas and renderer to 854x480 but the camera stayed 1138x640, so only the top-left 854x480 of the view was shown and stretched to the window (1.33x zoom). A death hitch made the FPS probe switch to 480p, and the death explosion render texture reset the projection to 854x480 again. Now the projection stays at 1138x640 in 480p mode (the whole view is scaled into the smaller canvas) and the render quality resets to normal on every restart, respawn and checkpoint retry.

- `04_bp_zoom_compare.png` - BEFORE (live page v56, after 1 death, zoomed) / AFTER (live page v58, after 1 death, normal) / AFTER (live page v58, after 5 deaths at 5.41%, normal) / AFTER (live page v58, 480p mode, same view, not zoomed)
- `04_bp_zoom_before_v56_after_death.png`, `04_bp_zoom_after_v58_after_death.png`, `04_bp_zoom_after_v58_after_5_deaths_541.png`, `04_bp_zoom_after_v58_480p_mode.png`
- Live test on v58: 5 deaths in a row in Blast Processing (gear at 5.3%); after every respawn the canvas was 1138x640, projection 1138x640, camera zoom 1, container scale 1. Practice checkpoint retry also reset to 1138x640. Re-checked on v59: 480p mode, death in 480p mode and respawn all keep the full view; Canvas fallback (no `setProjectionMatrix`) stays at 1138x640.

## 5. Blast Processing: pillar plus colours (block003 pillars, 5.34% to 5.84%)

Commit: `c5663cf` (Blast Processing: tint the main _color_ frame of block003 pillars with the detail channel).

Cause: object 645 (block003_color_06) drew its main plus frame with the base channel (1004) on top of the detail-coloured copy (channel 1), so the lower plus cells were green/white while the top cell (object 643: block003_part06 outline + block003_color_04 fill) was yellow. Real GD 2.1 draws every plus in the detail channel (channel 1) and the outline in the base channel (1004). The main sprite now follows the detail channel when the main frame is a _color_ frame with a detail-tinted child copy.

- `05_bp_pillars_541_compare.png` - BEFORE (live v85) / AFTER (live v86) / REAL (62.60 s, 5.45%): all pluses yellow, outline green
- `05_bp_pillars_570_compare.png` - BEFORE (live v85) / AFTER (live v86) / REAL (62.85 s, 5.70%): all pluses yellow, outline yellow
- `05_bp_pillars_559_compare.png` - BEFORE / AFTER / REAL (62.75 s, 5.59%): pluses green, outline green
- `05_bp_pillars_584_compare.png` - BEFORE / AFTER / REAL (63.00 s, 5.84%): pluses yellow-green, outline yellow
- Raw frames: `05_bp_pillars_<pct>_before_v85.png`, `05_bp_pillars_<pct>_after_v86.png`, `05_bp_pillars_<pct>_real.png`
- Colour channels at the anchors (live v86): 3309 (5.34%) ch1=ff22d4 ch1004=ffffff; 3352 (5.41%) ch1=fff900 ch1004=00ff00; 3464 (5.59%) ch1=52fd00 ch1004=91ff91; 3528 ch1=fff900 ch1004=ffffff; 3532 (5.70%) ch1=fff900 ch1004=fffe00; 3619 (5.84%) ch1=bffb00 ch1004=fffe36; 3774 (6.09%) ch1=fff900 ch1004=00ff00.
- Before shots: live page with the old `level.js?v=85` (commit `25d686d`) in place of v86; after shots: live page `level.js?v=86` (commit `c5663cf`).
