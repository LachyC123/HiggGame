# Plan — vertical slice (Prologue + Act 1 street)

The master plan is `../GAME_BIBLE.md` (v1.1); this file records the slice-specific decisions.

## Scope of this slice
Workshop (prologue, paint tutorial + Celer dialogue with one bond choice) → street (two Look
beats, fountain foreshadow) → forum (Vesuvius column reveal → end card). ~5 minutes of play.

## Slice decisions of record
- Scenes are single-screen (1280×720 virtual) with a 1.06× parallax float on the background;
  true multi-screen scrolling arrives with Wave 2 wide backgrounds.
- Hero render height 250 px (not the 128 px stylization default): cinematic close-up framing —
  deliberate deviation, recorded here per bible §12 change control.
- Hero sheets wave 1: idle (12f/10fps/loop), walk (16f/14fps/loop). Frames chroma-keyed from
  flat key-color videos; per-frame AI matting is the fallback if the key QC fails.
- NPC Celer is a static sprite with procedural sway/bob (bible §6 NPC economy).
- Particle atlas and crack set are cut from generated sheets (provenance §4.7); the votive
  fresco painted in the tutorial is a derived crop of the forum background.
- Voice layer deferred to a later wave (Pliny narrator casting happens with Act structure).

## Verification route (smoke)
Title → begin → talk to Celer (choose either reply) → paint 3 strokes → exit right → street:
look at fountain and graffiti → exit right → forum: look at Vesuvius → end card → restart.

## Wave 2 additions (recorded)
- Scenes: workshop → street → thermopolium → temple → forum (5 living-plate scenes).
- Cast wired with a shared dialogue table (`DLG`): Celer, Restituta, Iucunda, priest of Isis, the dog.
  Bond flags are per-character (`state.bond[id]`), replacing the single Celer flag.
- Run verb added (Shift / gamepad east button) on its own 16-frame sheet.
- Ending replaced by the OMEN beat: music crossfades to the ash theme, pumice SFX fades in,
  grade darkens with an ember rim from the screen edges, two quake hits, then the end cards.
- Title screen reworked: painted title art over the living Vesuvius vista (no canvas-drawn title text).
- Perf: only the visible living plate decodes (`setPlate`); off-screen plates are paused and
  non-adjacent plates preload metadata only. Fixes the 34–54 fps dip measured with 6 plates decoding.

## Wave 2b — title art rework (recorded)
Reviewing the deployed home screen showed `ui_title` v1 was a **framed fresco panel** — cream border,
red inner rule, a banquet scene behind the words, drop shadow — pasted over the living Vesuvius vista
at 68% screen width. Two unrelated pictures stacked: the §4.7 "looks AI" failure exactly.

- Root cause: the STYLE FORMULA says "on aged plaster", which outranks a "flat chroma green background"
  instruction. Two re-rolls came back with ~50% opaque pixels at the outer 5% strips — i.e. the key
  removed nothing, because the model had painted a plaster ground rather than a void.
- Fix: **luminance matte** instead of chroma key. Bright letters generated on a solid pure-black void
  (measured edge luminance 0.002–0.025 — genuinely empty), alpha derived from luminance with a
  `-level 10%,34%` curve. Fully-opaque fraction 0.318 against mean alpha 0.345: solid letter cores,
  soft brushed edges preserved. Chroma keying would have cut those edges square.
- `ui_title` is now 1290×392 lettering only — no frame, no panel, no scene. `drawTitle` is unchanged;
  the existing 68%-width sizing suits lettering-only art better than it suited a framed card.
- Thumbnail and favicon regenerated from the new home screen. The previous deploy attempt failed
  because thumbnail/favicon pointed at the game's own domain — deploy_game cannot resolve
  self-referential asset URLs. Use cloudfront media URLs.

## Wave 2d — mobile input (recorded)
Reported as "on mobile, pressing the screen does nothing". The tap was in fact registering; three
defects made it look otherwise, all in media startup rather than input handling.

- **Cold decoder on the tap frame.** `startMusic()` + `startPlates()` ran inline in the same update
  tick as the mode switch, so a cold `play()` on a 720p plate blocked the main thread and the canvas
  could not repaint. Measured under Pixel 5 emulation: a single **1225 ms** frame right after the tap.
  On real hardware that is longer. Fixed with `afterNextPaint()` — the tap is answered on the frame
  it arrives and the decoders spin up after that frame has painted. Re-measured: **65 ms**.
- **The title plate never played.** `startPlates()` and the title→play switch happened in the same
  tick, so `bg_title` played for zero frames and the home screen was a still — the freeze test failing
  silently. Muted inline video may autoplay under both mobile policies, so plates now start at boot;
  only audio waits for a gesture. The input path keeps `startPlates()` as the blocked-autoplay fallback.
- **iOS never decoded any plate.** Plates were `document.createElement("video")` and never appended.
  Safari will not decode a `<video>` outside the document, so on iPhone every scene fell back to its
  poster still. Plates now live in a hidden 1×1 host. Verified 6/6 attached and `readyState >= 2`.
- `warmPlate()` primes a decoder off the critical path; `beginTransition()` warms the destination
  inside the crack wipe rather than stalling the frame the new scene appears on.

**Verification gap:** measured on Chromium mobile emulation (Pixel 5). WebKit is not installed in the
Higgsfield sandbox, so the iOS/Safari path is reasoned-about (DOM attachment is the documented Safari
requirement) but not empirically confirmed.

## Wave 2e — the actual cause of the frozen title (recorded)
Wave 2d fixed two real defects but **not** the reported one; the player still could not start the game.
The decoder-stall work was necessary and is kept, but the freeze had a different cause.

`paused` was driven by `window.blur` / `window.focus`. The game is served **inside an iframe**, so its
window routinely does not hold focus while fully visible and being played — the parent document holds
it. An iframe that never regains focus never fires `focus`, so `paused` stayed true forever: `frame()`
returned early, `update()` never ran, every tap was discarded, and the last painted frame stayed on
screen. That is why it presented as a good-looking home screen that ignores input. Desktop hid it
because clicking the page hands focus straight to the frame.

- Pause is now driven by `document.hidden` via `visibilitychange` (plus `pagehide`/`pageshow`), which
  reflects real visibility and is iframe-correct. Window focus is **not** a visibility signal.
- `frame()` carries a self-healing invariant: running while `!document.hidden` implies not paused, so
  it recovers instead of staying frozen. A stuck loop is indistinguishable from a dead control.

Reproduction, against the real player URL on Pixel 5 (screenshot-hash based, no dev overlay needed):
dispatch `blur` on the game frame → animation stops → tap → **hash byte-identical**. After the fix all
four checks pass: animating, still animating after blur, tap changes the screen, still running after.

**Lesson for the bible:** verify against the URL and engine the player actually uses. Every earlier
mobile test used `?__raw=1&dev=1` and a focused page, which is precisely the configuration that hides
this bug.

## Build/transfer note
The GitHub repo is reachable from the sandbox: `raw.githubusercontent.com/LachyC123/HiggGame/<sha>/public/<file>`.
Push first, then have the sandbox curl the source at that exact sha — checksum-verified against the
local file. This replaces pasting source through tool output, which corrupts at length.
