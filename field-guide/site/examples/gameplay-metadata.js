/* Gameplay metadata: a microwave with a block of fields, and three small tests that read them. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { contactPatch, el, makeBooth, makeTiles, noise, rng } from "./lib/pilotb-booth.js";
import { plain } from "./lib/b04-kit.js";
import { STYLE, calm, floorOf, makeClock, makeSet, num, once, sample, tile, turner } from "./lib/b12-kit.js";
import { buildMicrowave, glassShards } from "./lib/b12-microwave.js";

const G = 9.81, TEST = { height: 1, swing: 14, hammer: 3, grip: 0.45, boardHolds: 80, boardBends: 0.0045, dentFull: 130, scale: 25 };
const START = { material: "steel", mass: 13.5, flammable: true, breakable: true, breakAt: 30, sound: "metal_box" };
// What an engine might assume about a thing with no block at all.
const NONE = { material: "none", mass: 1, flammable: false, breakable: false, breakAt: Infinity, sound: "none" };
const SOUNDS = { metal_box: { tones: [[168, 0.5, 0.42], [391, 0.35, 0.3], [706, 0.3, 0.22], [1183, 0.18, 0.13]], hiss: 0.35 }, hollow_plastic: { tones: [[122, 0.8, 0.07], [246, 0.4, 0.05]], hiss: 0.2 }, none: { tones: [], hiss: 0 } };

// Everything the tests work out from a block.
function results(m) {
  const drop = m.mass * G * TEST.height, speed = TEST.swing / m.mass, hit = TEST.swing ** 2 / (2 * TEST.hammer);
  return { drop, speed, hit, snaps: drop > TEST.boardHolds, sag: Math.min(0.055, m.mass * TEST.boardBends), slide: (speed * speed) / (2 * TEST.grip * G), dropGlass: !(m.breakable && drop > m.breakAt), hitGlass: !(m.breakable && hit > m.breakAt) };
}
const damage = (m, joules) => { const k = Math.min(1, joules / TEST.dentFull); return m.material === "steel" ? { dent: k } : m.material === "plastic" ? { crack: k > 0.2 ? 1 : 0 } : {}; };

/* A short sound worked out from the block: ringing tones, a click, and glass if it broke. loud follows the energy. */
function makeSound(m, joules, glass, rate = 22050) {
  const s = SOUNDS[m.sound], n = Math.round(rate * 0.9), out = new Float32Array(n), r = rng(9), loud = Math.min(1, Math.sqrt(joules / 150));
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    let v = 0;
    for (const [f, a, d] of s.tones) v += a * Math.sin(6.2832 * f * t) * Math.exp(-t / d);
    v += s.hiss * (r() * 2 - 1) * Math.exp(-t / 0.02);
    if (glass && s.tones.length) for (const [f, a, at] of [[3100, 0.22, 0.02], [4200, 0.18, 0.07], [5300, 0.16, 0.13], [3700, 0.14, 0.22], [4700, 0.1, 0.33]]) if (t > at) v += a * Math.sin(6.2832 * f * t) * Math.exp(-(t - at) / 0.09);
    out[i] = v * loud * 0.6;
  }
  return out;
}
function drawSound(canvas, data) {
  const w = (canvas.width = Math.max(10, Math.round(canvas.clientWidth * 2))), h = (canvas.height = 56), x = canvas.getContext("2d"), n = data.length;
  x.clearRect(0, 0, w, h);
  x.fillStyle = getComputedStyle(canvas).color;
  for (let i = 0; i < w; i += 3) { let top = 0; for (let k = Math.floor((i / w) * n); k < ((i + 3) / w) * n; k++) top = Math.max(top, Math.abs(data[k] ?? 0)); const t = Math.max(2, Math.min(1, top) * h * 0.96); x.fillRect(i, (h - t) / 2, 2, t); }
}

