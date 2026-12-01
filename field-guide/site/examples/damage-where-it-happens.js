/* Damage where it happens: three causes, each a field over a steel bucket, drawn as a map and then used as damage.
   The map and the bucket read the same numbers. */
import * as THREE from "three";
import { renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { TAU, canvas, clamp, fbm, grain, mix, mix3, normalsFor, num, once, outdoors, pct, random, rasterUV, reshape, rustColor, shadows, smooth, texture } from "./lib/b10-kit.js";

const SIDES = 32, TOP = 0.266, SIZE = 1024, SEED = 6;
const wrap = (a) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;

/* ---------- The bucket ---------- */
// [radius, height, crisp edge here, part of the texture], from the middle underneath, up the outside, over the rim and down the inside.
const OUTLINE = [
  [0, 0.005, 0, "under"], [0.1, 0.005, 1, "foot"], [0.1005, 0, 0, "foot"], [0.1045, 0, 0, "foot"], [0.1055, 0.004, 1, "wall"],
  [0.1045, 0.012, 0, "wall"], [0.108, 0.03, 0, "wall"], [0.1105, 0.05, 0, "wall"], [0.1135, 0.07, 0, "wall"], [0.1175, 0.075, 0, "wall"], [0.1185, 0.08, 0, "wall"], [0.1155, 0.086, 0, "wall"],
  [0.1195, 0.118, 0, "wall"], [0.124, 0.15, 0, "wall"], [0.128, 0.18, 0, "wall"], [0.1305, 0.198, 0, "wall"], [0.1345, 0.203, 0, "wall"], [0.1355, 0.208, 0, "wall"], [0.1325, 0.214, 0, "wall"],
  [0.1345, 0.228, 0, "wall"], [0.136, 0.242, 0, "wall"], [0.1372, 0.254, 1, "rim"], [0.142, 0.2575, 0, "rim"], [0.1435, 0.2625, 0, "rim"], [0.1405, TOP, 0, "rim"], [0.1365, 0.2645, 0, "rim"],
  [0.1355, 0.257, 1, "inside"], [0.1335, 0.24, 0, "inside"], [0.1305, 0.214, 0, "inside"], [0.1235, 0.16, 0, "inside"], [0.115, 0.1, 0, "inside"], [0.1075, 0.045, 0, "inside"], [0.1035, 0.011, 1, "floor"], [0, 0.011, 0, "floor"],
];
const AREA = { wall: [0, 0, 1024, 560], rim: [0, 568, 1024, 64], inside: [0, 640, 1024, 220], foot: [0, 868, 560, 40], under: [576, 868, 150, 150], floor: [740, 868, 150, 150] };
const bucket = once(() => {
  const pos = [], uv = [], index = [], groups = [], n = SIDES + 1, span = {};
  for (let j = 0; j + 1 < OUTLINE.length; j++) { const k = OUTLINE[j][3]; (span[k] ??= [j, j + 1])[1] = j + 1; }
  const len = [0]; for (let j = 1; j < OUTLINE.length; j++) len[j] = len[j - 1] + Math.hypot(OUTLINE[j][0] - OUTLINE[j - 1][0], OUTLINE[j][1] - OUTLINE[j - 1][1]);
  let group = 0;
  for (let j = 0; j + 1 < OUTLINE.length; j++) {
    const part = OUTLINE[j][3], [x0, y0, w, h] = AREA[part], [from, to] = span[part], start = pos.length / 3;
    if (OUTLINE[j][2]) group++;
    for (const [k, q] of [[j, 0], [j + 1, 1]]) for (let i = 0; i <= SIDES; i++) {
      const [r, y] = OUTLINE[k], a = (i / SIDES) * TAU - Math.PI, s = Math.sin(a), c = Math.cos(a), f = (len[k] - len[from]) / (len[to] - len[from]);
      pos.push(s * r, y, c * r);
      const [px, py] = part === "under" || part === "floor" ? [x0 + w / 2 + (s * r / 0.11) * (w / 2), y0 + h / 2 + (c * r / 0.11) * (h / 2)] : [x0 + (i / SIDES) * w, y0 + h * (1 - f)];
      uv.push(px / SIZE, 1 - py / SIZE);
      groups.push(k * 2000 + (i % SIDES) + group * 1e6 - (q && OUTLINE[k][2] ? 0 : 0));
    }
    for (let i = 0; i < SIDES; i++) { const a = start + i, b = a + 1, c = a + n, d = c + 1; if (OUTLINE[j][0] > 0) index.push(a, b, d); if (OUTLINE[j + 1][0] > 0) index.push(a, d, c); }
  }
  const ids = new Map(), dense = groups.map((g) => { if (!ids.has(g)) ids.set(g, ids.size); return ids.get(g); });
  return { pos: Float32Array.from(pos), uv, index, groups: dense };
});
function shape(moved) {
  const b = bucket(), g = new THREE.BufferGeometry(), pos = moved || b.pos.slice();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normalsFor(pos, b.index, b.groups), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(b.uv, 2));
  g.setIndex(b.index);
  return g;
}

