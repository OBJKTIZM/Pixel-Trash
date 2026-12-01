/* A 12 litre plastic bucket for tint-masks: one mesh, one set of textures, one mask. Metres. */
import * as THREE from "three";
import { fbm, noise, rng, smooth } from "./pilotb-booth.js";
import { Bake, Mesher, TAU, canvas, clamp, imageCanvas, mix, shade, texture, tiledFbm } from "./b08-kit.js";
import { HEAVY, Ink, SLAB } from "./b08-labels.js";

export const SIZE = 1024;
// Where each part sits on the sheet: x, y, w, h in pixels from the top left.
const AREA = { outer: [0, 0, 1024, 400], rim: [0, 404, 1024, 92], inner: [0, 500, 1024, 284], floor: [4, 792, 228, 228], base: [240, 792, 228, 228], wire: [476, 792, 360, 60], grip: [476, 860, 360, 80], ear: [844, 792, 176, 148] };
const HT = 0.262, R0 = 0.106, R1 = 0.138, SIDES = 28;
const radius = (y) => R0 + (R1 - R0) * (y / HT);

export function bucketGeometry() {
  const m = new Mesher(), uvIn = (k, u, v) => { const [x, y, w, h] = AREA[k]; const pad = w === 1024 ? 0 : 2; return [(x + pad + u * (w - 2 * pad)) / SIZE, 1 - (y + 1.5 + (1 - v) * (h - 3)) / SIZE]; };
  const at = (r, y, i) => { const a = (i % SIDES) / SIDES * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  let run = 0;
  // Bands between rings [r, y, v]. Crisp starts a new smoothing group.
  const bands = (part, list, flip = false) => {
    let group = run++, last = null;
    const ring = ([r, y, v]) => Array.from({ length: SIDES + 1 }, (_, i) => m.v(at(r, y, i), uvIn(part, i / SIDES, v), `${group}:${r}:${y}:${i % SIDES}`));
    list.forEach((q, j) => {
      const ids = ring(q);
      if (last) for (let i = 0; i < SIDES; i++) { if (flip) { m.tri(last[i], ids[i + 1], last[i + 1]); m.tri(last[i], ids[i], ids[i + 1]); } else { m.tri(last[i], last[i + 1], ids[i + 1]); m.tri(last[i], ids[i + 1], ids[i]); } }
      last = ids;
      if (q[3] && j && j < list.length - 1) { group = run++; last = ring(q); }
    });
  };
  const v = (y) => y / HT;
  // Outside: foot ring, tapered wall, two stiffening bands
  bands("outer", [[R0 - 0.004, 0, 0], [R0 + 0.001, 0.004, 0.015], [radius(0.018) + 0.001, 0.018, v(0.018), true], [radius(0.02) - 0.002, 0.022, v(0.022), true], [radius(0.19) - 0.002, 0.19, v(0.19), true], [radius(0.19) + 0.004, 0.193, v(0.193), true], [radius(0.205) + 0.004, 0.205, v(0.205), true], [radius(0.208) - 0.002, 0.208, v(0.208), true], [radius(0.238) - 0.002, 0.238, 0.91]]);
  // Rolled rim, over the top and down inside
  bands("rim", [[radius(0.238) - 0.002, 0.238, 0], [R1 + 0.009, 0.24, 0.12, true], [R1 + 0.011, 0.244, 0.18], [R1 + 0.011, HT - 0.004, 0.52], [R1 + 0.007, HT, 0.64], [R1 - 0.001, HT, 0.82], [R1 - 0.004, HT - 0.004, 1]]);
  bands("inner", [[radius(0.012) - 0.0045, 0.0075, 0], [radius(HT - 0.004) - 0.0035, HT - 0.004, 1]], true);
  // Floor inside and underneath
  for (const [part, r, y, up] of [["floor", radius(0.012) - 0.0045, 0.0075, true], ["base", R0 - 0.004, 0.0025, false]]) {
    const key = `${part}`, ids = Array.from({ length: SIDES }, (_, i) => { const a = i / SIDES * TAU; return m.v(at(r, y, i), uvIn(part, 0.5 + Math.sin(a) * 0.49, 0.5 - Math.cos(a) * 0.49), `${key}:${i}`); }), mid = m.v([0, y + (up ? 0.001 : 0.002), 0], uvIn(part, 0.5, 0.5), `${key}:m`);
    for (let i = 0; i < SIDES; i++) { const j = (i + 1) % SIDES; up ? m.tri(ids[i], ids[j], mid) : m.tri(ids[j], ids[i], mid); }
  }
  // Ears: a moulded block on each side with a round boss
  for (const s of [1, -1]) {
    const x0 = R1 + 0.004, w = 0.021, y0 = 0.196, y1 = 0.24, d = 0.011, P = (x, y, z) => [s * x, y, s * z];
    const quad = (pts, u0, v0, u1, v1) => m.poly(pts, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([a, b]) => uvIn("ear", a, b)));
    const X = x0 + d, t = 0.006;
    quad([P(X, y0 + t, w - t), P(X, y0 + t, -w + t), P(X, y1, -w + t), P(X, y1, w - t)], 0, 0.2, 0.6, 1);
    quad([P(x0 - 0.014, y0, w), P(X, y0 + t, w - t), P(X, y1, w - t), P(x0 - 0.004, y1, w)], 0.62, 0.2, 0.8, 1);
    quad([P(X, y0 + t, -w + t), P(x0 - 0.014, y0, -w), P(x0 - 0.004, y1, -w), P(X, y1, -w + t)], 0.8, 0.2, 0.98, 1);
    quad([P(x0 - 0.014, y0, w), P(x0 - 0.014, y0, -w), P(X, y0 + t, -w + t), P(X, y0 + t, w - t)], 0, 0, 0.6, 0.18);
    const boss = Array.from({ length: 10 }, (_, i) => { const a = -i / 10 * TAU * s; return [Math.cos(a) * 0.0105, Math.sin(a) * 0.0105]; }), c = [X + 0.006, 0.219];
    m.poly(boss.map(([a, b]) => [s * c[0], c[1] + b, a * 1]), boss.map(([a, b]) => uvIn("ear", 0.3 + a * 18, 0.62 + b * 18)));
    boss.forEach(([a, b], i) => { const [e, f] = boss[(i + 1) % 10]; m.poly([[s * X, c[1] + b, a], [s * X, c[1] + f, e], [s * c[0], c[1] + f, e], [s * c[0], c[1] + b, a]], [[0.62, 0], [0.7, 0], [0.7, 0.16], [0.62, 0.16]].map(([p, q]) => uvIn("ear", p, q)), `boss${s}${i}`); });
  }
  // Wire handle, lying against the front, and its plastic grip
  const path = (t) => { const a = (t - 0.5) * Math.PI, drop = Math.cos(a), k = 0.152; return new THREE.Vector3(Math.sin(a) * k, 0.219 - 0.128 * drop * 0.92, 0.152 * drop * 0.96 + 0.002); };
  const tube = (part, t0, t1, n, r, sides, cap) => {
    let up = new THREE.Vector3(1, 0, 0);
    const rings = [];
    for (let i = 0; i <= n; i++) {
      const t = t0 + (t1 - t0) * i / n, p = path(t), dir = path(t + 0.002).sub(path(t - 0.002)).normalize();
      up = new THREE.Vector3(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
      const side = dir.clone().cross(up);
      rings.push(Array.from({ length: sides + 1 }, (_, j) => { const a = (j % sides) / sides * TAU; return m.v(p.clone().addScaledVector(up, Math.cos(a) * r).addScaledVector(side, Math.sin(a) * r).toArray(), uvIn(part, 0.02 + 0.96 * i / n, j / sides), `${part}:${i}:${j % sides}`); }));
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { m.tri(rings[i][j], rings[i + 1][j + 1], rings[i + 1][j]); m.tri(rings[i][j], rings[i][j + 1], rings[i + 1][j + 1]); }
    if (cap) for (const [i, flip] of [[0, true], [n, false]]) { const ids = rings[i].slice(0, sides).map((id) => m.v(m.pos.slice(id * 3, id * 3 + 3), m.uv.slice(id * 2, id * 2 + 2), `${part}cap${i}`)); for (let j = 2; j < sides; j++) flip ? m.tri(ids[0], ids[j], ids[j - 1]) : m.tri(ids[0], ids[j - 1], ids[j]); }
  };
  tube("wire", -0.01, 1.01, 22, 0.0028, 6, false);
  tube("grip", 0.38, 0.62, 6, 0.0095, 8, true);
  return m.build();
}

/* ---------- Textures ---------- */
/* color  plain plastic painted light gray, with everything that must not change color in its real color
   mask   white where the tint goes, black on the wire, the sticker, dirt, paint splashes and scratches
   orm    roughness and metalness, normal  from height */
const PX = 1024 / (TAU * 0.122);
function build() {
  const B = new Bake(SIZE), M = new Float32Array(SIZE * SIZE);
  const plastic = (u, v, o, seed, fv = 2) => {
    const low = tiledFbm(u, v, 6, fv, seed, 3), fine = tiledFbm(u, v, 60, fv * 14, seed + 2, 2);
    o.c = shade([0.86, 0.86, 0.86], 0.92 + 0.1 * low + 0.03 * fine); o.rough = 0.36 + 0.12 * low + 0.06 * fine; o.h = 0.00012 * fine; o.m = 1;
  };
  const over = (o, c, t, keep = 0) => { o.c = mix(o.c, c, t); o.m *= 1 - t * (1 - keep); };
  const region = (k, fn) => { const [x0, y0, w, h] = AREA[k]; B.fill([x0, y0, w, h], (x, y, o) => { o.m = 0; fn((x - x0 + 0.5) / w, 1 - (y - y0 + 0.5) / h, o, x, y); M[y * SIZE + x] = clamp(o.m); }); };
  // Scratches (red) and dried paint (green), drawn once and read back
  const r = rng(5), [, , OW, OH] = AREA.outer, marks = canvas(OW, OH), mx = marks.getContext("2d", { willReadFrequently: true });
  mx.globalCompositeOperation = "lighter"; mx.lineCap = "round";
  for (let i = 0; i < 70; i++) { const x = r() * OW, y = OH * (0.1 + r() * 0.9); mx.strokeStyle = "#f00"; mx.lineWidth = 1.2 + r() * 1.8; mx.beginPath(); mx.moveTo(x, y); mx.lineTo(x + (r() - 0.5) * 80, y + (r() - 0.5) * 34); mx.stroke(); }
  mx.fillStyle = mx.strokeStyle = "#0f0";
  for (let i = 0; i < 46; i++) { const [cu, cv] = [[0.68, 0.34], [0.74, 0.5], [0.16, 0.42]][i % 3]; mx.beginPath(); mx.arc(((cu + (r() - 0.5) * 0.14 + 1) % 1) * OW, (1 - cv - (r() - 0.5) * 0.5) * OH, 1.5 + r() * r() * 11, 0, 7); mx.fill(); }
  for (let i = 0; i < 5; i++) { mx.lineWidth = 8 + r() * 8; const x = (0.67 + i * 0.016) * OW, l = 60 + r() * 130; mx.beginPath(); mx.moveTo(x, 30); mx.lineTo(x + (r() - 0.5) * 6, 30 + l); mx.stroke(); }
  const ink = mx.getImageData(0, 0, OW, OH).data;
  region("outer", (u, v, o, px, py) => {
    plastic(u, v, o, 1, 3);
    const y = v * HT, mark = (py * OW + px) * 4;
    // Bright stress marks where it has been knocked: paler, still partly tinted
    const chalk = smooth(0.66, 0.74, tiledFbm(u, v, 14, 5, 21, 4)); over(o, [0.95, 0.95, 0.94], chalk * 0.5, 0.5); o.rough += chalk * 0.15;
    const scratch = ink[mark] / 255;
    if (scratch) { over(o, [0.93, 0.93, 0.92], scratch * 0.75, 0.25); o.rough += 0.2 * scratch; o.h -= 0.00025 * scratch; }
    // Dirt: splashed up from the ground, and settled under the bands
    const grime = tiledFbm(u, v, 12, 5, 31, 5), rise = smooth(0.4, 0, v + (grime - 0.5) * 0.55), settle = Math.max(smooth(0.016, 0, Math.abs(y - 0.213)), smooth(0.008, 0, Math.abs(y - 0.188))) * smooth(0.4, 0.6, grime), film = smooth(0.5, 0.75, tiledFbm(u, v, 5, 3, 41, 4));
    over(o, [0.25, 0.2, 0.145], clamp(rise * smooth(0.36, 0.62, grime + rise * 0.35) * 1.1 + settle * 0.6)); over(o, [0.42, 0.37, 0.3], film * 0.28);
    o.rough = clamp(o.rough + (1 - o.m) * 0.4, 0, 0.95);
    // Dried paint
    const dry = ink[mark + 1] / 255;
    if (dry) { over(o, [0.9, 0.885, 0.84], dry); o.rough = 0.55; o.h += 0.0006 * dry; }
    o.ao = 1; const dark = Math.max(smooth(0.006, 0, Math.abs(y - 0.024)), smooth(0.005, 0, Math.abs(y - 0.189)), smooth(0.006, 0, Math.abs(y - 0.21)), smooth(0.012, 0, 0.238 - y)); o.c = shade(o.c, 1 - dark * 0.35);
  });
  region("rim", (u, v, o) => { plastic(u, v, o, 7, 1); const k = tiledFbm(u, v, 30, 2, 9, 4), chalk = smooth(0.63, 0.7, k + 0.1 * smooth(0.2, 0, Math.abs(v - 0.58))); over(o, [0.95, 0.95, 0.94], chalk * 0.6, 0.4); o.rough += chalk * 0.2; over(o, [0.3, 0.25, 0.19], smooth(0.1, 0, v) * 0.7);
    let dx = Math.abs(u - 0.7); if (dx < 0.05) { const t = smooth(0.055, 0.03, dx + (k - 0.5) * 0.05) * smooth(0.05, 0.2, v); over(o, [0.9, 0.885, 0.84], t); o.h += 0.0006 * t; } });
  region("inner", (u, v, o) => { plastic(u, v, o, 11, 2); const g = tiledFbm(u, v, 9, 4, 13, 5); over(o, [0.28, 0.24, 0.19], clamp(smooth(0.3, 0, v + (g - 0.5) * 0.5) * 0.9)); over(o, [0.9, 0.885, 0.84], smooth(0.62, 0.66, g) * smooth(0.2, 0.5, v) * 0.85);
    // Moulded litre marks
    const s = u * 0.767, lines = [[0.22, "4"], [0.42, "8"], [0.6, "12"]]; for (const [y] of lines) if (Math.abs(v - y) < 0.009 && Math.abs(s - 0.02) < 0.02) { o.h += 0.001; o.c = shade(o.c, 1.06); }
    o.c = shade(o.c, 0.62 + 0.38 * v); });
  region("floor", (u, v, o) => { plastic(u, v, o, 15); const d = Math.hypot(u - 0.5, v - 0.5) * 2, g = fbm(u * 9, v * 9, 2, 5); over(o, [0.26, 0.22, 0.17], clamp(smooth(0.4, 0.6, g) + smooth(0.7, 1, d) * 0.6) * 0.9); o.c = shade(o.c, 0.55); });
  region("base", (u, v, o) => { plastic(u, v, o, 17); const g = fbm(u * 9 + 3, v * 9, 4, 4); over(o, [0.3, 0.25, 0.18], smooth(0.4, 0.6, g) * 0.8); });
  region("wire", (u, v, o) => { const g = fbm(u * 50, v * 4, 3, 4), rust = smooth(0.5, 0.6, g); o.c = mix([0.62, 0.63, 0.64], [0.36, 0.18, 0.09], rust); o.metal = 1 - rust; o.rough = 0.38 + rust * 0.45; o.m = 0; });
  region("grip", (u, v, o) => { plastic(u, 0.5, o, 19); const rib = 0.5 + 0.5 * Math.cos(u * TAU * 16); o.h = 0.0008 * rib; o.c = shade(o.c, 0.72 + 0.28 * rib); over(o, [0.2, 0.17, 0.14], (1 - rib) * 0.35); });
  region("ear", (u, v, o) => { plastic(u, v, o, 23); const g = fbm(u * 8, v * 8, 6, 4); over(o, [0.28, 0.23, 0.17], smooth(0.45, 0.65, g) * smooth(0.5, 0, v) * 0.8); const d = Math.hypot(u - 0.3, v - 0.62); if (d < 0.05) { over(o, [0.12, 0.11, 0.1], 0.9); } });
  const color = imageCanvas(B.color), orm = imageCanvas(B.orm), normal = imageCanvas(B.normals(Object.values(AREA), PX));
  const mask = new ImageData(SIZE, SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) { const k = M[i] * 255; mask.data[i * 4] = mask.data[i * 4 + 1] = mask.data[i * 4 + 2] = k; mask.data[i * 4 + 3] = 255; }
  const maskC = imageCanvas(mask);
  // Sticker, drawn on all the maps. It sits a little to one side, so the handle shows beside it.
  const c = color.getContext("2d"), o = orm.getContext("2d"), k = maskC.getContext("2d");
  const art = sticker(), w = 250, h = 178, y = 112;
  c.drawImage(art.color, 414 - w / 2, y, w, h);
  o.drawImage(art.orm, 414 - w / 2, y, w, h);
  k.drawImage(art.cut, 414 - w / 2, y, w, h);
  return { color, orm, normal, mask: maskC };
}
// A torn, invented store sticker.
function sticker() {
  const W = 750, H = 534, color = canvas(W, H), orm = canvas(W, H), cut = canvas(W, H), I = new Ink(color.getContext("2d"), orm.getContext("2d")), rnd = rng(12);
  const edge = (c) => { c.moveTo(12, 12); c.lineTo(W - 12, 12); c.lineTo(W - 12, H - 150); for (const [a, b] of [[W - 40, H - 138], [W - 52, H - 110], [W - 96, H - 104], [W - 110, H - 66], [W - 150, H - 58], [W - 168, H - 14]]) c.lineTo(a, b); c.lineTo(12, H - 12); c.closePath(); };
  I.fill(edge, "#efe9d8", 0.72, 0);
  I.both((c) => { c.save(); c.beginPath(); edge(c); c.clip(); });
  I.rect(12, 12, W, 190, "#1d2c3a", 0.6, 0).rect(12, 202, W, 10, "#e0a526", 0.6, 0);
  I.text("HOBBLEBY", W / 2, 116, 150, W - 90, "#f5efdf", { font: HEAVY, weight: 400, track: 0.03 });
  I.text("THE BUCKET", W / 2, 284, 84, W - 220, "#1d2c3a", { font: SLAB, weight: 700 });
  I.text("holds things", W / 2 - 40, 356, 48, 360, "#6b6250", { font: SLAB, weight: 400, style: "italic" });
  I.circle(112, 420, 74, "#e0a526").text("12 L", 112, 422, 62, 120, "#1d2c3a", { font: HEAVY, weight: 400 });
  I.barcode(230, 402, 230, 104, rnd);
  for (let i = 0; i < 40; i++) I.line((c) => { const x = rnd() * W, y = rnd() * H, a = rnd() * 3; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 60, y + Math.sin(a) * 60); }, `rgba(${rnd() > 0.5 ? "255,252,240" : "70,58,38"},${0.1 + rnd() * 0.2})`, 1 + rnd() * 3);
  for (let i = 0; i < 18; i++) I.circle(rnd() * W, H - rnd() * rnd() * H, 10 + rnd() * 60, `rgba(92,74,48,${0.04 + rnd() * 0.09})`);
  I.both((c) => c.restore());
  const x = cut.getContext("2d"); x.fillStyle = "#000"; x.beginPath(); edge(x); x.fill();
  return { color, orm, cut };
}
let made = null;
export const bucketMaps = () => (made ??= build());

/* ---------- Material ---------- */
// The tint is one extra line in the shader: color = color * (1 where the mask is black, tint where it is white).
export function tintMaterial(maps, tint) {
  const material = new THREE.MeshStandardMaterial({ map: maps.color, roughnessMap: maps.orm, metalnessMap: maps.orm, normalMap: maps.normal, roughness: 1, metalness: 1, side: THREE.DoubleSide });
  const uniforms = { uTint: { value: new THREE.Color(tint) }, uMask: { value: maps.mask }, uMode: { value: 0 } };
  material.userData.uniforms = uniforms;
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uTint; uniform sampler2D uMask; uniform int uMode;")
      .replace("#include <map_fragment>", "#include <map_fragment>\nfloat tintMask = uMode == 1 ? 1.0 : texture2D(uMask, vMapUv).r;\nif (uMode == 2) diffuseColor.rgb = vec3(tintMask); else if (uMode != 3) diffuseColor.rgb *= mix(vec3(1.0), uTint, tintMask);");
  };
  material.customProgramCacheKey = () => "b08-tint";
  return material;
}
export function bucketTextures() {
  const m = bucketMaps();
  return { color: texture(m.color, { srgb: true, repeat: true }), orm: texture(m.orm, { repeat: true }), normal: texture(m.normal, { repeat: true }), mask: texture(m.mask, { repeat: true }) };
}
