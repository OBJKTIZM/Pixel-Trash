/* Helpers for the cutout, double-sided, wind, crush and grounding cards: ground discs and baked contact shadows. */
import * as THREE from "three";

export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

export function canvas(w, h = w) {
  const el = Object.assign(document.createElement("canvas"), { width: w, height: h });
  return [el, el.getContext("2d")];
}
export function texture(el, { data = false } = {}) {
  const t = new THREE.CanvasTexture(el);
  if (!data) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const GROUNDS = {
  asphalt: { base: "#4d4c4a", dark: "22,21,20", light: "176,172,164", grit: 9000, blot: 0.12 },
  concrete: { base: "#8b8780", dark: "46,43,38", light: "214,208,196", grit: 6000, blot: 0.1 },
  soil: { base: "#86735a", dark: "48,36,24", light: "196,178,150", grit: 9000, blot: 0.16 },
};
// A round piece of ground that fades out at its edge. Lies at y = 0.
export function groundDisc(kind, radius, seed = 7) {
  const g = GROUNDS[kind], S = 1024, [el, c] = canvas(S), rnd = rng(seed);
  c.fillStyle = g.base; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 420; i++) {
    const x = rnd() * S, y = rnd() * S, r = 20 + rnd() * 110, f = c.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, `rgba(${rnd() > 0.5 ? g.dark : g.light},${g.blot * rnd()})`); f.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = f; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < g.grit; i++) {
    const s = 1 + rnd() * rnd() * 4;
    c.fillStyle = `rgba(${rnd() > 0.5 ? g.dark : g.light},${0.1 + rnd() * 0.4})`;
    c.beginPath(); c.ellipse(rnd() * S, rnd() * S, s, s * (0.5 + rnd() * 0.5), rnd() * 3, 0, 7); c.fill();
  }
  if (kind === "soil") for (let i = 0; i < 150; i++) {       // pebbles, lit from the upper left
    const x = rnd() * S, y = rnd() * S, s = 2.5 + rnd() * rnd() * 8, a = rnd() * 3, tone = 90 + rnd() * 70;
    c.fillStyle = "rgba(30,22,14,.55)"; c.beginPath(); c.ellipse(x + s * 0.25, y + s * 0.3, s, s * 0.75, a, 0, 7); c.fill();
    c.fillStyle = `rgb(${tone + 12},${tone + 4},${tone - 8})`; c.beginPath(); c.ellipse(x, y, s, s * 0.75, a, 0, 7); c.fill();
    c.fillStyle = "rgba(255,245,225,.25)"; c.beginPath(); c.ellipse(x - s * 0.25, y - s * 0.25, s * 0.5, s * 0.35, a, 0, 7); c.fill();
  }
  c.globalCompositeOperation = "destination-in";
  const fade = c.createRadialGradient(S / 2, S / 2, S * 0.4, S / 2, S / 2, S * 0.498);
  fade.addColorStop(0, "#000"); fade.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = fade; c.fillRect(0, 0, S, S);
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 64), new THREE.MeshStandardMaterial({ map: texture(el), roughness: 0.96, transparent: true }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  mesh.renderOrder = -10;
  return mesh;
}

export function free(...meshes) {
  for (const m of meshes) { m.geometry.dispose(); for (const k of ["map", "alphaMap"]) m.material[k]?.dispose(); m.material.dispose(); }
}

/* Lowest height of an object's surface above each cell of a square on the ground, or Infinity.
   The square is 2 * half metres wide, centered on x = z = 0, with n * n cells. The object's world matrices must be current. */
export function underside(object, half, n) {
  const low = new Float32Array(n * n).fill(Infinity), step = (2 * half) / n, p = [0, 1, 2].map(() => new THREE.Vector3());
  object.traverse((o) => {
    if (!o.isMesh) return;
    const { index, attributes: { position } } = o.geometry;
    for (let i = 0; i < index.count; i += 3) {
      for (let k = 0; k < 3; k++) p[k].fromBufferAttribute(position, index.getX(i + k)).applyMatrix4(o.matrixWorld);
      const [a, b, c] = p, area = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);
      if (Math.abs(area) < 1e-12) continue;
      const cell = (v) => Math.floor((v + half) / step), clamp = (v) => Math.max(0, Math.min(n - 1, v));
      const x0 = clamp(cell(Math.min(a.x, b.x, c.x))), x1 = clamp(cell(Math.max(a.x, b.x, c.x)));
      const z0 = clamp(cell(Math.min(a.z, b.z, c.z))), z1 = clamp(cell(Math.max(a.z, b.z, c.z)));
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const px = (x + 0.5) * step - half, pz = (z + 0.5) * step - half;
        const v = ((px - a.x) * (c.z - a.z) - (c.x - a.x) * (pz - a.z)) / area, w = ((b.x - a.x) * (pz - a.z) - (px - a.x) * (b.z - a.z)) / area;
        if (v < -0.02 || w < -0.02 || v + w > 1.02) continue;
        const y = a.y + v * (b.y - a.y) + w * (c.y - a.y);
        if (y < low[z * n + x]) low[z * n + x] = y;
      }
    }
  });
  return low;
}

/* How much of the sky each ground cell loses to that underside, 0 to 1. Each covered cell is a small flat patch
   at its own height, and blocks sky by its share of the cosine-weighted hemisphere. */
export function contactShade(low, half, n) {
  const step = (2 * half) / n, area = step * step, out = new Float32Array(n * n), src = [];
  for (let i = 0; i < low.length; i++) if (low[i] < Infinity) src.push([i % n, Math.floor(i / n), Math.max(low[i], step * 0.6) ** 2]);
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
    let sum = 0;
    for (const [sx, sz, h2] of src) { const d2 = ((sx - x) ** 2 + (sz - z) ** 2) * area, q = h2 + d2; sum += h2 / (q * q); }
    out[z * n + x] = Math.min(1, (sum * area) / Math.PI);
  }
  return out;
}

// A see-through square on the ground, from n * n values of [r, g, b, a] given by fill(i).
export function decal(half, n, fill, y, order) {
  const [el, c] = canvas(n), img = c.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const [r, g, b, a] = fill(i); img.data.set([r, g, b, Math.round(a * 255)], i * 4); }
  c.putImageData(img, 0, 0);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2 * half, 2 * half), new THREE.MeshStandardMaterial({ map: texture(el), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.renderOrder = order;
  return mesh;
}
