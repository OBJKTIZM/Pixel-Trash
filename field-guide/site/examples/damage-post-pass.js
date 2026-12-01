/* Damage post-pass: one finished can, and four passes that each start from a copy of it.
   A pass is a function of (base, seed, amount). Nothing about the can itself is rebuilt. */
import * as THREE from "three";
import { renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { buildGeometry, canParams, fingerprint, paintLabel } from "./lib/pilota-can.js";
import { TAU, canvas, clamp, fbm, grain, mix, num, once, outdoors, random, rasterUV, reshape, rustColor, smooth, smoothGroups, normalsFor, texture, tri, twoFaced } from "./lib/b10-kit.js";

const CAN = canParams({ hole: true, tab: "stay", sides: 28, rings: 13, hue: 196, brand: "ZINDARO", seed: 3 });
const R = 0.033, H = 0.115, FRONT = -0.5;                    // FRONT: where the viewer starts looking
const wrap = (a) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;

/* ---------- The base model: made once, then only read ---------- */
const base = once(() => {
  const g = buildGeometry(CAN), label = paintLabel(CAN);
  return { g, label, pos: g.attributes.position.array, uv: g.attributes.uv.array, index: g.index.array, groups: smoothGroups(g), code: fingerprint(g) };
});
const copyOf = (b) => ({ pos: Float32Array.from(b.pos), uv: [...b.uv], index: [...b.index], groups: [...b.groups], paint: null });
// How free the thin wall is to move: the rim, neck and foot are stiff.
const soft = (y) => smooth(0.004, 0.022, y) * (1 - smooth(0.092, 0.112, y));
const each = (m, fn) => { for (let i = 0; i < m.pos.length; i += 3) { const p = fn(m.pos[i], m.pos[i + 1], m.pos[i + 2]); m.pos[i] = p[0]; m.pos[i + 1] = p[1]; m.pos[i + 2] = p[2]; } };

/* ---------- The passes ---------- */
function dent(b, seed, amount) {
  const m = copyOf(b), rnd = random(seed, "dent"), list = [];
  for (let i = 0; i < 5; i++) {
    const a = i < 2 ? FRONT + (i ? 1 : -1) * (0.15 + rnd() * 0.6) : rnd() * TAU, y = i < 2 ? mix(0.032, 0.085, i ? rnd() * 0.4 : 0.6 + rnd() * 0.4) : 0.03 + rnd() * 0.06;
    list.push({ a, y, size: 0.019 + rnd() * 0.01, depth: (0.012 + rnd() * 0.006) * amount, tall: 0.75 + rnd() * 0.9, turn: rnd() * 3 });
  }
  const lip = { a: FRONT + (rnd() - 0.5) * 1.3, wide: 0.4 + rnd() * 0.25, depth: 0.0075 * amount };
  each(m, (x, y, z) => {
    const a = Math.atan2(x, z), r = Math.hypot(x, z);
    let dx = 0, dz = 0, dy = 0;
    for (const d of list) {
      const s = wrap(a - d.a) * R, t = y - d.y, c = Math.cos(d.turn), n = Math.sin(d.turn);
      const far = Math.hypot((s * c + t * n) * d.tall, (t * c - s * n) / d.tall) / d.size;
      if (Math.abs(s) > R * 1.6 || far > 1.5) continue;
      const push = far < 1 ? (1 - far * far) * d.depth : -0.09 * d.depth * Math.sin(((far - 1) / 0.5) * Math.PI);   // a crisp edge with a slight raised ring
      dx -= Math.sin(d.a) * push * soft(y) * Math.min(1, r / R); dz -= Math.cos(d.a) * push * soft(y) * Math.min(1, r / R);
    }
    const k = Math.max(0, 1 - (wrap(a - lip.a) / lip.wide) ** 2) * smooth(0.088, 0.113, y) * smooth(0.014, 0.026, r);
    dx -= Math.sin(a) * k * lip.depth; dz -= Math.cos(a) * k * lip.depth; dy -= k * lip.depth * 0.45;
    return [x + dx, y + dy, z + dz];
  });
  return m;
}

function crush(b, seed, amount) {
  const m = copyOf(b), rnd = random(seed, "crush"), c = amount;
  const p1 = rnd() * TAU, p2 = rnd() * TAU, p3 = rnd() * TAU, way = rnd() * TAU, folds = 2 + rnd() * 0.8, waist = 0.42 + rnd() * 0.2, grip = FRONT + (rnd() - 0.5) * 1.6, twist = (rnd() - 0.5) * 0.9 * c;
  const squash = 0.46 * c, k = (TAU * folds) / H, fold = (Math.SQRT2 * Math.sqrt(1 - (1 - squash) ** 2)) / k;       // the folds use up the height that was lost
  each(m, (x, y, z) => {
    const a = Math.atan2(x, z), t = y / H, r = Math.hypot(x, z), s = smooth(0.07, 0.24, t) * (1 - smooth(0.66, 0.9, t)) * Math.min(1, r / (R * 0.8));
    const wave = Math.sin(k * y + 0.9 * Math.sin(2 * a + p1) + 0.55 * Math.sin(3 * a + p2)) - 0.3;
    const out = r + fold * s * wave * (0.82 + 0.18 * Math.sin(5 * a + p3)), g = c * Math.exp(-(((t - waist) / 0.2) ** 2)), q = a + twist * smooth(0.15, 0.85, t);
    let px = Math.sin(q) * out, pz = Math.cos(q) * out;
    const along = px * Math.sin(grip) + pz * Math.cos(grip), squeeze = -0.36 * g * along;                              // two fingers pinch the waist
    px += Math.sin(grip) * squeeze; pz += Math.cos(grip) * squeeze;
    const bend = 0.44 * c * t, arc = (H * (1 - squash)) / Math.max(1e-4, 0.44 * c), turn = 0.44 * c * smooth(0, 1, t);  // the top leans over
    const ahead = px * Math.sin(way) + pz * Math.cos(way);
    const sx = c ? arc * (1 - Math.cos(bend)) : 0, sy = c ? arc * Math.sin(bend) : y, shift = sx + ahead * (Math.cos(turn) - 1);
    return [px + Math.sin(way) * shift, sy - ahead * Math.sin(turn), pz + Math.cos(way) * shift];
  });
  return m;
}

/* The tear cuts the mesh: wall triangles near it are split in four, twice, then trimmed along a jagged line. */
function tear(b, seed, amount) {
  const m = copyOf(b), rnd = random(seed, "tear"), n0 = rnd() * 50;
  const ca = FRONT + (rnd() - 0.5) * 0.5, cy = 0.05 + rnd() * 0.014, turn = 0.35 + rnd() * 0.75 * (rnd() > 0.5 ? 1 : -1), L = 0.014 + 0.026 * amount, W = 0.0078 * amount;
  const co = Math.cos(turn), si = Math.sin(turn);
  const local = (x, y, z) => { const s = wrap(Math.atan2(x, z) - ca) * R, t = y - cy; return [s * co + t * si, t * co - s * si]; };
  const teeth = (s, side) => 0.5 + 0.5 * tri(s * 75 + side * 0.37 + n0) * 0.55 + (fbm(s * 260 + n0, side * 5, 1, 3) - 0.5) * 1.5;
  const gap = (s, side) => W * Math.max(0, 1 - (s / L) ** 2) * clamp(0.55 + 0.75 * teeth(s, side), 0.15, 1.6);
  // Less than zero inside the opening. Beyond the ends it is simply the distance to the nearest end.
  const signed = (x, y, z) => { const [s, t] = local(x, y, z); return Math.abs(s) >= L ? Math.hypot(Math.abs(s) - L, t) + 1e-5 : Math.abs(t) - gap(s, t > 0 ? 1 : -1); };
  const before = m.pos.length / 3;
  if (amount > 0.02) {
    const pos = [...m.pos], uv = m.uv, isWall = (i) => Math.hypot(pos[i * 3], pos[i * 3 + 2]) > R - 0.0008 && pos[i * 3 + 1] > 0.008 && pos[i * 3 + 1] < 0.1 && uv[i * 2 + 1] > 0.49;
    const groupAt = new Map(); let nextGroup = Math.max(...m.groups) + 1;
    const add = (p, t, g) => { pos.push(...p); uv.push(...t); m.groups.push(g); return pos.length / 3 - 1; };
    const between = new Map();
    const blend = (i, j, f) => {
      const key = i < j ? `${i},${j}` : `${j},${i}`, id = key + (f === 0.5 ? "" : "c");
      if (between.has(id)) return between.get(id);
      const l = (arr, k, w) => Array.from({ length: w }, (_, q) => arr[i * w + q] + (arr[j * w + q] - arr[i * w + q]) * f);
      const p = l(pos, 0, 3), place = p.map((v) => Math.round(v * 1e6)).join();
      if (!groupAt.has(place)) groupAt.set(place, nextGroup++);
      const v = add(p, l(uv, 0, 2), groupAt.get(place));
      between.set(id, v);
      return v;
    };
    let near = [], rest = [];
    for (let i = 0; i < m.index.length; i += 3) {
      const t = m.index.slice(i, i + 3);
      const d = t.every(isWall) ? Math.min(...t.map((v) => { const [s, q] = local(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); return Math.hypot(Math.max(0, Math.abs(s) - L), q); })) : 1;
      (d < 0.013 ? near : rest).push(t);
    }
    for (let k = 0; k < 2; k++) near = near.flatMap(([a, c, d]) => { const p = blend(a, c, 0.5), q = blend(c, d, 0.5), r = blend(d, a, 0.5); return [[a, p, r], [p, c, q], [r, q, d], [p, q, r]]; });
    const f = (v) => signed(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
    for (const t of near) {
      const d = t.map(f), poly = [];
      for (let k = 0; k < 3; k++) {
        const j = (k + 1) % 3;
        if (d[k] >= 0) poly.push(t[k]);
        if (d[k] >= 0 !== d[j] >= 0) { const [i, o, di, dj] = t[k] < t[j] ? [t[k], t[j], d[k], d[j]] : [t[j], t[k], d[j], d[k]]; poly.push(blend(i, o, clamp(di / (di - dj), 0.02, 0.98))); }
      }
      for (let k = 2; k < poly.length; k++) rest.push([poly[0], poly[k - 1], poly[k]]);
    }
    m.pos = Float32Array.from(pos); m.index = rest.flat();
  }
  // One lip curls out and the other is pushed in, and the wall around them is dented.
  each(m, (x, y, z) => {
    const r = Math.hypot(x, z);
    if (r < R * 0.8) return [x, y, z];
    const [s, t] = local(x, y, z), d = Math.max(0, signed(x, y, z)), mid = Math.max(0, 1 - (s / (L * 1.05)) ** 2);
    const around = Math.exp(-((Math.hypot(s * 0.75, t) / 0.021) ** 2)) * 0.0075 * amount * soft(y);
    const curl = Math.exp(-d / 0.0042) * mid * amount, lift = (t > 0 ? 0.0125 : -0.0055) * curl * (0.75 + 0.5 * tri(s * 75 + n0));
    const out = (lift - around) / r, back = (t > 0 ? 1 : -1) * curl * 0.0042, a = wrap(Math.atan2(x, z) - ca);
    const along = -si * back, ny = co * back;
    return [x * (1 + out) + Math.cos(a + ca) * along, y + ny, z * (1 + out) - Math.sin(a + ca) * along];
  });
  m.cut = m.pos.length / 3 - before;
  m.paint = (x, y, z) => { const r = Math.hypot(x, z); if (r < R * 0.9) return 0; const [s, t] = local(x, y, z); if (Math.abs(s) > L + 0.008 || Math.abs(t) > 0.03) return 0; return clamp((0.0034 * amount * (0.35 + 1.3 * fbm(x * 420, y * 420, z * 420, 3)) - signed(x, y, z)) / 0.0006); };
  return m;
}

/* Rust moves nothing. It repaints texels from where they sit on the base model. */
const texels = once(() => rasterUV(base().g, 512));
function rust(b, seed, amount) {
  const m = copyOf(b), k = random(seed, "rust")() * 90 + 7;
  if (!amount) return m;
  m.rust = (x, y, z, ny) => {
    const r = Math.hypot(x, z), low = 1 - smooth(0.0, 0.05, y), high = smooth(0.095, 0.113, y), seams = Math.exp(-(((y - 0.1) / 0.003) ** 2)) + Math.exp(-(((y - 0.009) / 0.003) ** 2));
    const run = fbm(x * 170 + k, y * 26, z * 170, 3) * 0.75 + fbm(x * 420, y * 300 + k, z * 420, 3) * 0.25;   // water runs down, so blotches are taller than wide
    const spot = fbm(x * 55 + k, y * 45 - k, z * 55 + k, 4);
    return spot * 0.95 + run * 0.5 + low * 0.2 + high * 0.17 + Math.min(1, seams) * 0.08 + (r < 0.028 && ny > 0.3 ? 0.06 : 0) - mix(1.28, 0.8, amount);
  };
  return m;
}
const PASSES = [["Clean", copyOf], ["Dented", dent], ["Crushed", crush], ["Torn", tear], ["Rusted", rust]];

/* ---------- From a pass's result to a mesh ---------- */
function shape(m) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(m.pos), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normalsFor(m.pos, m.index, m.groups), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(m.uv, 2));
  g.setIndex(m.index);
  return g;
}
// Paints over the base texture. Returns how much of the surface changed, 0 to 1.
function paint(look, m) {
  const { label } = base(), W = 1024, { color, surface } = look;
  const c = color.getContext("2d"), o = surface.getContext("2d");
  c.drawImage(label.color, 0, 0); o.drawImage(label.surface, 0, 0);
  if (!m.paint && !m.rust) return 0;
  const { pos, nrm, on, surface: real, W: w } = texels(), value = new Float32Array(w * w).fill(-9);
  for (let i = 0; i < w * w; i++) if (on[i]) value[i] = m.rust ? m.rust(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], nrm[i * 3 + 1]) : m.paint(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]) * 2 - 1;
  const img = c.getImageData(0, 0, W, W), orm = o.getImageData(0, 0, 512, 512);
  let changed = 0, all = 0;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const u = clamp((x - 0.5) / 2, 0, w - 1.001), v = clamp((y - 0.5) / 2, 0, w - 1.001), i = u | 0, j = v | 0, f = u - i, h = v - j, k = j * w + i;
    const here = value[k] * (1 - f) * (1 - h) + value[k + 1] * f * (1 - h) + value[k + w] * (1 - f) * h + value[k + w + 1] * f * h;
    if (here < -2) continue;
    const g = grain(x, y), q = (y * W + x) * 4, s = ((y >> 1) * 512 + (x >> 1)) * 4, inside = real[(y >> 1) * w + (x >> 1)];
    if (inside) all++;
    if (m.rust) {
      const t = here + (g - 0.5) * 0.09;
      const stain = smooth(-0.07, 0.03, t) * 0.55, full = smooth(0, 0.025, t);
      if (stain < 0.02) continue;
      if (inside) changed++;
      const deep = rustColor(clamp(here * 3.4), grain(x * 3 + 17, y * 3)), tone = [150, 92, 48];
      for (let n = 0; n < 3; n++) img.data[q + n] = mix(mix(img.data[q + n], img.data[q + n] * 0.45 + tone[n] * 0.55, stain), deep[n], full);
      orm.data[s + 1] = mix(orm.data[s + 1], 235, Math.max(full, stain * 0.6)); orm.data[s + 2] = mix(orm.data[s + 2], 12, Math.max(full, stain * 0.5));
    } else if (here > -0.98) {
      const t = clamp((here + 1) / 2);
      if (inside) changed++;
      for (let n = 0; n < 3; n++) img.data[q + n] = mix(img.data[q + n], 196 + (g - 0.5) * 60, t);
      orm.data[s + 1] = mix(orm.data[s + 1], 84, t); orm.data[s + 2] = mix(orm.data[s + 2], 255, t);
    }
  }
  c.putImageData(img, 0, 0); o.putImageData(orm, 0, 0);
  return changed / all;
}

