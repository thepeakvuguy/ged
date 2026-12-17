# Fix proof screenshots (fixes branch)

Live shots: pushed page https://geo.wiki.gd/ (`level.js?v=84`).
Before shots: old code `a7f84b0` (`level.js?v=82`) served from the preview.
Real frames: Geometry Dash 2.1 video of Blast Processing and xStep (source quality 1280x576 / 1280x720, not 1080p HD).

## 1. xStep: flat white top-edge line on platforms

Commit: `c185fec` (xStep: draw white top-edge lines on black platforms and blocks)

- `01_xstep_top_edge_compare.png` - BEFORE / AFTER (live) / REAL, zoomed on the pad platform
- `01_xstep_top_edge_before.png`, `01_xstep_top_edge_after_live.png`, `01_xstep_top_edge_real.png`
- `01_xstep_full_before_a7f84b0.png`, `01_xstep_full_after_live.png` - full frames

## 2. Blast Processing: white lines on slopes in the wave sections

Commit: `c3ad3bd` (Blast Processing: draw slope outline lines on top of the slope fill)

- `02_bp_wave_slope_compare.png` - BEFORE / AFTER (live) / REAL, zoomed on the wave slope (15.05%)
- `02_bp_wave_slope_before.png`, `02_bp_wave_slope_after_live.png`, `02_bp_wave_slope_real.png`
- `02_bp_wave_full_before_a7f84b0.png`, `02_bp_wave_full_after_live.png` - full frames

## 3. Blast Processing: blocks (colours and variants)

Code change: none needed in this pass. Whole-level comparison of the live page with the real video shows every block matches.

- `03_bp_blocks_compare_grid_sheet.png` - 0.99% to 15.05%: start arch, grid blocks (block003), pixel face wall, black hill
- `03_bp_blocks_compare_mid_sheet.png` - 31.5% to 73.06%: outlined blocks, step blocks, pixel face block, block001 grid block
- `03_bp_blocks_compare_late_sheet.png` - 77.1% to 98.5%: grid blocks, outlined blocks, pixel face wall, lattice pillars, cubes
- `03_bp_blocks_zoom_grid_5pct_live_vs_real.png` - zoom: grid block at 5.40% live vs 5.34% real
- `03_bp_live_whole_level_scan_00.jpg` ... `_10.jpg` - live scan of the whole level (every 500 px)

Known differences that are not level defects: player colours (live P1/P2 are lime/cyan, the video player is pink/white) and the colour-flash phase of channels 1 / 1004 (triggers flash every 0.2 s).
