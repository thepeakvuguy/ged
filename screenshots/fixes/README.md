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
- Music: a `.gmd` song id (`k8` / `k45`) is not resolved to audio. The import asks for an optional song URL; empty or invalid means silent. A valid URL is used with a looping `HTMLAudioElement` (with pause/resume/stop/volume methods for the game); if playback fails, `_musicPlaying` is set false and the level stays silent. No official or Newgrounds lookup and no fake audio is used. (Superseded by section 7: imported song IDs now resolve to real audio and the manual URL box is only the fallback when an ID cannot be resolved.)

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
- (Superseded by section 7) `.gmd` song ids now resolve to audio; only unresolved song IDs or `.txt` files without a URL use the manual URL prompt and can be silent. Invalid URLs become silent with a note.
- Level descriptions and creator metadata beyond name/author are not shown. Song lookup was added in section 7. Level files with malformed plist or non-gzip/non-plain level data show an Import Failed dialog.

## 7. Follow-up: Import button expand anchor + song ID resolution

Commits: `74ce30c` (Anchor Import Level button expand to its center), `8c536a2` (Resolve imported song IDs to real audio and show song names), `1e26649` (Resolve old Newgrounds song IDs and upgrade legacy imports). Live page checked after the last push: `imported-levels.js?v=5`, `audio.js?v=5`, `ui-scene.js?v=15` (`loading-screen.js?v=11`, `game-scene.js?v=61` unchanged). Proof screenshots were first added in `62899ce` and this pass updates them.

What changed:
- Import button: the nine-slice `GJ_button01` background, the `GD_import_icon` image from `assets/ui-graphics/sprites/import.png` and the `goldFont` "Import Level" label now sit in one Phaser container whose origin is the button centre `(cx, importY)`. A transparent interactive hit rectangle keeps the old button rectangle; hover scales the whole container to 1.12 and press scales it to 1.26 with `Bounce.Out` (300 ms), then it returns to 1. Every part moves out from the button centre together; the help text below stays outside the container. No new art.
- Song IDs: `.gmd` files keep `isGmd`, `officialSongId` (`k8`, default 0 when the key is missing) and `customSongId` (`k45`, takes priority when > 0). `ImportedLevels.resolveSongForImport()` returns a real `songUrl`, `songName`, `songArtist` and `songSource`:
  - Custom `k45`: first tries the GD song info lookup (`/getGJSongInfo.php`, fields 2 = name, 4 = artist, 10 = `audio.ngfiles.com` URL) through `window.fetchGdApi` with a 5 s timeout. If that fails and the id is < 10000000, it fetches the Newgrounds audio page through the reader proxy `https://r.jina.ai/https://www-newgrounds-com.translate.goog/audio/listen/<id>?_x_tr_sl=auto&_x_tr_tl=en&_x_tr_hl=en` with `X-Respond-With: html` (CORS preflight allows this header for `https://geo.wiki.gd`) and parses the exact `og:audio` / `audio.ngfiles.com` URL, `og:title` / `<title>`, and embedded `author`. For ids >= 10000000 it looks up the id in the GD Music Library JSON (`https://gd-libraries-api.m336.workers.dev/api/music`, cached in memory) and probes the direct CDN URL `https://geometrydashfiles.b-cdn.net/music/<id>.ogg` with an `Audio` metadata probe.
  - Official `k8`: maps the index into `window.allLevels` (same table the built-in levels use) and uses `assets/sound/music/<file>.mp3` (for example `StereoMadness.mp3` for k8=0, `GeometricalDominator.mp3` for k8=18).
  - Unresolved id: the existing `window.prompt` manual URL box stays and starts with "Custom song ID <id> could not be resolved." or "Official song index <id> could not be resolved."; the result dialog repeats the unresolved message and says whether the URL you gave or silence is used. `.txt` files with no id keep the optional URL prompt.
  - A `Resolving song...` label is shown in the centre of the level list while the async resolution runs.
  - Legacy records (old schema with no `songUrl`) are resolved when they start if they carry a song ID or a `.gmd` source filename; the upgraded record is saved to IndexedDB. `formatSongCredit()` avoids repeating the artist when the song name already starts with it (for example `Xtrullor - Arcana` by `Xtrullor`).
- Playback: `AudioManager` still loops an `HTMLAudioElement` for imported levels and adds the level song offset (`kA13`) to the start offset. Resolved records work after reload.
- Song name display: the imported level card shows a gold `Song: <name> - <artist>` line under the author when a name is known; the pause overlay shows the same line under the level title. Built-in levels keep the old pause layout with no song line.

Live test on https://geo.wiki.gd/:
- Import button: live v14 measurements: hover 1.12, press frozen mid-tween at 1.156 (progress 0.265), fully expanded 1.26, then back to 1 after pointerout; pointerup opened the file input. v15 keeps the same button code. The broken before shots were re-taken from the live page with the old `ui-scene.js?v=13` (commit `7ae9ca5`) served in place of v14 through a Playwright route: mid shot freezes the real tween at progress 0.249 with bg/label scale 1.122 and icon scale 0.337; full shot has bg/label 1.26 and icon 0.379 (the icon overlaps IMPORT). Both raw and 2x crops are different files.
- Real custom library `.gmd` (`/tmp/gmdtests/crasher.gmd`, "Game Crasher 2p2074", k8=2, k45=10010667): no prompt; result dialog `Music: Crash Test Dummy - Dark Heart (GD Music Library).`; record `songUrl=https://geometrydashfiles.b-cdn.net/music/10010667.ogg`, `songSource=GD Music Library`. In level: `_audio._music.isPlaying=true`; audio element `currentTime` advanced 4.556 s -> 6.139 s, duration 161.622 s, `paused=false`, `readyState=4`, no error. Pause overlay shows `Song: Crash Test Dummy - Dark Heart` and audio is paused at 2.388 s.
- Old Newgrounds custom `.gmd` (the real "the tester" `.gmd` with `<k>k45</k><i>467339</i>` added and name "At the Speed of Light Test"): no prompt; `resolveCustomSong(467339)` returned `At the Speed of Light` by `Dimrain47`, URL `https://audio.ngfiles.com/467000/467339_At_the_Speed_of_Light_FINA.mp3?f1634992469`; `resolveCustomSong(803223)` returned `Xtrullor - Arcana` by `Xtrullor`, URL `https://audio.ngfiles.com/803000/803223_Xtrullor---Arcana.mp3?f1692052339`. Import dialog: `Music: At the Speed of Light - Dimrain47 (Newgrounds).`; record `songSource=Newgrounds`, `songUrl` on `audio.ngfiles.com`. In level: `isPlaying=true`; audio element `currentTime` advanced 3.117 s -> 4.667 s -> 6.044 s, `readyState=4`, `paused=false`, no error. Pause overlay shows `Song: At the Speed of Light - Dimrain47` and pauses audio. Screenshots `20`-`23`.
- Real official-song `.gmd` (`/tmp/gmdtests/stereo.gmd`, "Stereo Madness", no k45, no k8 -> official 0): result dialog `Music: Stereo Madness (official song).`; record `songUrl=assets/sound/music/StereoMadness.mp3`, `songSource=official`. In level: audio element `https://geo.wiki.gd/assets/sound/music/StereoMadness.mp3`, `currentTime` advanced 3.099 s -> 4.558 s, duration 86.755 s, `paused=false`, `readyState=4`. Pause overlay shows `Song: Stereo Madness` and pauses audio. Toggling Practice Mode on the pause overlay switched music to `StayInsideMe` (`isPlaying=true`, `_practicedMode.practiceMode=true`) and returned correctly to the imported page.
- Legacy record: stored an old-schema record with no `songUrl` and no `isGmd`, `officialSongId=0`, `customSongId=0`, `sourceFileName="Legacy Stereo.gmd"`. Starting it upgraded the record in place to `songUrl=assets/sound/music/StereoMadness.mp3`, `songName=Stereo Madness`, `songSource=official`, `isGmd=true`, `officialSongId=0`; audio element `currentTime` advanced 2.387 s -> 3.657 s, duration 86.755 s, `paused=false`; pause overlay shows `Song: Stereo Madness`; the upgraded record persisted on the returned page. Screenshot `24`.
- Unresolved id: copy of the real crasher GMD with k45 changed to 999999. Prompt captured: "Custom song ID 999999 could not be resolved.\nEnter a song URL, or leave empty to play silent." Accepted a manual URL; dialog showed `Custom song ID 999999 could not be resolved.` and `Music: uses the song URL you gave.`; record kept `songSource=manual` and `unresolvedSongId=999999`.
- Delete / order / storage / existing levels: with imports present, page order was 21 normal levels -> imported pages in import order -> Coming soon. Delete confirm opened on the unresolved test level; Delete removed it (`count` 3 -> 2) and opened the imported Stereo Madness page. After reload the remaining imports were still present in IndexedDB. Built-in Stereo Madness (page 0) still started with `musicKey=stereo_madness`, `isPlaying=true`, local audio cached; its pause overlay had no `Song:` line and no errors. All imported test records were removed at the end (`count=0` after reload). No page errors were logged on live v14/v15.

Screenshots:
- `07_import_button_broken_mid_raw.png`, `07_import_button_broken_full_raw.png` - live page with old v13 button code (each item scales in its own place); genuine mid vs full.
- `07_import_button_broken_mid.png`, `07_import_button_broken_full.png` - 2x zoom crops of the broken button.
- `07_import_button_fixed_mid_raw.png`, `07_import_button_fixed_full_raw.png`, `07_import_button_fixed_hover_raw.png` - live v14 fixed button raw frames.
- `07_import_button_fixed_mid.png`, `07_import_button_fixed_full.png`, `07_import_button_fixed_hover.png` - 2x zoom crops of the fixed button (whole button scales from centre; mid crop is the frozen 1.156 tween).
- `07_import_button_expand_compare.png` - 2x2 sheet: broken mid/full vs fixed mid/full.
- `08_custom_song_import_dialog.png` - crasher.gmd imported: song resolved to `Crash Test Dummy - Dark Heart (GD Music Library)`.
- `09_custom_song_imported_page.png` - imported Game Crasher page with `Song: Crash Test Dummy - Dark Heart`.
- `10_custom_song_playing.png` - Game Crasher gameplay with custom song playing (test browser had NOCLIP enabled).
- `11_custom_song_pause.png` - pause overlay showing the custom song name.
- `12_official_song_import_dialog.png` - stereo.gmd imported: `Music: Stereo Madness (official song).`
- `13_official_song_imported_page.png` - imported Stereo Madness page with `Song: Stereo Madness`.
- `14_official_song_playing.png` - imported Stereo Madness gameplay with official song playing.
- `15_official_song_pause.png` - pause overlay showing `Song: Stereo Madness`.
- `16_official_practice_mode.png` - practice mode after toggling from the pause overlay (StayInsideMe music).
- `17_unresolved_id_manual_url_dialog.png` - unresolved song ID result dialog with manual URL used and unresolved message.
- `18_delete_confirm_dialog.png` - delete confirm dialog from the unresolved test level page.
- `19_existing_level_unchanged.png` - built-in Stereo Madness still playing with its normal music.
- `20_newgrounds_song_import_dialog.png` - old Newgrounds k45=467339 import dialog: `Music: At the Speed of Light - Dimrain47 (Newgrounds).`
- `21_newgrounds_song_imported_page.png` - imported level page with `Song: At the Speed of Light - Dimrain47`.
- `22_newgrounds_song_playing.png` - imported level gameplay while the audio.ngfiles.com song plays.
- `23_newgrounds_song_pause.png` - pause overlay showing `Song: At the Speed of Light - Dimrain47`.
- `24_legacy_record_upgraded_pause.png` - old-schema record auto-upgraded on start; pause overlay shows `Song: Stereo Madness`.

Still unresolved / limits:
- `/getGJSongInfo.php` is still not reachable from the browser in this test environment (boomlings blocks CORS and the configured Netlify relay answers `usage_exceeded`). Old Newgrounds IDs now resolve live through the secondary reader fallback (`r.jina.ai` fetching the `translate.goog` Newgrounds page, `X-Respond-With: html`). That fallback depends on third-party services (`r.jina.ai` and Google Translate proxy); the anonymous reader has a small rate limit (about 20 requests per minute in its headers). If both the GD lookup and reader fallback fail (removed song, rate limit, network), the manual URL prompt still appears and the result dialog says the ID could not be resolved.
- For ids >= 10000000 the CDN fallback resolves through `geometrydashfiles.b-cdn.net`; the GD Music Library worker is a community API used for name/artist metadata and is not owned by this project. If it is down, a CDN song still resolves as `Song #<id>` when the direct audio probe succeeds.
- Manual-URL imports without a known name do not show a `Song:` line (there is no name to show). Old plain `.txt` legacy records with no song ID stay silent; legacy `.gmd` records with `officialSongId=0` are recognised by the `.gmd` source filename.
- Official song mapping assumes `k8` uses the same 0-based index as `window.allLevels`; out-of-range indices fall back to the unresolved prompt. Only Stereo Madness (index 0) and stereo.gmd were played live for the official path; the parser also maps example.gmd k8=18 to Geometrical Dominator in a Node check.
- The test browser had the NOCLIP cheat enabled from earlier testing, so `NOCLIP` is visible in the gameplay screenshots; it is a local setting, not a code change.

## 8. Geometry Dash 2.2 triggers and portals from the forks

Ports from the real extra trigger code found in the forks: DimGDPS-Web camera family (`1913`, `1914`, `1916`, `2015`, `2016`; `2925` stays skipped), wwqwlas gravity trigger (`2066`) and BG effect trigger (`1819`), and abinavs-gd teleport portal entry (`2902`) with destination (`2064`). No other 2.2 trigger was invented.

Commits on `fixes`:
- `12ea644` Accept 2.2 trigger ids and define portal 2902
- `9e1f849` Port camera, gravity, teleport and BG effect triggers
- `4d4088e` Keep camera trigger offsets out of the base camera state
- `1f27bbc` Cover the screen with the background when the camera rotates
- `3ab1924` Stop background glitter when BG effect trigger 1819 disables effects
- `b6a3196` Add live proof for 2.2 triggers and portal 2064
- `5df7df6` Fix trigger edge cases found in audit (glitter restore after checkpoint respawn, spawn + touch gravity target, toggle checks, camera guide reload clear)
- README version/regression update is in the following docs commit on `fixes`.

Live versions checked on https://geo.wiki.gd/:
- Before: `allObjects.js?v=16`, `imported-levels.js?v=5`, `level.js?v=86`, `player.js?v=51`, `game-scene.js?v=61`.
- After the pushes: `allObjects.js?v=17`, `imported-levels.js?v=6`, `level.js?v=89`, `player.js?v=52`, `game-scene.js?v=66`. (Proof shots `25`-`59` were taken on `level v87/v88` and `game-scene v64/v65`; the only later code change is the audit edge-case fix `5df7df6`.)
- NOCLIP was off for these runs: `localStorage.gd_settings` had `noclip: false` and `window.noClip` was false; no `NOCLIP` label appears in shots `25`-`59`.

What changed:
- Camera family (DimGDPS-Web): `1913` Zoom, `1914` Static, `1916` Camera Offset, `2015` Camera Rotate and `2016` Camera Guide parsed and collected in `level.js`; spawn/touch activation, duration/easing tweens, static target groups from `2016` guides, and checkpoint/restart reset. The guide Y uses our sprite/container local `b(y * 2)` coordinate, not the raw fork value. `game-scene.js` renders the camera with zoom, rotation, offset and static locks, restores the rendered camera delta each frame so offsets do not drift, covers the background when rotated, and resets transforms when zoom/rotation return to identity. The old mirror path is untouched when `zoom === 1` and `rotation === 0`, so existing levels keep the same follow camera and mirror behaviour. `2925` Camera Mode is left skipped.
- Gravity trigger `2066` (wwqwlas): reads force key `148`, touch-triggered key `11`, target flags P1 `138`, P2 `200` and Touch `201`, clamps force to 0..2, applies in gameplay and spawn triggers, stores in checkpoints, and wraps cube/fly/ball/UFO/spider/swing/speed gravity calculations.
- Teleport portal `2902` + destination `2064` (abinavs-gd): `2902` is a `portal` with `sub: "teleport_group"`; linked objects share a target group id (key `51` on entry, key `57` on `2064`), and the entry teleports the player to the destination portal's world X and collision Y. Existing `747`/`749` teleport portals keep their old behaviour.
- BG effect trigger `1819` (wwqwlas): turns off player ground/fly/wave particle emitters and the scene glitter emitter while active, and resets on restart/checkpoint. When re-enabled, normal player start restores the effects.
- Importer allowlist: `1819, 1913, 1914, 1916, 2015, 2016, 2066` added to `SUPPORTED_TRIGGER_IDS`; `2902`/`2064` were already mapped objects but now act as linked portals.
- Script cache versions in `index.html`: `allObjects.js?v=17`, `imported-levels.js?v=6`, `level.js?v=89`, `player.js?v=52`, `game-scene.js?v=66` (`ui-scene.js?v=15` unchanged). No changes to level storage, page order, delete button, import button or song ID music.
- Audit edge-case fixes (`5df7df6`): `_syncGlitterForBackgroundEffects()` restores glitter after practice checkpoint respawn for ship/UFO/swing when no `1819` trigger is before the checkpoint; spawn-triggered gravity with only Target Touch now applies; camera/gravity/BG triggers honor toggle-trigger off state; `_spawnLevelObjects` clears camera triggers, camera guides, gravity triggers and BG effect triggers on reload.

Test method:
- Seven small test `.txt` levels were imported through the real Import Level button on live https://geo.wiki.gd/ (header `kA6,1,kA7,1;` so auto-start works): `zoom_1913`, `offset_1916`, `rotate_2015`, `static_1914`, `gravity_2066`, `teleport_2064`, `bgeffect_1819`. They are temporary test inputs and are not committed.
- BEFORE shots were taken on the old live page (`level v86`, `game-scene v61`, etc.) after importing the same files: dialogs `25`-`31` show the skipped ids / old teleport result, and gameplay shots `32`-`38` show no trigger effect (or no teleport for `2902`/`2064`).
- AFTER shots were taken on the pushed live page after re-importing the same files through the Import Level button: dialogs `39`-`45` show zero skipped objects, and gameplay shots `46`-`52` show each effect.
- Real 2.2 reference frames are extracted from the official Geometry Dash Wiki 2.2 preview GIFs (`ZoomTriggerPreview.gif`, `StaticTriggerPreview.gif`, `OffsetTriggerPreview.gif`, `RotateCameraTriggerPreview.gif`, `GravityTriggerPreview.gif`, `TeleportTriggerPreview.gif`, `BackgroundEffectOffTriggerPreview.gif`); the teleport sheet also includes the official orange portal sprite (`TeleportationPortalB.png`, object 2064). Each comparison sheet has Real 2.2 reference / BEFORE old live / AFTER pushed live side by side.

Proof sheet results:
- `53_compare_zoom_1913.png` - `1913` Zoom: before import skipped `1913` (`25_before_zoom_import_skipped.png`) and gameplay stayed normal (`32_before_zoom_1913.png`); after import mapped 60/60, skipped 0 (`39_after_zoom_import_ok.png`) and gameplay zooms out to `zoom=0.5` (`46_after_zoom_1913.png`), showing a wider view and smaller blocks.
- `54_compare_offset_1916.png` - `1916` Offset: before skipped `1916` (`26_before_offset_import_skipped.png`, `33_before_offset_1916.png`); after mapped 49/49 (`40_after_offset_import_ok.png`) and gameplay offsets camera by `offX=240`, `offY=60` (`47_after_offset_1916.png`, verified `camY=60`), moving the player left and the ground down.
- `55_compare_rotate_2015.png` - `2015` Rotate: before skipped `2015` (`27_before_rotate_import_skipped.png`, `34_before_rotate_2015.png`); after mapped 49/49 (`41_after_rotate_import_ok.png`) and gameplay rotates the view by 15 degrees / 0.2618 rad (`49_after_rotate_2015.png`) with the background covered.
- `56_compare_static_1914.png` - `1914` Static + `2016` guide: before skipped `2016, 1914` (`28_before_static_import_skipped.png`, `35_before_static_1914.png`); after mapped 51/51 (`42_after_static_import_ok.png`) and gameplay locks the camera to the guide group (`camX=331`, `camY=100`, guide block centred, player left of centre in `48_after_static_1914.png`).
- `57_compare_gravity_2066.png` - `2066` Gravity: before skipped `2066` (`29_before_gravity_import_skipped.png`, `36_before_gravity_2066.png`, normal pad jump falls back to ground by 900 ms); after mapped 93/93 (`44_after_gravity_import_ok.png`) and gameplay has `gravity=0.25`; at ~800 ms the cube is at `y=798` still rising with `yVelocity=16.88` above the cloud marker rows (`50_after_gravity_2066.png`).
- `58_compare_teleport_2064.png` - `2902` to `2064` Teleport: before mapped 20/20 with skipped 0 (`30_before_teleport_import.png`, because 2064 existed as a decoration) but the cube runs on the ground under the destination (`37_before_teleport_2064.png`, `y=30`); after mapped 20/20 skipped 0 (`45_after_teleport_import_ok.png`) and the cube teleports to the orange destination portal on the platform (`51_after_teleport_2064.png`, 36%, paused frame at `y=261`, earlier sample at 250 ms `x=1016, y=261`, not dead).
- `59_compare_bgeffect_1819.png` - `1819` BG effect off: before skipped `1819` (`31_before_bgeffect_import_skipped.png`, green trail behind the cube at 69% in `38_before_bgeffect_1819.png`); after mapped 21/21 (`43_after_bgeffect_import_ok.png`) and at 65% the trail is gone with `_backgroundEffectsDisabled=true`, player emitter alive 0 and glitter emitter `emitting=false`, `alive=0` (`52_after_bgeffect_1819.png`). The green squares near the right edge in both gameplay shots are the finish wall's end-portal visuals, not the player trail.
- Import-skip and import-ok dialogs for all seven triggers: before `25`-`31`, after `39`-`45`.
- Raw gameplay shots: before `32`-`38`, after `46`-`52`.

