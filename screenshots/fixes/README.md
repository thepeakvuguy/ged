# Fix proof screenshots (fixes branch)

Live shots: pushed page https://geo.wiki.gd/ (`level.js?v=84` for the first shots, `level.js?v=85` for the re-taken shots; see each file).
Before shots: old code `a7f84b0` (`level.js?v=82`) served from the local server.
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
