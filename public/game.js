// THE LAST DAY OF POMPEII — vertical slice client.
// Per GAME_BIBLE.md: fixed-timestep, seeded RNG, provenance rule (§4.7) —
// every visible pixel is generated art or derived from it; code draws only
// light (grade/vignette/letterbox) and typography.
import { STR } from "./strings.js";

// ---------- constants (balance/polish data lives here, §9.5) ----------
const VW = 1280, VH = 720;              // virtual resolution
const STEP = 1000 / 60;
const WALK = 220 / 1000, RUN = 380 / 1000;   // px per ms @720p
const GROUND_Y = 648;                    // hero feet line
const HERO_H = 250;                      // hero on-screen height (hero-unit 1.0)
const INTERACT_R = 90;                   // generous radius (bible §5.2)
const PARALLAX_SCALE = 1.06, PARALLAX_PX = 26;
const MUSIC_VOL = 0.22, SFX_VOL = 0.65;  // ≈ -18 dBFS music vs -10 sfx
const FADE_MS = 750, CRACK_MS = 1500;

// ---------- seeded RNG (determinism, bible §8) ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(79);

// ---------- input: commands from key codes, touch zones, gamepad ----------
const BIND = { KeyA: "left", KeyD: "right", ArrowLeft: "left", ArrowRight: "right",
               KeyE: "action", Space: "action", Enter: "action", KeyW: "action", ArrowUp: "action",
               ShiftLeft: "run", ShiftRight: "run" };
const PAD = { 0: "action", 1: "run", 12: "action", 14: "left", 15: "right" };
const held = new Set(); const touch = new Set();
let anyInputThisFrame = false;
addEventListener("keydown", e => { const c = BIND[e.code]; if (c) { if (!e.repeat) pressed.add(c); held.add(c); anyInputThisFrame = true; e.preventDefault(); } });
addEventListener("keyup", e => { const c = BIND[e.code]; if (c) held.delete(c); });
function touchZone(t) {
  const x = t.clientX / innerWidth;
  return x < 0.33 ? "left" : x > 0.66 ? "right" : "action";
}
addEventListener("touchstart", e => { for (const t of e.changedTouches) { const z = touchZone(t); touch.add(z); pressed.add(z); anyInputThisFrame = true; } e.preventDefault(); }, { passive: false });
addEventListener("touchmove", e => { touch.clear(); for (const t of e.touches) touch.add(touchZone(t)); e.preventDefault(); }, { passive: false });
addEventListener("touchend", e => { touch.clear(); for (const t of e.touches) touch.add(touchZone(t)); e.preventDefault(); }, { passive: false });
const padPrev = new Set();
function padCommands(out) {
  for (const gp of navigator.getGamepads?.() ?? []) {
    if (!gp) continue;
    gp.buttons.forEach((b, i) => {
      const c = PAD[i];
      if (c && b.pressed) { out.add(c); if (!padPrev.has(c)) pressed.add(c); padPrev.add(c); anyInputThisFrame = true; }
      else if (c && !b.pressed) padPrev.delete(c);
    });
    const ax = gp.axes?.[0] ?? 0;
    if (ax < -0.35) out.add("left");
    if (ax > 0.35) out.add("right");
  }
  return out;
}
const pressed = new Set();               // edge-triggered commands, cleared per step
const commands = () => padCommands(new Set([...held, ...touch]));

// ---------- canvas ----------
const canvas = document.getElementById("c"), ctx = canvas.getContext("2d");
const DPR_CAP = 1.5;
let view = { s: 1, ox: 0, oy: 0 };
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, DPR_CAP);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  canvas.style.width = innerWidth + "px"; canvas.style.height = innerHeight + "px";
  const s = Math.min(innerWidth / VW, innerHeight / VH);
  view = { s: s * dpr, ox: (innerWidth * dpr - VW * s * dpr) / 2, oy: (innerHeight * dpr - VH * s * dpr) / 2 };
}
addEventListener("resize", resize); addEventListener("orientationchange", resize); resize();

// ---------- assets ----------
const IMG = {}, AUD = {}, VID = {};
// living plates (bible §4.7 motion law): looping ambient videos over poster stills.
// iOS Safari will not decode a <video> that is outside the document, so the plates
// live in a hidden host instead of floating detached.
const plateHost = document.createElement("div");
plateHost.setAttribute("aria-hidden", "true");
plateHost.style.cssText =
  "position:fixed;left:0;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none";