Live regression check on the final pushed page (`level v89`, `game-scene v66`, no page errors):
- Built-in Stereo Madness opened from the normal level select (`Stereo Madness` page 0), ran alive to `x=368.7` with `_audio._music.isPlaying=true`; NOCLIP off (`gd_settings.noclip=false`, `window.noClip=false`).
- Practice mode toggled on with the `P` key (`_practicedMode.practiceMode=true`), `Z` saved one checkpoint (`checkpoints.length=1`), `_respawnFromCheckpoint()` respawned alive with finite camera (`camX=173.0`, `camY=0`); ESC pause -> exit returned to the level select on Stereo Madness.
- Mirror toggle on the built-in level: `toggleMirror(true)` -> `_state.mirrored=true`, container `scaleX=-1`; `toggleMirror(false)` -> `mirrored=false`, `scaleX=1`, with camera FX at `zoom=1`, `rot=0` (legacy mirror path).
- Storage/order: the seven imported test records persisted across reloads with `skippedObjects=0` each; the Import Level button was used for every import on the new live page. Delete button, page order, storage code and song-ID resolution code were not changed; the delete and song-ID UI paths were last exercised live in section 7.
- Not separately exercised live: static Exit Static/Follow/axis-only modes, touch/spawn forms of camera/gravity/BG triggers, P2/P1 gravity target flags, and a real GD 2.2 gameplay frame of the orange 2064 portal itself (reference sheet uses the real 2.2 teleport preview plus the official orange portal sprite).

Still not working / limits:
- `2925` Camera Mode remains skipped, as requested.
- Other 2.2 triggers not present in the three forks (teleport trigger, gradient, move, rotate object, scale, alpha, toggle, spawn, sequence, event, pulse, custom event, random, reverse, end, song, sfx, etc.) are still not implemented and still get skipped by the importer.
- Static lock exit (`Exit Static`), follow mode and camera offset only axis modes are ported from the fork but not separately exercised by the live test levels; only static lock, zoom, offset, rotate and guide centring were tested live.
- `1819` turns off the player trail/particles and scene background glitter; the finish wall's own end-portal particles are a level end visual and stay on.

## 9. Imported custom song hotlink fix (new song-ID bug)

Commits on `fixes`: `ddb396f` (Avoid Newgrounds hotlink block and validate song audio), `40f6129` (Recover when an imported song URL cannot play audio), `e55885a` (Guard imported song recovery and report final playback failure, from the audit), plus this README/proof commit.

Live versions checked on https://geo.wiki.gd/:
- Before: `imported-levels.js?v=6`, `audio.js?v=5`, `ui-scene.js?v=15` (index had no referrer meta).
- After: final live page has `imported-levels.js?v=8`, `audio.js?v=7` (the proof run used `v=7`/`v=6`; the audit follow-up only added recovery guards and a final failure alert, and the main flows were rechecked live on `v=8`/`v=7`), `allObjects.js?v=17`, `level.js?v=89`, `player.js?v=52`, `ui-scene.js?v=15`, `game-scene.js?v=66`; index `<meta name="referrer" content="no-referrer">` is live. NOCLIP off (`gd_settings.noclip=false`, `window.noClip=false`).

Bug reproduced live:
- Imported real `ng_old.gmd` ("the tester" level with `k45=467339`) and `crasher.gmd` (`k45=10010667`) through the Import Level button. Old live page resolved the Newgrounds record to `https://audio.ngfiles.com/467000/467339_At_the_Speed_of_Light_FINA.mp3?f1634992469` and the music element requested it with `Referer: https://geo.wiki.gd/`.
- `audio.ngfiles.com` answered `206 audio/mpeg` with `content-range: bytes 0-41795/41796` and a 41,796-byte, 10.449 s MP3 hotlink warning (first bytes `fff340c40011e8763801461000430f07`, sha256 `1e974fca5fed1314b08c1664ceeb9003479c5636cb020499eae581dc46f73657`). The element loaded it with `readyState=4`, `isPlaying=true` and no media error, so TTG heard the warning instead of the song.
- The same URL with no Referer (curl or fixed browser) returns the real song: 10,020,487 bytes, first bytes `49443303000000001f76434f4d4d0000` (ID3), duration 250.409775 s. The block is Referer-based; the warning is audio, not HTML.
- `geometrydashfiles.b-cdn.net/music/10010667.ogg` was not blocked: `206 audio/ogg`, `content-range: bytes 0-3394863/3394864`, duration 161.622494 s, `currentTime` advanced 2.196678 -> 3.574894 before the fix.

What changed:
- `index.html`: added `<meta name="referrer" content="no-referrer">` in `<head>` so browser media requests omit the Referer (Chrome ignored `audio.referrerPolicy` on media elements). Bumped `imported-levels.js?v=7` and `audio.js?v=6`.
- `imported-levels.js`: `probeAudioUrl()` sets `referrerPolicy=no-referrer` and requires finite audio metadata duration > 0 (HTML/error responses are rejected). `resolveCustomSong()` now probes candidates before accepting: old Newgrounds IDs try the GD song-info URL, then the Newgrounds reader URL; GD Music Library IDs try the direct CDN and the library entry URL. If a URL is not playable audio, it tries the next source; if every source fails, `resolveSongForImport()` returns unresolved and the existing manual URL prompt shows the clear "could not be resolved" message.
- `audio.js`: imported playback sets `referrerPolicy=no-referrer` and listens for media `error`. On failure it stops the element, tries `resolveCustomSong()` for records with a custom song ID (and saves the updated record), then retries once without recovery. If every source fails it accepts an empty prompt to stay silent; an invalid manual URL shows a clear alert; it never loops an HTML error page.

Live proof after the push (`imported-levels.js?v=7`, `audio.js?v=6`):
- Existing stored Newgrounds record (no re-import): request `Referer` empty, `206 audio/mpeg`, `content-range: bytes 0-41795/10020487` then `41796-10020486/10020487`; duration 250.409775 s; `currentTime` 0.493965 -> 1.940060, `isPlaying=true`. Fresh re-import of `ng_old.gmd` resolved in 2.59 s with no prompt, dialog `Music: At the Speed of Light - Dimrain47 (Newgrounds).`, and `currentTime` 0.804614 -> 1.759927. Level page and pause menu show `Song: At the Speed of Light - Dimrain47`; pause paused the audio at 0.159652 s.
- GD Music Library record (`crasher.gmd`): request `Referer` empty, `206 audio/ogg`, full 3,394,864-byte file; duration 161.622494 s; `currentTime` 1.642105 -> 3.008836, `isPlaying=true`; pause paused at 3.507563 s. Level page and pause menu show `Song: Crash Test Dummy - Dark Heart`.
- Built-in Stereo Madness: local `assets/sound/music/StereoMadness.mp3` loaded `200 audio/mp3` (1,389,414 bytes), key `stereo_madness`, `isPlaying=true`, `seek=0.42086`, duration 86.755 s. Pressing P switched to practice music `StayInsideMe`, `isPlaying=true`, `practiceMode=true`.
- Non-audio/failure paths: nonexistent GD Music Library id 19999999 returned null after the CDN 404 HTML was rejected by the probe (1251 ms). A stored record pointed at `https://geo.wiki.gd/index.html` got `206 text/html; charset=utf-8` (10,199 bytes), which the media error rejected; recovery resolved id 999999 to the real Newgrounds MP3 (`206 audio/mpeg`, 1,996,800 bytes), updated the record, and played `currentTime` 1.307041 -> 2.478516 s (duration 49.92 s) with no prompt. A record with nonexistent id 9999999 and an HTML URL showed the playback prompt `No playable audio source worked for custom song ID 9999999.\nEnter a song URL, or leave empty to play silent.`; accepting empty stayed silent (`musicPlaying=false`). Importing `k45=9999999` showed `Custom song ID 9999999 could not be resolved.\nEnter a song URL, or leave empty to play silent.` and the result dialog repeated the unresolved message and `Music: silent. No song URL was given.`
- Regression live on v7/v6: built-in level opened on page 0; Import Level button imported both `.gmd` files; Delete Imported Copy UI removed one record (count 5 -> 4) and opened neighbor Game Crasher page; page order remained 21 official levels -> imported records in import order -> Coming soon; storage persisted across reloads; test records were removed after checks (count 0 after reload). No page errors.
- Audit follow-up live on `imported-levels.js?v=8`, `audio.js?v=7`: fresh re-import of `ng_old.gmd` resolved in 2.31 s with no prompt, dialog `Music: At the Speed of Light - Dimrain47 (Newgrounds).`, song line on the page; playback request `Referer` empty, `206 audio/mpeg`, duration 250.409775 s, `currentTime` 0.726015 -> 1.651400, paused at 1.651400 with pause overlay. A record with `customSongId=0` and `https://geo.wiki.gd/index.html` showed prompt `This song URL could not be played as audio.\nEnter another song URL, or leave empty to play silent.`; accepting the same HTML URL failed again (`206 text/html; charset=utf-8`, 10,199 bytes) and showed alert `The imported song could not be played as audio. The level will stay silent.`, with `musicPlaying=false` and no music object. Stale-recovery test: started a record with `customSongId=467339` and the HTML URL, then exited to level select during resolution; after 3.6 s the record URL was still the HTML URL, no prompt/alert appeared, and only menu music (`menu_music`) played.

Screenshots and log (under `screenshots/fixes/`):
- Before: `60_before_ng_song_page.png`, `61_before_ng_playing_hotlink_warning.png`, `62_before_ng_import_dialog.png`, `63_before_gd_library_song_page.png`, `64_before_gd_library_playing.png`.
- After: `65_after_ng_song_page.png`, `66_after_ng_playing.png`, `67_after_ng_pause_song.png`, `68_after_gd_song_page.png`, `69_after_gd_playing.png`, `70_after_gd_pause_song.png`, `71_after_ng_reimport_page.png`, `72_after_builtin_music.png`, `73_after_html_rejected_recovery_playing.png`, `74_after_unresolved_song_dialog.png`.
- Network log excerpt with request headers, status, content-type, byte ranges, first bytes and durations: `75_audio_network_log.txt`.

Limits:
- Cross-origin audio CDNs do not send CORS headers for `fetch`, so the page cannot read the response bytes directly. Validation uses the browser media decoder (metadata duration > 0 or error event) plus the document no-referrer policy; the Newgrounds warning itself is a valid MP3, so it is stopped by omitting Referer rather than by MIME type. If a future host rejects no-referrer requests or returns HTML/non-audio, the media error path rejects it and the manual URL prompt appears when every source fails.
- Old Newgrounds ID lookup still depends on `r.jina.ai` when the GD song-info lookup fails; `audio.ngfiles.com` still needs a network connection and the no-referrer meta (both verified live).
- `ui-scene.js` was not changed; song credits in the level page and pause menu are the existing code path and were verified live.
- The site-wide no-referrer meta applies to every outgoing request from the page. Built-in/imported audio, the GD Music Library API and the Newgrounds reader import were exercised live after it; Boomlings API, the Netlify relay, online level search/play and audio-proxy were not re-exercised in this pass.

## 10. Object 667 white square on the black pit hazard

Commit on `fixes`: `85c27b3` (Stop drawing separate pit pieces as hazard overlays), plus this README/proof commit.

Live versions checked on https://geo.wiki.gd/:
- Before: `level.js?v=89`, `level-editor.js?v=10`.
- After: `level.js?v=90`, `level-editor.js?v=11`; unchanged: `allObjects.js?v=17`, `imported-levels.js?v=8`, `config.js?v=11`, `player.js?v=52`, `audio.js?v=7`, `ui-scene.js?v=15`, `game-scene.js?v=66`, `main.js?v=6`.

Cause (confirmed on the live page and in the sheets):
- Object 667 uses frame `pit_07_001.png` (61x30 white silhouette: two towers and a full-width base, transparent notch between the towers). Its `allObjects.js` entry tints it black (`black: true`, `color_channel: "black"`, `can_color: false`).
- `level.js` (gameplay and editor level canvas) and `level-editor.js` (editor object button preview) had a generic solid/hazard rule: `frameName.replace("_001.png", "_2_001.png")` and, if that frame existed, draw it on top at +0.002 depth. For 667 that found `pit_07_2_001.png`, a 16x15 solid white square (240 opaque white pixels).
- `pit_07_2_001.png` is not a detail/overlay layer of 667. It is the main frame of separate object `1731` (and old `720`), the square black edge hazard. Object `1730` shares `pit_07_001.png` with 667. The full scan of `allObjects.js` against all sheet JSON files found only four hazard/solid objects with a matching `_2_001` frame: `446`, `667`, `1728`, `1730`; their `_2_001` frames belong to separate objects `447`, `720`, `1729`, `1731`. No solid object and no other hazard had a matching frame, so no legitimate overlay used this rule.
- On 667 the overlay sprite was drawn with `levelObj` as its colour data, got no black tint (`tintTopLeft=16777215`, white) and `registerColor` was blocked by `can_color: false`. Live scene before fix: `pit_07_001.png` at (510,250) tint 0, plus `pit_07_2_001.png` at the same (510,250), depth +0.002, tint 16777215. The editor selector preview drew the same second frame with `null` colour data, also untinted.
- Real GD data agrees: `gdclone`'s real object table lists 667 with `texture: pit_07_001.png`, `color_type: Black`, no child/overlay layer; 1730 uses the same texture as a colourable Detail object; 1731 uses `pit_07_2_001.png`. FlowVix/Alphalaneous object names: 667 "Non-Colorable Square Black Hazard", 720 "Non-Colorable Square Black Edge Hazard", 1730 "Square Black Hazard", 1731 "Square Black Edge Hazard".

What changed:
- `assets/scripts/core/level.js`: deleted the automatic solid/hazard `_2_001` overlay block (22 lines).
- `assets/scripts/core/level-editor.js`: deleted the same automatic `_2_001` overlay in `_createEditorObjectButtonPreview` (8 lines).
- `index.html`: `level.js?v=89` -> `v=90`, `level-editor.js?v=10` -> `v=11`.

Live reproduction and proof:
- Imported the attached `Unnamed_2.gmd` (one object `667` at x=255, y=105) through Import Level on the live page: `Mapped 1 of 1 objects, skipped 0`; "UNNAMED 2" imported page appeared after Fingerdash and before Coming soon. Played it on live v89/v10 and paused/retried; the scene had both `pit_07_001.png` (tint 0) and `pit_07_2_001.png` (tint 16777215). `77_before_667_zoom.png` has 240 pure-white pixels inside the black pit (bbox 801-815 x 274-289 in the 1280x720 frame).
- After the push, reloaded the live page on v90/v11. The stored import persisted; played "UNNAMED 2" and captured the same object: scene has only `pit_07_001.png` (tint 0), the overlay sprite is gone, `79_after_667_zoom.png` has 0 pure-white pixels and the same 66x33 black silhouette. The notch between the towers shows the blue level background, not a square.
- Editor preview check on live v11: called the live `_createEditorObjectButtonPreview(0, 0, '667')` builder; its container held only `pit_07_001.png` (no `pit_07_2_001.png`). The editor canvas uses the fixed `level.js` `addObject` path (same as gameplay); a separate full editor-canvas UI run was not made.
- Regression on live v90/v11: deleted the test import with Delete Imported Copy, confirm dialog and DB count 1 -> 0; landed on Fingerdash page. After reload, Coming soon was 21 right-arrow clicks from page 1 (Fingerdash -> Coming soon, no leftover imported page), IndexedDB `ttgdash_imported_levels/levels` count 0. Started built-in Fingerdash (object colliders present, run active) and its music was playing (`WebAudio isPlaying=true`). No import/delete/page-order/storage code was changed.

Screenshots (under `screenshots/fixes/`):
- `76_before_667_full.png` - live v89, imported Unnamed 2 gameplay at 8% attempt 4 (full 1280x720)
- `77_before_667_zoom.png` - 4x zoom on 667: black battlement with white square
- `78_after_667_full.png` - live v90, imported Unnamed 2 gameplay at 15% attempt 2 (full 1280x720)
- `79_after_667_zoom.png` - 4x zoom on 667: whole silhouette black, no white square
- `80_real_gd_sheet_667_reference.png` - reference built from the official GD sheet frame `pit_07_001.png` (61x30) tinted black per 667's real object data, no overlay
- `81_667_compare.png` - BEFORE / AFTER / GD sheet reference side by side

Limits / unresolved:
- Object 667 is unlisted in GD 2.1+, so no real-device Geometry Dash screenshot/video frame of 667 was found. The reference panel is reconstructed from the official GD sheet frame plus verified real GD object data (`color_type: Black`, no overlay); it is labelled "GD SHEET REFERENCE", not a real gameplay screenshot. If TTG has a real GD frame of 667, it can replace panel 3.
- The editor canvas itself was not opened with 667 placed in a new editor level on live; its preview builder was exercised live and its canvas shares the fixed `level.js` path. Other affected pit shapes (446/1728 `pit_06`, 1730 `pit_07`) were not separately placed live; the full object/sheet scan shows they also only lose their wrong separate-piece overlay.
## 11. Imported level caching (prepared index, prebuilt sprites, local song cache)

Commits: `d80f3e6` (Cache imported levels ahead of play and fix rotate triggers), `ceee7b5` (Clear stale level select state on prepared-level restart), `d5f08c8` (Reopen level select after prepared-level restarts), `14d0a67` (Decouple song caching from level prep and apply rotate steps to animated objects). Live script versions checked on https://geo.wiki.gd/ after the last push: `imported-levels.js?v=11`, `animations.js?v=3`, `level.js?v=91`, `audio.js?v=8`, `ui-scene.js?v=19`, `game-scene.js?v=69` (`allObjects.js?v=17`, `config.js?v=11`, `player.js?v=52`, `level-editor.js?v=11`, `main.js?v=6` unchanged). Unless noted, measurements below were taken on commits `d5f08c8`/`14d0a67` (the audio decoupling and animations change do not alter the gameplay frame loop; the Auto tap timing was rechecked on `14d0a67`).

What changed:
- IndexedDB `ttgdash_imported_levels` was bumped v1 -> v2 and keeps the existing `levels` store untouched; a new `prepared` store (keyPath `id`) holds `{version:1, id, sourceLength, objectCount, settings, objects, maxX, sectionCount, sectionCounts, builtAt}`. `ImportedLevels.ensurePreparedIndex(record)` decodes/sanitises the level once and awaits it in the real import handler right after `add()`, so a new import is already indexed before the result dialog closes. Old records without an index (and old DB v1 records) are upgraded lazily on first page entry; validation checks version, source length and object count and rebuilds if stale. If another tab holds DB v1 and blocks the upgrade, the fallback opens the existing DB without a version and still reads the old `levels` records. `add()`/`remove()` only touch the record's own prepared entry; deleting a level also removes its `prepared` row.
- Local song cache: `SongDB` (`GDSongDB.songs`) stores `imported_audio_<id>` (ArrayBuffer) and `imported_audio_meta_<id>` (`songUrl`, `contentType`, `bytes`, `savedAt`). Audio prefetch starts at import (`ensureAudioCached(record)`), including a 30 s failure cooldown so a dead URL is not retried on every page entry. Download tries direct fetch, then `https://proxy.cors.dev/` range chunks (4 MiB chunks, 6 MiB per response) for CORS-blocked `audio.ngfiles.com` (the dead Netlify `/audio-proxy` attempt was removed); no change to song-id resolution or manual downloads. After `14d0a67`, level preparation no longer waits for audio: `prepareLevelForPlay()` loads the index/parsed objects immediately and starts audio work in the background; a cached SongDB read attaches its `blob:` URL asynchronously (tracked as `audioStage: reading-cache`). Pressing Play waits at most 1.2 s only while a cached read is in progress, never for a network download; a failed/slow URL keeps its remote fallback. Playback uses the `blob:` URL when attached; a cached copy with the same `songUrl` works offline. Stale blobs from page switches are discarded by token; `SongDB` keys use the `imported_audio_` prefix so numeric manual-download keys do not collide.
- Pre-build before Play: `ImportedLevels.prepareLevelForPlay(record)` returns the cached index/parsed data plus an `audioReady` promise and timings (audio is not awaited). `UIScene._prepareImportedLevelForScene()` is scheduled when an imported page opens, after import and on page switches; it calls `this._level.loadLevel(record.levelString, prepared.parsed)` and `_applyPreparedImportedPresentation()` while the level containers are hidden, before Play, then attaches audio in the background and logs `[TTG] imported song ready`. On Play, `_startImportedLevelFromList()` uses the ready prepared level in place (`_instantLevelStart = true; _startGame()`) without a scene restart; if preparation is not ready it falls back to the old `autoStartGame` restart flow.
- Free on exit: `GameScene` shutdown calls `ImportedLevels.releaseMemory()`, which deletes every memory blob entry and calls `URL.revokeObjectURL()`; scene shutdown also drops the prepared sprites/containers. Exiting/deleting/back restarts the scene cleanly; swapping from one prepared imported level to another closes the level select and sets `_reopenLevelSelectAfterPreparedRestart` so the restarted scene reopens the level list (fix `ceee7b5`/`d5f08c8`).
- No changes to built-in level loading, music, song-id resolution, import button, delete, page order or the 2.2/667 code paths. Old imported records (7 test records including Auto Level 1, Apple Pro Max and R1-R5) stayed in order and upgraded on first entry.