const START = { seed: 9, amount: 1 };
function run(i, look, state) {
  const b = base(), m = PASSES[i][1](b, state.seed, state.amount), code = fingerprint(b.g);     // read again after the pass, so a pass that changed the base would show
  const share = paint(look, m);
  let moved = 0;
  for (let v = 0; v < b.pos.length; v++) if (v % 3 === 0 && Math.hypot(m.pos[v] - b.pos[v], m.pos[v + 1] - b.pos[v + 1], m.pos[v + 2] - b.pos[v + 2]) > 1e-5) moved++;
  const note = [`Base ${code}`, `${num(moved)} of ${num(b.pos.length / 3)} vertices moved`, m.cut ? `${num(m.cut)} vertices added` : "", share ? `${(share * 100).toFixed(share < 0.1 ? 1 : 0)}% of texels repainted` : ""].filter(Boolean).join(" · ");
  return { g: shape(m), note };
}

function panels(state) {
  return PASSES.map(([label], i) => {
    const look = { color: canvas(1024)[0], surface: canvas(512)[0] };
    const { g, note } = run(i, look, state);
    const map = texture(look.color), orm = texture(look.surface, true);
    const mesh = new THREE.Mesh(g, twoFaced(new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 }), 0x3b3835, { rough: 0.5, metal: 0.8 }));
    mesh.castShadow = mesh.receiveShadow = true;
    const ghost = new THREE.LineSegments(new THREE.WireframeGeometry(base().g), new THREE.LineBasicMaterial({ color: 0x1f5bff, transparent: true, opacity: 0.55, depthTest: false }));
    ghost.visible = false; ghost.userData.keep = true;
    const object = new THREE.Group();
    object.add(mesh, ghost);
    // Reserve the space of the clean can, so every panel keeps the same scale while the sliders move.
    const add = (table, y) => { object.position.set(0, y, 0); return { dispose() { ghost.geometry.dispose(); ghost.material.dispose(); } }; };
    return { label, object, note, mesh, look, map, orm, ghost, setup: outdoors({ half: 0.085, ground: -0.0575, add }), frame: { reach: 0.039, rise: 0.0585 } };
  });
}