document.body.appendChild(plateHost);
function loadPlate(name, src, eager) {
  const v = document.createElement("video");
  v.muted = true; v.loop = true; v.playsInline = true;
  v.setAttribute("playsinline", ""); v.setAttribute("muted", "");
  v.preload = eager ? "auto" : "metadata";
  v.src = src;
  plateHost.appendChild(v);
  VID[name] = v;
}
let platesStarted = false, activePlate = "bg_title";
// A cold play() on a 720p plate blocks the main thread for >1s on a phone. Warming
// pays that cost while the player is looking at something else; every later switch
// to a warmed plate resumes instead of starting from cold.
const warmed = new Set();
function warmPlate(name) {
  const v = VID[name];
  if (!v || warmed.has(name)) return;
  warmed.add(name);
  v.preload = "auto";
  v.play().then(() => { if (name !== activePlate) v.pause(); }).catch(() => {});
}
// only the visible plate decodes — hidden plates are paused (perf law: the hidden is not created)
function setPlate(name) {
  activePlate = name;
  if (!platesStarted) return;
  warmed.add(name);
  for (const k in VID) {
    const v = VID[k];
    if (k === name) { if (v.paused) v.play().catch(() => {}); }
    else if (!v.paused) v.pause();
  }
}
function startPlates() {
  if (platesStarted) return;
  platesStarted = true;
  setPlate(activePlate);
}
function loadImage(name, src) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => { IMG[name] = i; res(); };
    i.onerror = () => rej(new Error(src));
    i.src = src;
  });
}
// spritesheet metadata parsed from filename per bible convention
function parseSheet(file) {
  const m = file.match(/_f(\d+)_(\d+)x(\d+)_g(\d+)x(\d+)_fps(\d+)_(loop|once)\.png$/);
  return m && { frames: +m[1], cw: +m[2], ch: +m[3], cols: +m[4], rows: +m[5], fps: +m[6], loop: m[7] === "loop" };
}
const SHEETS = {};   // name -> {img, meta}
async function loadSheet(name, file) {
  await loadImage("sheet_" + name, "./assets/" + file);
  SHEETS[name] = { img: IMG["sheet_" + name], meta: parseSheet(file) };
}
function drawSheet(name, x, y, targetH, t, flip) {
  const s = SHEETS[name]; if (!s) return;
  const { frames, cw, ch, cols, fps, loop } = s.meta;
  let f = Math.floor(t * fps / 1000);
  f = loop ? f % frames : Math.min(f, frames - 1);
  const sx = (f % cols) * cw, sy = Math.floor(f / cols) * ch;
  const w = targetH * cw / ch;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(s.img, sx, sy, cw, ch, -w / 2, -targetH, w, targetH);
  ctx.restore();
}
function loadAudio(name, src, vol, loop) {
  const a = new Audio(src); a.volume = vol; a.loop = !!loop; a.preload = "auto";
  AUD[name] = a;
}
function sfx(name) { const a = AUD[name]; if (a) { try { a.currentTime = 0; a.play(); } catch (e) {} } }

// particle atlas: grid sheet, cells indexed
function drawParticle(idx, x, y, size, alpha, rot) {
  const s = SHEETS.particles; if (!s) return;
  const { frames, cw, ch, cols } = s.meta;
  const f = idx % frames;
  const sx = (f % cols) * cw, sy = Math.floor(f / cols) * ch;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y); if (rot) ctx.rotate(rot);
  ctx.drawImage(s.img, sx, sy, cw, ch, -size / 2, -size / 2, size, size);
  ctx.restore();
}

// ---------- world state ----------
const state = {
  mode: "loading",          // loading | title | play | dialogue | paint | look | omen | end
  scene: "workshop",
  heroX: 300, facing: 1, moving: false, running: false, animT: 0,
  time: 0,                  // day progress 0..1 shown on sundial
  objective: "paint",
  bond: {},                 // per-character bond flags
  painted: 0,               // votive strokes done (of 3)
  talked: {},               // per-character talked flags
  sawVesuvius: false,
  dlg: null,                // {lines:[{who,text}], i, choiceAt?, options?, replies?, flag?, chosen}
  lookText: null,
  transition: null,         // {to, t, phase}
  titleT: 0, endT: 0, modeT: 0,
  particles: [],
};

// dialogue definitions per character (bible §5: state variables, not scene trees)
const DLG = {
  celer: {
    who: STR.celerName,
    first: { lines: [STR.dlgCeler1, STR.dlgCeler2], choiceAt: 1,
             options: [STR.dlgCelerChoiceA, STR.dlgCelerChoiceB],
             replies: [STR.dlgCelerReplyA, STR.dlgCelerReplyB] },
    after: STR.dlgCelerAfter,
  },
  restituta: {
    who: STR.restitutaName,
    first: { lines: [STR.dlgRest1], choiceAt: 0,
             options: [STR.dlgRestChoiceA, STR.dlgRestChoiceB],
             replies: [STR.dlgRestReplyA, STR.dlgRestReplyB] },
    after: STR.dlgRestAfter,
  },
  iucunda: {
    who: STR.iucundaName,
    first: { lines: [STR.dlgIucunda1] },
    after: STR.dlgIucundaAfter,
  },
  priest: {
    who: STR.priestName,
    first: { lines: [STR.dlgPriest1], choiceAt: 0,
             options: [STR.dlgPriestChoiceA, STR.dlgPriestChoiceB],
             replies: [STR.dlgPriestReplyA, STR.dlgPriestReplyB] },
    after: STR.dlgPriestAfter,
  },
};

