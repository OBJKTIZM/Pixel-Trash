/* Silhouette first: one bottle at one triangle count, spent two ways.
   All three bottles are cut from the same smooth profile and share one texture and one set of smooth normals,
   so only the placing of the triangles differs. Points off the profile (the flat base and plain mouth) set their own normals. Built in code: the bottles in assets/ only come at one detail level. */
import * as THREE from "three";
import { renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";

const TOP = 0.2405, R = 0.036;

// The smooth profile, as [radius, height] from the middle of the base to the middle of the mouth.
const shoulder = new THREE.CubicBezierCurve(...[[R, 0.135], [R, 0.168], [0.0145, 0.162], [0.0138, 0.195]].map((p) => new THREE.Vector2(...p)));
const onShoulder = (t) => shoulder.getPoint(t).toArray();
const arc = (cx, cy, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => {
  const a = from + ((to - from) * i) / n;
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
});
const SMOOTH = (() => {
  const key = [
    [0, 0.009], [0.012, 0.0075], [0.022, 0.0035], [0.029, 0], ...arc(0.029, 0.007, 0.007, -Math.PI / 2, 0, 8),
    [R, 0.135], ...Array.from({ length: 24 }, (_, i) => onShoulder((i + 1) / 24)),
    [0.0135, 0.225], [0.0166, 0.2266], ...arc(0.0138, 0.2374, 0.0031, 0, Math.PI / 2, 6), [0.0105, TOP], [0.0095, 0.232], [0, 0.232],
  ];
  const fine = [];
  for (let i = 1; i < key.length; i++) {
    const [a, b] = [key[i - 1], key[i]], steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.004));
    for (let s = 0; s < steps; s++) fine.push([0, 1].map((k) => a[k] + ((b[k] - a[k]) * s) / steps));
  }
  return [...fine, key.at(-1)];
})();

// Normal of the smooth profile nearest to a point, so every version shades like the same bottle.
function smoothNormal(r, y) {
  let best = 0, gap = Infinity;
  SMOOTH.forEach(([a, b], i) => { const d = Math.hypot(a - r, b - y); if (d < gap) { gap = d; best = i; } });
  const a = SMOOTH[Math.max(0, best - 1)], b = SMOOTH[Math.min(SMOOTH.length - 1, best + 1)];
  const [dr, dy] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(dr, dy) || 1;
  return [dy / l, -dr / l];
}

const lerp = (a, b, n) => Array.from({ length: n }, (_, i) => [0, 1].map((k) => a[k] + ((b[k] - a[k]) * (i + 1)) / n));
// Triangles on the outline: rings wherever the profile bends, and 16 sides.
const OUTLINE = [
  [0, 0.009], [0.029, 0], [R, 0.007], [R, 0.135], ...[0.28, 0.46, 0.62, 0.8, 1].map(onShoulder),
  [0.0135, 0.225], [0.0166, 0.2266], [0.0169, 0.2374], [0.0138, TOP], [0.0105, TOP], [0.0095, 0.232], [0, 0.232],
];
// Triangles on flat faces: loops up the straight wall and neck and across the base, and 8 sides.
const FLAT = [
  [0, 0], [0.012, 0], [0.024, 0], [R, 0, 0.7, -0.7], ...lerp([R, 0], [R, 0.135], 18),
  onShoulder(0.5), onShoulder(1), ...lerp([0.0138, 0.195], [0.0138, 0.238], 3).map((p) => [...p, 1, 0]), [0.0138, TOP, 0.7, 0.7], [0.0095, TOP], [0, TOP],
];

function lathe(profile, sides, material) {
  const pos = [], nrm = [], uv = [], index = [], starts = [];
  for (const [r, y, ...own] of profile) {
    const pole = r === 0, [nr, ny] = pole ? [0, y < 0.05 ? -1 : 1] : own.length ? own : smoothNormal(r, y);
    starts.push(pos.length / 3);
    for (let i = 0; i <= (pole ? sides - 1 : sides); i++) {
      const t = (pole ? i + 0.5 : i) / sides, a = t * Math.PI * 2 - Math.PI;
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r);
      nrm.push(Math.sin(a) * nr, ny, Math.cos(a) * nr);
      uv.push(t, r < 0.011 && y > 0.2 ? 1 : (y / TOP) * 0.985);      // the open mouth uses a dark strip at the top
    }
  }
  for (let k = 1; k < profile.length; k++) {
    const [a, b] = [starts[k - 1], starts[k]];
    for (let i = 0; i < sides; i++) {
      if (profile[k - 1][0] === 0) index.push(a + i, b + i + 1, b + i);
      else if (profile[k][0] === 0) index.push(a + i, a + i + 1, b + i);
      else index.push(a + i, a + i + 1, b + i + 1, a + i, b + i + 1, b + i);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return new THREE.Mesh(g, material);
}

// How far the smooth bottle strays from a low poly one, checked across one side.
function strays(mesh, sides) {
  const { position: p } = mesh.geometry.attributes, ix = mesh.geometry.index;
  const tris = [];
  for (let i = 0; i < ix.count; i += 3) tris.push(new THREE.Triangle(...[0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, ix.getX(i + k)))));
  const q = new THREE.Vector3(), c = new THREE.Vector3();
  let worst = 0;
  for (const [r, y] of SMOOTH) for (let s = 0; s <= 4; s++) {
    const a = (s / 8 / sides) * Math.PI * 2 - Math.PI;       // corner to middle of a side; the other half mirrors it
    q.set(Math.sin(a) * r, y, Math.cos(a) * r);
    let d = Infinity;
    for (const t of tris) d = Math.min(d, t.closestPointToPoint(q, c).distanceToSquared(q));
    worst = Math.max(worst, d);
  }
  return Math.sqrt(worst) * 1000;
}