/* ---------- The three causes. Each gives 0 to 1 for a point of the undamaged bucket. ---------- */
const hits = once(() => { const rnd = random(SEED, "hits"), out = []; for (const [a, d] of [[-0.35, 1], [0.95, 0.75], [2.3, 0.9], [-2.2, 0.8], [-1.35, 0.5]]) out.push({ a: a + (rnd() - 0.5) * 0.2, wide: 0.24 + rnd() * 0.16, depth: d }); return out; });
const footHits = [[0.15, 0.2, 0.8], [-1.6, 0.16, 0.6], [1.9, 0.22, 0.7], [-2.8, 0.18, 0.7]];
// Knocks land on what sticks out: the rim most, the edge it stands on, and a little on the pressed rings.
function dentAt(x, y, z) {
  const r = Math.hypot(x, z), a = Math.atan2(x, z);
  if (r < 0.09) return 0;
  let rim = 0, foot = 0;
  for (const h of hits()) rim = Math.max(rim, h.depth * Math.max(0, 1 - (wrap(a - h.a) / (h.wide * 1.25)) ** 2) ** 1.6);
  for (const [b, w, d] of footHits) foot = Math.max(foot, d * Math.max(0, 1 - (wrap(a - b) / w) ** 2));
  const ring = Math.max(Math.exp(-(((y - 0.206) / 0.006) ** 2)), Math.exp(-(((y - 0.0785) / 0.006) ** 2))) * (r > 0.1155 ? 1 : 0);
  const band = (0.2 + 0.8 * rim) * smooth(0.212, 0.262, y), low = (0.12 + 0.88 * foot) * (1 - smooth(0.004, 0.03, y));
  return Math.max(band, low * 0.8, ring * (0.14 + 0.3 * rim));
}
// Water sits on the ground, splashes up, lies inside on the floor and under the rings.
function rustAt(x, y, z, ny, inside) {
  const a = Math.atan2(x, z), up = 0.045 + 0.05 * fbm(Math.sin(a) * 2.2 + 3, Math.cos(a) * 2.2, 4, 3);
  const low = inside ? 1 - smooth(0.012, 0.075, y) : 1 - smooth(0.01, up * 1.7, y);
  const under = inside ? 0 : 0.4 * Math.max(Math.exp(-(((y - 0.0735) / 0.005) ** 2)), Math.exp(-(((y - 0.2) / 0.005) ** 2)), 0.8 * Math.exp(-(((y - 0.254) / 0.004) ** 2)));
  return clamp(Math.max(low, under) * 1.05);
}
// The share of sunlight on the surface: how squarely it faces the sun. Inside, the near wall shades the rest.
function sunAt(nx, ny, nz, y, inside, dir) {
  const face = Math.max(0, nx * dir[0] + ny * dir[1] + nz * dir[2]);
  return inside ? face * smooth(0.11, 0.25, y) : clamp(face * 1.12);
}
const sunDir = (deg) => { const a = (deg * Math.PI) / 180, e = 0.78; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; };
const CAUSES = [["dent", "Rims dent", [124, 70, 235]], ["rust", "Bottom rusts", [222, 66, 24]], ["sun", "Sun side fades", [244, 186, 16]]];

