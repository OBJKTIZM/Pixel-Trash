/* PBR material library: ten materials on one shape, with their values.
   Every texture is computed here from 3D noise on the shape's own surface. Nothing is scanned or measured from life. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { aim, backdrop, contactPatch, disposeScene, el, fbm, makeBooth, makeTiles, noise, rng, smooth, sun } from "./lib/pilotb-booth.js";

/* The shape: a ball on a foot. It has a round part, an edge and a flat part. [radius, height] from bottom to top. */
const PROFILE = (() => {
  const p = [[0, 0], [0.4, 0], [0.425, 0.012], [0.435, 0.035], [0.435, 0.085], [0.425, 0.108], [0.4, 0.12], [0.31, 0.126], [0.265, 0.14], [0.255, 0.165]];
  const start = Math.asin(0.262 / 0.46);
  for (let i = 0; i <= 22; i++) { const a = -Math.PI / 2 + start + (i / 22) * (Math.PI - start); p.push([Math.max(0, 0.46 * Math.cos(a)), 0.575 + 0.46 * Math.sin(a)]); }
  return p.map(([x, y]) => new THREE.Vector2(x, y));
})();
const ARC = PROFILE.reduce((list, p, i) => { list.push(i ? list[i - 1] + p.distanceTo(PROFILE[i - 1]) : 0); return list; }, []);
const LENGTH = ARC.at(-1), TOP = 1.035;

function makeShape() {
  const g = new THREE.LatheGeometry(PROFILE, 48);
  const { uv } = g.attributes, n = PROFILE.length;
  for (let i = 0; i < uv.count; i++) uv.setY(i, ARC[i % n] / LENGTH);        // even spacing along the profile
  return g;
}

/* Bakes color, roughness + metalness, and normal maps. paint(p, out) fills out for a point on the surface. */
function bake(paint, W = 640, H = 448) {
  const color = new ImageData(W, H), orm = new ImageData(W, H), bump = new Float32Array(W * H), radii = new Float32Array(H);
  const out = { c: [0, 0, 0], rough: 0.5, metal: 0, h: 0 }, p = { x: 0, y: 0, z: 0, r: 0 };
  const rough = new Float32Array(W * H), metal = new Float32Array(W * H);
  let k = 0;
  for (let j = 0; j < H; j++) {
    const s = (1 - (j + 0.5) / H) * LENGTH;
    while (k > 0 && ARC[k] > s) k--;
    while (k < ARC.length - 2 && ARC[k + 1] < s) k++;
    const t = (s - ARC[k]) / (ARC[k + 1] - ARC[k]);
    p.r = radii[j] = PROFILE[k].x + (PROFILE[k + 1].x - PROFILE[k].x) * t;
    p.y = PROFILE[k].y + (PROFILE[k + 1].y - PROFILE[k].y) * t;
    for (let i = 0; i < W; i++) {
      const a = ((i + 0.5) / W) * Math.PI * 2, o = j * W + i, q = o * 4;
      p.x = Math.sin(a) * p.r; p.z = Math.cos(a) * p.r;
      out.h = 0;
      paint(p, out);
      for (let n = 0; n < 3; n++) color.data[q + n] = out.c[n] * 255;
      color.data[q + 3] = orm.data[q + 3] = 255;
      orm.data[q] = 255; orm.data[q + 1] = out.rough * 255; orm.data[q + 2] = out.metal * 255;
      bump[o] = out.h; rough[o] = out.rough; metal[o] = out.metal;
    }
  }
  const nrm = new ImageData(W, H), dv = LENGTH / H;
  for (let j = 0; j < H; j++) {
    const du = Math.max(0.02, radii[j]) * Math.PI * 2 / W, up = Math.max(0, j - 1), dn = Math.min(H - 1, j + 1);
    for (let i = 0; i < W; i++) {
      const x = (bump[j * W + ((i + W - 1) % W)] - bump[j * W + ((i + 1) % W)]) / (2 * du);
      const y = (bump[dn * W + i] - bump[up * W + i]) / ((dn - up) * dv);
      const l = 1 / Math.hypot(x, y, 1), q = (j * W + i) * 4;
      nrm.data[q] = (x * l * 0.5 + 0.5) * 255; nrm.data[q + 1] = (y * l * 0.5 + 0.5) * 255; nrm.data[q + 2] = (l * 0.5 + 0.5) * 255; nrm.data[q + 3] = 255;
    }
  }
  const canvas = (data) => { const c = document.createElement("canvas"); c.width = W; c.height = H; c.getContext("2d").putImageData(data, 0, 0); return c; };
  const spread = (list) => { const s = Float32Array.from(list).sort(); return [s[Math.floor(s.length * 0.05)], s[Math.floor(s.length * 0.95)]]; };
  const mean = [0, 0, 0];
  for (let q = 0; q < color.data.length; q += 4) for (let n = 0; n < 3; n++) mean[n] += color.data[q + n] / 255 / (W * H);
  return { mean: hex(mean), color: canvas(color), orm: canvas(orm), normal: canvas(nrm), rough: spread(rough), metal: spread(metal) };
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const shade = (c, k) => c.map((v) => Math.min(1, v * k));
const hex = (c) => "#" + c.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");

// Sharp folds: triangle waves in random directions, bent a little so they don't line up.
function folds(seed, count, scale) {
  const r = rng(seed);
  const list = [...Array(count)].map(() => { const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); return [v.x, v.y, v.z, scale * (0.6 + r() * 1.6), r()]; });
  return (x, y, z) => {
    let h = 0;
    for (const [a, b, c, f, o] of list) { const t = (x * a + y * b + z * c) * f + o + 0.5 * noise(x * 2.2 + o * 9, y * 2.2, z * 2.2); h += Math.abs(t - Math.floor(t) - 0.5) / f; }
    return h / count;
  };
}
const foilFold = folds(4, 7, 2.4), paperFold = folds(21, 5, 1.5);