const SCENES = {
  workshop: {
    bg: "bg_workshop", grade: "rgba(217,164,65,0.10)",
    entities: [
      { id: "celer", x: 380, kind: "npc", npc: "npc_celer", h: 1.05, label: STR.interactTalk },
      { id: "easel", x: 850, kind: "paint", label: STR.interactPaint },
      { id: "pigments", x: 580, kind: "look", label: STR.interactLook, text: STR.lookPigments },
    ],
    exits: { right: "street" },
    dust: 14,
  },
  street: {
    bg: "bg_street", grade: "rgba(217,164,65,0.05)",
    entities: [
      { id: "fountain", x: 380, kind: "look", label: STR.interactLook, text: STR.lookFountain },
      { id: "iucunda", x: 640, kind: "npc", npc: "npc_iucunda", h: 0.95, label: STR.interactTalk },
      { id: "graffiti", x: 900, kind: "look", label: STR.interactLook, text: STR.lookGraffiti },
      { id: "dog", x: 1080, kind: "dog", npc: "npc_dog", h: 0.45, label: STR.interactLook, text: STR.lookDog },
    ],
    exits: { left: "workshop", right: "thermopolium" },
    dust: 8,
  },
  thermopolium: {
    bg: "bg_thermopolium", grade: "rgba(217,164,65,0.06)",
    entities: [
      { id: "restituta", x: 560, kind: "npc", npc: "npc_restituta", h: 0.95, label: STR.interactTalk },
      { id: "counter", x: 820, kind: "look", label: STR.interactLook, text: STR.lookCounter },
    ],
    exits: { left: "street", right: "temple" },
    dust: 8,
  },
  temple: {
    bg: "bg_isis_temple", grade: "rgba(217,164,65,0.08)",
    entities: [
      { id: "priest", x: 500, kind: "npc", npc: "npc_priest", h: 1.0, label: STR.interactTalk },
      { id: "altar", x: 820, kind: "look", label: STR.interactLook, text: STR.lookAltar },
    ],
    exits: { left: "thermopolium", right: "forum" },
    dust: 10,
  },
  forum: {
    bg: "bg_forum", grade: "rgba(217,164,65,0.07)",
    entities: [
      { id: "vesuvius", x: 640, kind: "look", label: STR.interactLook, text: STR.lookVesuvius },
    ],
    exits: { left: "temple" },
    dust: 8,
  },
};

function initParticles() {
  state.particles = [];
  const n = SCENES[state.scene].dust;
  for (let i = 0; i < n; i++) {
    state.particles.push({
      idx: Math.floor(rng() * 32), x: rng() * VW, y: rng() * (VH - 160),
      vx: (rng() - 0.5) * 0.008, vy: 0.004 + rng() * 0.008,
      size: 5 + rng() * 9, a: 0.12 + rng() * 0.2, rot: rng() * 6.28, vr: (rng() - 0.5) * 0.0004,
    });
  }
}

// ---------- audio start (autoplay policy: first input) ----------
let musicStarted = false;
function startMusic() {
  if (musicStarted || !AUD.music) return;
  AUD.music.play().then(() => { musicStarted = true; }).catch(() => {});
}

// Work that must never run on the frame that answers an input. Starting a cold
// video or audio decoder costs >1s on a phone; on the tap frame that reads as a
// dead screen, so it runs after the next paint instead.
let deferredWork = null;
function afterNextPaint(fn) { deferredWork = fn; }

