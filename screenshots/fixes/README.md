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

## 6. Custom level import (Coming soon section, imported level pages, delete)

Commits: `53ec4a0` (imported level storage and GMD/TXT decoder), `0e545bf` (import button, imported level pages, delete button, imported audio), `ad3e34d` (count secret coins and extra user coins skipped on import), `8e76688` (return to imported page after play, headerless object-only text parsing, ESC dialog rebuild, scrolling page dots). Live page: `imported-levels.js?v=3`, `ui-scene.js?v=13`, `game-scene.js?v=61`, `audio.js?v=4`, `loading-screen.js?v=11`.

What was added:
- Coming soon page keeps its title and now has an Import Level button made from `assets/ui-graphics/sprites/import.png` inside the green `GJ_button01` frame. No new art was drawn.
- The button opens a `.gmd` / `.txt` file picker. `.gmd` plist files are decoded from `k4` (gzip + base64 or raw level string); plain `.txt` level strings also work, with or without a `kS...` settings header. Both GDShare (`<k>k4</k><s>`) and standard plist (`<key>k4</key><string>`) tags are read.
- Imported levels are saved in IndexedDB `ttgdash_imported_levels` store `levels` (with a localStorage fallback). Each import gets a unique `imp_...` id and the list can grow without a small localStorage limit.
- Objects with ids that `allObjects.js` does not define, triggers this game does not implement, secret coins (142), and user coins after the first 3 (1329) are skipped. The result dialog shows mapped and skipped counts, trigger/unknown/coin counts and skipped ids.
- Each imported level is inserted after Fingerdash and before Coming soon as its own page with the pink import icon, name and author. The existing 2.1 colour parsing (`kS38` and legacy `kS29`..`kS37`), zoom handling and practice mode are used unchanged. With more than 28 pages the dot row shows a 28-dot window that follows the active page.
- The result dialog's OK button and Escape both reopen the level list on the new imported level's page. Exiting an imported level from the pause menu (ESC or menu button) and from the completion menu returns to the level list on that imported level's page.
- The imported page hides the soundtrack link and has a note plus a red `GJ_button06` button: "Delete Imported Copy". The confirm dialog says it deletes only the local imported copy in this browser and leaves the original file unchanged. Confirm removes the IndexedDB record (and local stats keys) and opens the neighbor page.
- Music: a `.gmd` song id (`k8` / `k45`) is not resolved to audio. The import asks for an optional song URL; empty or invalid means silent. A valid URL is used with a looping `HTMLAudioElement` (with pause/resume/stop/volume methods for the game); if playback fails, `_musicPlaying` is set false and the level stays silent. No official or Newgrounds lookup and no fake audio is used.

Live test on https://geo.wiki.gd/ (real files):
- Played the real Stereo Madness `.gmd` from gmdkit (`Stereo Madness.gmd`): 2291 of 2291 objects mapped, 0 skipped, silent (no URL). After reload the record `imp_mxt6fekf_7mp34y` was still in IndexedDB and the list order was Fingerdash (page 21) -> Stereo Madness imported (page 22) -> Coming soon (page 23). Played it: 2291 objects, 22 legacy colour settings (`kS29`..`kS37`), blue colours; after death/respawn the camera stayed 1138x640 zoom 1; practice mode (P) stayed on after death, saved checkpoint (Z) at x=721.8 and respawned at x=750.4 with attempts unchanged at 21; Space started it from its page.
- Imported the real "the tester" `.gmd` by SilentKiller31: 94 objects, 68 mapped, 26 unsupported triggers skipped (ids 2067, 914, 1913, 3032), 44 modern `kS38` settings, song URL `/assets/sound/music/StayInsideMe.mp3`. Played it: 68 objects spawned, music wrapper key `imported_song_imp_mxt6lxg3_upmdfd` with `isPlaying: true`; screenshot shows the modern blue/grey palette.
- Imported plain `.txt` level string (`stereo-plain.txt`): 2291 of 2291 objects mapped; visible after Fingerdash; deleted.
- Imported headerless object-only `.txt` (`1,1,2,15,3,15;1,8,2,30,3,15`) on live v3/v13: Mapped 2 of 2 objects, skipped 0. Pressing Escape on the result dialog closed it and opened the new imported level page. Real Stereo Madness `.gmd` was imported again on v3/v13, started, paused with ESC (`_paused: true`, pause overlay visible), then exited with ESC; the game returned to the level list on the imported Stereo Madness page (`_levelSelectOverlay: true`, current level id still the imported id, not Coming soon).
- Imported extra skip test (`skip-test.txt`, real Stereo Madness string plus 2 secret coins, 4 extra user coins, trigger 1913 and unknown id 99999) on live `v=2`/`v=12`: Mapped 2292 of 2300, skipped 8 (1 trigger, 1 unknown, 2 secret coins, 4 extra user coins); played with 2292 objects and silent.
- Many-levels test on live v3/v13: 12 imported levels (33 pages) showed 28 dots with the active dot still visible on the Coming soon page.
- Delete test on live: pressed "Delete Imported Copy" on "the tester", confirmed the dialog (local copy only), IndexedDB count went 2 -> 1, record gone from the list, opened Stereo Madness page. Deleted Stereo Madness: count 1 -> 0, opened Fingerdash page; after reload cache and IndexedDB count stayed 0 and the order was Fingerdash -> Coming soon. All imported test records were removed at the end.
- Existing level regression: Fingerdash still starts with 27283 objects and its normal music playing.