const LIBRARY = [
  { name: "Bare aluminium", color: "#f5f6f6", rough: 0.32, metal: 1, paint(p, o) {
    const brush = noise(p.x * 4, p.y * 150, p.z * 4), fine = noise(p.x * 9 + 5, p.y * 320, p.z * 9), worn = fbm(p.x * 4, p.y * 4, p.z * 4, 3);
    o.c = shade([0.96, 0.965, 0.965], 0.9 + 0.1 * brush - 0.06 * smooth(0.55, 0.75, worn));
    o.rough = 0.2 + 0.16 * brush + 0.18 * smooth(0.45, 0.7, worn); o.metal = 1; o.h = 0.0007 * brush + 0.0003 * fine;
  } },
  { name: "Painted steel", color: "#1f5a82", rough: 0.35, metal: 0, paint(p, o) {
    const n = fbm(p.x * 5 + 3, p.y * 5, p.z * 5, 5), low = fbm(p.x * 1.7, p.y * 1.7 + 8, p.z * 1.7, 2);
    const edge = Math.exp(-(((p.y - 0.1) / 0.035) ** 2)) * smooth(0.3, 0.4, p.r) * 0.16;
    const v = n + (low - 0.5) * 0.35 + edge, chip = smooth(0.632, 0.64, v), core = smooth(0.675, 0.69, v), stain = smooth(0.57, 0.63, v);
    const grain = noise(p.x * 60, p.y * 60, p.z * 60);
    const rust = mix([0.24, 0.12, 0.07], [0.5, 0.25, 0.11], grain), steel = shade([0.62, 0.6, 0.58], 0.75 + 0.4 * grain);
    const paint = mix(shade([0.122, 0.353, 0.51], 0.92 + 0.14 * low), [0.2, 0.22, 0.2], stain * 0.45);
    o.c = mix(paint, mix(rust, steel, core), chip);
    o.metal = chip * core; o.rough = (0.3 + 0.14 * low + 0.15 * stain) * (1 - chip) + chip * (core ? 0.5 + 0.2 * grain : 0.92);
    o.h = -0.006 * chip + 0.0016 * chip * grain + 0.0008 * noise(p.x * 26, p.y * 26, p.z * 26);
  } },
  { name: "Foil, crumpled", color: "#f2f3f4", rough: 0.2, metal: 1, paint(p, o) {
    o.h = foilFold(p.x, p.y, p.z) * 1.15; const s = noise(p.x * 40, p.y * 40, p.z * 40);
    o.c = [0.95, 0.953, 0.957]; o.metal = 1; o.rough = 0.14 + 0.1 * s + 0.12 * smooth(0.5, 0.7, fbm(p.x * 3, p.y * 3, p.z * 3, 2));
  } },
  { name: "Gloss plastic", color: "#b3231d", rough: 0.16, metal: 0, paint(p, o) {
    const s = noise(p.x * 3, p.y * 3, p.z * 3), scr = smooth(0.8, 0.86, noise(p.x * 5 + p.y * 34, p.y * 5 - p.x * 46, p.z * 34)), grub = smooth(0.52, 0.75, fbm(p.x * 4 + 2, p.y * 4, p.z * 4, 4));
    o.c = mix(shade([0.702, 0.137, 0.114], 0.95 + 0.1 * s), [0.45, 0.12, 0.1], grub * 0.3); o.metal = 0; o.rough = 0.1 + 0.28 * grub + 0.22 * scr; o.h = 0.0006 * noise(p.x * 16, p.y * 16, p.z * 16) - 0.0004 * scr;
  } },
  { name: "Matte plastic", color: "#3f6b4a", rough: 0.58, metal: 0, paint(p, o) {
    const g = noise(p.x * 75, p.y * 75, p.z * 75), rub = smooth(0.55, 0.72, fbm(p.x * 5, p.y * 7, p.z * 5, 4)), seam = Math.exp(-((p.x / 0.007) ** 2));
    o.c = mix(shade([0.247, 0.42, 0.29], 0.94 + 0.1 * g), [0.4, 0.52, 0.42], rub * 0.35); o.metal = 0; o.rough = 0.54 + 0.1 * g - 0.14 * rub; o.h = 0.0011 * g * (1 - 0.6 * rub) + 0.004 * seam;
  } },
  { name: "Rubber", color: "#2c2b2a", rough: 0.9, metal: 0, paint(p, o) {
    const g = noise(p.x * 48, p.y * 48, p.z * 48), dust = smooth(0.47, 0.72, fbm(p.x * 3 + 4, p.y * 3, p.z * 3, 5)) + smooth(0.16, 0.12, p.y) * 0.3;
    const rib = p.y > 0.4 && p.y < 0.75 ? smooth(0.2, 0.35, Math.abs(((p.y * 16) % 1) - 0.5)) : 1;
    o.c = mix(shade([0.173, 0.169, 0.165], (0.85 + 0.3 * g) * (0.65 + 0.35 * rib)), [0.36, 0.33, 0.29], Math.min(1, dust) * 0.5); o.metal = 0; o.rough = 0.8 + 0.1 * g + 0.08 * dust; o.h = 0.002 * g + 0.012 * rib;
  } },
  { name: "Cardboard", color: "#a67c52", rough: 0.94, metal: 0, paint(p, o) {
    const flute = Math.sin(p.y * 105 + 1.5 * noise(p.x * 2, p.y * 2, p.z * 2)), fib = noise(p.x * 26, p.y * 130, p.z * 26), fleck = smooth(0.79, 0.84, noise(p.x * 34, p.y * 70, p.z * 34)), damp = smooth(0.54, 0.6, fbm(p.x * 2.2 + 7, p.y * 2.2, p.z * 2.2, 5));
    o.c = mix(mix(shade([0.67, 0.5, 0.335], 0.9 + 0.16 * fib + 0.035 * flute), [0.36, 0.25, 0.15], fleck * 0.6), [0.42, 0.3, 0.19], damp * 0.55); o.metal = 0; o.rough = 0.9 + 0.08 * fib - 0.14 * damp; o.h = 0.0035 * flute + 0.0012 * fib;
  } },
  { name: "Paper, crumpled", color: "#d9d5c8", rough: 0.9, metal: 0, paint(p, o) {
    // Printed columns follow the sheet, so they bend where it folds.
    const f = paperFold(p.x, p.y, p.z), fib = noise(p.x * 90, p.y * 90, p.z * 90), bend = (f - 0.1) * 1.1;
    const a = Math.atan2(p.x, p.z) * 2.6 + bend, col = ((a % 1) + 1) % 1, page = p.y + bend * 0.5 + 0.12 * p.x, row = page * 60, line = row - Math.floor(row);
    const block = noise(Math.floor(a) * 5.1, Math.floor(page * 5) * 3.7, 1.5) > 0.4, word = noise(Math.floor(row) * 7.3, a * 24, 2.5) > 0.38;
    const ink = p.y > 0.13 && block && word && col > 0.08 && col < 0.92 && line > 0.35 && line < 0.75 ? 0.55 : 0;
    o.c = mix(shade([0.85, 0.83, 0.775], 0.93 + 0.1 * fib), [0.2, 0.2, 0.21], ink); o.metal = 0; o.rough = 0.86 + 0.1 * fib; o.h = f * 1.15 + 0.0005 * fib;
  } },
  { name: "Clear glass", color: "#ffffff", rough: 0.03, metal: 0, glass: { tint: "#cfe8dc", depth: 3, cheap: ["#b9d6c8", 0.12] } },
  { name: "Brown glass", color: "#ffffff", rough: 0.05, metal: 0, glass: { tint: "#a8550f", depth: 0.75, cheap: ["#5c2405", 0.68] } },
];
// Greasy marks for the glass: only roughness changes.
const smudge = (base) => (p, o) => { const s = smooth(0.5, 0.75, fbm(p.x * 4 + base * 90, p.y * 4, p.z * 4, 4)); o.c = [1, 1, 1]; o.metal = 0; o.rough = base + 0.16 * s; };