// ---------- update ----------
function setMode(m) { state.mode = m; state.modeT = 0; }
function nearestEntity() {
  let best = null, bd = INTERACT_R;
  for (const e of SCENES[state.scene].entities) {
    if (e.id === "easel" && state.objective !== "paint") continue;
    const d = Math.abs(e.x - state.heroX);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
function beginTransition(to) {
  if (state.transition) return;
  state.transition = { to, t: 0 };
  // The crack wipe gives ~1.5 s of cover: warm the destination decoder inside it
  // rather than on the frame the new scene has to appear.
  afterNextPaint(() => warmPlate(SCENES[to].bg));
}
function advanceTime(v) { state.time = Math.min(1, state.time + v); }

function interact(e) {
  if (e.kind === "npc") {
    const d = DLG[e.id];
    if (state.talked[e.id]) {
      state.dlg = { who: d.who, lines: [d.after], i: 0 };
    } else {
      const f = d.first;
      state.dlg = { who: d.who, id: e.id, lines: f.lines.slice(), i: 0,
                    choiceAt: f.choiceAt, options: f.options, replies: f.replies,
                    chosen: f.options ? -1 : undefined };
    }
    setMode("dialogue");
  } else if (e.kind === "dog") {
    sfx("dog");
    state.lookText = e.text; setMode("look");
  } else if (e.kind === "look") {
    state.lookText = e.text; setMode("look");
    if (e.id === "vesuvius" && !state.sawVesuvius) { state.sawVesuvius = true; advanceTime(0.18); }
  } else if (e.kind === "paint") {
    setMode("paint");
  }
}
function beginOmen() {
  setMode("omen");
  sfx("rumble");
  if (AUD.pumice) { AUD.pumice.loop = true; AUD.pumice.volume = 0; AUD.pumice.play().catch(() => {}); }
  if (AUD.ash) { AUD.ash.volume = 0; AUD.ash.play().catch(() => {}); }
  // pumice falls faster and heavier than dust
  for (const p of state.particles) { p.vy = 0.06 + rng() * 0.12; p.vx = 0.004; }
}

function update(dt, cmds) {
  state.modeT += dt;
  // ambient particles always drift
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.y > VH - 120) { p.y = -20; p.x = rng() * VW; }
    if (p.x < -20) p.x = VW + 10; if (p.x > VW + 20) p.x = -10;
  }
  if (state.transition) {
    state.transition.t += dt;
    if (state.transition.t >= CRACK_MS && state.transition.to) {
      state.scene = state.transition.to;
      state.heroX = state.transition.to === "workshop" ? VW - 140 :
                    (SCENES[state.transition.to].exits.left ? 140 : VW - 140);
      // entering from the right edge of previous scene → appear at left
      state.transition.to = null;
      setPlate(SCENES[state.scene].bg);
      initParticles();
      advanceTime(0.05);
    }
    if (state.transition.t >= CRACK_MS + FADE_MS) state.transition = null;
    pressed.clear(); return;
  }

  switch (state.mode) {
    case "title":
      if (pressed.size > 0) {
        setMode("play"); setPlate(SCENES[state.scene].bg); initParticles();
        // Answer the tap on this frame; spin the decoders up after it has painted.
        // startPlates() is a no-op unless muted autoplay was blocked at boot.
        afterNextPaint(() => { startMusic(); startPlates(); });
      }
      break;
    case "play": {
      const left = cmds.has("left"), right = cmds.has("right");
      state.moving = left !== right;
      state.running = state.moving && cmds.has("run") && SHEETS.run;
      if (state.moving) {
        const dir = right ? 1 : -1;
        state.facing = dir;
        state.heroX += dir * (state.running ? RUN : WALK) * dt;
        state.animT += dt;
      } else state.animT += dt;
      const sc = SCENES[state.scene];
      // edge exits
      if (state.heroX < 46) { if (sc.exits.left) beginTransition(sc.exits.left); else state.heroX = 46; }
      if (state.heroX > VW - 46) { if (sc.exits.right && (state.scene !== "workshop" || state.painted >= 3)) beginTransition(sc.exits.right); else state.heroX = VW - 46; }
      if (pressed.has("action")) {
        const e = nearestEntity();
        if (e) interact(e);
      }
      break;
    }
    case "dialogue": {
      const d = state.dlg;
      if (d.choiceAt === d.i && d.chosen === -1) {
        if (pressed.has("left")) d.hover = 0;
        if (pressed.has("right")) d.hover = 1;
        if (d.hover === undefined) d.hover = 0;
        if (pressed.has("action")) {
          d.chosen = d.hover;
          if (d.chosen === 1) state.bond[d.id] = true;
          d.lines.push(d.replies[d.chosen]);
          d.i++; state.modeT = 0;
        }
      } else if (pressed.has("action") && state.modeT > 250) {
        d.i++; state.modeT = 0;
        if (d.i >= d.lines.length) {
          if (d.id) state.talked[d.id] = true;
          state.dlg = null; setMode("play");
        }
      }
      break;
    }
    case "omen": {
      // the sky falls: music crossfade, grade darkens, pumice thickens
      const t = Math.min(1, state.modeT / 8000);
      if (AUD.music && musicStarted) AUD.music.volume = MUSIC_VOL * (1 - t);
      if (AUD.ash) AUD.ash.volume = MUSIC_VOL * t;
      if (AUD.pumice) AUD.pumice.volume = 0.35 * t;
      if (state.modeT > 2600 && state.modeT - dt <= 2600) sfx("rumble");
      if (state.modeT > 5600 && state.modeT - dt <= 5600) sfx("rumble");
      if (state.modeT >= 9000) setMode("end");
      break;
    }
    case "look":
      if (pressed.has("action") && state.modeT > 300) { state.lookText = null; setMode("play"); }
      break;
    case "paint":
      if (pressed.has("action") && state.modeT > 200) {
        if (state.painted < 3) { state.painted++; sfx("brush"); state.modeT = 0; advanceTime(0.04); }
        if (state.painted >= 3 && state.objective === "paint") {
          state.objective = "street";
        }
      }
      if (state.painted >= 3 && state.modeT > 1400) { setMode("play"); state.lookText = null; }
      break;
    case "end":
      if (pressed.has("action") && state.modeT > 3000) location.reload();
      break;
  }
  // objective progression
  if (state.objective === "street" && state.scene === "forum") state.objective = "look";
  if (state.objective === "look" && state.sawVesuvius && state.mode === "play" && !state.dlg) {
    state.objective = "done"; beginOmen();
  }
  pressed.clear(); anyInputThisFrame = false;
}