Screenshots (main flow shots were taken on live `ui-scene.js?v=11`/`imported-levels.js?v=1`–`v=2`; the follow-up fixes changed the return flow, ESC dialog handling, dots and coin-skip counts):
- `06_import_coming_soon_button.png` - Coming soon page with the Import Level button (pink import icon in green GD frame).
- `06_import_result_popup.png` - result dialog for real Stereo Madness `.gmd`: mapped 2291 of 2291, skipped 0, silent.
- `06_import_skip_summary_popup.png` - result dialog for real "the tester" `.gmd`: mapped 68 of 94, skipped 26 unsupported triggers, ids 2067/914/1913/3032, song URL set.
- `06_import_skip_counts_extra.png` - result dialog on live v12 with all skip categories (trigger, unknown id, secret coin, extra user coin).
- `06_import_many_pages_dots.png` - live v13 with 12 imported levels and the 28-dot window on the Coming soon page (active dot visible at the right end).
- `06_import_list_order_sheet.png` - three live pages side by side after reload: Fingerdash (page 21) -> Stereo Madness imported (page 22) -> Coming soon (page 23).
- `06_import_after_reload.png` - imported Stereo Madness page after reload with its delete button.
- `06_import_level_page_delete.png` - imported level page with note "This deletes only the local imported copy in this browser" and the red "Delete Imported Copy" button.
- `06_import_level_play.png` - real Stereo Madness `.gmd` playing on live (1% NEW BEST, blue 2.1 palette).
- `06_import_level_play_songurl.png` - "the tester" `.gmd` playing with modern `kS38` colours and the user song URL.
- `06_import_practice_mode.png` - imported Stereo Madness in practice mode with the practice controls and colours.
- `06_import_delete_confirm.png` - delete confirm dialog for "the tester" with Cancel / Delete.
- `06_import_deleted.png` - after deleting "the tester": landed on the remaining imported Stereo Madness page; its removed card is gone.
- `06_import_all_deleted.png` - after deleting both imports and reloading: Coming soon page is back after Fingerdash, with no imported levels.

Not supported / limits:
- Triggers not implemented by the game are skipped and counted (the importer allows only ids 22-31, 34, 55-59, 104, 105, 221, 717, 718, 743, 744, 899, 900, 901, 915, 1006, 1007, 1049, 1268, 1346, 1347, 1520, 1585, 1595, 1611, 1612, 1613, 1616, 1811, 1812, 1814, 1815, 1816, 1817, 1935). Real "the tester" lost 26 trigger objects.
- Object ids not defined in `allObjects.js` are skipped and counted.
- Secret coins and user coins after the first 3 are skipped and counted because local imported levels cannot use them in this game.
- `.gmd` song ids are not turned into audio; levels are silent unless the user gives a valid http(s) or relative song URL. Invalid URLs become silent with a note.
- Level descriptions, creator metadata beyond name/author, and official song lookup are not shown or fetched. Level files with malformed plist or non-gzip/non-plain level data show an Import Failed dialog.
