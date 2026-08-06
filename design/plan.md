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