/* ---------- Scenes ---------- */
const flamePaint = once(() => {
  const W = 256, H = 384, c = el("canvas", { width: W, height: H }), x = c.getContext("2d"), img = x.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = i / W - 0.5, v = 1 - j / H, sway = (noise(v * 3.2, 1.7, 4) - 0.5) * 0.5 * v, n = noise(u * 7 + 3, v * 3.4, 2) * 0.62 + noise(u * 16, v * 8, 7) * 0.38;
    const wide = 0.46 * (1 - v) ** 0.55 * Math.min(1, v * 9 + 0.35), edge = 1 - Math.abs(u - sway) / Math.max(0.01, wide), heat = Math.max(0, Math.min(1, edge * 1.5 - (1 - n) * (0.4 + v * 1.25))), q = (j * W + i) * 4;
    img.data[q] = 255; img.data[q + 1] = 60 + 185 * heat ** 0.8; img.data[q + 2] = 10 + 130 * heat ** 2.6; img.data[q + 3] = 255 * Math.min(1, heat * 1.7);
  }
  x.putImageData(img, 0, 0);
  return c;
});
function flames(list) {
  const t = new THREE.CanvasTexture(flamePaint()), g = new THREE.Group();
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, blending: THREE.AdditiveBlending });
  for (const [x, y, z, w, h, flip] of list) { const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), m); f.position.set(x, y, z); f.scale.x = flip ? -1 : 1; f.userData.h = 1; f.renderOrder = 5; g.add(f); }
  return g;
}
const BASE = { span: 0.95, floor: null, power: 2.2, env: 0.6, from: [-1, 2, 1.3] };
function makeTest(booth, kind, material, size) {
  const look = { drop: { target: [0, 0.3, 0], reach: 0.46, rise: 0.36, floorKind: "concrete", sky: 0xbfc3c5 }, burn: { target: [0, 0.36, 0], reach: 0.42, rise: 0.4, floorKind: "asphalt", sky: 0x6f757b, power: 1.1, env: 0.34 }, hit: { target: [0.12, 0.2, 0.05], reach: 0.58, rise: 0.3, floorKind: "wood", sky: 0xc6c1b8 } }[kind];
  const set = makeSet(booth, { ...BASE, ...look }), micro = buildMicrowave(material === "plastic" ? "plastic" : "steel"), shards = glassShards(kind === "hit" ? 5 : 3, 0.15), holder = new THREE.Group(), patch = contactPatch(0.6, 0.5, 0.6);
  set.scene.add(floorOf(look.floorKind, { size, half: 5, tint: kind === "burn" ? 0xa8a6a2 : 0xffffff }));
  holder.add(micro.group); set.table.add(holder, shards, patch);
  patch.position.y = 0.003;
  const extra = {};
  if (kind === "drop") {
    // A board across two blocks
    const wood = plain("#9c7a4e", 0.8, 0, rng(41)), block = plain("#8f8a83", 0.95, 0, rng(42));
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.22), block); b.position.set(s * 0.36, 0.1, 0); b.castShadow = b.receiveShadow = true; set.table.add(b); }
    const board = (w, x) => { const g = new THREE.BoxGeometry(w, 0.022, 0.2, 24, 1, 2), o = new THREE.Mesh(g, wood); o.castShadow = o.receiveShadow = true; o.userData = { rest: g.attributes.position.array.slice(), x }; const p = new THREE.Group(); p.add(o); set.table.add(p); return Object.assign(p, { mesh: o }); };
    Object.assign(extra, { whole: board(0.86, 0), halves: [board(0.43, -1), board(0.43, 1)] });
    const splinters = new THREE.Group(), r = rng(8);
    for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.02 + r() * 0.05, 0.004, 0.006), wood); s.position.set((r() - 0.5) * 0.55, 0.004, 0.18 + r() * 0.14); s.rotation.y = r() * 3; s.castShadow = true; splinters.add(s); }
    set.table.add(splinters); extra.splinters = splinters;
  }
  if (kind === "burn") {
    const coal = plain("#17130f", 1, 0, rng(51)), ember = new THREE.MeshStandardMaterial({ color: 0x2a0c04, emissive: 0xff4a0c, emissiveIntensity: 1.1, roughness: 1 }), r = rng(52), brick = plain("#7a4a38", 0.95, 0, rng(53));
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.24), brick); b.position.set(s * 0.17, 0.05, 0); b.castShadow = b.receiveShadow = true; set.table.add(b); }
    for (let i = 0; i < 46; i++) { const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.014 + r() * 0.016, 0), r() > 0.45 ? coal : ember); c.position.set((r() - 0.5) * 0.4, 0.012 + r() * 0.03, (r() - 0.5) * 0.26); c.rotation.set(r() * 3, r() * 3, 0); c.castShadow = true; set.table.add(c); }
    holder.position.y = 0.1;
    extra.low = flames([[-0.11, 0.02, 0.15, 0.2, 0.2, 0], [0.06, 0.02, 0.17, 0.22, 0.23, 1], [0.17, 0.02, 0.06, 0.15, 0.16, 0], [-0.2, 0.02, 0.02, 0.15, 0.17, 1]]);
    extra.high = flames([[-0.1, 0.3, 0.05, 0.3, 0.4, 0], [0.08, 0.31, -0.02, 0.32, 0.46, 1], [0.15, 0.26, 0.17, 0.2, 0.28, 0], [-0.17, 0.22, 0.18, 0.2, 0.28, 1], [0, 0.2, 0.2, 0.24, 0.26, 0], [0.24, 0.16, 0.05, 0.16, 0.3, 1]]);
    extra.glow = new THREE.PointLight(0xff7a22, 0, 2.4, 1.6); extra.glow.position.set(0.02, 0.3, 0.4);
    set.table.add(extra.low, extra.high, extra.glow);
    patch.visible = false;
  }
  if (kind === "hit") {
    // A hammer on an arm, and tape on the floor every 25 cm
    const arm = new THREE.Group(), head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.1), plain("#4a4d50", 0.4, 0.8, rng(61))), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.62, 10), plain("#8c6a42", 0.7, 0, rng(62)));
    head.position.y = -0.62; shaft.position.y = -0.3; for (const o of [head, shaft]) o.castShadow = true;
    arm.add(head, shaft); arm.position.set(-0.315, 0.78, 0.04); set.table.add(arm); extra.arm = arm;
    const tape = new THREE.MeshStandardMaterial({ color: 0xe8e2cf, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (let i = 0; i <= 5; i++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(i ? 0.012 : 0.02, i ? 0.16 : 0.5).rotateX(-Math.PI / 2), tape); q.position.set(0.23 + i * 0.25, 0.0012, i ? 0.28 : 0.06); q.receiveShadow = true; set.table.add(q); }
    extra.arrow = new THREE.Group(); set.table.add(extra.arrow);
  }
  const bend = (mesh, fn) => { const { rest } = mesh.userData, p = mesh.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, rest[i * 3], rest[i * 3 + 1] + fn(rest[i * 3]), rest[i * 3 + 2]); p.needsUpdate = true; mesh.geometry.computeVertexNormals(); };
  return {
    set, kind,
    // t: seconds into the test. 9 is the end.
    show(m, t) {
      const r = results(m), top = 0.222;
      holder.rotation.set(0, 0, 0);
      if (kind === "drop") {
        const fall = Math.sqrt((2 * TEST.height) / G), hit = t >= fall, y0 = top + TEST.height, after = Math.max(0, t - fall);
        const snap = hit && r.snaps, sagNow = hit && !snap ? r.sag * (1 + 0.7 * Math.exp(-after * 5) * Math.cos(after * 22)) : 0;
        extra.whole.visible = !snap; for (const h of extra.halves) h.visible = snap;
        extra.splinters.visible = snap;
        if (!snap) { extra.whole.position.set(0, 0.211, 0); bend(extra.whole.mesh, (x) => -sagNow * Math.max(0, Math.min(1, (0.33 - Math.abs(x)) / 0.11))); }
        const k = Math.min(1, after / 0.22), drop = snap ? k * k : 0;
        extra.halves.forEach((h, i) => { const s = i ? 1 : -1, a = 0.62 * drop; h.mesh.position.set(0, 0, 0); h.position.set(s * (0.215 + 0.005 * drop), 0.211 - 0.095 * drop, 0); h.rotation.z = s * a; bend(h.mesh, (x) => (Math.abs(x + s * 0.215) < 0.03 ? noise(x * 90, 3, i) * 0.006 : 0)); });
        const rest = snap ? 0.012 : top - sagNow;
        holder.position.set(0, hit ? (snap ? top + (rest - top) * drop : rest) : y0 - 0.5 * G * t * t, 0);
        holder.rotation.z = snap ? -0.13 * drop : 0; holder.rotation.x = snap ? 0.06 * drop : 0;
        if (snap) holder.position.y += 0.026 * drop;
        micro.set(hit ? { ...damage(m, r.drop), glass: r.dropGlass, dentAt: [0.23, 0.02, 0.165].map((v, i) => (i === 1 ? 0.28 : v)) } : {});
        shards.visible = hit && !r.dropGlass; shards.position.set(0, 0, 0.36);
        patch.visible = snap;
      }
      if (kind === "burn") {
        const k = Math.min(1, t / 2.6), e = k * k * (3 - 2 * k), on = m.flammable ? e : 0;
        micro.set({ soot: m.material === "none" ? 0 : 0.35 + 0.65 * e, char: on, sag: m.material === "plastic" ? on : 0, glass: !(m.breakable && m.flammable && e > 0.8) });
        if (m.material === "none") micro.set({});
        shards.visible = m.breakable && m.flammable && e > 0.8; shards.position.set(0, 0, 0.3);
        extra.low.children.forEach((f, i) => f.scale.y = 0.75 + 0.25 * Math.min(1, t * 2) + 0.05 * Math.sin(t * 3 + i));
        extra.high.visible = on > 0.02; extra.high.children.forEach((f, i) => f.scale.y = Math.max(0.01, on * (0.85 + 0.15 * Math.sin(Math.min(t, 2.6) * 3 + i * 1.7))));
        extra.high.position.y = m.material === "plastic" ? -0.06 * on : 0;
        extra.glow.intensity = 0.5 + 2.6 * on;
      }
      if (kind === "hit") {
        const at = 0.45, hit = t >= at, after = Math.max(0, t - at), stop = r.speed / (TEST.grip * G), s = after >= stop ? r.slide : r.speed * after - 0.5 * TEST.grip * G * after * after;
        const far = Math.min(s, 3);
        extra.arm.rotation.z = hit ? 0 + 0.0 : -1.1 * (1 - (t / at) ** 2);
        holder.position.set(far, 0, 0); holder.rotation.y = -0.12 * Math.min(1, s * 1.5);
        patch.position.x = far;
        micro.set(hit ? { ...damage(m, r.hit), glass: r.hitGlass, dentAt: [-0.23, 0.17, 0.05] } : {});
        shards.visible = hit && !r.hitGlass; shards.position.set(far * 0.5 + 0.02, 0, 0.32);
        const view = Math.max(0.58, Math.min(1.5, 0.46 + Math.min(1.25, r.slide) * 0.62));
        set.view.reach = view; set.view.target[0] = Math.min(0.66, Math.max(0.06, r.slide * 0.45));
      }
    },
    free() { set.free(); },
  };
}