// Amber glass with a paper label. Invented brand.
function bottleMaterial() {
  const W = 1024, H = 1024, at = (y) => H - (y / TOP) * 0.985 * H;
  const canvas = () => Object.assign(document.createElement("canvas"), { width: W, height: H });
  const color = canvas(), rough = canvas(), c = color.getContext("2d"), g = rough.getContext("2d");
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const glass = c.createLinearGradient(0, 0, 0, H);
  glass.addColorStop(0, "#5f3a16"); glass.addColorStop(0.5, "#774612"); glass.addColorStop(1, "#4a2a0e");
  c.fillStyle = glass; c.fillRect(0, 0, W, H);
  c.fillStyle = "#140b04"; c.fillRect(0, 0, W, H * 0.01);
  g.fillStyle = "rgb(0,52,0)"; g.fillRect(0, 0, W, H);
  const top = at(0.112), bottom = at(0.038), tall = bottom - top;
  g.fillStyle = "rgb(0,215,0)"; g.fillRect(0, top, W, tall);
  c.fillStyle = "#d9cba6"; c.fillRect(0, top, W, tall);
  c.fillStyle = "#234a3f"; c.fillRect(0, top, W, 34); c.fillRect(0, bottom - 46, W, 46);
  c.fillStyle = "#a8402c"; c.fillRect(0, top + 40, W, 6); c.fillRect(0, bottom - 58, W, 6);
  c.textAlign = "center";
  for (const x of [-0.08, 0.42, 0.92].map((u) => u * W)) {
    c.fillStyle = "#234a3f"; c.font = "900 92px Georgia, serif"; c.fillText("Marlpit", x, top + 150);
    c.fillStyle = "#a8402c"; c.font = "600 40px Georgia, serif"; c.fillText("dry orchard cider", x, top + 204);
    c.fillStyle = "#d9cba6"; c.font = "600 24px Georgia, serif"; c.fillText("500 ml", x, bottom - 15);
  }
  for (let i = 0; i < 900; i++) {                             // scuffs and dirt, heavier near the base
    const x = rnd() * W, y = H - rnd() ** 2 * H;
    c.fillStyle = `rgba(${rnd() > 0.5 ? "60,48,34" : "205,190,160"},${0.05 + rnd() * 0.12})`;
    c.beginPath(); c.ellipse(x, y, 1 + rnd() * 9, 1 + rnd() * 4, rnd() * 3, 0, 7); c.fill();
  }
  const tex = (el, srgb) => { const t = new THREE.CanvasTexture(el); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  return new THREE.MeshStandardMaterial({ map: tex(color, true), roughnessMap: tex(rough), roughness: 1, metalness: 0 });
}

// A panel that can swap its model for a black copy on a light background.
function entry(label, note, object) {
  let parts = null, on = false;
  const apply = () => { if (parts) { object.visible = !on; parts.paper.visible = parts.shape.visible = on; } };
  return {
    label, note, object,
    silhouette(value) { on = value; apply(); },
    setup({ scene, table }) {
      // A square that always fills the panel. scene.background would also tint the space between panels.
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        vertexShader: "void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }",
        fragmentShader: "void main() { gl_FragColor = vec4(0.914, 0.914, 0.894, 1.0); }",
        depthTest: false, depthWrite: false,
      }));
      paper.frustumCulled = false;
      paper.renderOrder = -1;
      const shape = new THREE.Mesh(object.geometry, new THREE.MeshBasicMaterial({ color: 0x000000 }));
      shape.position.copy(object.position);
      scene.add(paper);
      table.add(shape);
      parts = { paper, shape };
      apply();
      return { dispose() { paper.geometry.dispose(); paper.material.dispose(); shape.material.dispose(); parts = null; } };
    },
  };
}
const mm = (v) => `Up to ${v.toFixed(1)} mm off the smooth shape`;
async function panels() {
  const flat = lathe(FLAT, 8, bottleMaterial()), outline = lathe(OUTLINE, 16, bottleMaterial());
  return [
    entry("Spent on flat faces", `8 sides. ${mm(strays(flat, 8))}`, flat),
    entry("Spent on the outline", `16 sides. ${mm(strays(outline, 16))}`, outline),
    entry("Smooth shape, for reference", "64 sides", lathe(SMOOTH, 64, bottleMaterial())),
  ];
}

const lesson = {
  id: "silhouette-first",
  title: "Silhouette first",
  intro: "One bottle at one triangle count, spent two ways, beside a dense version to judge against. All three wear the same texture, and their normals follow the smooth shape.",
  look: "Switch on the silhouette and compare the shoulder, lip and base, then turn on wireframe and see where the triangles went. Which loops could go without you noticing? Step back: at what distance do the two bottles look alike? Silhouette hides wireframe.",
  distances: [1, 3, 5],
  viewer: { pitch: 0.22 },
  toggles: [{ label: "Silhouette", apply(on, list) { for (const p of list) p.silhouette(on); } }],
  panels,
};

let still = null;
export async function mount(stage) {
  still ??= panels().then(async (a) => {
    const b = await panels();
    for (const p of b) p.silhouette(true);
    return renderStill([a[0], a[1], b[0], b[1]], { pitch: 0.22 });
  });
  mountCard(stage, await still, lesson);
}