Live before/after measurements (Playwright Chromium in this cloud VM at 1280x720 on https://geo.wiki.gd/, same script; full data in `caching_before_after_log.json`):

| Metric | Auto Level 1 BEFORE (old live `0d462a0`) | Auto Level 1 AFTER (`imported-levels v10` etc.) | Apple Pro Max BEFORE | Apple Pro Max AFTER |
| --- | --- | --- | --- | --- |
| Mapped objects | 10,025 | 10,025 (20,232 render sprites prepared) | 64,607 | 64,607 (63,840 render sprites prepared) |
| Import time | 5.295 s | 5.034 s (fresh import; index built at import) | 4.485 s | not re-imported (legacy record upgraded) |
| Tap Play -> running | 942.2 ms | 472.5 ms (legacy upgrade run); 495.5 ms fresh import; 507.7 ms with all network requests aborted | 1,756 ms | 404.6 ms |
| Long task at tap | 557 ms | none (largest first 2.3 s: 86 ms at +32 ms) | 1,556 ms | 144 ms at tap (then 84 ms at +895 ms) |
| Max frame gap (early window) | 77.7 ms (first 2 s) | 76.6 ms over 2.3 s; 102.6 ms fresh-import run first 2 s | 117.6 ms (first 2 s) | 83.6 ms |
| Frames > 50 ms | 20/37 (first 2 s) | 12/49 (2.3 s); 28/33 fresh-import offline run | 1/76 (first 2 s) | 1/96 (2.3 s); 1/84 first 2 s |
| Average FPS | 18.4 | 21.2 (2.3 s run); 16.9 fresh-import run first 2 s | 38.0 | 44.3 (2.3 s); 45.4 first 2 s |
| Music | remote stream | blob URL, `isPlaying: true`, 11,560,105 bytes cached | remote stream | blob URL, `isPlaying: true`, 2,351,019 bytes cached |

Preparation timings (logged by `[TTG] imported level prepared`; on `14d0a67` `audioMs`/`blobMs` are 0 because audio attaches asynchronously and logs `[TTG] imported song ready`):
- Auto legacy upgrade before the audio-decoupling commit (`d5f08c8`): `indexMs 219.7`, `parseMs 16`, `audioMs 697.8`, `blobMs 5.9`, `loadMs 251.7`, total 1,194.4 ms (all before Play).
- Auto on `14d0a67`: level ready with `indexMs 230.7`, `parseMs 18.2`, `loadMs 293.7`, total 545.3 ms; cached audio blob (11,560,105 bytes, `fromCache: true`) attached in the background at `audioReadyMs 1439.3`; tap -> running recheck 502.7 ms with blob music playing.
- Auto fresh import: 10,025-object `prepared` row exists right after import (`sourceLength 365686`, `objectCount 10025`); page entry preparation before decoupling `indexMs 160.4`, `parseMs 13.7`, `audioMs 1869.1`, `loadMs 245.8`, total 2,297.8 ms.
- Apple legacy upgrade on page entry before decoupling: `indexMs 364`, `parseMs 169.6`, `audioMs 1506.7`, `loadMs 625.1`, total 2,669.9 ms; after exiting and re-entering from cached pieces: `indexMs 323.8`, `parseMs 160.1`, `audioMs 433.5`, `loadMs 617.5`, total 1,546.2 ms. On `14d0a67`: level ready with `indexMs 178.8`, `parseMs 294.4`, `loadMs 749`, total 1,226.6 ms while audioStage was `reading-cache` (audio attaches asynchronously).
- Uncached/dead audio probe on `14d0a67`: temporary 1-object record with a dead song URL returned `prepareLevelForPlay()` in 379.9 ms while audio was still reading cache; `audioReady` later failed (`Audio proxy HTTP 404`), stage became `failed` with cooldown, and the temporary record was removed.
- Song bytes in `GDSongDB`: Auto/Windfall 11,560,105 bytes; Apple/Go Longer 2,351,019 bytes; rotate test levels/Stereo Madness 1,389,414 bytes.

Offline and cleanup proof:
- Fresh Auto import: after page preparation, `page.route('**/*', abort)` blocked an external `fetch` (`blocked:Failed to fetch`); Play still ran at `tapToRunMs 507.7` with 20,232 sprites, music `isPlaying: true` and a `blob:` URL (`97b_after_auto_offline_route_running.png`).
- Exit: `releaseMemory()` called once; the old `blob:` URL failed to fetch afterwards; re-entering the page created a new blob URL from IndexedDB cache (`fromCache: true`) and prepared again.
- Delete: deleted the fresh Auto duplicate through the real UI button/confirm dialog; imported count 8 -> 7, target page reopened prepared, `prepared` row and both SongDB keys for the deleted id were gone, old Auto keys remained.
- Back/Escape from level select returned to the main menu cleanly; Play reopened the level list; page order was 21 built-in levels then the 7 imported records in original order; built-in Stereo Madness loaded, ran (3,474 sprites / 2,291 objects), played music and paused. Practice mode on imported R2 on `14d0a67`: pressing P set `practiceMode: true` and showed the checkpoint button; R2 rotate result stayed `(500,100)` rot `90`.

Screenshots / logs:
- Before: `82_before_auto_page.png`, `83_before_auto_running.png`, `84_before_apple_page.png`, `85_before_apple_running.png`.
- After: `96_after_auto_page_prepared.png`, `97_after_auto_running.png`, `97a_after_auto_fresh_import_running.png` (fresh-import online run; the earlier `context.setOffline(true)` call did not flip `navigator.onLine`, so only `97b` is the verified offline proof), `97b_after_auto_offline_route_running.png`, `98_after_apple_page_prepared.png`, `99_after_apple_running.png` (Apple Pro Max at 8% in its white intro-text section, playerX 3300; not the later object-dense section).
- Timing log: `caching_before_after_log.json`.

Limits / unresolved (caching):
- Auto Level 1 still has ongoing per-frame cost in this software-rendered cloud VM (about 17-21 FPS while running, many 50-100 ms frames); caching removed the Play-time decode/build hitch (tap -> running and 557 ms load long task), not that in-level rendering/trigger cost. Apple Pro Max improved to about 44-45 FPS with one >50 ms frame after the tap task. No real 2 GB Android phone was available to measure; phone RAM/GC behaviour is unverified.
- Audio downloads that hit CORS use the third-party `proxy.cors.dev` service; if it is unreachable the level still plays with remote/silent audio fallback (preparation no longer blocks on it; failed downloads cool down 30 s before retry). Offline playback is only guaranteed after the first successful cache (or import prefetch).
- If another old tab blocks the DB v1 -> v2 upgrade, old records still load through the legacy DB read fallback, but prepared/audio caching for that session waits until the tab is closed and the page reloaded.

## 12. Rotate trigger (1346) and centre / pivot fixes

Commits: `d80f3e6` (rotate fixes included; `ceee7b5`/`d5f08c8` follow-up prepared-level flow fixes; `14d0a67` applies ordered rotate steps to BeastAnim animated objects and drops dead helpers). Live checked: `level.js?v=91`, `game-scene.js?v=69`, `animations.js?v=3`; full before/after data in `rotate_before_after_log.json`.

Docs and real GD reference used:
- boomlings.dev client level-string docs (`1346` rotate fields: `51` target group, `71` centre/center group, `68` degrees, `69` Times 360, `70` lock object rotation, `10` move time, `30` easing, `85` easing rate, `11` touch-triggered).
- Official GD Editor Guide (RobTop, p.70): Target Group ID; Center Group ID can only be one object, leaving 0 rotates objects around their own centre; positive Degrees = clockwise, negative = counter-clockwise; x360 adds full rotations in the same direction.
- Geometry Dash Expanded/Official Wiki Triggers page and `File:RotateMenu2p2.png` (real GD 2.2 setup menu downloaded as `rotate_reference_gd_rotate_menu_2p2.png`, shown in `rotate_reference_docs_panel.png`): centre group is one object; Lock Object Rotation orbits without spinning; Degrees + Times 360 + move time/easing.
- GD Creator School Move & Rotate: centre must be a one-object group or Parent object, otherwise objects rotate around themselves or not at all; Lock Object Rotation moves position without changing rotation; **Update 2.2 rotate triggers always stack** (pre-2.2 a new trigger overrode the first).

Bugs found and fixed in `level.js` (live before/after next to expected in the comparison panels):
1. **Sequential triggers overwrote centre/lock (R2).** Old code stored one `{rad, centerGroupId, lockRotation}` record per target group, so trigger 2 replaced trigger 1's centre and lock. New code stores an ordered `steps` array; `_refreshComboState`/`_moveComboSprites` apply every step in activation order, adding rotation only for unlocked steps. Live R2 (`imp_mxtlbnrw_ofryu7`): BEFORE g2 at `(520,320)` rot `0`; AFTER `(500,100)` rot `90` — T1 `90°` around g1 `(280,220)` -> `(180,220)`, then locked T2 `90°` orbit around g3 `(400,320)` -> `(500,100)` with no extra spin. (The earlier hand note of `(400,100)` was an arithmetic typo; documented stacking + clockwise math gives `(500,100)`.)
2. **Centre group with two objects pivoted at the average (R3).** Old `_getGroupCenter` averaged every sprite in the centre group `(340,300)`. New `_getGroupCenter` requires exactly one distinct object (`_eeObjectId`) and uses its main-sprite anchor plus combined group offsets; empty or multi-object centre returns `null`, which falls back to free rotation around the target's own anchor. Live R3 (`imp_mxtlbs9s_wieshf`): BEFORE g2 `(340,140)` rot `90`; AFTER stays `(180,300)` rot `90`.
3. **Multi-part free rotation rotated children in place (R4).** Old code rotated each sprite around itself, so the ball child of the rod stayed at `(360,278)` rot `90`. New code marks main/child sprites and builds own-anchor steps around the main sprite's anchor for every child part. Live R4 (`imp_mxtlbwsd_6pi4z3`): BEFORE ball `(360,278)` rot `90`; AFTER rod main `(360,340)` rot `90`, ball child `(422,340)` rot `90` (radius 62 orbited clockwise 90°).
4. **Touch-triggered rotate ignored field 11 (R5).** Old code fired touch rotate triggers on x-cross. New code parses `touchTriggered`, skips touch triggers in `_settleGroupTriggers` and x-cross `checkRotateTriggers`, and adds `checkTouchRotateTriggers(playerX, playerY)` called from the gameplay step. Live R5 (`imp_mxtlc16n_jret4n`, trigger at `(60,180)` off the ground path): BEFORE g2 `(180,300)` rot `90`; AFTER stays `(180,300)` rot `0`.
5. **R1 basic / lock / 360 / easing — no defect found.** Live R1 (`imp_mxtlfld0_dyfqoa`) matched expected both before and after: g2 `(440,60)` rot `90`; locked g3 `(320,200)` rot `0` while orbiting g5 `(320,300)`; g4 `(520,200)` rot `90` after `90° + Times360 1 = 450°` around g6 `(520,360)`. Mid-animation captures (`progress 0.4792` before, `0.5104` after) show g2 = `90° * p`, g4 = `450° * p` (before `-144.37°`, after `-130.31°` wrapped), locked g3 orbiting with rot `0`. Easing is applied through `Easing.sample(easingType, easingRate, progress)` per frame (fields `30`/`85`); direction formula uses signed degrees, so negative degrees run counter-clockwise (code-verified; live R1 used positive degrees and x360). Group offsets are included in `_getGroupCenter` via `_getCombinedGroupOffset` and in collider/sprite transforms.
6. **Audit follow-up: animated objects ignored ordered rotate steps (`animations.js`, commit `14d0a67`).** `beastAnimUpdate` still read the old `rotData.totalRad`/`centerGroupId` shape, so BeastAnim-managed sprites would not orbit/spin with the new ordered steps. It now iterates `rotData.steps` (external centre orbit, locked orbit without spin, own-anchor spin), matching `_refreshComboState`/`_moveComboSprites`. Code-verified plus live R2 regression recheck on `14d0a67` (`(500,100)` rot `90`); no separate animated-object live frame was captured.

Test method and proof files:
- Five small `.gmd` test levels (R1-R5, generated with `kS38,|,kA6,1,kA7,1,kA2,0,kA4,0` header) were imported through the real Import Level UI on the old live page, played and paused at 700 ms (and at mid-animation for R1) for live BEFORE data/screenshots. After the push, the same stored records were opened on the new live page (also verifying old-record lazy upgrade), replayed with the same timings for AFTER data/screenshots.
- Clean BEFORE images `86c`, `86d`, `87b`, `88b`, `89b`, `90b` replay the old live `level.js v90` (commit `0d462a0`) over the live site with only the pause container hidden for visibility; raw BEFORE live captures `86`, `86b`, `87`-`90` are kept. AFTER images `91`, `91b`, `92`-`95` are live v91 with the same pause-UI hiding so objects are visible. Data read from `_groupSprites` while paused.
- Raw screenshots: `86_before_rotate_r1_basic.png`, `86b_before_rotate_r1_mid360.png`, `86c_before_clean_rotate_r1_basic.png`, `86d_before_clean_rotate_r1_mid360.png`, `87_before_rotate_r2_sequential.png`, `87b_before_clean_rotate_r2_sequential.png`, `88_before_rotate_r3_multicenter.png`, `88b_before_clean_rotate_r3_multicenter.png`, `89_before_rotate_r4_multipart.png`, `89b_before_clean_rotate_r4_multipart.png`, `90_before_rotate_r5_touch.png`, `90b_before_clean_rotate_r5_touch.png`; `91_after_rotate_r1_basic.png`, `91b_after_rotate_r1_mid360.png`, `92_after_rotate_r2_sequential.png`, `93_after_rotate_r3_multicenter.png`, `94_after_rotate_r4_multipart.png`, `95_after_rotate_r5_touch.png`.
- BEFORE / AFTER / EXPECTED panels: `rotate_compare_r1_basic.png`, `rotate_compare_r1_mid360.png`, `rotate_compare_r2_sequential.png`, `rotate_compare_r3_multicenter.png`, `rotate_compare_r4_multipart.png`, `rotate_compare_r5_touch.png`; expected-only diagrams `rotate_expected_r1.png` ... `rotate_expected_r5.png`; real GD menu + docs panel `rotate_reference_docs_panel.png` (image `rotate_reference_gd_rotate_menu_2p2.png`); log `rotate_before_after_log.json`.

Limits / unresolved (rotate):
- Real GD gameplay video frames of these exact synthetic test levels do not exist; the real-frame reference is the official GD 2.2 Rotate setup menu (`File:RotateMenu2p2.png`) plus expected behaviour diagrams computed from the documented centre/clockwise/stacking rules, next to live before/after captures. If TTG can record a real GD run of R1-R5, those frames can replace the expected panels.
- 2.2 Aim Mode, Follow Mode, Dynamic Mode and the bounding box fields (`MinX/MaxX/MinY/MaxY`) are parsed/skipped but not implemented; Parent-ID centre objects are not supported (only a one-object centre group).
- Static/non-rotatable objects that ignore sprite rotation in GD are not specially locked; they still spin unless the trigger's Lock Object Rotation is set.
- Overlapping rotate triggers with different centres are accumulated in activation order (matching 2.2 stacking); exact ordering for unusual overlap/duration combinations was not verified against a real device. Mixed Move + Rotate trigger ordering uses the existing combined move-then-rotate transform order.
- A centre group that is itself rotated around another pivot is not fully supported: `_getGroupCenter` includes move offsets (`_getCombinedGroupOffset`) and the centre object's own unrotated anchor, not a transform of the centre object by another group's rotation. Parent-ID centre objects are also not supported.
- The `14d0a67` BeastAnim step consumer is code-verified and R2 was rechecked live, but no dedicated live animated-object rotate test frame was captured.

## 13. geometryweb.me rendering port - stage 1 (WebGL2 batched level art)

Goal: replace TTG Dash rendering with the rendering from geometryweb.me (`skornuta/geometry-web-dash-demo`, and the newer `skornuta/geometry-web-dash` source), in small pushed commits, while keeping built-in/imported levels, level select, editor, practice, music/song caching, triggers and 2.2 camera/portal triggers, logo/UI and the low-FPS 480p drop working.

Source checked:
- `skornuta/geometry-web-dash` `web-port/src` (commit `9feab70`, Dec 14 2026) is newer than the demo repo's built assets (`04b1dde`, Dec 18 2026). Used `web-port/src/engine/renderer.ts`, `engine/atlas.ts`, `scenes/levelScene.ts`, `scenes/playLevel.ts`, `gd/level.ts`, `gd/objects.ts` plus the demo bundle/assets as reference.
- geometryweb draws with a WebGL2 batched quad renderer: premultiplied output, normal/additive blending carried per vertex, one vertex-buffer upload per frame and one draw call per texture run; sprite frames come from plist atlases with trim/rotation geometry; background, ground and level objects are drawn from cached frames.

What was ported in stage 1 (commits on `fixes`):
- `e00e31e` - Add geometryweb WebGL2 batched renderer layer for level art. New `assets/scripts/render/geoweb-renderer.js` (adapted `renderer.ts`: shaders, vertex layout, texture-run batches, premultiplied blending, additive flag, camera uniform) and `assets/scripts/render/geoweb-level-layer.js` (Phaser-to-WebGL2 bridge). `main.js` sets Phaser `transparent: true`; `game-scene.js` creates the layer after the level, renders it on scene `postupdate`, and destroys it on shutdown; `index.html` loads the two new scripts. Phaser keeps input, physics, triggers, player, particles, top-container sprites and UI; the overlay canvas sits behind the transparent Phaser canvas and hides the Phaser background, level and ground sprites with no-op `renderWebGL`/`renderCanvas`.
- `6b1df9c` - Fix geometryweb layer camera centre so screen-space art lines up. geometryweb's world origin is the screen centre; set the layer camera to the canvas centre instead of (0,0).
- `2af6e54` - Hide Phaser background tile when geometryweb layer draws it. The Phaser `_bg` tile was still drawn over the overlay and covered the new ground.
- `4ed8a37` - Tile the geometryweb background from its source texture. Phaser `TileSprite.texture` is its own fill canvas; use `displayTexture`/`displayFrame`.
- `aee95e3` - Use TileSprite displayTexture for geometryweb background tiles. Fixes the black background after hiding the Phaser tile.
- `d4ddb86` - Scale geometryweb layer correctly in 480p mode. Phaser keeps the 1138x640 projection while shrinking the canvas to 854x480; the overlay now renders at the smaller target and scales the geometryweb camera by 0.75, so the full view is shown and the low-FPS 480p drop is not cropped. Also stops drawing extra off-screen background tiles.
- `d7073d2` - Reflect geometryweb sprite rotation under mirrored camera. A mirrored container has negative X scale; child rotation becomes `crot - rot`, so level art matches Phaser in mirror mode.
- `a5dfc7b` - Cache geometryweb sprite frames and draw level sprites without per-frame lists. Removes the temporary array/wrapper objects allocated for every level sprite each frame and caches frame/texture lookups per sprite; same draw order and batching, less per-frame work on object-heavy levels.
- `090df12` - Fix flipped sprite placement and harden geometryweb layer (audit follow-up). Remove the frame-size flip offset added to `_drawSprite`; Phaser mirrors flipped sprites in place, and the offset moved origin-0/1 sprites (right ground shadow and ceiling tiles/lines/shadows) away from their Phaser position. Also check additive/normal container visibility and recreate renderer resources after WebGL context loss.

Live versions checked on https://geo.wiki.gd/ after the last push:
- `assets/scripts/render/geoweb-renderer.js?v=1`
- `assets/scripts/render/geoweb-level-layer.js?v=9`
- `assets/scripts/core/game-scene.js?v=70`
- `assets/scripts/core/main.js?v=7`
- Other scripts unchanged: `level.js?v=91`, `ui-scene.js?v=19`, `imported-levels.js?v=11`, `audio.js?v=8`, `player.js?v=52`, `animations.js?v=3`, `allObjects.js?v=17`, `config.js?v=11`, `level-editor.js?v=11`.

Live checks (all on https://geo.wiki.gd/ after the pushes, 1280x720):
- Menu / UI: main menu renders normally (logo, buttons, background) with the layer inactive (`geoweb_stage1_menu.png`). Level select pages and the Import Level flow work; imported records persisted across reloads and were listed in order after the 21 built-in levels (`geoweb_stage1_import_dialog.png`).
- Stereo Madness (built-in): loads, plays and renders with the layer active. Ground, floor line, background, spikes and player line up with the old Phaser frame; before/after/geometryweb comparison in `geoweb_stage1_compare_stereo.png` (panels: `geoweb_ref_stereo_running.png` from geometryweb.me, `geoweb_stage1_stereo_on.png` with the new layer, `geoweb_stage1_stereo_old.png` old Phaser at the same frame).
- Auto Level 1 (imported, 10,025 objects, 1,025 normal flat sprites, 1,269 hidden sprites): runs with the layer active and music playing; `geoweb_stage1_auto_running.png`, `geoweb_stage1_auto_paused.png`. 2 s rAF sample on v8: 33.3 FPS average, max gap 50.1 ms, 1 frame > 50 ms; earlier v4 sample was 30.0 FPS. The old Phaser baseline recorded in section 11 was about 17-21 FPS in this software-rendered VM.
- Apple Pro Max (imported, 3,429 normal sprites, 3,453 hidden): intro text and level art render with the layer active; `geoweb_stage1_apple_running.png`, `geoweb_stage1_apple_paused.png`; 43.3 FPS average over 2 s on v5 (old Phaser baseline about 44-45 FPS). Dense later section at 10% (`yum` text, 2,487 normal sprites, 6,225 hidden) in `geoweb_stage1_apple_dense.png`.
- 667 pit level (`Unnamed 2`, object 667): one `pit_07_001.png` sprite, tint 0, no white overlay square; black silhouette renders correctly with the layer active (`geoweb_stage1_667_paused.png`).
- Rotate test R2 (`Rotate R2 Sequential`): object group 0 at `(500,100)` rot `90` (`1.571` rad) after 1.1 s, layer active; `geoweb_stage1_r2_paused.png`. Practice mode toggled with `P`: `_practicedMode.practiceMode=true`, checkpoint button visible, layer stays active (`geoweb_stage1_practice.png`).
- Editor: opened through the real UI (Level Editor -> Create -> New -> edit). `window.isEditor=true`, layer inactive, hidden count 0, editor canvas renders with Phaser (`geoweb_stage1_editor3.png`).
- 2.2 camera/portal trigger test levels imported through the UI and run with the layer:
  - `zoom_1913`: `zoom=0.5`, container `scaleX=0.5`, layer active, wider view rendered at 9% (`geoweb_stage1_cam_zoom.png`).
  - `rotate_2015`: `rot=0.2618` rad (15 deg), container rotation 0.2618, layer active, rotated level/ground/background render (`geoweb_stage1_cam_rotate.png`).
  - `teleport_2064`: player teleported to the destination platform, `playerX=1004`, layer active; screenshot shows the cube at the orange destination portal (`geoweb_stage1_teleport.png`).
- Mirror: forced `_state.mirrored=true` on R2 (`container.scaleX=-1`); new layer and old Phaser frames match (`geoweb_stage1_mirror_on.png`, `geoweb_stage1_mirror_old.png`). R2's test objects are 90-degree squares (reflection-symmetric), so these images prove mirrored container alignment/reflection, not the sign of a rotated non-square sprite; the `crot - rot` rule is derived from the transform math.
- Audit follow-up on `090df12` / layer `v9`:
  - Right ground shadow on Stereo Madness: overlay quad centre `x=1048.35` now matches old Phaser bounds centre `x=1049.4` (was about 178 px off-screen). Pixel at `(1270,600)`: old Phaser `(0,11,114)`, new layer `(1,12,112)`; before the fix the auditor measured `(0,14,149)`.
  - Forced ceiling tile at `x=600,y=200` (originY 1, flipY true), ceiling floor line, and left/right ceiling shadows: overlay quad centres `cy=568`, `cy=441.5`, `cy=568`, `cy=568` match Phaser; pixels at `(728,72)`, `(640,198)`, `(909,72)`, `(988,72)` are identical between layer-on and old Phaser screenshots (`geoweb_stage1_ceiling_on.png`, `geoweb_stage1_ceiling_old.png`).
  - Rechecked layer active on v9: Stereo Madness, Auto Level 1, Apple Pro Max (6% Apple logo, 3,901 normal sprites, 4,903 hidden), 667 pit (38%, black silhouette), rotate_2015 (`rot=0.2618`, 96 sprites), with refreshed screenshots for those levels.
- Death/retry: Stereo Madness died and auto-retried; one overlay canvas remained, layer active, 15 hidden sprites; `geoweb_stage1_after_death.png` shows attempt 2 rendered correctly.
- 480p low-FPS drop:
  - Forced `_applyRenderQuality(true)`: before the fix `geoweb_stage1_480_before.png` was cropped/zoomed (overlay drawn at 854x480 with world 1138x640); after the fix `geoweb_stage1_480_after.png` shows the full view with ground/background/player aligned. Compare panel `geoweb_stage1_compare_480.png`.
  - Automatic trigger via CDP CPU throttling (rate 25, Stereo Madness): `_lowFps480pActive=true`, `window._lowFps480pActive=true`, canvas 854x480, overlay 854x480, camera scale 0.75, full view rendered (`geoweb_stage1_480_auto_trigger.png`). After removing throttling it restored to 1138x640, camera scale 1.
- Music/song caching: Auto Level 1 and Apple Pro Max played music (`_audio._music.isPlaying=true`) with imported cached audio; built-in Stereo Madness played music; no changes to `audio.js`, `imported-levels.js` or the song cache DB.

Screenshots in this section:
- `geoweb_ref_menu.png`, `geoweb_ref_levels.png`, `geoweb_ref_stereo_running.png` - geometryweb.me reference.
- `geoweb_stage1_compare_stereo.png`, `geoweb_stage1_compare_480.png` - comparison panels.
- `geoweb_stage1_menu.png`, `geoweb_stage1_import_dialog.png` - menu/import.
- `geoweb_stage1_auto_running.png`, `geoweb_stage1_auto_paused.png`, `geoweb_stage1_apple_running.png`, `geoweb_stage1_apple_paused.png`, `geoweb_stage1_apple_dense.png`, `geoweb_stage1_667_paused.png`, `geoweb_stage1_r2_paused.png`, `geoweb_stage1_practice.png`, `geoweb_stage1_editor3.png`.
- `geoweb_stage1_cam_zoom.png`, `geoweb_stage1_cam_rotate.png`, `geoweb_stage1_teleport.png`, `geoweb_stage1_mirror_on.png`, `geoweb_stage1_mirror_old.png`, `geoweb_stage1_after_death.png`, `geoweb_stage1_ceiling_on.png`, `geoweb_stage1_ceiling_old.png`.
- `geoweb_stage1_480_before.png`, `geoweb_stage1_480_after.png`, `geoweb_stage1_480_auto_trigger.png`.

What is done vs what is left:
- Done in stage 1: geometryweb-style WebGL2 batched quad renderer, premultiplied output, per-vertex normal/additive blending, one upload per frame, texture-run batches, atlas frame geometry, sprite frame/texture caching, and level-art/background/ground/floor-line/shadow drawing through the overlay. The old Phaser drawing of those sprites is skipped while the layer is active, with automatic fallback when the layer is inactive (menu, level select, editor, hidden-container moments).
- Still Phaser above the overlay: player sprites, particles, top-container sprites (checkpoints, end-portal visuals, trigger markers, sliders) and all UI/menus/editor.
- Not ported yet: geometryweb's own level loader/object-data pipeline (`levelScene.ts`, `gd/level.ts`, `gd/objects.ts`), its own frame loop/physics sim, its post-processing/camera/portal systems, and its player/particle renderers. Glow/outline/colour sprites still come from TTG's existing level builder and are only rasterised by the new batch renderer.
- The layer hides Phaser sprites by replacing `renderWebGL`/`renderCanvas`; sprite types other than `Image`/`Sprite`/`TileSprite` and sprites outside the level containers stay on Phaser. Section-mode containers are supported; flat mode is the default for gameplay.
- Verification limits: geometryweb.me comparison was done for Stereo Madness at the start of the level; Auto Level 1, Apple Pro Max and the test levels do not exist on geometryweb.me as live levels, so they were compared against TTG's old Phaser frames and the real GD data/reference frames already recorded in sections 8-12. No new real-device GD frame was captured for this stage. The preview browser is software-rendered in this VM, so FPS numbers are VM numbers, not phone numbers. The automatic 480p trigger was tested by CDP CPU throttling (rate 25), not on a real low-end device. Apple, 667 and the camera/portal trigger tests were first run on layer v5-v7 and rechecked on v9 for layer state/visuals after the flip fix; the zoom/teleport/mirror/practice/editor/retry FPS and pixel details above come from those earlier layer builds except where marked v9. The WebGL context-loss listener was code-checked only; no forced context-loss test was run.
- For TTG next: if stage 2 is wanted, the next pieces are geometryweb's player/particle renderers and its level/object-data path (or a shared sprite-batch cache for static sections). Stage 1 is safe to revert per commit; each commit above is independent except the layer fixes that build on `e00e31e`.



## 14. Queued trigger job on `fixes`: Song, SFX, Spawn Group, Alpha, Rotate, Move

Commits pushed to `fixes` (each deployed and checked on live `https://geo.wiki.gd`):
- `7e6db69` Add Song (1934) and SFX (3602) trigger playback.
- `a7775c9` Apply level setting Spawn Group (kA36) only when one object has the group.
- `f274657` Fix touch-triggered Alpha (1007) and add easing and fade replacement.
- `8570778` Fix Song trigger lifecycle, fade-out, and low song ID lookup (audit pass).

Live versions after the four commits (read from `index.html`): `imported-levels.js?v=12`, `level.js?v=93`, `audio.js?v=10`, `level-editor.js?v=12`, `game-scene.js?v=73`. Before this job: `imported-levels.js?v=11`, `level.js?v=91`, `audio.js?v=8`, `level-editor.js?v=11`, `game-scene.js?v=70`.

### Docs and IDs used (no guessed IDs)

boomlings.dev pages used (all returned HTTP 200):
- `https://boomlings.dev/resources/client/level-components/level-string` - object string format (`{object};{object};...`, `{propertyKey},{propertyValue},...`) and the property keys: `10 Duration`, `11 Touch Triggered`, `28 Offset X`, `29 Offset Y`, `30 Easing`, `35 Opacity`, `51 Target Group ID`, `57 Group IDs`, `58 Lock To Player X`, `59 Lock To Player Y`, `62 Spawn Triggered`, `68 Degrees`, `69 Times 360`, `70 Lock Object Rotation`, `71 Secondary Group ID`, `85 Easing Rate`. The page also says: "2.2 adds a ton of new object properties. Most of the object properties can be found [here](https://flowvix.github.io/gd-info-explorer/props)." The FlowVix object explorer (`https://flowvix.github.io/gd-info-explorer/ids`) and its `objects.csv`/`schema.txt` were used for object IDs and 2.2 property names, because boomlings.dev has no object-ID table.
- `https://boomlings.dev/resources/client/level-components/level-start` - `kA36 | Spawn Group | integer | The group at which the player spawns`.
- `https://boomlings.dev/endpoints/songs/sfxlibrary` - SFX library file `https://geometrydashfiles.b-cdn.net/sfx/sfxlibrary.dat`, sounds at `https://geometrydashfiles.b-cdn.net/sfx/s{id}.ogg`.

Confirmed IDs and fields:
- Song trigger: object ID **1934**. Key `392` is the **song ID** (not a trigger ID); `406` volume, `404` speed, `432` channel, `408`/`410` start/end ms, `409`/`411` fade in/out ms, `413` loop, `595` don't reset, `399`/`400` prepare/load prepare.
- SFX trigger: object ID **3602**. Key `392` is the **SFX ID**; `404` speed, `405` pitch (semitones), `406` volume, `407` reverb, `412` FFT, `413` loop, `408`/`410` start/end ms, `409`/`411` fades, `416` unique ID, `455` SFX group, `433` preload.
- Object ID **392** is "Black Gradient Tiny Spike", **393** is "Fake Black Tiny Spike", **1817** is "Pickup Trigger", **3603** is Edit SFX, **3605** is Edit Song, **1935** is Timewarp. So the old TTG note "392" and "393/1817" were not Song/SFX trigger objects.
- Group and normal Alpha / Rotate / Move: there are **no separate "Group Alpha", "Group Rotate" or "Group Move" trigger objects** in the 2.2 object list. The triggers are **Alpha 1007**, **Rotate 1346** and **Move 901**; every one targets group `51`, so one object with that group is a single-object target and several objects with that group are a group target. Alpha fields: `10` duration, `35` opacity, `51` target group, plus common Trigger fields `11` touch triggered, `30`/`85` easing (FlowVix `@AlphaTrigger: Trigger`, which inherits `@Trigger`: `spawn_triggered 62`, `touch_triggered 11`, `easing 30`, `easing_rate 85`). Rotate fields: `10` duration, `51` target group, `68` degrees, `69` times 360, `70` lock object rotation, `71` centre/secondary group. Move fields: `10` duration, `51` target group, `28`/`29` offset X/Y (GD units, multiplied by 2 for world pixels), `58`/`59` lock to player X/Y, `30`/`85` easing.

Geometry Web reference (`skornuta/geometry-web-dash-demo`, `web-port/src/gd/triggers.ts`, live `https://geometryweb.me`): Move 901 moves a group by `MOVE_OFFSET_X/Y` (28/29); Rotate 1346 rotates around the centre from key 71 (secondary group); Alpha 1007 fades to key 35 over duration 10, a new Alpha on the same group replaces the running fade, and common Trigger easing keys 30/85 apply. Geometry Web has no Song/SFX trigger implementation, so Song/SFX used the existing TTG audio pipeline (`audio.js`) and boomlings.dev SFX library docs.

### Fix 1: Song (1934) and SFX (3602) triggers

Before (live old code from `bc39dc0`, `level.js?v=91` / `imported-levels.js?v=11`): the import allowlist had no 1934 or 3602 and `level.js` did not parse them. Serving those old scripts on the live page and importing the combined test level gave `IMPORT FAILED - COULD NOT SAVE THE LEVEL IN THIS BROWSER. THE IMPORTED LEVEL RECORD IS NOT VALID.` because both trigger objects were skipped (`song_before_old_import_dialog.png`). The old live allowlist lines were `20..28` only (no 1934/3602).

After (`7e6db69`, live versions above): importing `/tmp/gmdtests/song_sfx_test.gmd` (`Song SFX Test`, k8=0 official Stereo Madness) showed `Mapped 2 of 2 objects. Skipped 0 objects on import. Music: Stereo Madness (official song).` (`song_after_import_dialog.png`), level card `SONG: STEREO MADNESS` (`song_after_level_card.png`), and running the level showed:
- Song trigger: `window.__lastSongTrigger = {songId:10010668, channel:1, url:"https://geometrydashfiles.b-cdn.net/music/10010668.ogg", status:"playing", playing:true, plays:1, time:4.32}`; `musicKey:"song_trigger_10010668"`, `musicPlaying:true`.
- SFX trigger: `window.__lastSfx = {sfxId:1000, url:"https://geometrydashfiles.b-cdn.net/sfx/s1000.ogg", status:"ended", playing:false, plays:1, duration:4.547}`. SFX 1000 is "Rope Crackle and Lock" in `sfxlibrary.dat` (117542 bytes).
- Screenshot: `song_after_running.png` (level end effect frame, 100%; audio state is the numeric proof above).

Behaviour: Song 1934 resolves the song through the existing cache/imported-song music code (GD library IDs >= 10000000 -> GD music CDN `music/<id>.ogg`, imported custom song records -> cached playback URL, all other IDs including low Newgrounds IDs 1-23 -> Newgrounds/custom song resolver via `ImportedLevels.resolveCustomSong`); it handles channel replacement, volume, speed, start/end ms, fade in/out, loop, and don't reset. SFX 3602 uses `sfx/s{id}.ogg` with pitch `2^(pitch/12)`, speed, volume, loop, start/end ms, and fade in/out, and stops/cleans up on reset. Reverb (407), FFT (412), unique ID (416), SFX group (455) and preload (433) are documented fields but are NOT implemented; Song prepare/load-prepare keys 399/400 are also not implemented.

Audit pass (`8570778`, live `audio.js?v=10` / `game-scene.js?v=73`) live probes on `geo.wiki.gd`:
- `_resolveTriggeredSongUrl(1)` -> `https://audio.ngfiles.com/0/1_newgrounds_consin.mp3?...`; `(23)` -> `.../23_newgrounds_spooky.mp3?...`; `(10010668)` -> `https://geometrydashfiles.b-cdn.net/music/10010668.ogg`; `(0)` -> `""`. The wrong `allLevels` built-in music branch was removed.
- dontReset lifecycle: `triggerSong({songId:10010668, channel:1, dontReset:true})` played; `stopMusic(false)` (death path) kept it playing; `reset(true)` (restart path) kept it playing; `stopMusic()` (leave/menu default) gave `{playing:false, status:"stopped", isplaying:false, music:null, channels:0}`; `reset()` also stopped it. Previously `dontReset` songs kept playing in the menu and other levels.
- fadeOut: SFX `{sfxId:1000, volume:0.8, fadeOut:600}` had `fadeOut:600` in `__lastSfx`, timer active, and volume fell from 0.8 to 0.346 near the end; reset cleared active SFX to 0. Song `{songId:10010668, volume:0.8, fadeOut:600}` had target 0.64 and volume fell to 0.386 near the last 0.3 s with timer active (`fadeOut:600` in `__lastSongTrigger`).
- `node --check` passed on `audio.js` and `game-scene.js`.

Level `141161785` ("Stale 77hanz ver", `lvl_141161785.gmd`): `files/` is empty and the repo has no such file. Download attempts failed earlier (boomlings `downloadGJLevel22.php` returned 17 bytes `error code: 1005`; gdbrowser blocked by Cloudflare; browser fetch failed). The small constructed `Song SFX Test` level was used for the trigger proof above. The attached real level is checked in the follow-up below (`55a8cff`, live `imported-levels.js?v=13`): it has **no** Song (1934) or SFX (3602) triggers.

### Fix 2: Level setting Spawn Group (`kA36`)

Implementation: `_getSpawnGroupPosition()` in `level-editor.js` reads `window.settingsMap["kA36"]`, counts source level objects whose parsed group list contains that group, and accepts the setting only when the count is exactly one object. `_applySpawnGroupStart()` sets `_playerWorldX = object.x * 2`, `_state.y = object.y * 2`, snaps camera / ground tiles / camera Y, clears velocity, and fast-forwards triggers up to the spawn x. It is called on level start (when slide-in ends, `game-scene.js`) and on death restart (`_restartLevel`, after `_applyLevelStartOptions()`). Two or more objects with the group leave the normal start at x=0, y=30. Debug values are exposed on `window.__spawnGroupDebug`.

Before (old live `game-scene.js?v=70` / `level-editor.js?v=11` served from `bc39dc0` on the live page, same `spawn_one.gmd` imported): `settingsMap.kA36 = "7"`, `window.__spawnGroupDebug = null`, no `_applySpawnGroupStart` method, and restart gave `px:0, y:30, cam:-419` (`spawn_before_old_restart.png`).

After (`a7775c9`, live `game-scene.js?v=72` / `level-editor.js?v=12`):
- One object with group 7 (`spawn_one.gmd`, object ID 113 at x=120, y=45): `__spawnGroupDebug = {group:7, valid:true, count:1, x:240, y:90, objectId:113}`; during start the player spawned in the air near x=240 and landed (`spawn_one_after_start.png`); `_restartLevel()` respawn gave `px:240, y:90, attempts:2, cam:-179`. The numeric state above is the proof; `spawn_one_after_start.png` and `spawn_one_after_respawn.png` are later/completion frames and `spawn_one_card.png` is the level card.
- Two objects share group 7 (`spawn_two.gmd`): `__spawnGroupDebug = {group:7, valid:false, count:2, x:null, y:null, objectId:113}`; normal start `px:966, y:157` then after `_restartLevel()` `px:0, y:30, cam:-419`, attempts 2 (`spawn_two_after_import.png`, `spawn_two_after_restart.png`). The wrong/duplicate group was not used.

### Fix 3: Alpha (1007), Rotate (1346) and Move (901) - group targets and single-object targets

Existing code already parsed and ran the main paths of 1007/1346/901 (group transform batch, `_groupOpacity`, `_groupOffsets`, `_groupRotations`, combo sprite/collider transforms). Live testing found one real gap: Alpha 1007 did not parse key 11 (`Touch Triggered`) or keys 30/85 (`Easing`/`Easing Rate`), so a touch-triggered Alpha fired as a normal pass-by trigger; a new Alpha on the same group also did not replace the running fade.

Before (`f274657` parent live `level.js?v=92`) with `touch_alpha.gmd` (touch Alpha at x=30, y=150 / world y=300 targeting group 9; normal Alpha at x=120 targeting group 10; player at ground y=30): parsed Alpha had no `touch` field, and after passing x=60 the state was `_groupOpacity = {9:0.2, 10:0.2}`, group 9 sprite alpha `0.2` - the unreachable touch trigger fired. Both `alpha_touch_before_fix.png` and `alpha_touch_after_fix.png` are end-of-level effect frames, so the opacity/sprite values here are the proof.

After (`f274657`, live `level.js?v=93`): parsed Alpha `{x:60, y:300, g:9, op:0.2, touch:true, spawn:false, ease:0, rate:2}`; after passing, `_groupOpacity = {10:0.2}` only, group 9 sprite alpha `1`, group 10 sprite alpha `0.2` - touch trigger waits for touch, normal Alpha still fades (`alpha_touch_after_fix.png`). Code now parses `touchTriggered`, `easingType` (30), `easingRate` (85), uses `Easing.sample` in `stepAlphaTriggers`, and filters old same-group alpha tweens in `_startAlphaTriggerTween`.

After (`arm_blocks.gmd`, `level.js?v=93`; 3-block groups and 1-block groups, all triggers passed, paused at playerX 293): parsed triggers `Alpha [{x:40,g:1,op:0.2},{x:140,g:5,op:0.3}]`, `Rotate [{x:70,g:2,deg:90,center:3},{x:170,g:6,deg:90,center:8}]`, `Move [{x:100,g:4,offsetX:60},{x:200,g:7,offsetX:50}]`; final `_groupOpacity = {1:0.2, 5:0.3}`; `_groupOffsets = {4:{x:60,y:0}, 7:{x:50,y:0}}`; `_groupRotations = {2:{rad:1.5707963, centerGroupId:3}, 6:{rad:1.5707963, centerGroupId:8}}`. Sprite checks: group 1 blocks alpha 0.2, group 5 block alpha 0.3; group 2 rotated from (45,110)/(75,110)/(75,135) around centre (60,125) and sprite rotation 1.57; group 6 rotated 90 degrees around group 8; group 4 blocks moved x from 90/120/150 to 150/180/210; group 7 block moved x from 280 to 330. Screenshot `arm_after_run.png` shows the faded blocks, rotated blocks and moved blocks together in the live paused run; `arm_blocks_card.png` is the imported level card. This covers both multi-object group targets and one-object group targets for all three trigger types.

### Regression checks and limits

- Checked on live: main menu -> level select -> coming soon import page, GMD import dialogs, imported level cards, playing imported levels, Song/SFX audio state and post-audit lifecycle/fadeOut probes, Spawn Group start and restart, Alpha/Rotate/Move transforms, the Rotate 1346 path inside the Alpha/Rotate/Move test (the earlier R2 rotate test suite was not re-run this turn), and live `index.html` serves the new script versions. No new JS syntax errors (`node --check` on changed files).
- The full editor, practice-mode and music-library flows were not re-run in the first trigger pass. Quick live re-runs of those flows are recorded in the follow-up below. The preview browser is software-rendered in this VM, so live screenshots are low-FPS captures of a short test level.
- Still not checked: real-device audio output (SFX status is read from `window.__lastSfx`), and Game Center/other official levels beyond the small test levels. Geometry Web does not implement Song/SFX, so those two are checked only against the boomlings.dev docs and live TTG audio state.

### Follow-up: attached real level `lvl_141161785.gmd` ("Stale  77hanz ver")

Commit pushed to `fixes`: `55a8cff` Keep text objects (914) when importing levels. Live after this push: `imported-levels.js?v=13`, `level.js?v=93`, `audio.js?v=10`, `level-editor.js?v=12`, `game-scene.js?v=73`.

What the real level contains:
- The attached file is 11,821 bytes; `k4` is URL-safe base64 gzip, which decodes to a 71,655-byte level string with **1,603 objects** (81 unique IDs), `k2` `Stale  77hanz ver`, `k45=482872`, and no `k8`. The custom song ID 482872 is "KzX - Stalemate" by Kayoszx.
- boomlings.dev pages used in this follow-up: `https://boomlings.dev/resources/client/level-components/level-string` (object string format and property keys; it has no object-ID table and points to FlowVix for 2.2 object properties) and `https://boomlings.dev/endpoints/songs/sfxlibrary` (SFX files). Object IDs and names were read from the FlowVix GD Info Explorer object list (`https://flowvix.github.io/gd-info-explorer/ids`), the reference named by boomlings.dev. The real level has **no Song trigger 1934**, **no SFX trigger 3602**, no object with key `392`, and no object IDs 392 or 393. Object 392 is "Black Gradient Tiny Spike" and 393 is "Fake Black Tiny Spike" (not triggers). The earlier note about object 1817 was correct: **1817 is the Pickup Trigger** (`x=-18.375, y=495`; fields 80 `item_id=1`, 77 `count=1`, 449 `modifier=1`).
- Triggers that the level really contains: 1817 Pickup Trigger (1), 1812 On Death Trigger (1), 1913 Zoom Camera Trigger (8), 1914 Static Camera Trigger (3), 2066 Gravity Trigger (1), 901 Move Trigger (5), 1007 Alpha Trigger (1), 1520 Shake Trigger (10), plus 2.2 triggers that TTG does not implement: 3641 Persistent Item Setup Trigger (1), 2899 Options Trigger (1), 3006 Area Move Trigger (1), 3009 Area Fade Trigger (3), 3022 Teleport Trigger (1), 2913 Lens Circle Shader Trigger (1), 1915 No Enter Effect Trigger (2), 2062 Edge Camera Trigger (1), and 1615 Counter Label (1).
- Song/SFX result: because the level contains no 1934 or 3602 objects, neither trigger exists to fire. On live `v13`, running the imported level gave `_level._songTriggers.length=0`, `_level._sfxTriggers.length=0`, `_audio._triggeredSongChannels.size=0`, `_audio._activeSfx.size=0`, `window.__lastSongTrigger=null` and `window.__lastSfx=null`. The level's normal imported custom song works: the record has `customSongId=482872`, `songSource="Newgrounds"`, `songUrl="https://audio.ngfiles.com/482000/482872_KzX---Stalemate.mp3?f1335403418"`; the cached audio blob is 6,778,323 bytes `audio/mpeg`; `_audio._music.key` is the imported level song and `_music.isPlaying`, `isplaying()` and `_audio._musicPlaying` are `true` while the player is alive (sampled true on 3 of 12 frames before the fix and 3 of 10 frames after, false only on death frames). No Song/SFX fix was needed for this level.

Real import bug found while checking the real level and fixed (`55a8cff`; this is an import defect found during the check, not a Song/SFX trigger fix):
- `allObjects.js` marks text object **914** as `type: "trigger"` with `textObject: true`. `sanitizeLevelString` skipped every trigger ID not in `SUPPORTED_TRIGGER_IDS`, so it dropped all 8 text objects of this level (including the `Deaths` label) as "unsupported triggers". `level.js` already renders text objects through `_spawnTextObject`, so these objects should be kept. Counter Label **1615** is also typed as a trigger and stays unsupported.
- Before (`imported-levels.js?v=12`): `real_level_import_dialog_before.png` shows `Mapped 1583 of 1603 objects. Skipped 20 objects on import. Unsupported triggers skipped: 20. Skipped IDs: 3009, 1915, 2062, 2899, 3641, 1615, 914, 2913, 3022, 3006. Music: KzX - Stalemate - Kayoszx (Newgrounds).` The 20 skipped objects were 11 unsupported trigger objects + 1 Counter Label 1615 + 8 text objects 914. `real_level_running_before.png` shows the level running without the `DEATHS` label (Attempt 8, 0%).
- Fix: `sanitizeLevelString` no longer skips entries with `def.textObject`; `imported-levels.js` bumped to `v=13` in `index.html`. `node --check assets/scripts/utils/imported-levels.js` passed. The fix applies to new imports only: records imported before `55a8cff` keep their old sanitized level string (the pre-fix record `imp_mxtx4san_7ans5x` still has 1583 mapped / 20 skipped) until the file is imported again. In this browser both copies exist after the test.
- After (live `imported-levels.js?v=13`): `real_level_import_dialog_after.png` shows `Mapped 1591 of 1603 objects. Skipped 12 objects on import. Unsupported triggers skipped: 12. Skipped IDs: 3009, 1915, 2062, 2899, 3641, 1615, 2913, 3022, 3006. Music: KzX - Stalemate - Kayoszx (Newgrounds).` Object 914 is no longer skipped. The imported level has 8 text sprites (`Deaths`, `o`, `r`, `b`, `s`, `p`, `a`, `m`), `real_level_running_after.png` shows the `DEATHS` text rendered at the top of the level, and the level card is `real_level_card_after.png` (`SONG: KzX - STALEMATE - KAYOSZX`).
- Still skipped and not implemented (12 objects): 3009 Area Fade (3), 1915 No Enter Effect (2), 2062 Edge Camera (1), 2899 Options (1), 3641 Persistent Item Setup (1), 2913 Lens Circle Shader (1), 3022 Teleport (1), 3006 Area Move (1), and 1615 Counter Label (1).

Quick live re-runs on `imported-levels.js?v=13` (after the fix):
- Editor: main menu Level Editor -> Create -> `NEW` (`UNNAMED 2`) -> Edit. The editor opened with `window.isEditor=true`, `_editorTab="build"`, and placed a black block at the centre of the grid; `real_editor_after.png` shows the editor and the placed block.
- Practice mode on the real imported level: `P` set `practiceMode=true` and switched music to `StayInsideMe` (`isPlaying=true`, `musicPlaying=true`); `Z` while alive saved 1 checkpoint (`x=267.44, y=253.89` on the 1280x720 retake; an earlier run saved one at `x=233.69, y=281.47`); practice mode stayed on after death and the practice controls are visible in `real_practice_mode_after.png`.
- Music library: imported `crasher.gmd` (`k45=10010667`) through Import Level. Dialog (`real_music_library_import_after.png`): `Game Crasher 2p2074`, `Mapped 1111 of 1113 objects. Skipped 2 objects. Unsupported triggers skipped: 2. Skipped IDs: 3022. Music: Crash Test Dummy - Dark Heart (GD Music Library).` Record: `songSource="GD Music Library"`, `songUrl="https://geometrydashfiles.b-cdn.net/music/10010667.ogg"`. Playing the level gave `_music.isPlaying=true` / `isplaying()=true` in all 8 samples over 2.8 s (`real_music_library_playing_after.png`).

Limits: the level's Song/SFX trigger paths remain untested on this real level because it has none (the constructed `Song SFX Test` proof above covers them); audio playback is read from TTG audio state, not a real speaker; unsupported 2.2 triggers and Counter Label 1615 are still skipped; the test import records and created `UNNAMED 2` level exist only in the cloud preview browser profile, not in the repository.

## 15. Live regression fixes after the geometryweb renderer swap

Commits pushed to `fixes` (each deployed and checked on live `https://geo.wiki.gd`):
- `da799c7` Fix WebGL texture seams on white blocks.
- `c8c24ef` Swap prepared imported levels in place on level select.
- `7df9fe0` Harden prepared-level swap fallback and preparation failure (audit follow-up).

Live versions after the commits (read from `index.html`): `level.js?v=95`, `ui-scene.js?v=21`, `geoweb-renderer.js?v=2`, `geoweb-level-layer.js?v=9`, `game-scene.js?v=73`, `main.js?v=7`, `imported-levels.js?v=13`. Before: `level.js?v=93`, `ui-scene.js?v=19`, `geoweb-renderer.js?v=1`.

### 15.1 Thin grey outlines on white blocks (renderer seam bug)

Cause: `geoweb-renderer.js` uploaded atlas textures with `UNPACK_PREMULTIPLY_ALPHA_WEBGL=false` and used `LINEAR` filtering. At each atlas frame edge, the sampler blended opaque edge texels with the transparent `(0,0,0,0)` padding around the frame. The fragment shader then multiplied `t.rgb` by alpha again. Result: every solid deco frame such as `block005b_05_001.png` (object 955, solid white deco tile) and other atlas sprites got a dark 1-pixel fringe on each quad edge. On white tiles over a white background this fringe is a thin grey outline or grid seam; adjacent tiles make dashed grid lines. The alpha trigger was not the cause.

Fix (`da799c7`): upload textures premultiplied (`UNPACK_PREMULTIPLY_ALPHA_WEBGL=true`) and use premultiplied RGB in the shader (`t.rgb * vColor.rgb * alpha`, alpha `t.a * alpha`). Normal and additive blending, glow, and per-vertex tint stay the same.

Live proof (probe `White Solid Probe`: white `game_bg_13` background, object 955 solid white and green deco tiles, one large white rectangle, alpha-trigger groups 5 and 6):
- Before (`regression2_before_v1_white_seams.png`, same live page with the `geoweb-renderer.js?v=1` body served for that page request): the white 3x3 tile grid and the large white rectangle show thin grey outlines; green tiles show dark seams.
- After (`regression2_after_v2_white_clean.png`, live `v=2`): white tiles and rectangle are pure white with no outline; green tiles are clean.
- Alpha trigger path (`regression2_before_v1_alpha.png`, `regression2_after_v2_alpha.png`): after `checkAlphaTriggers` + `stepAlphaTriggers`, group 5 opacity 0.5 gives all sprites `alpha=0.5` and a uniform 50% result, group 6 opacity 0 gives all sprites `alpha=0` (hidden). The 0.5 group renders clean with no seams.
- Other levels: built-in Stereo Madness plays and renders normally on `v=2` (`regression1_after_builtin_play.png`); old-style object 1 blocks and object 90 outline blocks keep their normal textures in the probe.
- Limit: the original Apple Pro Max imported record was already gone from this browser's IndexedDB and is not in the repository, so Apple Pro Max was not replayed. The probe uses the same solid deco frames that produce the Apple 42.75% lines; the earlier `geoweb_stage1_apple_running.png` (6%) shows the same atlas-edge grid seams.

### 15.2 Custom level arrow lag and home page flash (level select)

Cause: `_prepareImportedLevelForScene` restarted the whole scene when the selected imported level changed from one loaded prepared level to another. The restart rebuilt the home menu, showed it while `_openLevelSelect()` faded through black, then reopened level select. Capture: about 0.7 s frozen old card, about 0.7 s home menu, black frame, then new card.

Fix (`c8c24ef`, hardened in `7df9fe0`): `loadLevel` records the level-owned scene and container children. `LevelObject.resetForReload()` destroys only those owned children, the end portal and the old ground tiles, keeps other children (`_glitterEmitter`, `_attemptsLabel`), and copies fresh `LevelObject` state onto the same object. Cleanup errors are collected and thrown so the restart fallback can run. `_applyPreparedImportedPresentation()` creates a fresh `ColorManager` before applying the new level colors. `_prepareImportedLevelForScene` keeps the old loaded level until the next imported level is prepared, then swaps in place; a failed preparation leaves the old level intact. The restart fallback clears `window.settingsMap` so the new scene loads the imported level string. Play still uses the ready prepared level with `_instantLevelStart`.

Live proof:
- Custom levels before (`regression1_before_switch_sheet.png`, live `ui-scene.js?v=19`): frames 0-11 old card, 12-18 home menu, 19 black, 20+ new card.
- Custom levels after (`regression1_after_switch_sheet.png`, live `ui-scene.js?v=20`): frames 0-9 old card, 10-14 card slide directly to `WHITE PROBE 2`, frames 15+ new card; no home menu and no black frame. `_levelSelectOverlay` stays open, `_menuActive=true`, `_preparedImported.id` becomes White Probe 2 with `status="ready", levelLoaded=true`, `_glitterEmitter` stays in `_level.additiveContainer` and `_attemptsLabel` stays in `_level.topContainer`.
- Measured on live: White Probe to White Probe 2 is ready in 682 ms, White Probe 2 to White Probe is ready in 574 ms (50 ms polling); card screenshot `regression1_after_custom_card.png`. Play White Probe 2 after the swap (`regression1_after_custom_play.png`): call returns in 209 ms, `_menuActive=false`, `_geowebLayer.active=true`, player moves, level renders. Play White Probe works too.
- Built-in pages: real arrow clicks on Stereo Madness to Back On Track to Stereo Madness keep the overlay open and change the card in 112 ms and 223 ms (two `requestAnimationFrame` samples). Screenshot `regression1_after_builtin_arrow.png`; Stereo Madness Play after the arrows starts and renders (`regression1_after_builtin_play.png`).
- Audit recheck on `level.js?v=95` / `ui-scene.js?v=21`: built-in arrows 95 ms / 194 ms; White Probe to White Probe 2 ready in 957 ms (50 ms polling); rapid back-and-forward arrows end on White Probe 2 with `_level._loadedImportedId` set to White Probe 2 in 236 ms; Play White Probe 2 starts in 237 ms with `_geowebLayer.active=true`. Forced `resetForReload` failure leaves the old level loaded while the card shows White Probe 2; pressing Play falls back to a scene restart and starts White Probe 2 with `window.settingsMap.kA6="1"`, `_menuActive=false`, `_geowebLayer.active=true`.
- Limits: the original Apple Pro Max record and real multi-thousand-object imported levels are not available in this browser or repository, so the swap proof uses small probes; Back on an imported card and Delete Imported Copy still restart the scene when a prepared level exists.

Screenshots in this section:
- `regression1_before_switch_sheet.png`, `regression1_after_switch_sheet.png`, `regression1_after_custom_card.png`, `regression1_after_custom_play.png`, `regression1_after_builtin_arrow.png`, `regression1_after_builtin_play.png`.
- `regression2_before_v1_white_seams.png`, `regression2_after_v2_white_clean.png`, `regression2_before_v1_alpha.png`, `regression2_after_v2_alpha.png`.

## 16. Outline objects, 2.2 triggers, break particles, level select and optimisation

Commits pushed to `fixes`:
- `b3eb38f` Fix outline object child transforms and hide invisible outlines in play
- `a7253ca` Add 2.2 area, teleport, options, camera edge, lens and counter label triggers
- `7899912` Centre block break particles on the drawn block sprite
- `424439f` Keep the level-select slide smooth
- `42b4a09` Add frame skip and draw player layers in the WebGL batch

Live versions checked on `https://geo.wiki.gd` after the last push: `allObjects.js?v=18`, `imported-levels.js?v=14`, `level.js?v=98`, `ui-scene.js?v=23`, `geoweb-renderer.js?v=3`, `geoweb-level-layer.js?v=12`, `game-scene.js?v=76`.

### 16.1 Line collision objects in Stale 77hanz ver (141161785)

Cause: outline children in `allObjects.js` lacked full child `rot`/`scaleX`/`scaleY`, and `level.js` rejected negative child scale. Hidden `invisibleOutline_*` helper objects were also being spawned into gameplay. Fix: complete child transforms and frames, allow mirrored child scale, and keep `invisibleOutline_*` objects and special blocks editor-only.

Live proof (`b3eb38f`, route-served live test with the local files): re-imported `lvl_141161785.gmd` gives a 71654-byte record with `skipped: []`. At `x = 2760` outline objects draw with full frames; `_invisibleBlockEntries.length === 0`; six `invisibleOutline` sprites exist in the editor data but are hidden in play. Screenshot `outline_stale_x2760_after.png`. Limit: checked this level's outline objects and frame renders, not every object id in the game table against boomlings.dev.

### 16.2 Area triggers and skipped 2.2 triggers

Added to import support: 1615, 1915, 2062, 2067, 2899, 2913, 3006–3015, 3017–3024, 3641. Implemented area fade/move/rotate/scale/tint (edit, enter and stop variants), teleport, camera edge bounds, options, persistent items, no-enter-effect, lens overlay and Counter Label 1615. Also fixed `parseLevel` stripping a trailing NUL so built-in level files such as `22.txt` (`A==\x00`) load.

Live proof (`a7253ca`, route-served live test): re-imported 141161785 changed from 9 skipped triggers to `skipped: []`. At start the loaded level has 4 area triggers (3 active), 1 teleport, 1 camera edge, 1 options, 1 persistent item, 1 lens, 2 no-enter and 1 counter label showing `1`. Step test: area 3006 (group 8, inwards, moveDist 21) moved 34 of 294 sprites with a visible offset up to 33.9 px; area 3009 (group 4) changed alphas (about 0.11–0.84). Teleport fired at world x 5160 and moved the player to the group 10 target at 5160. Built-in levels 21 and 22 load with the new triggers; level 22 loads area 7, edit 1, camera-edge 4, options 10, lens 9, no-enter 4, pickups 3 and counters 2; level 21 loads a counter label showing `0`. Screenshots `triggers_stale_start_after.png`, `triggers_builtin_level21_after.png`. Limits: lens is an approximate ring/sheen, not real refraction; not every trigger variant was stepped in every direction.

### 16.3 Block break particles

Cause: `_breakblock` spawned debris at the raw collider point and added 5 px below the block centre; blocks with a visual offset were further off. Fix (`7899912`): debris now uses the rendered sprite's world position plus its visual offset, with the collider as fallback.

Proof: on a test level with one breakable block (object 143) at world x 640, the emitter before the fix was at `(640, 405)` while the block centre was `(640, 400)`; after the fix the emitter is at `(640, 400)` and matches the block sprite. Screenshot `break_after_aligned.png` shows a red particle burst centred inside the block. Limit: checked the breakable-block path on the test level and built-in breakable blocks, not a long gameplay video.

### 16.4 Level select slide and stutter

Cause: the level-select overlay kept rendering the covered menu scene and running its camera/rainbow/ground updates; `drawOverlay` drew 60 fullscreen strips; `refreshDots` destroyed and recreated up to 28 graphics objects on every page switch; and imported-level preparation/loading (`loadLevel`, measured 57–105 ms) ran during the card slide.

Fix (`424439f`): hide all scene objects beneath the opaque overlay and restore them on close; skip the hidden menu animation while the overlay is open; draw the overlay gradient as one quad; reuse dot graphics; defer imported-level preparation until the slide settles and wait for the slide to finish before rebuilding the prepared level.

Measurements in the headless software renderer (1280x720):
- Level-select idle frames: about 86–98 ms before, about 48–55 ms after (menu baseline about 44 ms).
- Built-in page switch after: frames average 54–55 ms, worst 66–94 ms, no spike over 150 ms.
- Imported page switch after: slide frames average 52–55 ms; preparation starts after the slide settles (marks at about 650–730 ms) and the ready state follows about 110–130 ms later; the single load frame was 108–127 ms instead of blocking the slide (before: 162–202 ms on the switch frame during the slide).
- Play on the prepared imported level after: `_startImportedLevelFromList` returns in 21 ms, closes the overlay, `_menuActive=false`, `_geowebLayer.active=true`, player moves, loaded id `imp_mxw3nt1u_n0k4sw`.
Screenshots: `levelselect_after_custom_card.png` (real imported record `imp_mxw3nt1u_n0k4sw`, Stale 77hanz ver), `levelselect_after_custom_play.png`. Limits: numbers are from software rendering in this workspace; real hardware was not measured. Loading the prepared imported level still causes one short hitch after the card settles.

### 16.5 Optimisation work

Done (`42b4a09`):
- Frame skip: when a frame takes more than 60 ms, `_quantizeDelta` catches up at most 12 physics steps (50 ms) and drops the rest of the delta buffer. Probe: `16.67 ms -> 1 step`, `120 ms -> 3 steps, buffer 0, skip count +1`, then `16.67 ms -> 1 step`. The automatic 480p drop is kept: forced test changed the canvas and WebGL layer from 1138x640 to 854x480 and back to 1138x640.
- Player icon layers: visible Player 1 and Player 2 icon layer images are hidden from Phaser and drawn in the same WebGL batch after level art and ground. Verified on Stereo Madness and a test level: two visible icon layers are hidden from Phaser and the cube renders in the WebGL layer at the player position; no page errors. Screenshots `optim_builtin_before_phaser_player.png`, `optim_builtin_after_webgl_player.png`, `optim_player_webgl.png`.
- Static sprite cache: `_drawSprite` reuses the computed quad transform, tint, alpha, blend and flip data when the sprite and container inputs did not change, and skips `cos`/`sin` when rotation is zero. The cache key includes the sprite's own alpha, so alpha triggers and area fades still update the WebGL layer (probe: sprite alpha 1 -> 0.5 changed the cached draw alpha from 1 to 0.5).
- Particles: particle emitters in the level containers, top/additive containers, scene root and up to two nested scene containers are hidden from Phaser and their alive particles are drawn in the WebGL batch at the emitter depth order. Particle simulation stays in Phaser. Verified on Stereo Madness and the test level: 18 emitters hidden, trail particles and the death burst render, the player cube stays above trail particles, and no page errors. Screenshots `optim_player_webgl.png`, `optim_particles_after.png`.
- Audit follow-up: fixed the quad-cache alpha miss above and fixed a tap on an imported card setting the slide flag without a slide (which could make Play wait for the slide to end). A plain tap now clears the slide flag and releases preparation before Play runs.

Left for later:
- geometryweb's own loader/object-data path and full shared static-section vertex-buffer batching were not ported; only the player layer port, particle draw port, frame skip and per-sprite quad cache above were added.
- Because the player and particles now draw on the WebGL canvas below the Phaser canvas, Phaser-drawn graphics and top-container objects always render above them.
- Not re-tested after the optimisation change: editor, practice mode, dual mode, every trigger, and imported playback in a full run.

Screenshots in this section: `outline_stale_x2760_after.png`, `triggers_stale_start_after.png`, `triggers_builtin_level21_after.png`, `break_after_aligned.png`, `levelselect_after_custom_card.png`, `levelselect_after_custom_play.png`, `optim_builtin_before_phaser_player.png`, `optim_builtin_after_webgl_player.png`, `optim_player_webgl.png`, `optim_particles_after.png`.

## 17. Apple Pro Max lag and seams, duration -1, Spawn Group, delete-all button

Commits pushed to `fixes`:
- `7463713` Fix seams in WebGL level renderer
- `f4c88bb` Fix Apple Pro Max lag and frame skip sync
- `d4ccf1d` Support duration -1 and scale trigger
- `effc832` Fix Spawn Group for any group size
- `2d5c5a2` Remove menu social links and add custom level delete button
- `4fd9d3a` Bump script versions and add section 17 proof
- `360a488` Fix audit gaps for negative durations, scale options and delete-all storage

Live versions checked on `https://geo.wiki.gd` after the final push: `imported-levels.js?v=16`, `triggers.js?v=10`, `level.js?v=100`, `audio.js?v=11`, `level-editor.js?v=13`, `ui-scene.js?v=25`, `geoweb-renderer.js?v=4`, `geoweb-level-layer.js?v=13`, `game-scene.js?v=77`.

### 17.1 Apple Pro Max lag and frame skip sync

Cause: `_drawDynamicLayer` walked every container in the level on each frame. For the real Apple Pro Max level (64,622 objects) this scanned the full sprite tree. Fix: a shallow scan that never enters level art containers, plus level-owned emitter lists and a guard on emitters that left the scene.

Measured on the real Apple Pro Max level in the workspace browser (software rendering, 1138x640, natural run from x 8500 to 17000):
- Dynamic layer scan: before `1.38 ms` average, `1.8 ms` p95; after `0.13 ms` average, `0.2 ms` p95 (about 10x faster).
- Full WebGL layer render: before `3.27 ms` average, `5.1 ms` p95; after `2.0 ms` average, `3.4 ms` p95.
- rAF frame rate in the VM was 45.8 FPS for both builds, with frame p95 33.4 ms for both. The 17 FPS report came from the user's hardware, which was not measured here.

Frame skip cause: a frame longer than 60 ms was capped at 12 physics steps (50 ms) and the rest was dropped, so game time ran slower than audio on slow frames. Fix: a frame up to 60 steps (about 250 ms) simulates the full delta; only a frame longer than 60 steps drops the excess backlog. Probe after the fix:
- `16.67 ms -> 4 steps, 16.7 ms simulated`; `58.8 ms -> 14 steps, 58.3 ms`; `70 ms -> 17 steps, 70.8 ms`; `120 ms -> 29 steps, 120.8 ms`; `240 ms -> 58 steps, 241.7 ms`; `260 ms -> 60 steps, 250 ms, skip count 1`; `300 ms -> 60 steps, 250 ms, skip count 1`.
- Ten frames at 58.8 ms (17 FPS) simulate 587.5 ms of game time in 588 ms of real time with skip count 0.
Limit: the 250 ms drop threshold is a deliberate cap for extreme stalls (under 4 FPS); the VM frame rate was the same before and after, so real-hardware FPS was not verified.

### 17.2 Seams in Level art

Cause: `geoweb-renderer.js` used raw frame UV edges with LINEAR filtering, so atlas neighbours bled into each quad edge. Fix: inset frame UVs by half a texel, the same method as `main.js` `insetFrameUVs`; full-texture frames are not inset.

Proof on the real Apple Pro Max level (natural run, no teleport):
- 24.50%: before shows seam lines on the red shape; after has clean edges. `apm_245_before_seams.png`, `apm_245_after_clean.png`, `apm_245_after_clean_zoom.png`.
- 42%: before shows seam lines on the green arrows; after has clean edges. `apm_42_before_seams.png`, `apm_42_after_clean.png`, `apm_42_after_clean_zoom.png`.
- Blast Processing (built-in `level_17`) at 4.12%: clean blocks, no seam lines. `blast_processing_4pct_after.png`.
Limit: visual check was on these two levels at these positions, not on every object atlas frame.

### 17.3 Duration -1

Helpers: `triggerIsInfinite` (value `=== -1`), `triggerIsDisabledNegative` (value `< 0` and not `-1`), `triggerProgress` (`-1` gives unbounded elapsed seconds), `triggerSample` (unbounded linear for `-1`), `triggerSampleClamped` (stops at 1 for `-1`).

Probe (synthetic level, local scripts, fresh page):
- Move `-1`: dx 5 at 0.5 s, 10 at 1 s, 20 at 2 s, still active. Move `-2`: dx 0. Move 0.5 s: dx 10 at end.
- Rotate `-1`: 45, 90, 180 degrees at 0.5, 1, 2 s, still active.
- Alpha `-1`: group opacity 0.75, 0.5, 0.5 at 0.5, 1, 2 s, still active. Scale `-1`: scale 1.5, 2, 2; reset restores 1.
- Camera zoom `-1`: 1.5, 2, 2, active. Lens strength `-1`: 1, 2, 2, active. Shake `-1`: end time is Infinity.
- Area 3006 move `-1`: dy 10 at 0.5 s, about 19.3 at 1 s, about 37.4 at 2 s. Area 3009 fade `-1`: `_eeAreaOpacity` 0.75, 0.5, 0.5. Area 3007 rotate 1 s: 45, 90 degrees. Area 3008 scale `-1`: 1.5, 2, 2.
- Colour `TriggerStepper` `-1`: linear, stops at 255, never done. ColorManager opacity `-1`: 0.875, 0.75, 0.5, active. Colour `-1` does not pre-write the target: trigger keeps the old colour (white), 250 ms gives (191,255,191), and at the end gives (0,255,0).
- Other negative values: ColorManager `triggerColor` with `-2` keeps colour and opacity unchanged and adds no opacity action; `TriggerStepper(-2)` keeps the old colour; Follow `-2` and FollowPlayerY `-2` parse as `-2` and start no active tween; Follow/FollowPlayerY `-1` start and stay active.
- Scale trigger 2067 was added: parse, start, step, touch and reset, with center-group support, `onlyMove` and `relativeScale`. Probe: `onlyMove=1` with scale 2 and center group 6 left sprite scale at 1 and moved x from 640 to 480 (expected 480); `relativeScale=1` with 1.5 twice gave 1.5 then 2.25; absolute 0.5 with center group moved x 640 to 820 and set scale 0.5; reset restored scale 1 and x 640. `resetScaleTriggers` runs in the four reset paths.

Limit: tested one synthetic case per trigger type, not every trigger variant.

### 17.4 Spawn Group (level option kA36)

Cause: `_getSpawnGroupPosition` handled only group sizes 1 and 2. Fix: collect all objects in the group, pick a random candidate and set its x/y; debug data is in `window.__spawnGroupDebug` (`group`, `valid`, `count`, `candidates`, `x`, `y`, `objectId`).

Proof:
- Group 36 with 3 objects: `{valid:true,count:3,candidates:3}`; picks vary between (200,100), (600,120), (1000,140); `_applySpawnGroupStart` sets player x/y and camera.
- Imported synthetic level `imp_spawn_int` (3 group-36 blocks, `kA36=36`): start from level select, 4 restarts, practice restart and practice start from level select all give `{valid:true,count:3,candidates:3}` with random picks and no page errors.
Limit: tested group size 3 and the 1/2-object paths; larger groups use the same random-candidate loop but were not each tested.

### 17.5 Area trigger family

See 17.3 for the `-1` results. Also verified: area fade opacity is clamped to `[0,1]`; alpha, scale, camera and lens bounded values clamp at 1 and stay active. A fresh import of `lvl_141161785.gmd` loads 1603 objects, 0 invisible block entries and 1 counter label. Built-in levels 21 and 22 load their area, edit, camera-edge, options, lens, no-enter, pickups and counter objects (section 16.2).

### 17.6 Menu social links and Coming Soon delete button

Social links: the icon definitions and images were removed. `_socialIcons` is an empty array; probe at the main menu: `icons: 0`, `visible: 0`, `interactive: 0`.

Fire button: only on the Coming Soon page, top left, at (116,48), 54 px high, frame `Fire_02_looped_006.png`, tint `0xff9a20`. Probe: `coming: true`, `visible: true`, size 33x59; hidden on normal level-select pages. Screenshot `comingsoon_fire_icon.png`.

Dialog and delete (real mouse clicks):
- Click fire: dialog text is exactly `["Are you sure you want to delete all custom levels?", "No", "Yes"]`. Screenshot `comingsoon_delete_dialog.png`.
- No closes the dialog only: all 28 levels stay and the page stays on Coming Soon.
- Yes runs `ImportedLevels.removeAll`: it clears IndexedDB `levels` and `prepared`, all imported `SongDB` keys, and the localStorage prefixes `bestPercent_`, `practiceBestPercent_`, `gd_secretCoins_`, `gd_userCoins_`, `levelAttempts_`, `levelJumps_`, `levelDeaths_`, `viewedLevel_` and `ttg_persistItem_` for imported IDs, plus imported IDs in `gd_completedSet` and `gd_completedLevels`. Built-in data stays. Probe: `levelsCount: 0`, `viewedLevel_imp_del_test` null, `viewedLevel_level_1` stays, `ttg_persistItem_imp_del_test_7` null, `ttg_persistItem_level_1_7` stays, imported `bestPercent_*` null, `bestPercent_level_1` stays, `gd_completedSet` becomes `["level_1","level_2"]`, `gd_completedLevels` 2, imported song keys gone and `keep_builtin_song` stays, overlay returns to Coming Soon (`level_21`). If `SongDB.deleteImportedAudio` fails, the error propagates: the dialog shows Delete Failed and the level record stays. Screenshots `comingsoon_before_click.png`, `comingsoon_after_delete.png`.
Limit: the dialog is a 2-button confirm using `_showImportDialog`; the delete runs on the imported-level stores only, not other site storage.

### 17.7 Re-checks of earlier fixes

- Break particles: synthetic breakable block 143 at world (640,400), `_breakblock` returns true, two emitters are in `topContainer` at (640,400), alive particles 7 and 13; WebGL `_drawEmitter` draws both at depth 1014. `_drawDynamicLayer` scans direct children of `topContainer`, so these emitters stay visible with the new shallow scan.
- Counter label: synthetic object 1615 with item 5 shows `0`, then `_setItemCount(5,7)` changes the sprite text and stored text to `7`.
- Stale 77hanz ver: fresh load of `lvl_141161785.gmd` gives 1603 objects, 0 invisible block entries, 1 counter label, no page errors.
- Level-select slide: `rightbuttoncallback()` switches cards while the overlay stays open; earlier slide proof in section 16.4 still applies.

Screenshots in this section: `apm_245_before_seams.png`, `apm_245_after_clean.png`, `apm_245_after_clean_zoom.png`, `apm_42_before_seams.png`, `apm_42_after_clean.png`, `apm_42_after_clean_zoom.png`, `blast_processing_4pct_after.png`, `comingsoon_before_click.png`, `comingsoon_delete_dialog.png`, `comingsoon_after_delete.png`, `comingsoon_fire_icon.png`.

## 18. Imported GD 2.2 levels, custom song lookup, Skeletal Shenanigans playback and fire button

Commits pushed to `fixes` for this job:
- `5892558` Keep all valid GD objects on import and harden custom song lookup
- `dc947e8` Give the Coming Soon delete-all button a round fire icon
- `2590ed4` Make Spawn Triggered triggers one-shot like GD
- `fca92d4` Add section 18 proof for import, song lookup, spawn triggers and fire button
- `a8743e5` Validate playable song URLs before caching and honor force refresh (audit follow-up, `imported-levels.js?v=18`)
- README corrections from the audit: the commit that adds this text.

Live versions checked on `https://geo.wiki.gd` after the last push (curl of `index.html` and browser resource entries): `imported-levels.js?v=18`, `level.js?v=101`, `ui-scene.js?v=26`, `loading-screen.js?v=12` (unchanged: `audio.js?v=11`, `game-scene.js?v=77`, `level-editor.js?v=13`, `geoweb-level-layer.js?v=13`). The live runs in 18.1-18.5 were made on `imported-levels.js?v=17`; 18.2 lists the re-check on `v=18`.

### 18.1 Import keeps all valid GD objects

Cause: `sanitizeLevelString` skipped every trigger ID that was not in an old supported-trigger list, even when the ID exists in `allobjects()` (for example Keyframe 3032 x2201 and Event 2065 x1842). On Skeletal Shenanigans this dropped 4,523 valid objects (75,972 of 80,495), so the imported level was not the real level.

Fix: keep every object whose ID is in `allobjects()`; only unknown IDs, secret coins (142) and extra user coins (1329 after the first 3) are still skipped.

Live proof (`imported-levels.js?v=17`, fresh headless Chromium at 1138x640, real network): importing `Skeletal_Shenanigans.gmd` on `https://geo.wiki.gd` finished in 2.96 s with the dialog `["Level Imported","Skeletal Shenanigans","Mapped 80495 of 80495 objects.","Skipped 0 objects on import.","Music: Slash Inferno - Teminite (Newgrounds).","OK"]`, no prompt, and record `mapped=80495`, `skipped=0`, `levelString` length `9,896,660` (`skeletal_import_after.png`; before: `skeletal_import_before.png`, 75,972 of 80,495, 4,523 skipped, 4,523 unsupported triggers, silent). Limit: IDs missing from the `allobjects()` table are still skipped as unknown.

### 18.2 Custom song lookup (Newgrounds IDs)

Cause: resolution depended on the GD API (boomlings is CORS-blocked from the game origin and the Netlify relay is dead) plus one reader call, so one blocked or rate-limited source left song 1382827 unresolved and silent.

Fix: `resolveCustomSong` now races the GD API lookup (boomlings + relay), the jina reader (`https://r.jina.ai/<translate URL>` with `X-Respond-With: html`), `proxy.cors.dev`, `cors.page`, `cors.tools` and `allorigins`; `firstValidLookup` returns the first non-empty result and writes it to `localStorage` `ttg_customSongCache_v1`. Song triggers (1934) reuse one in-flight lookup per ID and a failed lookup is remembered as a miss for 60 s, so repeated triggers cannot flood the network. `ImportedLevels.removeAll` (delete-all) clears the song cache, pending lookups and miss state, and an in-flight lookup cannot write the cache after a delete-all. An import calls `resolveCustomSong(id, { force: true })`, which skips a cached entry and asks the sources again. A lookup result is accepted only after `probeAudioUrl` confirms that the URL loads audio metadata: a dead URL from one source is rejected and the race waits for the next source, and only a playable URL is cached. If delete-all runs while a lookup is in flight, its failure is not recorded as a miss either.

Proof:
- Live (`v=17`): fresh Skeletal import resolved song 1382827 in the same 2.96 s import to `https://audio.ngfiles.com/1382000/1382827_Slash--Inferno.mp3?f1734707422`, name `Slash Inferno`, artist `Teminite`, source `Newgrounds` (dialog line above). No song prompt appeared.
- Re-check on live `imported-levels.js?v=18` (fresh profile, `verify_live_v18.json`): direct `resolveSongForImport` calls on `https://geo.wiki.gd` returned 482872 in 1.67 s and 1382827 in 1.29 s with the same URLs above and cached both; a fresh Skeletal import in the same page (the cache already held 1382827, so the forced lookup ran again) finished in 4.33 s with dialog `["Level Imported","Skeletal Shenanigans","Mapped 80495 of 80495 objects.","Skipped 0 objects on import.","Music: Slash Inferno - Teminite (Newgrounds).","OK"]`, record `imp_mxwkpb8z_79pfje`, `levelString` length 9,896,660, `songUrl=https://audio.ngfiles.com/1382000/1382827_Slash--Inferno.mp3?f1734707422`, no dialogs.
- Local contract checks (`verify_lookup_fix.js`, jina routed, proxies 429, boomlings 403): (A) jina HTML pointing at a 404 `482872_auditdead.mp3` → `resolveSongForImport(482872)` returned `unresolvedSongId:"482872"` after 1 audio probe and `ttg_customSongCache_v1` stayed `null`; (B) jina with the real page → resolved in 1.37 s and cached `KzX - Stalemate`; (C) with a poisoned cache entry (`name:"AUDIT CACHED"`, `?poison=1`), non-forced `resolveCustomSong(482872)` returned the cached entry, while forced `resolveSongForImport` made 1 new jina request, returned the real song and replaced the cache entry; (D) a failed lookup for 999002 that was in flight during `removeAll()` did not leave a miss: the next non-forced `resolveCustomSong(999002)` made a new request (`jina:999002:GET` 1 → 2).
- Local Chromium against the local server (`http://127.0.0.1:3002`, jina routed to the captured Newgrounds HTML, the three CORS proxies answering 429, allorigins and boomlings failing): Stale 77hanz ver (`real141161785.gmd`) resolved 482872 to `https://audio.ngfiles.com/482000/482872_KzX---Stalemate.mp3?f1335403418`, dialog `["Level Imported","Stale  77hanz ver","Mapped 1603 of 1603 objects.","Skipped 0 objects on import.","Music: KzX - Stalemate - Kayoszx (Newgrounds).","OK"]`, in 2.68-3.15 s. Skeletal resolved 1382827 in 3.25-3.56 s.
- Request counts for one local Skeletal run (import + 35 s of play, 54 heartbeat samples, repeated attempts): `resolveCustomSong(1370030)` was called 32 times but `jina:1370030` got 1 request, CORS proxies got 9 GETs, boomlings 2 POSTs and `jina:1382827` 1 request (the import). `verify_all` calls and the live run (60 calls) show the same single lookup round per page.
- Environment note from the workspace VM: `r.jina.ai` answered 1382827 in 0.24 s and 482872 in 1.27 s; `proxy.cors.dev`, `cors.page`, `cors.tools` returned 429 and allorigins returned 500, so on live the jina reader is currently the main working source. If jina also fails, the other sources are tried before the import reports the song unresolved.
Limit: only song IDs 1382827, 1370030 and 482872 were exercised; the proxy sources were rate-limited from this VM IP and could not be checked end to end here.

### 18.3 Skeletal Shenanigans playback freeze and Spawn Triggered triggers

Cause (found in this job): Skeletal Shenanigans has 10 Song triggers (1934): 6 are Spawn Triggered in group 1754 (four for song 1370030, two for song 1382827), and 4 sit at x = 12945+ without a group. Group 1752 contains Spawn trigger 1268 at x = -0.5 that targets group 1752 itself (delay 0) and one that targets group 1754 (delay 0). Our spawn code re-ran Spawn Triggered triggers every time a group was spawned and also processed spawns queued during the same step (up to 256 iterations per physics substep, 240 substeps/s). The level therefore re-activated group 1754 and its Song triggers endlessly: `resolveCustomSong(1370030)` was called 13,724 times in 14 s (about 1,700/s), each call started its own network lookups (GD API, reader and, after `5892558`, the CORS proxies), and the transform system was flooded; the page stopped answering in the cloud browser and in local Chromium.

Fix (`2590ed4`): `_makeTriggerBase` parses Multi Activate (key 104, absent on every Skeletal trigger so all are one-shot). Spawn Triggered triggers are recorded in `_spawnedOnce` and do not fire again unless Multi Activate. `stepSpawnTriggers` first collects the spawns that are due, then activates them, so spawns queued by that activation wait for the next step. `resetSpawnTriggers` clears `_spawnedOnce`, so a new attempt re-arms all triggers.

Proof:
- Gate test (local Chromium, Skeletal loaded, scene paused, `_spawnedOnce` cleared to simulate a fresh attempt): calling `_activateSpawnedGroup(1752)` three times in one tick queued only `[1754, 1752]` (2 spawns, not 6); the first `stepSpawnTriggers(0.001)` queued 8 spawns (group 1754's spawn triggers) and made 4 `resolveCustomSong(1370030)` calls; the next 12 `stepSpawnTriggers(0.001)` calls left pending spawns `[0,0,0,0,0,0,0,0,0,0,0,0]` and the lookup count stayed 4. `_spawnedOnce` was 100 after the drain. Before the fix the same group kept re-queueing 1752 up to the 256 guard every substep.
- Local full run (software WebGL, 2 cores): Skeletal started and ran for 35 s with 54 heartbeat samples at about 7 FPS (the browser stayed responsive throughout; before the fix the same run stopped answering); screenshots `skeletal_running.png` (local) and `skeletal_live_playing.png` (live).
- Live run (`level.js?v=101` on geo.wiki.gd): level loaded 69,456 sprites, `_spawnedOnce` 100, `_activeSpawnDelays` 0 while alive, 7-9 FPS in software rendering, 84 heartbeat samples over 43 s with no freeze; 305 frames advanced. `resolveCustomSong` was called 60 times over ~12 attempts, but the live page made only one lookup round for 1370030 (`jina` 2 GETs total = import 1382827 + 1370030, `corsproxy` 11 requests, `boomlings` 2, `ngaudio` 4).
Limit: measured in headless Chromium with software WebGL at 1138x640 (7-9 FPS); FPS on a real phone was not measured.

### 18.4 Music playing proof

- Local Chromium, Skeletal: while the player was alive, `_audio.isplaying()` was `true`, `_audio._music.isPlaying` was `true`, `_audio._music.key` was `"song_trigger_1382827"`, the audio element was not paused, `src` was `https://audio.ngfiles.com/1382000/1382827_Slash--Inferno.mp3?f1734707422`, and `currentTime` advanced `0.318528 -> 1.211320` in 0.80 s. `window.__lastSongTrigger` (song 1382827, `_music` is channel 1) was `{songId:1382827, channel:1, status:"playing", playing:true, plays:1}`; the projection logged in the heartbeat/sample (`{id, status, playing, plays}`) was `{id:1382827, status:"playing", playing:true, plays:1}`. Heartbeat samples at x = 73, 200, 421 show main music `pl:true, mi:true` and the Song trigger changing `loading -> playing`, then stopping only on death at x = 488 (no jump input).
- Live (`geo.wiki.gd`, `imported-levels.js?v=17`, `level.js?v=101`): at x = 288, `isplaying:true`, `musicIsPlaying:true`, `_music.key="song_trigger_1382827"`, audio not paused, `currentTime=0.353591`, source `blob:https://geo.wiki.gd/...` (cached audio copy); the projection of `window.__lastSongTrigger` in the first sample was `{id:1370030, status:"playing", playing:true, plays:1}`. The last 5 of the 84 heartbeat samples over 43 s show the cycle near death: x=234 `song 1370030:loading, pl:true, mi:true`; x=348 and x=473 `song 1370030:playing:P, pl:true, mi:true`; x=488 `song stopped, pl:false, mi:false`. Live also resolved song 1370030 through the CORS proxies and played it (the original Song trigger in group 1754); the last `window.__lastSongTrigger` value is for song 1370030. The 0.85 s second audio sample was already stopped because the player died at x = 488 before the sample.
- Legacy record upgrade: a stored record with `songUrl:""`, `songName:""`, `customSongId:482872` (id `imp_legacy_test`) started by `_startImportedLevelFromList` was upgraded through `resolveSongForImport -> resolveCustomSong(482872, {force:true})` to `songUrl=https://audio.ngfiles.com/482000/482872_KzX---Stalemate.mp3?f1335403418`, `songName="KzX - Stalemate"`, `songSource="Newgrounds"`; Stale 77hanz ver loaded 1,553 sprites and started (`done:true`). `isplaying()` and `_audio._music.isPlaying` were true on 3 heartbeat samples from x = 99 to x = 356 with `_music.key="imported_song_imp_legacy_test"`, then false after the player died at x = 356 (`legacy_stale_running.png`).
Limit: the live audio time-progress sample was missed on death (0.35 s already playing, blob source); the advancing `currentTime` measurement is from the local Chromium run with the same file URL, and the live run proves the playing state and blob playback.

### 18.5 Coming Soon delete-all fire button

Before: the button reused frame `Fire_02_looped_006.png` with tint `0xff9a20`, display size 33x59, which showed as a tiny broken sprite next to the back arrow (user screenshot; old section 17.6). After: new static icon `assets/ui-graphics/sprites/fire_delete_btn.png` (54x54, round orange gradient, black ring, white flame), loaded as `GJ_fireDeleteBtn` in `loading-screen.js` and used in `ui-scene.js` at (116, 48) with `_expandHitArea(fireBtn, 1.3)` and `_makeBouncyButton(...)`, the same style and size as the info and skull buttons. It is visible only on the Coming Soon page.

Proof (live `ui-scene.js?v=26`, `loading-screen.js?v=12`, real mouse clicks):
- Coming Soon: `{visible:true, texture:"GJ_fireDeleteBtn", x:116, y:48, w:54, h:54, interactive:true}` (`comingsoon_fire_live.png`; zoomed icon `comingsoon_fire_after_zoom.png`). On a normal level page after the left arrow: `visible:false`; right arrow back to Coming Soon: `visible:true`.
- Click fire: dialog text is exactly `["Are you sure you want to delete all custom levels?","No","Yes"]` (`comingsoon_delete_dialog_live.png`). No closes the dialog only: record count stays 1, fire button stays visible.
- Click fire then Yes: records count 1 -> 0, `localStorage.ttg_customSongCache_v1` is `null` (it held 482872 before), no imported-id keys in localStorage, the overlay reopens on Coming Soon (`window.currentlevel[2]="level_21"`, `_levelSelectIsComingSoonPage=true`), and the fire button is visible again on Coming Soon (`comingsoon_after_delete_live.png`). A 150 ms polling check after Yes showed `fire:false` once at 0.56 s and `fire:true` from 0.78 s onward (the page was still `level_1` at 0.36 s and `level_21` at 0.56 s). The brief hidden frame is the normal Coming Soon reveal animation, not a missing update: after the new overlay is built, `applyCurrentPage()` sets the fire button visible, then `captureIncoming()` hides all static buttons and `revealMenu()` shows them again about 0.26 s later. The same happens on the first open of Coming Soon (hidden 4 ms after creation, visible again at +270 ms).
- Local run (`http://127.0.0.1:3002`): same results (count 1 -> 0, cache `null`, overlay on Coming Soon, fire visible).

Screenshots in this section: `skeletal_import_before.png`, `skeletal_import_after.png`, `skeletal_running.png`, `skeletal_live_playing.png`, `legacy_stale_running.png`, `comingsoon_fire_after.png`, `comingsoon_fire_after_zoom.png`, `comingsoon_fire_live.png`, `comingsoon_delete_dialog_live.png`, `comingsoon_after_delete_live.png`.

## 19. Spawn loops with key 87, negative durations and trigger inputs

Commit `968ec4b` (author `TTG <368040104+thepeakvuguy@users.noreply.github.com>`) changes `assets/scripts/core/level.js`, `assets/scripts/core/triggers.js` and bumps the versions in `index.html` to `triggers.js?v=11` and `level.js?v=102`. A follow-up cleanup commit (comment correction and one shared duration normalizer, no behavior change) bumps them to `triggers.js?v=12` and `level.js?v=103`. This section supersedes the negative-value rule in 17.3 (other negatives are no longer ignored; they apply instantly) and the Multi Activate rule in 18.3 (key 87 counts as Multi Activate, and pending same-target spawns are no longer dropped). The freeze fix for group 1752 stays in place.

Proof method: local Chromium, same page and level for each pair. Before = `bae186d` archive (`triggers.js?v=10`, `level.js?v=101`, served on port 3003). After = `968ec4b` (served on port 3002, and `https://geo.wiki.gd/` after push with `triggers.js?v=11`, `level.js?v=102`). The scripted run against live `https://geo.wiki.gd/` gave the same results as local after (song lookups routed to saved fixtures; real-network check in 19.3). After the cleanup commit, live `https://geo.wiki.gd/` serves `triggers.js?v=12` and `level.js?v=103`; the live headless run was repeated on those versions and gave the same counts and values; only wall-clock timings, FPS and generated IDs differed.

### 19.1 Spawn Triggered loops (Multi Activate key 87 and key 104)

Cause: in GD, Multi Activate is the Count trigger property key 104 and also the Trigger Multi-Trigger property key 87 (still used in 2.2 levels). In Skeletal Shenanigans, 872 objects have key 87 = 1, 702 of the 1,402 Spawn Triggered triggers have key 87 = 1, and 0 objects have key 104 = 1. `_makeTriggerBase` and the count trigger read only key 104, so the one-shot gate from `2590ed4` treated all key-87 triggers as one-shot and Skeletal loops stopped after one pass. Three more defects broke spawn loops: `_queueSpawnTrigger` dropped a pending spawn with the same target and delay; `_activateSpawnedGroup` did not activate spawn-triggered area (3006-3010, 3017-3021), edit-area (3011-3015), stop-area (3023-3024), teleport (3022), camera-edge (2062), option (2899), persistent-item (3641), no-enter-effect (1915) or lens (2913) triggers; and each activation scanned every trigger list (27 lists).

Fix:
- `multiActivate = raw[104] === "1" || raw[87] === "1"` in `_makeTriggerBase` and in the count trigger. Triggers with neither key stay one-shot through `_spawnedOnce`; `resetSpawnTriggers` clears `_spawnedOnce` for a new attempt.
- Removed the pending-spawn dedupe in `_queueSpawnTrigger` (a zero-delay loop still stops at one pending spawn per trigger object, so it cannot flood the queue).
- Added `_spawnIndex`: one map from group ID to sorted entries, built on first use and cleared at the end of `_spawnLevelObjects`. Activation of a group now fires all trigger types listed above in x order without list scans. Group activation still runs once per step: `stepSpawnTriggers` activates due spawns after collecting them.
- Added `_applyPersistentItemTrigger` and `_applyNoEnterEffectTrigger` for the newly activated spawn-triggered types.
- Infinite Move/Rotate/Follow/FollowPlayerY triggers hold one tween: if the same trigger object is re-activated while its infinite tween runs, the duplicate is skipped (`_startMoveTriggerTween`, `_startRotateTriggerTween`, `_startFollowPlayerYTween`, `_startFollowTriggerTween`). Re-activation with a finite duration still replaces the tween.

Before -> after, synthetic level (60 objects, scene paused, direct stepping, 1 s = 240 substeps unless noted):

| Case | Before (v101) | After (v102) |
|---|---|---|
| Loop with key 87, delay 0.1 s, effect starts in 1 s | 1 fire | 10 fires |
| Loop with key 104, delay 0.1 s, effect starts in 1 s | 10 fires | 10 fires |
| One-shot control (no 87, no 104), effect starts in 1 s | 1 fire | 1 fire |
| Zero-delay self loop (key 87), 1 s (240 substeps) | 1 fire | 240 fires, wall time 2.9 ms (2.2-5.6 ms across runs), pending 1, max 3 active move tweens |
| Two spawn triggers in one group, same target and delay | 1 queued | 2 queued |
| Parsed `multiActivate` flags (Skeletal spawn triggers) | 0 of 462 | 128 of 462 (the 128 triggers with key 87 = 1; all 872 key-87 objects counted) |

Before -> after, Skeletal Shenanigans (real GMD, 80,495 objects, scene paused, direct `stepSpawnTriggers` for the stated time). Timings vary between runs; the table has local timings and live-after timings from the headless run against `https://geo.wiki.gd/` in parentheses where they differ:

| Loop | Before (v101) | After (v102, local; live in parentheses) |
|---|---|---|
| 1061 -> 1062 -> ... -> 1067 -> 1061 (delay 0.1 s, 5 s) | 7 queued, 0 spawn-triggered areas active, 1.6 ms | 51 queued, 14 spawn-triggered areas active, 2.1 ms (2.6 ms live) |
| 116 -> 121 -> 122 -> 123 -> 116 (delay 0.2 s, 4 s) | 4 queued, 0 areas active, 0.8 ms | 21 queued, 8 areas active, 1.4 ms (0.9 ms live) |
| 1794 <-> 1795 (delay 0.16 s, 3 s) | 2 queued, 4 toggles, 0.8 ms | 16 queued, 32 toggles, 2.7 ms (2.2 ms live) |
| Self loop 1479 (delay 0, 1 s = 240 substeps) | 1 queued, 0.3 ms | 241 queued, 1.0 ms (1.0 ms live), pending 1 |
| Group 1299 (-1 moves/follows, spawned by 1794), 5 s | 11 moves and 4 follows started, 10 moves and 4 follows left after 5 s, finite offsets | same starts and offsets; the single-tween guard for repeated infinite Follow activation is shown in the Follow/FollowPlayerY case in 19.2 |
| Group 1752 freeze gate (12 s, fresh attempt) | song calls 6 at 3 s and 12 s, pending 0, 15 queued at 3 s, 0 new after 60 more steps, `_spawnedOnce` 96, max 8 spawns in one step | song calls 6 at 3 s and 12 s, pending 0 at 3 s and 12 s, 15 queued at 3 s, 0 new after 60 more steps, `_spawnedOnce` 88, max 13 spawns in one step (same in live run) |

The group 1752 gate still stops completely after its one-shot burst, so the freeze stays fixed; `_spawnedOnce` and the per-step spawn count differ slightly because the dedupe was removed and spawn-triggered areas now activate. Skeletal has 0 other negative durations (no key-10 duration below zero except -1: 14 move, 4 follow, 1 rotate).

Limit: loop behavior was compared by direct stepping with a fixed step size, not frame-by-frame against GD itself; spawn activation now sorts by x, which can differ from file order for triggers at different x. Only Skeletal Shenanigans and the synthetic level were tested; other imported levels were not available in the test browser profile.

### 19.2 Time -1 and negative durations and values

Cause: the parsers stored negative key-10 durations as they were. The runtime then treated every negative value except -1 as "disabled": `triggerIsDisabledNegative` made Move, Alpha, Scale, Rotate, Camera, Follow, FollowPlayerY, Lens, area triggers and edit-area triggers do nothing or start a tween with a negative duration; `TriggerStepper` and `ColorManager.triggerColor` returned early or kept the old colour; Pulse kept negative fade times. Time -2 therefore stayed invalid instead of acting.

Fix:
- `normalizeTriggerDuration(v)` in `triggers.js` is the single normalizer; `triggerDuration(v)` in `level.js` calls it. `-1` stays `-1` (act forever); every other negative value, `0`, `NaN` and non-finite value becomes `0`; positive values stay. Applied to all parse sites: Color 29/30 and legacy Color, Move 901, Alpha 1007, Rotate 1346, Scale 2067, Camera 1913/1914/1916/2015, Follow 1814, FollowPlayerY 1347, Shake 1520, Lens 2913, Teleport 3022, area enter 3006-3010, edit-area 3011-3015, area exit 3017-3021 and Count trigger 87 time, plus the runtime tween helpers in `level.js`; `TriggerStepper` and `ColorManager.triggerColor` in `triggers.js` call the normalizer at runtime.
- Removed `triggerIsDisabledNegative`. A normalized duration of 0 applies the full effect at once and ends the tween in one step (Move applies the full offset, Alpha/Scale/Rotate set the target, Color sets the target, Camera sets the zoom, Lens sets the strength, Follow/FollowPlayerY end after one step, Shake keeps no state, Area Move/Rotate use full ramp 1, Area Fade/Scale/Tint use full ramp). Follow and FollowPlayerY now end on `!infinite && elapsed >= duration`, so 0 ends after one step instead of staying active.
- `-1` behavior: Move and Rotate continue linearly without limit; Follow and FollowPlayerY follow forever; Alpha, Scale, Camera, Lens and Color reach the target after one ramp second and stay active; Shake has `endTime = Infinity`; Area Move/Rotate use `ramp = elapsed` (linear forever), Area Fade/Scale/Tint use `min(elapsed, 1)`; a trigger re-activated while its infinite tween runs does not add a second tween.
- Negative values stay valid inputs: Move offset/offset X/Y, Rotate degrees, Rotate times 360, Alpha/Area alpha change, Scale X/Y, Colour channels, Pulse fades (clamped to 0). Negative Move offset moves the target the other way; negative Rotate degrees rotates the other way; negative alpha/opacity clamps to 0; negative scale flips the axis.
- Pulse fade-in/hold/fade-out (keys 45/46/47) use `Math.max(0, value) || 0`; area from/to opacity was already clamped to 0..1.

Before -> after, synthetic level (60 objects; all durations key 10 unless noted; after values are the same locally and on live, before and after the cleanup commit):

| Case | Before (v101/v10) | After (v102/v11; cleanup v103/v12) |
|---|---|---|
| Parsed duration `-2` | `-2` in every trigger list | `0` everywhere; parsed `-1` stays `-1` |
| Move time -1, speed 100 px/s, retrigger twice | x = 100 at 1 s, 300 at 3 s, tween active, retrigger guard 1 (multi false because key 87 was ignored) | same positions, tween active, retrigger guard 1 (multi true, duplicate tween skipped) |
| Move time -2, two triggers offset 100 and 50 | 0 tweens started (ignored) | 2 started, x = 100 and x = 50 at once, 0 left |
| Move offset X = -25 units, Y = -10 units, time 0.5 s | offset `{-50, +20}` px | offset `{-50, +20}` px |
| Rotate time -1, 90 deg/s, retrigger after 1 s | 1.571 rad at 1 s, 4.712 at 3 s, active, guard 1 | same, guard 1, duplicate tween skipped |
| Rotate time -2 (90 deg) | rotation stays 0 (ignored) | 1.571 rad at once, 0 left |
| Rotate degrees -90, time 0.5 s | -1.571 rad | -1.571 rad |
| Scale time -1, X 2, Y 2 | scale 2 at 1 s and 2 s, active | same |
| Scale time -2, X 2, Y -1 | scale `{1, 1}` (ignored) | scale `{x:2, y:-1}` at once, 0 left |
| Alpha time -1, opacity 0.25 | 0.25 at 1 s and 2 s, active | same |
| Alpha time -2, opacity 0.25 | opacity 1, 0 tweens (ignored) | opacity 0.25, 0 left |
| Alpha opacity -1 | opacity 0 | opacity 0 |
| Camera zoom time -1, zoom 0.5 | 0.5 at 1 s and 3 s, active | same |
| Camera zoom time -2, zoom 2 | no tween, zoom stays 1 | zoom 2 at once, 0 left |
| Lens time -2 from a spawn trigger and from a direct call | strength 0 and 0 (ignored; spawn list lacked Lens) | strength 2 and 2, 0 left |
| Follow time -1 and FollowPlayerY time -1, retrigger after 1 s | active, 1 tween; key 87 one-shot | active, 1 tween; retrigger keeps 1 tween |
| Follow time -2 and FollowPlayerY time -2 | 0 tweens started | starts 1 tween, ends after one step, 0 left |
| Shake time -1 | `endTime = Infinity` | `endTime = Infinity` |
| Shake time -2 | no shake state | no shake state |
| Pulse fades (keys 45/46/47) = -0.5, -2, -1 | parsed -0.5, -2, -1 | parsed 0, 0, 0; pulse ends after one step |
| Colour trigger 29, duration -2, channel 1000 | colour stays black `{0,0,0}` | colour becomes red `{255,0,0}` |
| `TriggerStepper` 0 -> red over -2 s | `current` stays `{0,0,0}`, not finished | `current` red, done |
| `ColorManager.triggerColor(-2, ..., 0.5)` on fresh manager | colour `{0,102,255}`, opacity 1 | colour `{10,20,30}`, opacity 0.5 |
| Colour time -1, channel 1001 | blue at 1 s, blue at 3 s, action remains | same |

Area cases (enter-area Move 3006, scene paused, direct stepping):

| Case | Before (v101) | After (v102, re-checked on v103) |
|---|---|---|
| Enter-area Move time -1, Y offset 10, spawned by a trigger | spawn active false (spawned area never activated), offset 0 | spawn active true, duration -1, Y offset 10.004 at 1 s, 20.004 at 2 s (linear forever) |
| Enter-area Move time -2, Y offset 10 | duration -2, spawn active false, offset 0 | duration 0, spawn active true, Y offset 10.004 at 1/60 s and 10.002 at 1.02 s (instant, not growing) |
| Enter-area Fade 3009 keys 286 = -0.5, 275 = -2 | parsed `{0, 0}` already | parsed `{0, 0}`, no negative opacity |

Limit: one synthetic case per trigger type; real-device FPS and touch input were not measured; only Skeletal and the synthetic level were parsed for negative values (Skeletal has none below zero except -1).

### 19.3 Skeletal import, music and live check

Live `https://geo.wiki.gd/` after push (confirmed `triggers.js?v=11`, `level.js?v=102`; after the cleanup commit confirmed `triggers.js?v=12`, `level.js?v=103`, with the headless live run repeated: same counts and values, timings, FPS and IDs differ slightly):

- Cloud browser on `968ec4b` (v11/v102), real network, no route mocks: import `Skeletal_Shenanigans.gmd` in 3.79 s. Dialog texts: `["Level Imported", "Skeletal Shenanigans", "Mapped 80495 of 80495 objects.", "Skipped 0 objects on import.", "Music: Slash Inferno - Teminite (Newgrounds).", "OK"]` (`19_skeletal_import_live.png`). Stored record: `totalObjects 80495`, `mappedObjects 80495`, `skippedObjects 0`, `customSongId 1382827`, `songUrl https://audio.ngfiles.com/1382000/1382827_Slash--Inferno.mp3?f1734707422`, `songName Slash Inferno`, `songArtist Teminite`, `songSource Newgrounds`, `levelString` length 9,896,660.
- Cloud browser playback after `_startImportedLevelFromList`: `done:true`. 12 samples over 6 s: frame advanced 210 -> 330 (15-19 FPS, software rendering), x -357 -> 488 on the first pass, player died at x = 488 and restarted 3 times (no jump input), `_activeSpawnDelays` 0-2, `_spawnedOnce` 92-95, `_activeAreaEffects` 4-6. Music: `isplaying:true`, `_music.isPlaying:true`, key `song_trigger_1382827`; audio `currentTime` was 0.27 s on pass 1, 0.33 s on pass 2, 0.39 s on pass 3 and 0.38 s on pass 4 (each pass ends on death at x = 488 and restarts, no jump input). `window.__lastSongTrigger` reported song 1370030 with `status:"playing"` and `plays:2` on passes 2-4 while `_music.key` stayed `song_trigger_1382827`, so the sample proves that audio for the 1382827 key advances on every pass, but does not prove which song is audible after the first death (`19_skeletal_playing_live.png`). The page kept answering during the full 6 s cycle.
- Headless run against `https://geo.wiki.gd/` (`test_fix_final.js`, song lookups routed; run on v11/v102 and repeated on final v12/v103 with the same counts and values; timings and FPS differ slightly): Skeletal 80495/80495, skipped 0, music 1382827; parsed 80495 objects, 1402 spawn triggers, 872 with key 87, 0 with key 104, 702 with key 62, 128 of 462 spawn triggers `multiActivate`; loop results identical to the local after column in 19.1; playback 16 samples over 8.5 s, 66 frames advanced, `playing:true`, `music:true`, 69,456 sprites; request counts `jina:1382827:GET 1` (import) and `jina:1370030:GET 1`; `resolveCustomSong(1370030)` called 16 times over 4 attempts (4 per attempt, with the 60 s miss cache); no script errors.
- Local after run (`http://127.0.0.1:3002`): same results; playback 16 samples, 68 frames advanced, 9-16 FPS, `playing:true`, `music:true`, 69,456 sprites; before/after runs both had empty error lists.

Limit: FPS measured in software rendering (cloud and headless Chromium), not on a real phone; live playback used no jump input, so every attempt ended at the first obstacle at x = 488; other imported levels were not available in the test browser profile and were not checked.

Screenshots in this section: `19_skeletal_import_live.png`, `19_skeletal_playing_live.png`.


## 20. Area move, area fade and other area triggers for Naught prev (negatives, direction, alpha)

Commits `0549b29` and `8a86b94` (author `TTG <368040104+thepeakvuguy@users.noreply.github.com>`) change `assets/scripts/core/level.js` and bump the version in `index.html` to `level.js?v=105` (`triggers.js?v=12` is unchanged). `0549b29` has the area trigger fix; `8a86b94` resets enter-channel targets each tick, merges the duplicate collider loops, removes the unused `_getAreaFactor` wrapper and gives the same measured values. This section supersedes the area Y-offset values in 19.2 (see 20.4).

Reference: OpenDash (`teradyte12/OpenDash`, `game/Source/BaseGameLayer.cpp`: `areaContext`, `areaObjectValue`, `processAreaMoves`, `processAreaFades`, `enterEase`) and the GD 2.2 editor guide / HDanke area docs.

### 20.1 What was wrong

The importer read the Naught prev 3006 trigger correctly: `1,3006,2,-15,3,915,96,1,20,2,155,3,36,1,222,600,218,165,242,1,243,2,249,2,262,1,51,8,538,-1,263,1,264,1,276,1,283,1,10,0.5` (DirType 262 = 1 horizontal, Inverted 276 = 1, Two Direction 283 = 1, Ease 242 = 1 rate 243 = 2, no key 231 so Move Direction = 0). The runtime then broke the effect:

- The old `_getAreaFactor` used the eased distance `ease(dist / length)` as the strength for every area trigger. GD uses `k = 1 - ease(v)` for Move, Rotate, Scale and Tint, and `opacity = From + (To - From) * v` (no easing) for Fade. TTG's old value was the inverse (0 at the centre, 1 at the edge), so Inverted flipped it further and the brightest dots were the ones farthest from the player.
- DirType 262, Two Direction 283, Ease Out 261/248/249 and Priority 341 were ignored. Every trigger was radial and used `length * 2` as a radius in all directions. With the old radial radius of 1200 world px on Naught prev, the 870 px vertical gap between the dots (raw y 735) and the player (raw y 765) already used 72 % of the radius, so the dots moved only about 5 px in the first 3 frames and about 25 raw px at full ramp instead of up to 165 raw px.
- `_getAreaCenter` let a centre group (71) override the centre special (538), used the player as the centre when neither was set (GD uses the level origin), and ignored specials below -2.
- Area Fade multiplied the result into the old opacity and reset `_eeAreaOpacity` to 1 each tick, so two fades on one group did not use the "smallest v wins" rule. Opacity was also eased, which GD does not do.
- Area Move read the object position from `_eeWorldX` / `_eeBaseY`, which already include the previous tick's area offset, so the centre-to-object distance drifted. Relative mode multiplied the distance by `1 - rfade` instead of fading below `rfade`.
- Area Scale used `1 + (scale - 1) * easedDistance` (wrong direction) and treated a 0 scale as 1.
- Enter/Exit area triggers (3017-3021) had the same factor and fade problems. Edit Area triggers (3011-3015) could not change DirType, Priority, centre special or the Inverted / Two Direction / Ease Out / Relative / XY Mode flags.

### 20.2 Fix

- `_getAreaProximity` (GD `areaObjectValue`, GD coordinates, TTG 2x world units): `dist` is radial (DirType 0), horizontal `d * (d >= 0 ? ModBack : ModFront)` (DirType 1) or vertical (DirType 2); Two Direction 283 sets `ModFront = -|ModFront|`; `v = max(0, dist / trunc(Length))`; Deadzone 282 maps `(ratio - dz) / (1 - dz)`; `v` is capped at 1; Inverted 276 sets `v = 1 - v`.
- `_getAreaEase`: Ease In type/rate 242/243, or Ease In / Ease Out type/rate 248/249 selected by side when Ease Out 261 is on.
- Strength for Move, Rotate, Scale, Tint: `1 - eased(v)` (full at the centre, 0 at Length, reversed by Inverted), times the existing key-10 ramp.
- Area Move 3006: angle `rad = (MoveAngle - 90) deg` in GD coordinates (0 = down, 90 = right, 180 = up, 270 = left); XY mode uses MoveX / MoveY (key 237 / 239); Relative mode moves each object away from the centre, with the distance multiplied by `L / (RFade * 2)` when `L < RFade * 2`. Position is measured from the object's rest position plus the offsets of higher-priority area effects in the same tick; effects run in Priority 341 order.
- Area Fade 3009: `opacity = clamp(From(286) + (To(275) - From) * v * ramp, 0, 1)` with no easing; the smallest `v` of several fades on one object wins. The ramp is TTG's key-10 handling from 19.2 (0 = instant, -1 = up to 1 s); GD does not ramp fades. In Naught prev key 10 = 0.5, so the fade is complete 0.5 s after activation.
- Area Scale 3008: `scale = 1 + (Scale - 1) * strength` (0 is allowed). Area Rotate 3007: `rotation * strength` degrees clockwise. Area Tint 3010: `TintAmount * strength` (assumption: no OpenDash Tint routine was found and Tint was not tested; see 20.6).
- `_getAreaCenter`: centre special 538 (-1 player 1, -2 player 2, -3 camera centre) now overrides centre group 71; without either the centre is the level origin (canvas 0, 460); other specials below -2 return null (trigger skipped). Offsets 220 / 252 are added after that.
- Colliders of the target group use the same formulas. The trigger object itself is skipped (GD skips `o == fx.trig`).
- Edit Area triggers also read 262, 341, 538 and flags 276, 283, 261, 287, 241.

### 20.3 Test level and method

The attached `lvl_140162594.gmd` level string could not be decoded in full in this environment (the long base64 text drifted when copied in large parts). The decoded part has 579 complete objects (one truncated fragment at the end is dropped) and is used as-is: it has the real 3006 trigger above, all 122 group-8 Circle Particles (id 3802, `particle_02_001.png` in TTG, raw y 735, raw x -195 to 3435 step 30, keys 96,1,20,2,57,8,155,4,21,1004,24,11), the real floor, the real 13 Move triggers (901), Spawn triggers (1268), Alpha triggers (1007) and Color triggers (899). TTG imports the 581-object test level as 581 / 581 objects, 0 skipped, music Stereo Madness (official; the decoded part has no song trigger).

Missing from the decoded part: the real 3009 object, the real 3008 object, group 25 and any Start Pos. The test level adds the 3009 trigger from TTG's key list plus the Inverted flag: `1,3009,2,-15,3,945,96,1,20,2,155,3,36,1,51,8,222,219,286,0.01,275,1,538,-1,276,1,10,0.5;` and a Start Pos at raw (15, 765). Reason for 276 = 1: with it the measured alpha is 1.0 near the player and 0.01 far (as TTG described for real GD); the same trigger without 276 gives 0.16 at the player and 1.0 far. 3008 targets group 25, which is not in the decoded part, so 3008 was not tested on this level (its code path is covered by the extra check in 20.4).

Because the decoded part has no Start Pos, TTG's own start of the imported level spawns the player at the default height (raw y 15), below the level. For every measurement the scene was paused and the player was placed at raw y 765 (30 raw px above the dot line, on the floor top) and at the stated raw x, then `checkAreaTriggers` and 40 steps of `stepAreaTriggers(1/60)` (0.667 s, past the 0.5 s ramp) were run. For the screenshots the same position was held in the running game (no-clip on, 8 ms interval) so the normal game loop applied the triggers; screenshots were taken at about 1.9 s after level start.

Before = commit `0874e4b` (`level.js?v=103`, served on port 3004 with the old `level.js`), after = `8a86b94` (`level.js?v=105`, local port 3002 and `https://geo.wiki.gd/`). `0549b29` (`level.js?v=104`) gave the same local samples as `8a86b94`. The live headless run on `https://geo.wiki.gd/` (confirmed `triggers.js?v=12`, `level.js?v=105`) gave samples identical to the local after run.

### 20.4 Before -> after

Dots (group 8), paused stepping, 0.667 s. "Move" is the raw-y change in raw pixels: negative = moved down into the floor, 0 = at the rest line raw y 735. Expected = OpenDash/GD rule with the test setup (DirType 1, Inverted, Two Direction, Ease In Out 1 rate 2, Length 600, MoveDist 165, angle 0 = down; fade Length 219, From 0.01, To 1, Inverted; fade uses the moved dot position; TTG 2x world units).

| Player raw x | Dot raw x | Before: move raw px / alpha | After: move raw px / alpha | GD rule: move raw px / alpha |
|---|---|---|---|---|
| 0 | -135 | -126.00 / 0.067 | -16.72 / 0.354 | -16.71 / 0.354 |
| 0 | -15 | -138.70 / 0.234 | -0.20 / 0.848 | -0.21 / 0.848 |
| 0 | 285 | -79.58 / 1.000 | -74.45 / 0.010 | -74.46 / 0.010 |
| 0 | 615 | 0.00 / 1.000 | -165.00 / 0.010 | -165.00 / 0.010 |
| 300 | -15 | -67.01 / 1.000 | -90.53 / 0.010 | -90.54 / 0.010 |
| 300 | 105 | -111.73 / 1.000 | -34.86 / 0.071 | -34.86 / 0.071 |
| 300 | 465 | -119.54 / 1.000 | -24.95 / 0.214 | -24.96 / 0.214 |
| 300 | 885 | -0.18 / 1.000 | -164.79 / 0.010 | -164.79 / 0.010 |
| 900 | 285 | 0.01 / 1.000 | -164.99 / 0.010 | -165.00 / 0.010 |
| 900 | 615 | -79.59 / 1.000 | -74.46 / 0.010 | -74.46 / 0.010 |
| 900 | 885 | -138.70 / 0.234 | -0.21 / 0.848 | -0.21 / 0.848 |
| 900 | 1485 | -0.18 / 1.000 | -164.79 / 0.010 | -164.79 / 0.010 |

Summary of the effect now: the dot line at raw y 735 stays at the floor line straight under the player (move about 0, alpha 1.0 at the player, 0.85 at 30 raw px from the player) and sinks down into the floor with distance (74 raw px down and alpha 0.01 at 300 raw px; 165 raw px down at 600 raw px and more), the bright dots follow the player's x. Before, the dots under the player sank 120-140 raw px with alpha 0.23 while the dots far away stayed at alpha 1.0 and barely moved.

Running game (screenshots `20_naught_dots_before.png` and `20_naught_dots_after.png`, both at about 1.9 s, player raw x 228 and 230; the held player is inside the glass block at raw x 225-405):

- Before: dots under the player are dim (alpha 0.24) and deep (about 139 raw px below the rest line); dots far from the player are fully bright (alpha 1.0) and sit higher the farther they are from the player.
- After: a green arc of dots: brightest dots at the floor line under the player, dimmer and lower to both sides, the outer dots at alpha 0.01. Live screenshot `20_naught_dots_after_live.png` (from `https://geo.wiki.gd/`, live headless run at player raw x 228) shows the same arc and live samples `dx -3: dy -0.1 alpha 0.856`, `dx 27: dy -0.4 alpha 0.837`, `dx -153: dy -23.6 alpha 0.235`, `dx 207: dy -36.5 alpha 0.049`, `dx 237: dy -48.3 alpha 0.010`, `dx -213: dy -44.5 alpha 0.010`.

Other area triggers (extra probe; same test level plus 3008 scale 2/2 Length 300 duration 0 and 3007 rotate 90 degrees Length 300 duration 0, player raw x 450; plus direct calls of the new functions for cases not in the level):

| Case | Before | After |
|---|---|---|
| 3008 Scale 2x2 on dots (dx -15 / 165 / 285 raw) | not applied (edge-weighted, inverse) | scale 1.89 / 1.42 / 1.00 (GD: 1 + (2-1) * (1 - v), including the moved dot position) |
| 3007 Rotate 90 deg on dots (dx -15 / 165 / 285 raw) | inverse | 79.8 deg / 37.8 deg / 0 deg |
| Radial, not Inverted, at centre / at Length | 0 / full | k 1 (move 200) / skipped (v = 1) |
| Radial, Inverted, at centre / at Length | skipped / 0 | skipped / k 1 (move 200) |
| MoveAngle 90 / 180, k = 1 | 90 = right (+x 200) / 180 = up (canvas -y 200) | same (GD: 0 = down, +y 200) |
| XY mode, MoveX -25, MoveY -10, k = 1 | dx -50, canvas dy +20 | dx -50, canvas dy +20 |
| Relative, object 30 raw px right of centre, MoveDist 100 | moved by 200 * k * (1 - rfade) | moves away to the right: dx 180 at k 0.9; with RFade 200 and L 30 raw px: dx 27 |
| Deadzone 0.5, Length 600, ratio 0.25 / 0.5 / 0.75 | eased distance | v 0 / 0 / 0.5 |
| Horizontal, object left of centre, ModFront 1, no Two Direction | partial | dist negative -> v 0 -> k 1 (move 200) |
| Horizontal, object left, Two Direction, |dx| 300 of Length 300 / 600 | partial | v 1 (skipped) / v 0.5 (move 100) |
| Ease In Out type 1 rate 2, Length 600, dist 150 / 75 raw | eased distance | v 0.25 -> e 0.125 -> k 0.875 (move 175); v 0.125 -> k 0.969 (move 193.8) |
| 3009 without Inverted 276 (same level, 3006 still active) | alpha 0.23 near, 1.0 far | alpha 0.162 at dx -15, 0.518 at dx 105, 0.939 at dx -195, 1.0 at dx 285 and 615 (reversed; shows why the real 3009 needs 276 = 1 to match TTG's "alpha 1 near the player") |

Run time checks: local synth stage (`test_fix_final.js`, tag a2synth) and live synth stage against `https://geo.wiki.gd/` (tag l105synth, `level.js?v=105`) gave the same values as each other, as the earlier after / livesynth runs, and an empty error list: loops key 87 10 fires, key 104 10 fires, one-shot 1 fire, zero-delay self loop 240 fires, duplicate pending spawns 2; moveInf x 100 at 1 s / 300 at 2 s, guard 1; moveNeg2 2 tweens, x 100 and 50, 0 left; alphaInf 0.25 / 0.25; alphaNeg2 0.25, 0 left; rotateInf 1.571 / 4.712 rad; rotateNeg2 1.571 rad, 0 left; scaleNeg2 {x: 2, y: -1}; scaleInf {2, 2}; followInf / followPYInf active with 1 tween; followNeg2 / followPYNeg2 / lensNeg2 / camNeg2 / shake / pulse / rotateNegDeg (-1.571 rad) / moveNegOffset ({-50, +20}) / alphaNegOpacity (0) all as in 19.2; colour manager rows as in 19.2; no script errors.

Only the two area rows of 19.2 change, because the strength direction is now GD's: enter-area Move time -1 with MoveDist 10 now gives Y offset 9.996 at 1 s and 19.991 at 2 s (was 10.004 / 20.004), and time -2 gives 9.996 at 1/60 s and at 1.02 s (was 10.004 / 10.002); time -1 still grows linearly and time -2 still applies at once and stops. The old values were the same 10 % edge-weighted distance with the inverted sign.

### 20.5 Skeletal Shenanigans and live check

Live `https://geo.wiki.gd/` after push of `8a86b94` (confirmed `triggers.js?v=12`, `level.js?v=105`):

- Naught test level (decoded real part plus the 3009 above): headless run on `https://geo.wiki.gd/`: `Level Imported | NaughtTest | Mapped 581 of 581 objects. | Skipped 0 objects | Music: Stereo Madness (official song).`; paused sample values identical to the local after run (table in 20.4); live running-game screenshot `20_naught_dots_after_live.png`; no script errors.
- Skeletal (`test_fix_final.js`, tag l105skel, `https://geo.wiki.gd/`, song lookups routed to saved fixtures): `Mapped 80495 of 80495 objects. Skipped 0 objects on import. Music: Slash Inferno - Teminite (Newgrounds).`, `totalObjects 80495`, `mappedObjects 80495`, `skippedObjects 0`, `customSongId 1382827`, import 3.78 s. Parsed 80495 objects: 1402 Spawn triggers, 872 with key 87, 0 with key 104, 702 with key 62, 128 of 462 spawn triggers `multiActivate`, 141 area triggers, negative durations only -1 (14 Move, 4 Follow, 1 Rotate), 0 other negatives. Loops: 1061 loop 51 queued, 14 area effects active; 116 loop 21 queued, 8 areas; 1794 loop 16 queued, 32 toggles; self loop 1479 241 queued, 1.1 ms, pending 1; group 1752 gate: song calls 6 at 3 s and 12 s, 15 queued at 3 s, 0 new after 60 more steps, `_spawnedOnce` 88, pending 0, max 13 spawns in one step; group 1299: 11 moves and 4 follows started, 10 moves and 4 follows left after 5 s, finite offsets. Playback: 9-16 samples and 62-66 frames advanced across runs, `playing:true`, `music:true`, 69,456 sprites, `resolveCustomSong(1370030)` 12 times, requests `jina:1382827:GET 1` and `jina:1370030:GET 1`, no script errors (the console warnings are failed song-info lookups).
- Local after (`http://127.0.0.1:3002/`, tag a2skel/a2synth, `level.js?v=105`): same counts and values (import 2.95 s, 15 playback samples, 65 frames advanced, 69,456 sprites, area effects 0-6 per sample), no script errors. The synth run had an empty error list locally and live.
- Skeletal area triggers that behave differently after the change (141 area triggers: 25 Move 3006, 77 Tint 3010, 11 Rotate 3007, 25 Scale 3008, 2 Fade 3009, 1 enter Move 3017; also 40/6/47 edit-area triggers 3011/3015/3013): the 44 triggers with DirType 1 and the 9 with DirType 2 were radial before and are now directional; the 3 triggers with centre special below -2 (-3, -6, -11) were centred on the player before, and the -6 and -11 ones are now skipped (GD/OpenDash centred on a group centre); the single enter trigger (3017) has no centre special, so its centre moves from the player to the level origin. The other 88 triggers are radial with no centre special or centre = player (-1), and keep their centre. None of the 141 has Ease Out 261, a negative duration or a deadzone below 1.0; the 14 triggers with Deadzone 1.0 are still clamped to 0.95 at parse, as before.

Screenshots in this section: `20_naught_dots_before.png`, `20_naught_dots_after.png`, `20_naught_dots_after_live.png`.

### 20.6 Limits

- The attached GMD was decoded only in part (579 complete objects): the real 3006 trigger and all 122 group-8 dots are real data, but the real 3009, 3008, group 25 and the Start Pos are not in the decoded part. The 3009 trigger in the test level is built from TTG's key list; `276=1` is inferred from the described in-game look and confirmed by the test without 276 (alpha reversed). If the real 3009 has other keys (DirType, Two Direction, Ease Out), the result can differ. 3008 was not tested on Naught prev.
- Direction: OpenDash's decompiled GD code uses `(angle - 90) deg` in GD's y-up coordinates, so 0 = down, 90 = right, 180 = up, 270 = left; the official GD editor guide says "0 is up". With OpenDash's convention the 3006 settings keep the bright dots at the floor line under the player and put lower, fading dots to the sides (the screenshots), which matches TTG's description. Real GD could not be run here to compare frame by frame; if GD's angle 0 is up, the balanced arc would flip to the other side of the floor line.
- Units: TTG keeps its existing world scale (level units x 2, the same as its Move trigger 901 handling) for area Length, MoveDist and offsets. GD's 10 units = 1 block would be 3 raw px per unit; TTG does not apply that factor to any imported trigger, and it was not changed here. The shape of the effect is the same; absolute lengths are 3x smaller than in GD.
- Ease Out side hysteresis inside 0.01..0.99 (OpenDash keeps the last side) is not implemented; the side is recomputed from the object position each tick. Priority 341 orders effects; the "don't edit area parent" key 539, unit targets 280/281 and camera-relative centres below -3 are not implemented (triggers with a special below -3 are skipped, like OpenDash).
- The decoded part has no Start Pos, so TTG's normal start of this test level puts the player below the level (default spawn). Measurements and screenshots therefore held the player at the floor line in the test level; this does not change how the level's own triggers are evaluated, but it means "play Naught prev from the start in TTG" was not verified end to end.
- Area Tint 3010 strength `1 - eased(v)` is an assumption: no OpenDash port of the Tint routine was found and no test level used Tint. TTG's own levels with Tint area triggers can change.
- Enter/exit area triggers (3017-3021) and area effects on colliders were not in a test level; they use the same proximity and ease helpers. `8a86b94` adds the missing reset for enter-channel targets.
- Deviations from OpenDash: horizontal and vertical proximity ignore the reference's `offsetY = offsetX` quirk; radial triggers with Ease Out 261 always use the in-easing; Deadzone 282 above 0.95 is clamped at parse (TTG's parser, unchanged).
- FPS and touch input were not measured on a real device; all checks used headless Chromium (software rendering).