const VIEW = { shadows: true, yaw: 0.5, pitch: 0.3 };
let queued = 0;
const lesson = {
  id: "damage-post-pass",
  title: "Damage post-pass",
  intro: "One finished can, and four passes run on copies of it: dent, crush, tear and rust. The code in each caption is made from every byte of the base mesh, read again after its pass ran.",
  look: "Change the seed. What changes between two seeds of the same pass, and what never does? Turn the amount down to zero: what do you get back? Show the base model over each can. Which pass only repaints, and which one has to add vertices? The can is meant to be tinplate steel, since aluminum doesn't rust, and the passes are shape math, not physics.",
  viewer: VIEW,
  spin: false,
  distances: [2, 5],
  controls: [
    { key: "seed", label: "Seed", type: "range", min: 1, max: 40, step: 1, value: START.seed },
    { key: "amount", label: "Amount", type: "range", min: 0, max: 1, step: 0.05, value: START.amount, format: (v) => `${Math.round(v * 100)}%` },
  ],
  toggles: [{ label: "Base model", apply: (on, list) => { for (const p of list) p.ghost.visible = on; } }],
  update(state, { panels: list, viewer }) {
    cancelAnimationFrame(queued);
    queued = requestAnimationFrame(() => {
      if (!list[0].object.parent) return;
      list.forEach((p, i) => {
        if (!i) return;
        const { g, note } = run(i, p.look, state);
        reshape(p.mesh, g);
        p.map.needsUpdate = p.orm.needsUpdate = true;
        viewer.replace(i, { note });
      });
      viewer.refresh();
    });
  },
  panels: async () => panels(START),
};

let still = null;
export async function mount(stage) {
  still ??= renderStill(panels(START), VIEW);
  mountCard(stage, still, lesson);
}