// ---------- render ----------
function drawBg(now) {
  const sc = SCENES[state.scene];
  const par = -(state.heroX / VW - 0.5) * PARALLAX_PX;
  // camera breathing: ≤4 px slow drift (motion law)
  const bx = Math.sin(now * 0.00021) * 3, by = Math.cos(now * 0.00017) * 2;
  const w = VW * PARALLAX_SCALE, h = VH * PARALLAX_SCALE;
  const x = (VW - w) / 2 + par + bx, y = (VH - h) / 2 + by;
  const v = VID[sc.bg];
  if (v && v.readyState >= 2 && !v.paused) ctx.drawImage(v, x, y, w, h);
  else if (IMG[sc.bg]) ctx.drawImage(IMG[sc.bg], x, y, w, h);
}
function drawGround() {
  const t = IMG.tile_street; if (!t) return;
  const h = 128, w = Math.round(h * t.width / t.height), y = GROUND_Y + 4;
  ctx.save();
  ctx.globalAlpha = 0.92;
  for (let x = 0; x < VW; x += w) ctx.drawImage(t, x, y, w, h);
  ctx.restore();
  // soft blend of strip top into background (light layer, sanctioned)
  const g = ctx.createLinearGradient(0, y, 0, y + 26);
  g.addColorStop(0, "rgba(46,38,34,0.35)"); g.addColorStop(1, "rgba(46,38,34,0)");
  ctx.fillStyle = g; ctx.fillRect(0, y, VW, 26);
}
function drawNpcs(now) {
  for (const e of SCENES[state.scene].entities) {
    if (!e.npc) continue;
    const img = IMG[e.npc]; if (!img) continue;
    const h = HERO_H * e.h;
    const ph = e.x * 0.13; // phase offset per entity so sways don't sync
    const sway = Math.sin(now * 0.0012 + ph) * 0.018;
    const bob = Math.sin(now * 0.0019 + ph) * 2;
    ctx.save();
    ctx.translate(e.x, GROUND_Y + bob);
    ctx.rotate(sway);
    const w = h * img.width / img.height;
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
  }
}
function drawHero(now) {
  const name = state.moving ? (state.running && SHEETS.run ? "run" : "walk") : "idle";
  if (SHEETS[name]) drawSheet(name, state.heroX, GROUND_Y, HERO_H, state.animT, state.facing < 0);
  else if (IMG.lucius) {
    const img = IMG.lucius, w = HERO_H * img.width / img.height;
    ctx.save(); ctx.translate(state.heroX, GROUND_Y);
    if (state.facing < 0) ctx.scale(-1, 1);
    ctx.drawImage(img, -w / 2, -HERO_H, w, HERO_H); ctx.restore();
  }
}
function drawMarkers(now) {
  if (state.mode !== "play") return;
  for (const e of SCENES[state.scene].entities) {
    if (e.id === "easel" && state.objective !== "paint") continue;
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.0035);
    const near = Math.abs(e.x - state.heroX) < INTERACT_R;
    drawParticle(3, e.x, GROUND_Y - HERO_H - 34 - pulse * 6, 22 + pulse * 6, near ? 0.95 : 0.45, now * 0.001);
    if (near) {
      ctx.font = "600 22px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(232,217,189,0.95)";
      ctx.fillText(e.label, e.x, GROUND_Y - HERO_H - 56);
    }
  }
}
function drawParticles() {
  for (const p of state.particles) drawParticle(p.idx, p.x, p.y, p.size, p.a, p.rot);
}
function frameUI(x, y, w, h) {
  const f = IMG.ui_frame; if (!f) return;
  ctx.drawImage(f, x, y, w, h);
}
function wrapText(text, x, y, maxW, lh) {
  const words = text.split(" ");
  let line = "", yy = y;
  for (const wd of words) {
    const t = line ? line + " " + wd : wd;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = wd; yy += lh; }
    else line = t;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}