/* ---------- Fields on texels, kept until they change ---------- */
const FW = 512;
const texels = once(() => {
  const g = shape(), t = rasterUV(g, FW), n = FW * FW, dent = new Float32Array(n), rust = new Float32Array(n), inside = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (!t.on[i]) continue;
    const row = Math.floor(i / FW) * 2, x = t.pos[i * 3], y = t.pos[i * 3 + 1], z = t.pos[i * 3 + 2], ny = t.nrm[i * 3 + 1];
    inside[i] = (row >= 640 && row < 861) || (row > 866 && (i % FW) * 2 > 733) ? 1 : 0;
    dent[i] = dentAt(x, y, z); rust[i] = rustAt(x, y, z, ny, inside[i]);
  }
  return { ...t, dent, rust, inside };
});
function sunField(deg) {
  const t = texels(), dir = sunDir(deg), out = new Float32Array(FW * FW);
  for (let i = 0; i < out.length; i++) if (t.on[i]) out[i] = sunAt(t.nrm[i * 3], t.nrm[i * 3 + 1], t.nrm[i * 3 + 2], t.pos[i * 3 + 1], t.inside[i], dir);
  return out;
}
let sunKept = { deg: null };
const sunFor = (deg) => (sunKept.deg === deg ? sunKept : (sunKept = { deg, field: sunField(deg) })).field;
const valueOf = (i, s, sun) => [s.dent ? texels().dent[i] : 0, s.rust ? texels().rust[i] : 0, s.sun ? sun[i] : 0];
const HEAT = [[38, 48, 74], [44, 92, 152], [64, 166, 142], [238, 200, 66], [228, 88, 36], [176, 22, 36]];
const heat = (v) => { const t = clamp(v) * (HEAT.length - 1), k = Math.min(HEAT.length - 2, Math.floor(t)); return mix3(HEAT[k], HEAT[k + 1], t - k); };

function drawMap(c, s) {
  const img = c.createImageData(FW, FW), sun = sunFor(s.from), t = texels();
  for (let i = 0; i < FW * FW; i++) {
    let col = [198, 200, 203];
    if (t.on[i]) {
      const v = valueOf(i, s, sun);
      if (s.map === "sum") col = heat((v[0] + v[1] + v[2]) / 1.7);
      else {
        const total = v[0] + v[1] + v[2], cover = clamp(Math.max(...v) * 1.05);
        if (total > 0.001) { const own = [0, 1, 2].map((k) => v.reduce((m, x, n) => m + CAUSES[n][2][k] * x * x, 0) / v.reduce((m, x) => m + x * x, 0)); col = mix3([214, 216, 219], own, cover); }
        else col = [214, 216, 219];
      }
    }
    img.data.set([...col, 255], i * 4);
  }
  c.putImageData(img, 0, 0);
}