const KINDS = ["drop", "burn", "hit"], YAW = { drop: 0.42, burn: 0.42, hit: 0.2 }, PITCH = { drop: 0.26, burn: 0.24, hit: 0.42 };
async function body(root, { state }) {
  const booth = makeBooth(), turn = { yaw: 0, pitch: 0 };
  let mine = { ...START, ...pick(state) }, testsA = [], testsB = [], audio = null, dead = false;
  const mk = (material) => KINDS.map((k) => makeTest(booth, k, material, 512)), names = { drop: "Dropped 1 m onto a board", burn: "Over a fire for a minute", hit: "Hit with a hammer" };
  testsA = mk(mine.material); testsB = mk("steel");
  const waves = KINDS.map(() => el("canvas", { className: "b12-wave" }));
  const a = KINDS.map((k) => tile(names[k])), b = KINDS.map((k) => tile(names[k]));
  const code = el("pre", { className: "pt-code" }), right = el("div", { className: "b12-meta" },
    el("p", { className: "b12-row" }, el("b", { textContent: "With this block" })), el("div", { className: "b12-three" }, ...a.map((t) => t.fig)),
    el("p", { className: "b12-row" }, el("b", { textContent: "With no block: the game's defaults" }), " ", `${NONE.mass} kg, nothing else known `, sample()), el("div", { className: "b12-three b12-low" }, ...b.map((t) => t.fig)));
  root.append(el("style", { textContent: STYLE + `.b12-split{display:grid;grid-template-columns:minmax(0,250px) minmax(0,1fr);gap:12px;align-items:start}.b12-meta{display:grid;gap:6px;border-radius:12px;min-width:0}.b12-meta:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.b12-three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.b12-three canvas{display:block;width:100%;height:clamp(170px,28vh,300px)}.b12-low canvas{height:clamp(120px,19vh,210px)}.b12 .b12-row{margin:0;font-size:14px;color:var(--mute);max-width:none}.b12-row b{color:var(--ink)}
.b12 canvas.b12-wave{height:28px;color:var(--blue);margin-top:4px}.b12-low figcaption{padding:5px 10px 7px}
@media(max-width:700px){.b12-split{grid-template-columns:minmax(0,1fr)}.b12-split>.b12{display:contents}.b12-split>.b12>.pt-card{order:3}.b12-meta{order:2}.b12-three{grid-template-columns:minmax(0,1fr)}.b12-three canvas{height:200px}}` }), el("div", { className: "b12" }, el("div", { className: "b12-split" },
    el("div", { className: "b12" }, el("div", {}, el("h3", {}, "microwave_01 ", sample()), code), el("div", { className: "pt-card" }, el("p", { textContent: `Worked out here: energy is mass × 9.81 × 1 m. A hammer blow of ${TEST.swing} N·s gives speed ${TEST.swing} ÷ mass, and it slides until friction (${TEST.grip}) stops it.` }), el("p", { textContent: `Made up for this test: the board sags ${TEST.boardBends * 1000} mm per kg and snaps above ${TEST.boardHolds} J, the hammer weighs ${TEST.hammer} kg and so carries ${num(TEST.swing ** 2 / (2 * TEST.hammer))} J, and dents, cracks, soot and flames are drawn to match. The glass goes above the block's own number. No game engine is involved.` }))), right)));
  const look = (k) => ({ yaw: YAW[k] + turn.yaw, pitch: Math.min(1.3, Math.max(0.04, PITCH[k] + turn.pitch)) });
  const tiles = makeTiles(right, [...a.map((t, i) => ({ canvas: t.canvas, draw: (c) => testsA[i].set.draw(c, look(KINDS[i])) })), ...b.map((t, i) => ({ canvas: t.canvas, draw: (c) => testsB[i].set.draw(c, look(KINDS[i])) }))], { turn(dx, dy) { turn.yaw += dx; turn.pitch = THREE.MathUtils.clamp(turn.pitch + dy, -0.3, 0.9); } });
  const say = () => {
    const lines = (m, wave) => {
      const r = results(m), where = r.slide > 3 ? `${num(r.slide, 1)} m, out of view` : r.slide > 1.4 ? `${num(r.slide, 1)} m` : `${num(r.slide * 100)} cm`;
      const s = (t) => el("strong", { textContent: t });
      return [
        [el("span", {}, "Lands with ", s(`${num(r.drop)} J`), r.snaps ? ": the board snaps" : `: the board sags ${num(r.sag * 1000)} mm`), `${r.dropGlass ? "Glass holds" : "Glass breaks"}. Sound: ${m.sound}`],
        [el("span", {}, m.flammable ? s("Catches fire") : "Doesn't catch fire", m.material === "plastic" && m.flammable ? " and melts" : ""), m.material === "none" ? "No material, so no soot" : `Material: ${m.material}`],
        [el("span", {}, `Moves off at ${num(r.speed, 1)} m/s, slides `, s(where)), `Struck with ${num(r.hit)} J. ${r.hitGlass ? "Glass holds" : "Glass breaks"}. Sound: ${m.sound}`],
      ].map((l, i) => (wave && i !== 1 ? [...l, waves[i]] : l));
    };
    lines(mine, true).forEach((l, i) => a[i].say(...l));
    lines(NONE, false).forEach((l, i) => b[i].say(l[0]));
    const r = results(mine);
    requestAnimationFrame(() => { if (!dead) { drawSound(waves[0], makeSound(mine, r.drop, !r.dropGlass)); drawSound(waves[2], makeSound(mine, r.hit, !r.hitGlass)); } });
    const row = (k, v, changed, last) => { const t = `  "${k}": ${typeof v === "string" ? `"${v}"` : v}${last ? "" : ","}`; return [changed ? el("mark", { textContent: t }) : t, "\n"]; };
    code.replaceChildren("{\n", ...row("material", mine.material, mine.material !== START.material), ...row("mass_kg", mine.mass, mine.mass !== START.mass), ...row("flammable", mine.flammable, mine.flammable !== START.flammable), ...row("breakable", mine.breakable, mine.breakable !== START.breakable), ...row("breaks_at_j", mine.breakAt, false), ...row("sound", mine.sound, mine.sound !== START.sound, true), "}");
  };
  const pose = (t) => { for (const x of testsA) x.show(mine, t); for (const x of testsB) x.show(NONE, t); };
  const clock = makeClock((t) => { pose(t); tiles.schedule(); return t < 3.2; });
  const settle = () => { clock.stop(); pose(9); say(); tiles.schedule(); };
  settle();
  async function play() {
    if (!navigator.userActivation?.isActive) return;
    audio ??= new AudioContext();
    const r = results(mine);
    [[r.drop, !r.dropGlass, 0], [r.hit, !r.hitGlass, 1.1]].forEach(([j, g, at]) => { const d = makeSound(mine, j, g), buf = audio.createBuffer(1, d.length, 22050), n = audio.createBufferSource(); buf.copyToChannel(d, 0); n.buffer = buf; n.connect(audio.destination); n.start(audio.currentTime + at); });
  }
  return {
    update(s, key) {
      if (key === "play") return void play();
      if (key === "run") { say(); if (calm()) settle(); else clock.play(); return; }
      mine = { ...START, ...pick(s) };
      if (key === "material") { for (const t of testsA) t.free(); testsA = mk(mine.material); }
      settle();
    },
    dispose() { dead = true; clock.stop(); tiles.dispose(); audio?.close(); for (const t of [...testsA, ...testsB]) t.free(); booth.free(); },
  };
}
const pick = (s) => ({ material: s.material, mass: s.mass, flammable: s.flammable, breakable: s.breakable, sound: s.sound });