function drawDialogue() {
  const d = state.dlg; if (!d) return;
  const w = 940, h = 240, x = (VW - w) / 2, y = VH - h - 34;
  frameUI(x, y, w, h);
  const text = d.lines[Math.min(d.i, d.lines.length - 1)];
  ctx.fillStyle = "#2E2622"; ctx.textAlign = "left";
  ctx.font = "700 21px Georgia, serif";
  ctx.fillText(d.who, x + 90, y + 74);
  ctx.font = "20px Georgia, serif";
  // typewriter
  const chars = Math.floor(state.modeT / 14);
  wrapText(text.slice(0, chars), x + 90, y + 106, w - 180, 28);
  if (d.choiceAt === d.i && d.chosen === -1 && chars > text.length) {
    ctx.font = "600 19px Georgia, serif";
    d.options.forEach((o, i) => {
      const sel = (d.hover ?? 0) === i;
      ctx.fillStyle = sel ? "#A23E2E" : "#5a4c40";
      ctx.fillText((sel ? "› " : "  ") + o, x + 110, y + 156 + i * 30);
    });
  }
}
function drawLook() {
  if (!state.lookText) return;
  const w = 940, h = 200, x = (VW - w) / 2, y = VH - h - 34;
  frameUI(x, y, w, h);
  ctx.fillStyle = "#2E2622"; ctx.textAlign = "left";
  ctx.font = "italic 20px Georgia, serif";
  const chars = Math.floor(state.modeT / 12);
  wrapText(state.lookText.slice(0, chars), x + 90, y + 84, w - 180, 28);
}
function drawPaint() {
  const w = 760, h = 470, x = (VW - w) / 2, y = 90;
  frameUI(x, y, w, h);
  // the votive fresco = derived crop of the forum background (provenance §4.7)
  const img = IMG.bg_forum; if (!img) return;
  const iw = img.width, ih = img.height;
  const crop = { sx: iw * 0.30, sy: ih * 0.08, sw: iw * 0.34, sh: ih * 0.62 };
  const dx = x + 120, dy = y + 78, dw = w - 240, dh = h - 165;
  // revealed in three vertical strokes
  const reveal = state.painted / 3;
  if (reveal > 0) {
    ctx.save();
    ctx.beginPath(); ctx.rect(dx, dy, dw * reveal, dh); ctx.clip();
    ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, dx, dy, dw, dh);
    ctx.restore();
  }
  ctx.textAlign = "center"; ctx.fillStyle = "#2E2622";
  ctx.font = "600 20px Georgia, serif";
  ctx.fillText(state.painted < 3 ? STR.interactStroke : "", x + w / 2, y + h - 40);
  if (state.painted >= 3) {
    ctx.font = "italic 19px Georgia, serif";
    ctx.fillStyle = "rgba(46,38,34,0.85)";
    wrapText(STR.paintDone, x + 130, y + h - 52, w - 260, 26);
  }
}
function drawSundial(now) {
  const img = IMG.ui_sundial; if (!img) return;
  const s = 128, x = VW - s - 26, y = 22;
  ctx.save(); ctx.globalAlpha = 0.94;
  ctx.drawImage(img, x, y, s, s);
  ctx.restore();
  // time marker: gold fleck from the atlas travels the arc (derived, §4.7)
  const a = Math.PI * (1.05 + state.time * 0.85);
  const cx = x + s * 0.52, cy = y + s * 0.78, r = s * 0.34;
  drawParticle(3, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 16, 0.95, now * 0.002);
}
function drawObjective() {
  const key = { paint: STR.objectivePaint, street: STR.objectiveStreet, look: STR.objectiveLook, done: STR.objectiveDone }[state.objective];
  if (!key) return;
  ctx.font = "italic 600 19px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillStyle = "rgba(232,217,189,0.92)";
  ctx.shadowColor = "rgba(46,38,34,0.8)"; ctx.shadowBlur = 6;
  ctx.fillText(key, 30, 46);
  ctx.shadowBlur = 0;
}
function drawGradeAndVignette() {
  ctx.fillStyle = SCENES[state.scene].grade;
  ctx.fillRect(0, 0, VW, VH);
  const g = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.45, VW / 2, VH / 2, VH * 0.95);
  g.addColorStop(0, "rgba(20,14,10,0)"); g.addColorStop(1, "rgba(20,14,10,0.42)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
}
function drawTransition() {
  const tr = state.transition; if (!tr) return;
  const cIn = Math.min(1, tr.t / CRACK_MS);
  const out = tr.t > CRACK_MS ? (tr.t - CRACK_MS) / FADE_MS : 0;
  const a = tr.to ? cIn : 1 - out;
  // generated cracks spread over the screen
  const c1 = IMG.fx_crack1, c2 = IMG.fx_crack2;
  ctx.save();
  ctx.globalAlpha = Math.min(1, a * 1.4);
  if (c1) ctx.drawImage(c1, -60, -80, VW * 0.8, VH * 0.9);
  if (c2) ctx.drawImage(c2, VW * 0.35, VH * 0.15, VW * 0.75, VH * 0.95);
  ctx.restore();
  // plaster-light wash (sanctioned light layer)
  ctx.fillStyle = `rgba(232,217,189,${a * 0.96})`;
  ctx.fillRect(0, 0, VW, VH);
}
function drawTitle(now) {
  // living vista plate with slow breathing drift
  const bx = Math.sin(now * 0.00013) * 8, by = Math.cos(now * 0.0001) * 5;
  const w = VW * 1.08, h = VH * 1.08;
  const v = VID.bg_title;
  if (v && v.readyState >= 2 && !v.paused) ctx.drawImage(v, (VW - w) / 2 + bx, (VH - h) / 2 + by, w, h);
  else if (IMG.bg_title) ctx.drawImage(IMG.bg_title, (VW - w) / 2 + bx, (VH - h) / 2 + by, w, h);
  // drifting embers/dust from the painted atlas
  for (const p of state.particles) drawParticle(p.idx, p.x, p.y, p.size, p.a * 0.8, p.rot);
  // bottom smoke gradient (light layer) so the hint text sits on quiet ground
  const g = ctx.createLinearGradient(0, VH * 0.62, 0, VH);
  g.addColorStop(0, "rgba(20,14,10,0)"); g.addColorStop(1, "rgba(20,14,10,0.66)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  drawGradeAndVignette();
  // painted title lettering, floating gently
  const t = IMG.ui_title;
  if (t) {
    const fade = Math.min(1, state.modeT / 1600);
    const tw = Math.min(860, VW * 0.68), th = tw * t.height / t.width;
    const ty = VH * 0.30 + Math.sin(now * 0.0006) * 6;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.drawImage(t, (VW - tw) / 2, ty - th / 2, tw, th);
    ctx.restore();
  }
  ctx.textAlign = "center";
  ctx.font = "italic 22px Georgia, serif";
  ctx.fillStyle = "rgba(217,164,65,0.9)";
  ctx.fillText(STR.subtitle + " · " + STR.vertSliceTag, VW / 2, VH * 0.72);
  const pulse = 0.5 + 0.4 * Math.sin(now * 0.003);
  ctx.font = "300 17px Georgia, serif";
  ctx.fillStyle = `rgba(232,217,189,${pulse})`;
  ctx.fillText(STR.pressToBegin, VW / 2, VH * 0.80);
}
function drawEnd() {
  ctx.fillStyle = "rgba(20,14,10,0.78)"; ctx.fillRect(0, 0, VW, VH);
  ctx.textAlign = "center"; ctx.fillStyle = "#E8D9BD";
  const t = state.modeT;
  ctx.font = "italic 26px Georgia, serif";
  if (t > 400) ctx.fillText(STR.endCard1, VW / 2, VH / 2 - 70);
  if (t > 1600) ctx.fillText(STR.endCard2, VW / 2, VH / 2 - 24);
  if (t > 3000) {
    ctx.font = "700 44px Georgia, serif"; ctx.fillStyle = "#D9A441";
    ctx.fillText(STR.endCard3, VW / 2, VH / 2 + 64);
    ctx.font = "18px Georgia, serif"; ctx.fillStyle = "rgba(232,217,189,0.7)";
    ctx.fillText(STR.restartHint, VW / 2, VH / 2 + 110);
  }
}

function render(now) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#191310";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
  ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.clip();

  if (state.mode === "loading") {
    ctx.textAlign = "center"; ctx.fillStyle = "#E8D9BD";
    ctx.font = "italic 22px Georgia, serif";
    ctx.fillText(STR.loading, VW / 2, VH / 2);
    return;
  }
  if (state.mode === "title") { drawTitle(now); drawTransition(); return; }

  drawBg(now);
  drawGround();
  drawNpcs(now);
  drawMarkers(now);
  drawHero(now);
  drawParticles();
  drawGradeAndVignette();
  if (state.mode === "omen" || state.mode === "end") {
    // the darkening: charcoal wash + ember rim from the screen edges
    const t = state.mode === "end" ? 1 : Math.min(1, state.modeT / 8000);
    ctx.fillStyle = `rgba(20,14,10,${0.55 * t})`;
    ctx.fillRect(0, 0, VW, VH);
    const g = ctx.createLinearGradient(0, 0, 0, VH * 0.5);
    g.addColorStop(0, `rgba(242,98,46,${0.20 * t})`); g.addColorStop(1, "rgba(242,98,46,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH * 0.5);
  }
  drawSundial(now);
  drawObjective();
  if (state.mode === "dialogue") drawDialogue();
  if (state.mode === "look") drawLook();
  if (state.mode === "paint") drawPaint();
  if (state.mode === "end") drawEnd();
  drawTransition();
}

// ---------- main loop ----------
let acc = 0, last = performance.now(), paused = false;
let frames = 0, fpsAt = last, fps = 0;
// Pause only when the page is genuinely hidden. Window blur is the wrong signal:
// the game is served inside an iframe, so its window routinely does not hold focus
// while being fully visible and played — and an iframe that never regains focus
// never fires "focus", so pausing on blur froze the game permanently with no way
// back in. document.hidden reflects real visibility and behaves correctly in frames.
function setPaused(v) {
  if (paused === v) return;
  paused = v;
  if (v) {
    if (AUD.music && musicStarted) AUD.music.pause();
    if (platesStarted) for (const vid of Object.values(VID)) vid.pause();
  } else {
    last = performance.now();
    if (AUD.music && musicStarted) AUD.music.play().catch(() => {});
    if (platesStarted) setPlate(activePlate);
  }
}
document.addEventListener("visibilitychange", () => setPaused(document.hidden));
addEventListener("pagehide", () => setPaused(true));
addEventListener("pageshow", () => setPaused(false));
const dev = new URLSearchParams(location.search).has("dev");
if (dev) document.getElementById("dev").style.display = "block";

function frame(now) {
  requestAnimationFrame(frame);
  // Self-healing invariant: if we are running at all, the page is not hidden, so a
  // paused game here is a bug. Recover rather than stay frozen — a stuck loop is
  // indistinguishable from a dead control to the player.
  if (paused && !document.hidden) setPaused(false);
  if (paused) return;
  acc += now - last; last = now;
  if (acc > 250) acc = 250;
  const cmds = commands();
  while (acc >= STEP) { update(STEP, cmds); acc -= STEP; }
  render(now);
  if (deferredWork) { const fn = deferredWork; deferredWork = null; fn(); }
  if (dev) {
    frames++;
    if (now - fpsAt >= 500) {
      fps = Math.round(frames * 1000 / (now - fpsAt)); frames = 0; fpsAt = now;
      document.getElementById("dev").textContent = fps + " fps · " + state.scene + " · " + state.mode;
    }
  }
}

// ---------- boot ----------
(async function boot() {
  const loads = [
    loadImage("bg_workshop", "./assets/bg_workshop.png"),
    loadImage("bg_street", "./assets/bg_street.png"),
    loadImage("bg_thermopolium", "./assets/bg_thermopolium.png"),
    loadImage("bg_isis_temple", "./assets/bg_isis_temple.png"),
    loadImage("bg_forum", "./assets/bg_forum.png"),
    loadImage("bg_title", "./assets/bg_title.png"),
    loadImage("ui_title", "./assets/ui_title.png"),
    loadImage("tile_street", "./assets/tile_street.png"),
    loadImage("npc_celer", "./assets/npc_celer.png"),
    loadImage("npc_restituta", "./assets/npc_restituta.png"),
    loadImage("npc_iucunda", "./assets/npc_iucunda.png"),
    loadImage("npc_priest", "./assets/npc_priest.png"),
    loadImage("npc_dog", "./assets/npc_dog.png"),
    loadImage("ui_frame", "./assets/ui_frame.png"),
    loadImage("ui_sundial", "./assets/ui_sundial.png"),
    loadImage("fx_crack1", "./assets/fx_crack1.png"),
    loadImage("fx_crack2", "./assets/fx_crack2.png"),
    loadImage("lucius", "./assets/lucius_base.png"),
  ];
  // spritesheets: filenames carry metadata — kept in a tiny manifest module
  const { SHEET_FILES } = await import("./sheets.js");
  for (const [name, file] of Object.entries(SHEET_FILES)) loads.push(loadSheet(name, file));
  loadAudio("music", "./assets/music_life.m4a", MUSIC_VOL, true);
  loadAudio("ash", "./assets/music_ash.m4a", 0, true);
  loadAudio("brush", "./assets/sfx_brush.mp3", SFX_VOL, false);
  loadAudio("rumble", "./assets/sfx_rumble.mp3", SFX_VOL, false);
  loadAudio("pumice", "./assets/sfx_pumice.mp3", 0, true);
  loadAudio("dog", "./assets/sfx_dog.mp3", SFX_VOL, false);
  loadPlate("bg_title", "./assets/vid_title_loop.mp4", true);
  loadPlate("bg_workshop", "./assets/vid_workshop_loop.mp4", true);
  loadPlate("bg_street", "./assets/vid_street_loop.mp4");
  loadPlate("bg_thermopolium", "./assets/vid_thermopolium_loop.mp4");
  loadPlate("bg_isis_temple", "./assets/vid_temple_loop.mp4");
  loadPlate("bg_forum", "./assets/vid_forum_loop.mp4");
  // Muted inline video is permitted to autoplay under both mobile policies, so the
  // title breathes before the player touches anything (motion law §4.7) and the
  // first scene's decoder is already warm when they do. Only audio waits for the
  // gesture. If a policy blocks this, the poster still shows and the first input
  // starts the plates instead.
  startPlates();
  setTimeout(() => warmPlate("bg_workshop"), 1200);
  try { await Promise.all(loads); } catch (e) { /* missing asset shows as gap; dev console has the path */ }
  setMode("title");
  initParticles();
})();
requestAnimationFrame(frame);