/* ---------- The damaged bucket ---------- */
const PAINT = [27, 74, 138], CHALK = [142, 164, 186];
const paintArt = once(() => {
  const [el, c] = canvas(SIZE), rnd = random(3, "paint");
  c.fillStyle = `rgb(${PAINT})`; c.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${rnd() > 0.5 ? "255,255,255" : "0,8,24"},${rnd() * 0.035})`; c.beginPath(); c.ellipse(rnd() * SIZE, rnd() * SIZE, 4 + rnd() * 60, 2 + rnd() * 16, rnd() * 0.4, 0, 7); c.fill(); }
  c.fillStyle = "#ece7d8"; c.textAlign = "center"; c.textBaseline = "middle";
  for (const u of [0.5, 0, 1]) {                             // a stencil on two opposite sides
    const x = u * SIZE, y = 262;
    c.save(); c.translate(x, y); c.scale(0.82, 1);
    c.font = "800 92px Arial, sans-serif"; c.fillText("YARD 12", 0, 0);
    c.font = "700 30px Arial, sans-serif"; c.fillText("SAND ONLY", 0, 72);
    c.restore();
    c.fillStyle = `rgb(${PAINT})`; for (const k of [-118, -44, 34, 104]) c.fillRect(x + k, 210, 4, 100); c.fillStyle = "#ece7d8";
  }
  return el;
});
function drawBucket(c, o, s) {
  const { on, pos, dent, rust, inside } = texels(), sun = sunFor(s.from), A = s.amount;
  c.drawImage(paintArt(), 0, 0);
  const img = c.getImageData(0, 0, SIZE, SIZE), orm = o.createImageData(FW, FW);
  for (let i = 0; i < FW * FW; i++) orm.data.set([255, 100, 40, 255], i * 4);
  let rusted = 0, all = 0;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const u = clamp((x - 0.5) / 2, 0, FW - 1.001), v = clamp((y - 0.5) / 2, 0, FW - 1.001), i = u | 0, j = v | 0, f = u - i, h = v - j, k = j * FW + i;
    if (!on[k] && !on[k + 1] && !on[k + FW]) continue;
    const near = (arr) => (on[k] && on[k + 1] && on[k + FW] && on[k + FW + 1] ? (arr[k] * (1 - f) + arr[k + 1] * f) * (1 - h) + (arr[k + FW] * (1 - f) + arr[k + FW + 1] * f) * h : arr[on[k] ? k : on[k + 1] ? k + 1 : k + FW]);
    const p = (on[k] ? k : k + 1) * 3, px = pos[p], py = pos[p + 1], pz = pos[p + 2], g = grain(x, y), g2 = grain(x * 3 + 40, y * 3 + 9), q = (y * SIZE + x) * 4;
    const wide = blotch()[k];
    let rough = 92, metal = 40, r = img.data[q], gg = img.data[q + 1], b = img.data[q + 2];
    if (s.sun) {                                             // faded, chalky and dull, patchily
      const t = clamp(near(sun) * A * (0.74 + wide * 0.5) - 0.04), w = smooth(0.05, 0.85, t) * 0.9;
      const lum = (r + gg + b) / 3, to = lum > 150 ? [222, 221, 214] : CHALK;
      r = mix(r, to[0] + (g - 0.5) * 22, w); gg = mix(gg, to[1] + (g - 0.5) * 22, w); b = mix(b, to[2] + (g - 0.5) * 20, w);
      rough = mix(rough, 215, w); metal = mix(metal, 0, w);
    }
    if (s.dent) {                                            // paint knocked off where it was hit
      const d = near(dent) * A, chip = smooth(0, 0.05, d * 0.95 + (wide - 0.5) * 0.35 + (g - 0.5) * 0.45 + (g2 - 0.5) * 0.15 - 0.56);
      r = mix(r, 168 + g * 34, chip); gg = mix(gg, 170 + g * 34, chip); b = mix(b, 170 + g * 34, chip);
      rough = mix(rough, 88, chip); metal = mix(metal, 235, chip);
    }
    if (s.rust) {
      const t = near(rust) * A * 0.95 + (wide - 0.5) * 1.15 + (g - 0.5) * 0.18 + (g2 - 0.5) * 0.06 - 0.42, stain = smooth(-0.14, 0.02, t) * 0.5 * smooth(0, 0.2, A), full = smooth(0, 0.035, t) * smooth(0, 0.1, A);
      const deep = rustColor(clamp(t * 1.25), g2);
      r = mix(mix(r, r * 0.4 + 92, stain), deep[0], full); gg = mix(mix(gg, gg * 0.4 + 50, stain), deep[1], full); b = mix(mix(b, b * 0.35 + 26, stain), deep[2], full);
      rough = mix(rough, 232, Math.max(full, stain)); metal = mix(metal, 8, full);
      if (full > 0.5) rusted++;
    }
    all++;
    if (inside[k]) { const shade = 0.62 + 0.38 * smooth(0.02, 0.25, py); r *= shade; gg *= shade; b *= shade; }
    img.data[q] = r; img.data[q + 1] = gg; img.data[q + 2] = b;
    if (!(x & 1) && !(y & 1)) { const n = ((y >> 1) * FW + (x >> 1)) * 4; orm.data[n + 1] = rough; orm.data[n + 2] = metal; }
  }
  c.putImageData(img, 0, 0); o.putImageData(orm, 0, 0);
}
const blotch = once(() => { const { on, pos } = texels(), out = new Float32Array(FW * FW); for (let i = 0; i < out.length; i++) if (on[i]) out[i] = fbm(pos[i * 3] * 34, pos[i * 3 + 1] * 30, pos[i * 3 + 2] * 34, 4); return out; });
// Pushes vertices in and down by the same dent field the map shows.
function dented(s) {
  const b = bucket(), pos = b.pos.slice();
  if (!s.dent) return pos;
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], r = Math.hypot(x, z);
    if (r < 0.09) continue;
    const d = Math.max(0, dentAt(x, y, z) - 0.22) * s.amount, top = y > 0.14, inward = d * (top ? 0.032 : 0.012);
    pos[i] -= (x / r) * inward; pos[i + 2] -= (z / r) * inward;
    pos[i + 1] += top ? -d * 0.012 : d * 0.006;
  }
  return pos;
}
function hardware() {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0x8d9094, metalness: 0.9, roughness: 0.45 }), wood = new THREE.MeshStandardMaterial({ color: 0x9a6f42, roughness: 0.75 });
  const pts = [];
  for (let k = 0; k <= 28; k++) { const a = Math.PI * (k / 28); pts.push(new THREE.Vector3(-Math.cos(a) * 0.147, Math.sin(a) * 0.15, 0)); }
  const bail = new THREE.Group();
  bail.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, 0.0024, 6), steel));
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.085, 12), wood);
  grip.rotation.z = Math.PI / 2; grip.position.y = 0.1485;
  bail.add(grip);
  bail.position.y = 0.238; bail.rotation.x = -1.24;
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.03, 0.034), steel), knob = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.009, 10), steel);
    ear.position.set(s * 0.1385, 0.234, 0); ear.rotation.z = -s * 0.12;
    knob.rotation.z = Math.PI / 2; knob.position.set(s * 0.1425, 0.238, 0);
    g.add(ear, knob);
  }
  g.add(bail);
  return g;
}

/* ---------- Measurements: triangles of the bucket, weighted by area ---------- */
function shares(s) {
  const b = bucket(), dir = sunDir(s.from), sums = [0, 0, 0];
  let all = 0;
  const p = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), e = new THREE.Vector3(), m = new THREE.Vector3();
  for (let t = 0; t < b.index.length; t += 3) {
    for (let k = 0; k < 3; k++) p[k].fromArray(b.pos, b.index[t + k] * 3);
    n.subVectors(p[1], p[0]).cross(e.subVectors(p[2], p[0]));
    const area = n.length() / 2; n.normalize(); m.copy(p[0]).add(p[1]).add(p[2]).divideScalar(3);
    const inside = m.y > 0.0105 && n.x * m.x + n.z * m.z < 0 && Math.hypot(m.x, m.z) < 0.1362 || (n.y > 0.9 && m.y < 0.02);
    const v = [s.dent ? dentAt(m.x, m.y, m.z) : 0, s.rust ? rustAt(m.x, m.y, m.z, n.y, inside) : 0, s.sun ? sunAt(n.x, n.y, n.z, m.y, inside, dir) : 0];
    v.forEach((x, k) => { if (x > 0.5) sums[k] += area; });
    all += area;
  }
  return sums.map((x) => x / all);
}
function notes(s) {
  const share = shares(s), on = CAUSES.map(([key, label], k) => (s[key] ? `${label.toLowerCase()} ${pct(share[k])}` : "")).filter(Boolean);
  const pos = dented(s), b = bucket();
  let moved = 0;
  for (let i = 0; i < pos.length; i += 3) if (Math.hypot(pos[i] - b.pos[i], pos[i + 1] - b.pos[i + 1], pos[i + 2] - b.pos[i + 2]) > 1e-5) moved++;
  return ["Before any of it", on.length ? `Surface above half strength, inside and underneath included: ${on.join(", ")}` : "No causes are on", `${num(moved)} of ${num(pos.length / 3)} bucket vertices moved`];
}

/* ---------- Panels ---------- */
const START = { dent: true, rust: true, sun: true, amount: 0.85, from: 60, map: "cause" };
function sunArrow() {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xf2b200 }), head = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.03, 20), m), bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.05, 12), m), disc = new THREE.Mesh(new THREE.SphereGeometry(0.017, 20, 14), m);
  head.rotation.x = Math.PI; head.position.y = 0.015; bar.position.y = 0.05; disc.position.y = 0.092;
  g.add(head, bar, disc);
  g.scale.setScalar(0.62);
  return { g, free() { for (const x of [head, bar, disc]) x.geometry.dispose(); m.dispose(); }, put(deg, on) { const d = new THREE.Vector3(...sunDir(deg)); g.visible = on; g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.position.set(d.x * 0.165, 0.175 + d.y * 0.12, d.z * 0.165); } };
}
const GROUND = -0.138;
function entries(s) {
  const text = notes(s), list = [["Clean"], ["Damage map"], ["Damaged"]].map(([label], k) => {
    const [el, c] = canvas(k === 1 ? FW : SIZE), [orm, o] = canvas(FW);
    const e = { label, note: text[k], k, c, o, map: texture(el), orm: texture(orm, true), frame: { reach: 0.15, rise: 0.142 } };
    e.map.wrapS = THREE.RepeatWrapping;
    if (k === 1) drawMap(c, s); else drawBucket(c, o, k ? s : { from: s.from, amount: 0 });
    const m = k === 1 ? new THREE.MeshStandardMaterial({ map: e.map, roughness: 1, envMapIntensity: 0.9 }) : new THREE.MeshStandardMaterial({ map: e.map, roughnessMap: e.orm, metalnessMap: e.orm, metalness: 1, roughness: 1 });
    e.mesh = new THREE.Mesh(shape(k === 2 ? dented(s) : null), m);
    e.object = shadows(new THREE.Group().add(e.mesh, hardware()));
    if (k === 1) e.object.traverse((x) => { if (x.isMesh && x !== e.mesh) x.material.color.set(0xb4b6ba); });
    e.setup = outdoors({ half: 0.26, disc: 0.24, ground: GROUND, power: 1.8, add: (table, y) => {
      e.object.position.set(0, y, 0);
      if (!k) return null;
      e.arrow = sunArrow(); e.arrow.put(s.from, s.sun);
      const holder = new THREE.Group(); holder.position.y = y; holder.add(e.arrow.g); table.add(holder);
      return { dispose: () => e.arrow.free() };
    } });
    return e;
  });
  return list;
}

const VIEW = { shadows: true, yaw: 0.1, pitch: 0.4 };
let queued = 0;
const lesson = {
  id: "damage-where-it-happens",
  title: "Damage where it happens",
  intro: "A painted steel bucket, a map of where three causes would damage it, and the bucket after using that map. Violet is knocks, red is standing water, yellow is sun. The yellow arrow is the sun.",
  look: "Switch the causes off one at a time. Could you say where this bucket has been standing? Move the sun and look at the stencil on both sides. Then show the map added up: which places suffer twice, and which are left alone? The three maps are simple rules about height, outline and direction, written for this card and not measured from real buckets.",
  viewer: VIEW,
  spin: false,
  distances: [2, 5],
  controls: [
    ...CAUSES.map(([key, label]) => ({ key, label, type: "toggle", value: true })),
    { key: "amount", label: "Amount", type: "range", min: 0, max: 1, step: 0.05, value: START.amount, format: pct },
    { key: "from", label: "Sun from", type: "range", min: 0, max: 360, step: 5, value: START.from, format: (v) => `${v}°` },
    { key: "map", label: "Map shows", type: "choice", value: START.map, options: [["cause", "Each cause"], ["sum", "Added up"]] },
  ],
  update(state, { panels: list, viewer }) {
    cancelAnimationFrame(queued);
    queued = requestAnimationFrame(() => {
      if (!list[0].object.parent) return;
      const text = notes(state);
      for (const e of list.slice(1)) {
        if (e.k === 1) drawMap(e.c, state);
        else { drawBucket(e.c, e.o, state); e.orm.needsUpdate = true; reshape(e.mesh, shape(dented(state))); }
        e.map.needsUpdate = true;
        e.arrow.put(state.from, state.sun);
        viewer.replace(e.k, { note: text[e.k] });
      }
      viewer.refresh();
    });
  },
  panels: async () => entries(START),
};

let still = null;
export async function mount(stage) {
  still ??= renderStill(entries(START).slice(1), VIEW);
  mountCard(stage, still, lesson);
}