const lesson = {
  id: "gameplay-metadata",
  title: "Gameplay metadata",
  intro: "One microwave model and the block of fields stored with it. Three small tests read the fields: the top row uses this block, and the bottom row is the same model with no block at all.",
  look: "Change one field at a time, and before you look, say which of the three tests will change. Which field changes the most? Set the mass to 2 kg: what feels wrong, though the model is the same? Which fields could be worked out from the model itself, and which must someone decide? Does anything in the block disagree with what you see?",
  controls: [
    { key: "material", label: "Material", type: "choice", value: START.material, options: [["steel", "Steel"], ["plastic", "Plastic"]] },
    { key: "mass", label: "Mass", type: "range", min: 1, max: 20, step: 0.5, value: START.mass, format: (v) => `${v} kg` },
    { key: "flammable", label: "Flammable", type: "toggle", value: START.flammable },
    { key: "breakable", label: "Breakable", type: "toggle", value: START.breakable },
    { key: "sound", label: "Sound", type: "choice", value: START.sound, options: [["metal_box", "Metal box"], ["hollow_plastic", "Hollow plastic"], ["none", "None"]] },
    { key: "run", label: "Run the tests", type: "action" },
    { key: "play", label: "Play the sounds", type: "action" },
  ],
  body,
};

const picture = once(async () => {
  const booth = makeBooth(), c = el("canvas", { width: 640, height: 400 });
  ["burn", "drop"].forEach((k, i) => { const t = makeTest(booth, k, "steel", 512); t.show(START, 9); t.set.draw(c, { yaw: YAW[k], pitch: PITCH[k] }, 320, 400, i * 320, 0); t.free(); });
  booth.free();
  return c.toDataURL("image/png");
});
export async function mount(stage) { mountCard(stage, await picture(), lesson); }
