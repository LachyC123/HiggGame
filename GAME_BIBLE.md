# THE LAST DAY OF POMPEII — Game Bible

**Working title:** *The Last Day of Pompeii* (alternates on the table: *Plaster & Ash*, *Pictor*, *VESVVIVS*)
**Genre:** Cinematic side-scrolling narrative adventure (reference points: *Inside*, *Gris*, *Valiant Hearts*)
**Platform:** Web (desktop + mobile browsers + gamepad), built and deployed through the Higgsfield game pipeline
**Status of this document:** Living master reference. Every asset prompt, code decision, and scene must be checkable against this bible. Sections marked 🔒 FROZEN may not change without an explicit, recorded decision.

---

## 0. QUICK REFERENCE CARD

The things you need on every working session, in one place.

**STYLE FORMULA 🔒 (byte-identical in EVERY visual generation prompt — never paraphrase, never shorten):**

> hand-painted Roman fresco style on aged plaster, matte mineral pigments with faint cracked-plaster texture, elegant elongated figures with confident dark umber outlines and flat theatrical poses, environments in Pompeiian red, ochre and terracotta with charcoal shadows, the hero in contrasting deep teal and cream robes, interactive objects marked with luminous gold accents, hazards and falling debris signalled with fiery ember glow, warm Mediterranean light shifting toward ominous ash-grey gloom, high contrast between characters and backgrounds, clean readable silhouettes, consistent side-view perspective across all assets

**STYLE TOKEN** (≤120-char compression, for length-limited fields only — derived once, also frozen):

> `Roman fresco on cracked plaster, Pompeiian red & ochre palette, teal-robed hero, gold accents, dark umber outlines`

**Palette (for procedural/code-drawn art, UI, and lighting overlays — words, not hexes, go in generation prompts):**

| Role | Name | Hex |
|---|---|---|
| Environment primary | Pompeiian Red | `#A23E2E` |
| Environment secondary | Ochre | `#C98F3D` |
| Environment tertiary | Terracotta | `#B96A4B` |
| Plaster / light surfaces | Plaster Cream | `#E8D9BD` |
| Shadow / line | Charcoal Umber | `#2E2622` |
| Hero identity | Deep Teal | `#2E6E6A` |
| Interactables | Fresco Gold | `#D9A441` |
| Hazard signal | Ember | `#F2622E` |
| Act 3 atmosphere | Ash Grey | `#8C8781` |

**Key colors for sprite/UI keying** (assets are generated on a solid key background, then keyed):
- Default for this game: **bright green `#00FF00`** — our palette is warm reds/ochres, so magenta risks bleeding into Pompeiian red.
- Assets containing the hero's teal or any green (garden foliage, laurel): **bright magenta `#FF00FF`**.
- Asset containing both warm reds AND teal/green: **bright blue `#0000FF`**.
- Post-keying must clear *enclosed* key-color regions, not just corner flood-fill.

**Spritesheet filename convention (metadata lives in the name, no sidecar files):**
`{asset}_{action}_f{count}_{cellW}x{cellH}_g{cols}x{rows}_fps{n}_{loop|once}.png`
e.g. `lucius_walk_f16_192x256_g4x4_fps14_loop.png`

**Provenance, in one line 🔒:** every visible pixel is generated art or *derived* from generated art (cut, tinted, skewed, instanced) — no raw code-drawn shapes on screen, ever; particles and crack transitions come from generated atlases (§4.7).