let baked = null;
const bakeAll = (W, H) => LIBRARY.map((m) => bake(m.paint || smudge(m.rough), W, H));

function gridPaper() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#c9c5bd"; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = "#aaa69c"; x.lineWidth = 2;
  for (let i = 0; i <= 4; i++) { const k = i * 64; x.beginPath(); x.moveTo(k, 0); x.lineTo(k, 256); x.moveTo(0, k); x.lineTo(256, k); x.stroke(); }
  x.strokeStyle = "#7c8791"; x.lineWidth = 6; x.strokeRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function buildTiles(booth, maps, picks = LIBRARY.map((_, i) => i)) {
  const items = picks.map((i) => {
    const spec = LIBRARY[i], map = maps[i], scene = new THREE.Scene();
    scene.environment = booth.env;
    scene.environmentIntensity = 0.85;
    const light = sun(scene, { span: 0.9, position: [-1.6, 2.6, 1.6], intensity: 1.8 });
    scene.add(backdrop({ size: 0.6, map: gridPaper(), back: -1.6, color: 0xffffff }), contactPatch(1.25, 1.25, spec.glass ? 0.25 : 0.6));
    const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
    const orm = tex(map.orm), color = tex(map.color, true), normal = tex(map.normal);
    const material = spec.glass ? new THREE.MeshPhysicalMaterial() : new THREE.MeshStandardMaterial();
    const mesh = new THREE.Mesh(makeShape(), material);
    mesh.castShadow = !spec.glass; mesh.receiveShadow = !spec.glass;
    scene.add(mesh);
    // Simple glass is a tinted see-through layer, plus a second copy that adds only the reflections.
    const shine = spec.glass && new THREE.Mesh(mesh.geometry, new THREE.MeshStandardMaterial({ color: 0x000000, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    if (shine) { shine.renderOrder = 1; mesh.add(shine); }
    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
    return { spec, scene, mesh, material, camera, light, orm, color, normal,
      set({ detail, glass }) {
        const on = detail === "maps";
        if (spec.glass) {
          material.roughness = on ? 1 : spec.rough; material.roughnessMap = on ? orm : null;
          material.metalness = 0; material.ior = 1.5;
          const cheap = glass === "blend";
          Object.assign(material, { transmission: cheap ? 0 : 1, thickness: cheap ? 0 : 0.9, attenuationDistance: spec.glass.depth, transparent: cheap, opacity: cheap ? spec.glass.cheap[1] : 1, depthWrite: !cheap });
          material.attenuationColor.set(spec.glass.tint);
          material.color.set(cheap ? spec.glass.cheap[0] : "#ffffff");
          Object.assign(shine, { visible: cheap });
          Object.assign(shine.material, { roughness: material.roughness, roughnessMap: material.roughnessMap, needsUpdate: true });
        } else {
          material.color.set(on ? "#ffffff" : spec.color);
          material.map = on ? color : null; material.normalMap = on ? normal : null;
          material.roughnessMap = material.metalnessMap = on ? orm : null;
          material.roughness = on ? 1 : spec.rough; material.metalness = on ? 1 : spec.metal;
        }
        material.needsUpdate = true;
      },
      draw(canvas, { yaw, pitch, angle }) {
        mesh.rotation.y = yaw;
        scene.environmentRotation.y = angle;
        light.position.set(-1.6, 2.6, 1.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
        aim(camera, { target: [0, 0.5, 0], reach: 0.58, rise: 0.66, pitch }, canvas.width / canvas.height);
        booth.shoot(scene, camera, canvas);
      },
      free() { for (const t of [orm, color, normal]) t.dispose(); disposeScene(scene); },
    };
  });
  return items;
}

const STYLE = `.pb-lib{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;border-radius:12px}
.pb-lib:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.pb-lib figure{margin:0;min-width:0}
:where(.pb-lib figure)>:where(:first-child:not(figcaption)){background:var(--g1);border-radius:10px;overflow:hidden}
.pb-lib canvas{display:block;width:100%;height:clamp(150px,25vh,300px)}
.pb-lib figcaption{padding:8px 2px 0;font-size:13px;line-height:1.4;color:var(--faint)}
.pb-lib figcaption b{display:block;font-size:14px;font-weight:400;color:var(--soft)}
.pb-lib figcaption span{display:block}
.pb-lib i{display:inline-block;width:11px;height:11px;border-radius:3px;border:1px solid var(--line);vertical-align:-1px;margin-right:5px}
@media(max-width:700px){.pb-lib{grid-template-columns:repeat(2,1fr)}}`;

const pair = ([a, b]) => (b - a < 0.015 ? a.toFixed(2) : `${a.toFixed(2)} to ${b.toFixed(2)}`);

const lesson = {
  id: "pbr-material-library",
  title: "PBR material library",
  intro: "Ten materials on the same shape, in the same light. The numbers are the ones in use: a fixed value, or the range covered by 90% of the texture. Drag to turn them.",
  look: "Switch to values only. Which materials still read, and which needed their maps? Move the light around the metals. Then change how glass is drawn: which version would you pick for a bottle in a gutter, and which for one in the player's hand? The simple version draws the shape twice: a tint, then its reflections. These are starting values made by eye, not scans. Glass refracts only what is drawn before it, so glass behind glass goes missing, and it casts no shadow here.",
  controls: [
    { key: "detail", label: "Textures", type: "choice", value: "maps", options: [["maps", "With maps"], ["values", "Values only"]] },
    { key: "glass", label: "Glass", type: "choice", value: "refract", options: [["refract", "Refracting"], ["blend", "Simple see-through"]] },
    { key: "light", label: "Light angle", type: "range", min: -180, max: 180, step: 5, value: 0, format: (v) => `${v}°` },
  ],
  async body(root, { state }) {
    const grid = el("div", { className: "pb-lib" });
    root.append(el("style", { textContent: STYLE }), grid);
    await new Promise((r) => setTimeout(r));
    baked ??= bakeAll();
    const booth = makeBooth(), items = buildTiles(booth, baked), look = { yaw: 0.35, pitch: 0.2, angle: 0 };
    const info = items.map(({ spec }) => {
      const canvas = el("canvas"), lines = el("div");
      grid.append(el("figure", {}, canvas, el("figcaption", {}, el("b", { textContent: spec.name }), lines)));
      return { canvas, lines };
    });
    const caption = () => items.forEach(({ spec }, i) => {
      const on = state.detail === "maps", m = baked[i], row = (t, sw) => el("span", {}, ...(sw ? [el("i", { style: `background:${sw}` })] : []), t);
      const list = [];
      const tint = spec.glass && (state.glass === "blend" ? spec.glass.cheap[0] : spec.glass.tint);
      if (spec.glass) list.push(row(`${state.glass === "blend" ? "Color" : "Tint"} ${tint}`, tint));
      else list.push(on ? row(`Color map, average ${m.mean}`, m.mean) : row(`Base color ${spec.color}`, spec.color));
      list.push(row(`Metalness ${on && !spec.glass ? pair(m.metal) : spec.metal}`), row(`Roughness ${on ? pair(m.rough) : spec.rough}`));
      if (spec.glass) list.push(row(state.glass === "blend" ? `Opacity ${spec.glass.cheap[1]}, reflections added` : "Transmission 1, index 1.5"));
      info[i].lines.replaceChildren(...list);
    });
    const apply = () => { look.angle = state.light * Math.PI / 180; for (const it of items) it.set(state); caption(); };
    apply();
    const tiles = makeTiles(grid, items.map((it, i) => ({ canvas: info[i].canvas, draw: (c) => it.draw(c, look) })), {
      turn(dx, dy) { look.yaw += dx; look.pitch = THREE.MathUtils.clamp(look.pitch + dy, 0.02, 0.9); },
    });
    return { update() { apply(); tiles.schedule(); }, dispose() { tiles.dispose(); for (const it of items) it.free(); booth.free(); } };
  },
};

let still = null;
function makeStill() {
  const booth = makeBooth(), picks = [1, 2, 6, 5, 0, 8], maps = [];
  for (const i of picks) maps[i] = bake(LIBRARY[i].paint || smudge(LIBRARY[i].rough), 384, 256);
  const sheet = el("canvas", { width: 639, height: 400 }), cell = el("canvas", { width: 213, height: 200 });
  buildTiles(booth, maps, picks).forEach((it, i) => {
    it.set({ detail: "maps", glass: "refract" });
    it.draw(cell, { yaw: 0.35, pitch: 0.2, angle: 0 });
    sheet.getContext("2d").drawImage(cell, (i % 3) * 213, Math.floor(i / 3) * 200);
    it.free();
  });
  booth.free();
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, still, lesson);
}