**Per-generation-wave budgets (pipeline limits — plan waves, don't fight them):**
- ≤10 static images per wave, all submitted in parallel, `nano_banana_2` @ 1k (sprites/tiles/UI 1:1, backgrounds 16:9)
- 2–3 animation spritesheets per wave, hero-priority
- ≤2 music tracks and ≤5 SFX per game build pass
- Regeneration budget: 2 attempts per asset, then best-of + compensate in code

---

## 1. VISION

### 1.1 Experience formula 🔒
**The player feels the tender weight of ordinary life becoming precious, because the game constantly lets them spend irreversible time on people while the mountain's countdown quietly runs.**

Every dispute — mechanical, visual, narrative — resolves against this sentence. If a feature makes time feel cheap, refundable, or abstract, it is wrong for this game.

### 1.2 The one-line pitch
You are a seventeen-year-old fresco painter's apprentice in Pompeii on 24 October, 79 AD. You have one day. So does everyone you love. What you paint, and who you spend your hours on, becomes the archaeological record found 1,800 years later.

### 1.3 Four pillars
1. **Mechanics** — spending time is the game. Movement, conversation, helping, and painting all consume the day; nothing refunds it.
2. **Story** — real place, real people, real hours. The eruption timeline is historically accurate; the player's choices decide only *who is where* when history happens.
3. **Aesthetics** — the game looks like the thing it is about: a Roman fresco, cracking. The world literally is wall-painting; the ending literally is excavation.
4. **Technology** — a lightweight deterministic 2D web engine; the art pipeline (AI-generated fresco assets + procedural ash/light) is the tech star, and everything is budgeted so mobile browsers hold frame rate through the ashfall.

### 1.4 Why this will look striking (the core bet)
Roman fresco is *already* a flat, outlined, side-view art style with a famous restricted palette. We are not asking generators to imitate a modern illustrator consistently — we are locking them to a 2,000-year-old art tradition they know deeply. Style consistency is the product; the fresco conceit also gives us: a built-in UI language (painted borders, Latin capitals), a diegetic damage language (cracks, flaking plaster), and the most devastating ending device available (the frescoes you painted are excavated in the epilogue).

---

## 2. GAME PROFILE 🔒

| Axis | Decision |
|---|---|
| Time | Real-time exploration inside scenes; the *day-clock* advances only at act boundaries and when the player commits to costly actions (no anxiety timer ticking during dialogue) |
| Space | Continuous 2D side-scroller, scene-based (city districts as connected scenes) |
| Agency | One hero — Lucius, apprentice pictor |
| Conflict | vs self (whom to spend time on) and vs system (the eruption's fixed timeline) |
| Content | Authored |
| Outcome | The eruption always comes; *outcomes for the people* vary. No fail-state deaths mid-game — the "lose condition" is regret, delivered in the epilogue |
| Players | Solo |
| Session | 60–90 minutes total, playable in one sitting; autosave at scene entry |
| Engagement source | **Story** primary, **discovery** secondary — rewards feed those (new scenes, character fates, painted frescoes, codex entries) |

**Delivery context 🔒:** desktop + mobile + gamepad, all first-class. Every verb performable by keyboard (physical key codes — `KeyA`/`KeyD`/`Space`/`KeyE`, never typed letters), touch (left/right zones + context button), and gamepad (stick/d-pad + south button interact, east button run). No hover-only interactions. All player-visible strings external in `strings/en.json` from day one. Performance budgets target low-end mobile (see §8).

---

## 3. STORY

### 3.1 Historical grounding (the research spine)
- **Date:** 24–25 October 79 AD. (Tradition says 24 August from Pliny manuscripts; the game follows the modern archaeological case — the charcoal inscription, autumn fruits, braziers in use. A codex entry explains the debate. This choice also buys us amber autumn light for Act 1.)
- **Primary source:** Pliny the Younger's two letters to Tacitus — the only eyewitness account. Lines from them narrate act transitions and the epilogue. His uncle Pliny the Elder's rescue fleet and death at Stabiae are referenced in Act 3 dialogue ("ships are coming").
- **Eruption timeline the acts are pinned to:**
  - Days prior: tremors, wells and springs dry up, animals uneasy (Act 1 foreshadowing — the fountain sputters).
  - ~13:00: the Plinian column rises — Pliny's "umbrella pine" cloud (Act 1 → Act 2 break, seen from the forum).
  - Afternoon: pumice rain, daylight dims to brown twilight, ~15 cm of lapilli per hour (Act 2).
  - Evening–night: roofs begin collapsing under pumice load; panicked exodus (Act 2 → Act 3).
  - ~01:00–07:30 next morning: column collapses in stages; pyroclastic surges destroy Herculaneum, then reach Pompeii; ~07:30 the final surge (Act 3 climax — survivable only by having left).
- **Real texture (use everywhere):** the *Cave Canem* mosaic; electoral graffiti by the sign-painter **Aemilius Celer** ("wrote this alone by moonlight"); *Salve lucru* ("Hail, profit!"); the garum empire of **Aulus Umbricius Scaurus**; the banker house of **Caecilius Iucundus**; the Temple of Isis (lovingly rebuilt after the 62 AD quake — its priests famously died carrying the goddess's treasures); the thermopolium counters with sunken dolia; the chained dog of the House of Orpheus (a real plaster cast). The 62 AD earthquake is living memory — elders say "we rebuilt before, we'll rebuild again," which is why so many stayed.

### 3.2 Cast 🔒 (names locked; all speaking roles get one locked voice each — §7)

| Character | Who | Fate thread (what the player's time can change) |
|---|---|---|
| **Lucius** (hero, 17) | Apprentice fresco painter, teal tunic, brush satchel | Whether he leaves in time — and what he carries out |
| **Aemilius Celer** (master, 50s) | Sign-painter and fresco master, based on the real Celer | Refuses to abandon his unfinished masterwork; can be persuaded — but only if trust was built in Act 1 |
| **Restituta** (19) | Thermopolium barmaid, quick-tongued, Lucius's friend (name from real graffiti) | Waits for her brother who went to the harbor; player can find out the truth for her |
| **Iucunda** (40s) | Widowed banker of the Caecilii, keeps the ledgers | Won't leave without her strongbox; the player can carry it, carry her mother, or neither |
| **Priest of Isis** (60s) | Serene, fatalistic | Asks Lucius to save the goddess's sistrum, not himself — accepting or refusing shapes the epilogue's meaning |
| **The dog** (Orpheus) | Chained watchdog | The chain. There is a moment for it. Players will not forgive us if there isn't. |
| **Pliny the Younger** (voice only) | Narrator | His real letters, lightly adapted, frame the acts |

Casting rule: every named character is either attested at Pompeii or built from an attested name/role. Invented characters get attested *names* (graffiti corpus) — no "Marcus the Guard" generica.

### 3.3 Structure — five movements
- **Prologue (5 min): "Fresh Plaster."** Dawn. Tutorial-as-scene: Lucius paints a votive fresco panel with Celer — teaches Move, Look, Interact, Paint with zero tutorial text. The fountain sputters (foreshadow). Title card cracks onto a fresh plaster wall.
- **Act 1 (20 min): "Errands."** Morning. Deliveries across three districts introduce the cast and the city at its most alive — laundry, awnings, bread, election slogans. Hidden economy: every generous detour builds a *bond* flag that pays off in Acts 2–3. Light tremors mount. Ends at 13:00, in the forum, everyone looking up. Interest-curve hook: the column rise is scored, letterboxed, and silent except one held note.
- **Act 2 (25 min): "The Falling Sky."** Brown twilight, pumice ticking on roofs, then drumming. Traversal gains texture (debris to vault, awnings collapsing) but stays forgiving — pressure is emotional, not mechanical. The **time-spending engine runs openly now:** helping any character visibly advances the day-clock UI (a fresco sun-dial arc). The player can't do everything; the game never pretends otherwise.
- **Act 3 (20 min): "Night at Noon."** Black midnight air lit by embers; quakes; roofs failing. Whoever the player bonded with and helped is — or is not — in the escape group on the Stabiae road. The final surge is rendered as the screen itself becoming plaster — a white-heat flash freezing into fresco stillness. No gore, ever: bodies become *painted figures*, then casts.
- **Epilogue (5 min): "Excavation."** 1863. Fiorelli's dig. Slow pan through the excavated house: the player's own painted frescoes emerge from ash — each one depicting a choice they actually made. Fates of the cast delivered as museum placards. Pliny's closing lines. This is the L2 echo of the whole game: the record *is* the reward.

### 3.4 Narrative rules
- Hero's goal = player's goal at all times (survive, and decide what surviving means).
- State variables, not branching trees: `bond.{name}`, `helped.{name}`, `carried.{item}`, `left_at` — endings assemble from these.
- Every significant choice observably fires later (a choice with no epilogue fresco is decoration — cut it or pay it off).
- Delivery hierarchy: player *did it* > saw it > overheard it > read it. Codex entries are optional depth, never required exposition.
- Latin appears diegetically (graffiti, signs, prayers) with in-world translation via Look; dialogue is in the player's language.

---

## 4. ART DIRECTION

### 4.1 The conceit 🔒
The entire game is painted on a plaster wall. Scene transitions are plaster-crack wipes. Damage is flaking. The UI is painted borders and Roman capitals. The vignette is the wall's edge. When the world ends, the paint survives.

### 4.2 STYLE FORMULA
See §0. 🔒 Byte-identical in every generation prompt — static, animated, and *procedural*: canvas-drawn textures and particles are assets too and must obey the palette and line rules. Re-deriving the formula = full restyle = every asset invalidated; only the user can open that gate.

### 4.3 Prompt assembly (per pipeline contract)
`<kind template> + <asset description> + <STYLE FORMULA> + <kind suffix>`
- Asset descriptions are stable 3–4 word shorthands from the manifest (`the teal-robed apprentice`), never character names.
- Kind templates/suffixes come from the stylization reference (sprite / tile / background / ui), with this game's key-color rules from §0.
- Backgrounds: muted detail so foreground reads; **no characters, no UI** in background gens.

### 4.4 The visual arc (the game's biggest polish lever)
One city, four lighting states — the *same* scenes revisited under escalating grade sells the story wordlessly:

| Act | Ambient | Grade overlay (procedural, palette hexes) | Particles |
|---|---|---|---|
| Prologue/1 | Warm amber morning | Plaster Cream at low alpha, warm | Dust motes, birds, laundry sway |
| Act 2 | Brown twilight | Ochre→Ash Grey gradient, falling saturation | Pumice rain (2–4 px lapilli), roof-dust puffs |
| Act 3 | Black noon | Charcoal + Ember rim-light from screen edges | Dense ash, ember drift, quake dust curtains |
| Epilogue | Cold clear dawn, 1863 | Desaturated, Plaster Cream lift | Slow dust in sun shafts |

Grading is a config-data overlay (tunable live), not baked into backgrounds — backgrounds are generated once per scene in their *base* act state, plus one Act-3 variant for the three escape scenes only (asset budget discipline). All particles in the table above are instanced from the generated particle atlas (`fx_particle_atlas`, §4.7) — never drawn as shapes in code.

### 4.5 Scale & coherence rules
- `relative_scale` in hero-units on every manifest row (Lucius = 1.0; doorway ≈ 2.0; dog ≈ 0.45; fountain ≈ 1.4). Drives in-game sizing; never goes into prompts.
- **Contact sheet gate before wiring any asset wave:** all sprites side-by-side at relative scale on the street tile — check rendering style, outline weight, palette roles (hero pops, gold only on interactables, ember only on hazards), one perspective.
- Final in-game sizes: sprites 128 px, tiles 256 px, backgrounds 1280×720; LANCZOS downscale (not a pixel-art formula).

### 4.6 Typography & UI
- Headings/title: Roman square capitals (Trajan-like web-safe stack or licensed webfont); body: high-legibility humanist serif; minimum body size 16 px @ 720p, text-scale option ×1.0–×1.6.
- UI frames are painted fresco borders (generated `ui` assets); dialogue sits on a plaster panel, speaker names in capitals with an ochre underline.
- Diegetic where possible: the day-clock is a painted sundial arc; objectives are Lucius's charcoal sketches in a wax tablet (menu).

### 4.7 Provenance & purpose laws 🔒 (v1.1)

**The one-hand rule (provenance).** The finished screen must look like one artist painted everything. Every visible pixel is either (a) generated through the pipeline with the STYLE FORMULA embedded, or (b) *derived* from generated pixels — cut, tinted, skewed, or instanced. Raw code-drawn shapes (rects, circles, lines, gradient blobs) never appear as visible objects. Concretely:

- **Particles are art, not circles.** Ash, embers, dust motes, and pumice come from a generated particle atlas (`fx_particle_atlas`) — small fresco-pigment flecks on a key background, keyed, then instanced and batched. A grey canvas circle falling through a painted scene is the single fastest way to make the whole screen read as programmer-assembled.
- **Transitions use painted cracks.** Plaster-crack wipes draw from the generated crack set (`fx_crack_set`) with randomized rotation/scale — never procedural line segments.
- **UI is generated frames + real typography.** No CSS borders, box shadows, gradients-as-decoration, or default-styled buttons anywhere in the product.
- **Ambient motion deforms generated art.** Mesh-skew on awnings and laundry, sway/bob on NPC sprites — deforming painted pixels is derivation and allowed; drawing new shapes to animate is not.
- **Sanctioned pure-code layers** — only things that read as *light and typography*, never as objects: color-grade overlays and vignette (palette hexes, low alpha), letterbox bars, text in the chosen fonts, and the dev overlay behind its query flag. That list is closed.

**The motion law (nothing is ever fully still) 🔒 (v1.2).** A static AI image on screen reads as
cheap no matter how good the painting is. Every shipped scene must pass the **freeze test**: if any
3-second recording of the screen could be mistaken for a still image, the scene fails review.

- **Backgrounds are living plates, not paintings.** Every scene backdrop ships as a ~4 s seamless
  looping ambient video generated *from* its approved still (same start and end frame, camera
  locked): water trickles, cloth breathes, smoke drifts, light shimmers. The still remains as the
  loading poster, the parallax/derivation source, and the fallback. Living plates are assets —
  manifest rows, FORMULA embedded via their source still. Budget ≤ 4 MB per plate.
- **Motion stack per scene (minimum):** living plate + hero spritesheets + two element motions
  (NPC sway or sheets, ambient deformation) + particle layer + light motion (grade shift, marker
  pulse) + subtle camera breathing (≤ 4 px drift). More is allowed; less fails the freeze test.
- **UI never pops.** Everything eases in and out; text types; markers pulse; panels slide. An
  instant state change with no transition is a defect.

**The purpose rule (no orphan set dressing).** Nothing enters a scene without a declared job, and the manifest enforces it: every `design/assets.csv` row carries a `purpose` value —

| Purpose | Meaning |
|---|---|
| `verb` | Serves an interaction — interactable, carryable, paintable subject, verb feedback |
| `story` | A character, or a Look-able rooted in a real Pompeii artifact |
| `readability` | Landmark, guidance, silhouette separation, or a signal color doing its job |
| `alive` | A named ambient source from the world-alive pass (motion or soundscape) |
| `system` | UI, transitions, particles, grading — the frame around the painting |

An asset that fits none of these is cut *before* generation, not after. In-scene corollary: if a playtester can point at anything on screen and ask "why is that there," the answer must name one of the five jobs. "It filled space" is a defect, not an answer.

---

## 5. GAMEPLAY

### 5.1 Verbs 🔒 (few and strong — each answers multiple resistances)
1. **Move** (walk/run; contextual vault in Acts 2–3)
2. **Look** (examine — feeds codex, translates Latin, reveals hearts of scenes)
3. **Talk** (dialogue with timed-neutral choices — no twitch timers; silence is itself a choice at marked beats)
4. **Help/Carry** (the time-spender: physical assistance, carrying people/objects; visibly advances the day-clock)
5. **Paint** (at easel moments: compose a small votive fresco by choosing subject from the scene — the game's signature verb; every painting is an epilogue payload)

Resistance × verb check: crowd (Move/Talk), debris (Move/Help), fear (Talk), locked chain (Help), despair (Paint). No unanswerable rows; no verb answering everything.

### 5.2 Agency metrics 🔒 (frozen before mass content)
- Walk 220 px/s, run 380 px/s @ 720p reference; interaction radius 90 px (generous — honest near-misses count)
- Scene length 3–6 screens; parallax 5 layers (far sky / Vesuvius / mid architecture / play layer / foreground occluders)
- Dialogue: ≤3 choices, ≤12 words per choice line

### 5.3 Teaching loop
Every pattern: introduce in safety → mild-cost test → combine → exam under pressure. Example (vault): a fallen amphora in Act 1 (optional shortcut) → debris in Act 2 (mild) → vault-while-quake in Act 3 (exam). Every tutorial *text* is a scene that failed — build the situation instead.

### 5.4 Choice economy
- Resource = time slots per act (Act 2: 3 slots, Act 3: 2 slots vs 5+ worthy claims). Sources: act starts; sinks: Help/Carry/detours. No inflation possible — the design is the scarcity.
- A comeback exists (a cold Act 1 player can still earn one Act 3 rescue), and good play still matters (bonds unlock cheaper/faster helps — Celer leaves only for a bonded Lucius).
- Hostile-input tolerance: spamming interact, abandoning a carry mid-way, running the wrong way, standing still through a quake — all produce coherent, non-breaking outcomes.

---

## 6. ANIMATION (spritesheet pipeline law)

Per the 2D animation reference — video-to-spritesheet (`flux_2` key pose → `seedance_1_5` 4 s video → frame select → per-frame background removal → grid sheet). Non-negotiables: subject never cropped (margins above head/below feet at every stage); aspect ratio passed explicitly = key-pose ratio; loops pass start = end frame, one-shots start only; facing lock + camera lock + prop-inertia negative block in every video prompt; sprites face **right**, engine mirrors for left.

**Hero sheet plan (waves of 2–3):**

| Wave | Sheet | frames | fps | loop |
|---|---|---|---|---|
| 1 | `lucius_idle` | 12 | 10 | loop |
| 1 | `lucius_walk` | 16 | 14 | loop |
| 2 | `lucius_run` | 16 | 16 | loop |
| 2 | `lucius_paint` | 14 | 12 | once |
| 3 | `lucius_carry_walk` | 16 | 14 | loop |
| 3 | `lucius_brace` (quake) | 10 | 12 | once |

**NPC economy (the polish trick):** NPCs are *static* sprites brought to life procedurally — ±1.5° rotation sway, 2 px bob at 0.4–0.7 Hz (randomized phase), occasional flip-free head-tilt frames. Reads as life at a fraction of the budget; spend real sheets on the hero and (wave 4, if budget allows) the dog (`dog_idle` loop, `dog_strain` once).

**Environmental life is deformation and instancing, never new shapes (§4.7):** awning/laundry sway (sine mesh-skew of the generated art), smoke columns and fountain spray (atlas particles), birds (3-frame generated micro-sheet acceptable in wave 4).

---

## 7. AUDIO

Three layers via the audio pipeline: music `sonilo_music`, SFX `mirelo_text_to_audio`, voice `inworld_text_to_speech`.

- **Music (max 2 tracks, both instrumental, looped):**
  1. *Life theme* — warm lyre/aulos over soft hand percussion, Mediterranean, unhurried (`duration=40`, calm). Plays Acts P/1, returns desaturated-quiet in the epilogue.
  2. *Ash theme* — low drones, distant sub-rumble, sparse bowed strings, slow pulse (`duration=30`, intense). Acts 2–3. Under the final surge: silence — the loudest thing in the game.
- **SFX (max 5, one isolated sound each):** ① deep ground rumble (`4s`, loop under quakes) ② pumice rain patter on tile roofs (`5s`, loop, Act 2's signature sound) ③ crowd panic murmur (`4s`, loop, distant) ④ single brush stroke on wet plaster (`1s` — the Paint verb's tactile joy) ⑤ dog bark (`1s`).
- **Voice:** one locked voice per speaking entity, chosen from the allowed list (gender/language matched; English `(en)` first). Pliny's narrator voice is the casting priority — older, measured, unsentimental. Lines generated per-line from the external strings file so localization stays a data change.
- **Mix law:** voice ≈ −6 dBFS, SFX −10…−12, music −18…−20; true-peak ≤ −3 dBFS. The one sanctioned loudness exception: the roof-collapse beat in Act 3.

---

## 8. TECHNOLOGY & PERFORMANCE

- Engine per the build reference skeletons (client-only app; no build step). Fixed-timestep simulation + interpolated render; seeded RNG; logic/render split — same input, same game.
- **Budgets (crash-grade if exceeded, measured on dev overlay, weakest platform):** 60 fps target / 30 fps floor on low-end mobile; particles batched (ash is one draw path, never per-particle state objects); zero allocations in the frame loop; the hidden is neither drawn nor created (scene culling by camera + 1 screen).
- Dev overlay behind a query flag: fps, frame time, entity/draw counts, current state vars (`bond.*`, `helped.*`, clock).
- Saves: autosave on scene entry + act boundary; save = the state-variable set + scene id (small, robust).
- Accessibility 🔒 from day one: remappable bindings (physical codes + gamepad), text scale, screen-shake and flash toggles, high-contrast letterbox option, subtitles on by default for narration; critical signals always dual-channel (quake = shake + rumble + vignette pulse — survives any single toggle).
- All strings in `strings/en.json`; keys namespaced (`dlg.restituta.a2.01`, `codex.garum.title`).

---

## 9. POLISH BIBLE — what "finished indie game" means here

The difference between a prototype and *Gris* is ~40 small disciplines. This is our checklist; every scene ships against it.

**Motion & feel**
- [ ] Camera: eased follow (cubic in-out), soft leading offset in run direction, act-scripted framing beats; letterbox bars for cinematics (ease in 300 ms)
- [ ] Screen shake: config-data (amplitude/frequency/decay per quake tier), rotational component ≤0.5°, always paired with rumble SFX + vignette pulse, honoring the toggle
- [ ] Every interactable: idle shimmer (gold accent, 2 s period), press acknowledgment ≤1 frame, and a later echo (L2)
- [ ] Transitions: plaster-crack wipe between scenes (crack lines from a small generated set, randomized rotation); act cards on fresh-plaster texture
- [ ] Parallax: 5 layers everywhere; foreground occluders (columns, amphorae) at 1.15× for depth

**World-alive pass (every scene, no exceptions)**
- [ ] ≥3 ambient motion sources (laundry, awning, smoke, birds, water, NPC sway)
- [ ] ≥1 Look-able detail rooted in a real Pompeii artifact
- [ ] Act-appropriate particle layer + grade overlay active
- [ ] Soundscape: music + ≥1 looping ambient SFX appropriate to act

**UX & first minute**
- [ ] Launch → first meaningful action in <30 s (title cracks on, one input starts the prologue)
- [ ] Controls learnable on demand (wax-tablet menu), never front-loaded
- [ ] On return from save: current goal + next step visible immediately (Lucius's charcoal sketch)
- [ ] Options reachable before play; every refusal explains why and how to lift it

**Craft floors**
- [ ] No raw fades where a crack-wipe belongs; no default browser fonts; no placeholder art in any committed build; no string literals in code
- [ ] Hero feet planted (union-bbox sheets, bottom-center anchor); no sprite jitter
- [ ] Ending sequence and title screen get double polish budget — first and last impressions are the review

**Definition of Done for the game:** all boxes above on all scenes, contact-sheet coherence pass on the full asset set, 60 min playthrough with zero console errors on desktop + mobile, all fates reachable, epilogue reflects every recorded choice.

---

## 10. ASSET MANIFEST CONVENTIONS

Manifest lives at `design/assets.csv` — **the manifest is law**: the build consumes only declared assets; needing something new means amending the manifest first. Columns: `id, role, type, description, size_ratio, style_ref, source, relative_scale, wave, purpose` (purpose values per §4.7 — a row without a defensible purpose does not get generated).

Wave discipline (respecting ≤10 static + 2–3 sheets per wave):
- **Wave 1 (vertical slice: Prologue + one Act 1 street):** hero base, master Celer, street background ×2, forum background, street-stone tile, dialogue UI frame, sundial UI, `lucius_idle`, `lucius_walk`
- **Wave 2 (cast + Act 2):** Restituta, Iucunda, priest, dog, Act 2 background variants, `lucius_run`, `lucius_paint`
- **Wave 3 (Act 3 + epilogue):** ash-state backgrounds, excavation scene, fresco-painting overlays, `lucius_carry_walk`, `lucius_brace`
- **Wave 4 (life & luxury, budget permitting):** dog sheets, bird micro-sheet, extra Look-details

Audio waves follow the same slices (life theme + brush + rumble first).

---

## 11. GENERATION PLAYBOOK — getting the best out of the pipeline

How we use Higgsfield so the output looks authored, not assembled. These are working rules for every generation session.

1. **One primary model, one formula, one wave at a time.** All statics through `nano_banana_2` with the formula byte-identical; spritesheets through the key-pose → video pipeline. A single generator across asset kinds is itself a cohesion win — never spread kinds across models without a reason written here.
2. **Identity travels by image, not by description.** The hero's approved base sprite is the visual anchor: it is passed as the media reference into every key-pose generation, so all six animation sheets animate *the same painted figure* rather than six re-imaginings. The video-to-spritesheet pipeline then guarantees frame-to-frame identity by construction — every frame comes from one video of one image, which is why characters don't "boil" the way per-frame image generation does.
3. **Review waves as a set, not asset-by-asset.** Submit a wave in parallel, lay everything on the contact sheet at relative scale on the street tile, and judge the *set*: same rendering hand, same outline weight, palette roles respected, one perspective. Sampling variance is invisible one asset at a time and obvious side-by-side.
4. **The in-situ mockup gate.** Before wiring any wave into code, composite the sprites over the actual generated background at 1280×720 and review the screenshot. Scale mismatches, saturation pops, and outline-weight clashes only show up in situ — a problem caught here costs one re-roll; caught after coding it costs a debugging session.
5. **Keying is where "AI-made" leaks in.** Right key color per asset (§0), enclosed key-region cleanup, and a 2× zoom matte check on 3–4 frames of every sheet. Edge halos, eaten brush-tips, and background flecks stuck to sprites are the #1 tell of AI asset assembly — a clean matte is invisible, a dirty one poisons every scene it touches.
6. **Re-roll, don't re-prompt.** Style drift is sampling variance: re-roll the same prompt (budget 2), take the best, compensate in code with tint/scale. Edit the description only when the *content* is wrong. Never touch the formula to chase one asset.
7. **Resolution is chosen at generation, never after.** 1k at generation, LANCZOS downscale to final in-game sizes. No post-hoc upscaling — upscaled art sits visibly sharper/softer than its neighbors and breaks the one-hand rule.
8. **Matte strategy is chosen against the formula, not against a default.** The formula's own words ("on aged plaster") outrank a background instruction: asking for a subject on flat chroma green yields a subject on painted plaster, and the key then removes nothing. Two matte routes, picked per asset:
   - **Chroma key** for *objects and figures* — the model accepts a coloured void behind a thing it understands as an object. Key colour per §0.
   - **Luminance matte** for *lettering, glows, embers, ash and smoke* — generate bright subject on a solid pure-black void and derive alpha from luminance. The soft painted edge is preserved instead of being cut off by a fuzz threshold, which is exactly what a hard-edged rectangle looks like when it goes wrong.
   Verify the matte numerically before accepting it: mean alpha of the outer 5% strips should be near zero on a keyed asset. ~0.5 means the "background" is still painted content and the asset will composite as a pasted card. (Learned the expensive way on `ui_title` — see v1.3.)
9. **Derived layers inherit coherence for free.** Parallax far/mid layers and foreground occluders are cut from the scene's own generated background family, so every layer of a scene shares pigment, lighting, and brush character by construction instead of by luck. (Fresco's flat ambient lighting also means sprites don't carry a baked light direction that could clash between scenes — one more reason the style choice works for us.)

## 12. CHANGE CONTROL

- 🔒 items (formula, token, palette roles, cast names, profile, verbs, agency metrics once slice ships, accessibility floor) change only by explicit recorded decision at the top of this file's changelog — never silently in a working session.
- One meaningful change at a time when tuning; numbers live in config data, fixed before the code they judge.
- Style drift on a generated asset: re-roll same prompt (≤2), then best-of + code compensation (tint/scale). *Never* "improve" the formula to chase one asset.
- This bible is read at the start of every working session on the game. If a decision isn't in the bible, it isn't decided; when made, it gets written here.

### Changelog
- **v1.5** — Lifecycle law added to §8: **visibility is `document.hidden`, never window focus.** The
  game ships inside an iframe, so its window routinely does not hold focus while visible and being
  played; pausing the loop on `blur` froze it permanently, discarding every input while the last
  painted frame stayed on screen — a perfect imitation of a dead control. Pause on `visibilitychange`
  (+ `pagehide`/`pageshow`), and hold the invariant that a running loop on a non-hidden page is never
  paused, so the frozen state cannot persist. Testing law: reproduce against **the URL and engine the
  player actually uses**. Three mobile passes missed this because they all used `?__raw=1&dev=1` on a
  focused page — the one configuration in which the bug cannot occur.
- **v1.4** — Mobile responsiveness law added to §4.7: **no frame that answers an input may also start
  a media decoder.** A cold `play()` on a 720p plate cost a 1225 ms frozen frame on the tap that
  begins the game — the input registered, but the screen could not repaint, which reads to a player
  as a dead control. Heavy startup is deferred past the next paint (65 ms after the fix). Corollaries
  now binding: muted inline plates autoplay at boot so the title screen is never a still (only audio
  waits for the gesture); plates must be **attached to the document** or Safari refuses to decode
  them; and the destination plate is warmed inside the transition wipe, never on the frame the new
  scene appears. Build note: push to GitHub and have the sandbox curl the raw source at that sha —
  pasting source through tool output corrupts at length.
- **v1.3** — Living-plate performance rule: only the visible plate decodes. `setPlate()` pauses every
  off-screen plate and non-adjacent plates preload metadata only; six plates decoding concurrently
  cost 20+ fps. Measured after the fix: 60/60/60/54/58/43/48 fps across title → workshop → paint →
  forum → look → omen → end, versus a 34 fps worst case before. Added §11.8 matte strategy
  (chroma key for objects, luminance matte for lettering/glow/ash) after `ui_title` v1 shipped as a
  framed panel pasted over the title vista — the exact "looks AI" failure the one-hand rule exists to
  prevent. **Model ID note:** the API resolves `nano_banana_2` → `nano_banana_flash`; every asset in
  Waves 1–2 went through the same mapping, so the single-hand guarantee holds, but the real ID is
  recorded here so the §11.1 lock is honest.
- **v1.2** — Motion law added to §4.7 (freeze test; backgrounds become looping living-plate
  videos; per-scene motion stack minimum; UI easing mandate). Manifest gains living-plate rows.
- **v1.1** — Style formula approved by owner. Added §4.7 provenance & purpose laws (one-hand rule: no visible code-drawn shapes; purpose column in manifest) and §11 generation playbook. Manifest gains `purpose` column plus `fx_particle_atlas` and `fx_crack_set` rows.
- **v1.0** — Founding version: concept locked (*The Last Day of Pompeii*, cinematic narrative adventure), style formula derived, cast/structure/polish bible established.

## Deployment record
- **Play URL:** https://serene-aspen-432.higgsfield.gg/ · **game_id:** `ed543f9c-354a-4765-99f8-026fba4c5e7c` (pass this id back to deploy_game to update in place — never redeploy without it)
- Vertical slice v1 (Wave 1): workshop → street → forum; living-plate backgrounds, hero idle/walk sheets, paint tutorial, Celer dialogue with bond choice, Vesuvius reveal, end card.
