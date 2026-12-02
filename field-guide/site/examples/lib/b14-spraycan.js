/* A close-up version of the pack's dented spray can, for the photo match card. The dented wall is a smooth surface
   through the low poly model's own corners, so both are the same can at two levels of detail. The seams, shoulder,
   valve cup and nozzle are rebuilt with round edges at the low poly model's sizes. */
import * as THREE from "three";
import { loadModel } from "../../app/viewer.js";
import { Paint, lathe, merge, moved, plain } from "./b04-kit.js";
import { noise, rng } from "./pilotb-booth.js";

export const loadLow = () => loadModel(new URL("../../../assets/extra/aerosol-can_02.glb", import.meta.url).href);

// The wall's corners as rows of columns, read from the model.
function wallGrid(mesh) {
  const p = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv, rows = new Map(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
    const r = uv.getY(i).toFixed(3), c = uv.getX(i).toFixed(3);
    if (!rows.has(r)) rows.set(r, new Map());
    rows.get(r).set(c, v.clone());
  }
  const keys = [...rows.keys()].sort((a, b) => a - b), cols = [...new Set([...rows.values()].flatMap((m) => [...m.keys()]))].sort((a, b) => a - b);
  return { vs: keys.map(Number), us: cols.map(Number), at: keys.map((r) => cols.map((c) => rows.get(r).get(c))) };
}
const catmull = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
function smoothWall(grid, across = 84, up = 56) {
  const { at, us, vs } = grid, n = us.length - 1, m = vs.length - 1, get = (j, i) => at[Math.max(0, Math.min(m, j))][((i % n) + n) % n];
  const pos = [], uv = [], index = [];
  for (let y = 0; y <= up; y++) for (let x = 0; x <= across; x++) {
    const fj = (y / up) * m, j = Math.min(m - 1, Math.floor(fj)), t = fj - j, fi = (x / across) * n, i = Math.min(n - 1, Math.floor(fi)), s = fi - i;
    const line = (jj, k) => catmull(get(jj, i - 1).getComponent(k), get(jj, i).getComponent(k), get(jj, i + 1).getComponent(k), get(jj, i + 2).getComponent(k), s);
    const q = [0, 1, 2].map((k) => catmull(line(j - 1, k), line(j, k), line(j + 1, k), line(j + 2, k), t));
    const w = 1 + 0.004 * (noise(q[0] * 300, q[1] * 300, q[2] * 300) - 0.5);
    pos.push(q[0] * w, q[1], q[2] * w);
    uv.push(us[0] + (us[n] - us[0]) * (x / across), vs[j] + (vs[j + 1] - vs[j]) * t);
  }
  const C = across + 1;
  for (let y = 0; y < up; y++) for (let x = 0; x < across; x++) { const a = y * C + x; index.push(a, a + 1, a + C + 1, a, a + C + 1, a + C); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  // Make sure it faces outward, then join the shading across the seam.
  const nrm = g.attributes.normal;
  if (nrm.getX(5) * pos[15] + nrm.getZ(5) * pos[17] < 0) { for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]; g.setIndex(index); g.computeVertexNormals(); }
  for (let y = 0; y <= up; y++) { const a = y * C, b = a + across, v = new THREE.Vector3(nrm.getX(a) + nrm.getX(b), nrm.getY(a) + nrm.getY(b), nrm.getZ(a) + nrm.getZ(b)).normalize(); nrm.setXYZ(a, v.x, v.y, v.z); nrm.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
// The model's own label, enlarged, then worn with fine scratches, chips and dirt.
function wornLabel(image) {
  const P = new Paint(2048), r = rng(31), c = P.c, S = 2048;
  P.rect(0, 0, S, S, "#46628a", 0.34, 0.2);
  c.imageSmoothingQuality = "high";
  c.drawImage(image, 0, 0, S, S);
  for (let i = 0; i < 5200; i++) { c.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "10,14,22"},${r() * 0.07})`; c.fillRect(r() * S, r() * S, 2, 2); }
  for (let i = 0; i < 260; i++) {
    const x = r() * S, y = S * (0.18 + r() * 0.6), l = 6 + r() * 90, a = 1.2 + r() * 0.8;
    c.strokeStyle = r() > 0.35 ? `rgba(222,224,222,${0.1 + r() * 0.45})` : `rgba(20,20,24,${0.1 + r() * 0.3})`; c.lineWidth = 0.6 + r() * 1.8;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l * 0.4, y + Math.sin(a) * l); c.stroke();
  }
  for (const edge of [0.18, 0.775]) for (let i = 0; i < 150; i++) { const y = S * edge + (edge < 0.5 ? 1 : -1) * r() ** 2 * 60; P.path((k) => k.ellipse(r() * S, y, 2 + r() * 12, 1 + r() * 6, r() * 3, 0, 7), r() > 0.4 ? "#b4b6b3" : "#6f4a30", 0.35, 0.9); }
  for (let i = 0; i < 46; i++) { const x = r() * S, y = S * (0.2 + r() * 0.6), q = 40 + r() * 160, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(58,44,26,${0.06 + r() * 0.14})`); g.addColorStop(1, "rgba(58,44,26,0)"); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
  const m = P.material();
  for (const t of [m.map, m.roughnessMap, m.metalnessMap]) { t.flipY = false; t.needsUpdate = true; }
  return m;
}
export function buildDetailed(low) {
  low.updateMatrixWorld(true);
  let wall = null;
  low.traverse((o) => { if (o.isMesh && o.material.map) wall = o; });
  const out = new THREE.Group(), add = (g, m) => { const o = new THREE.Mesh(g, m); out.add(o); return o; };
  add(smoothWall(wallGrid(wall)), wornLabel(wall.material.map.image));
  const bead = (r, y, b, n = 8, from = -Math.PI / 2, to = Math.PI / 2) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [r + Math.cos(a) * b, y + Math.sin(a) * b * 1.7]; });
  const steel = plain("#b3b5b0", 0.3, 0.95, rng(4)), O = { sides: 72 };
  add(lathe([[0, 8], [20, 6.4], [26, 4], [28, 2.2], [28.8, 0.6], [30, 0], [31.4, 0.4], ...bead(31.3, 5.3, 1.3), [31.3, 8.6], [30.9, 10]], O), steel);
  add(lathe([[31.15, 153.6], [31.2, 155], ...bead(31.2, 158, 1.4), [30.6, 160.6], [29.6, 161.6], [28.7, 162.7], [28.2, 165], [27.4, 168.2], [26, 171.6], [24, 174.8], [21, 177.6], [17.6, 179.9], [14.6, 181.2], [13.7, 182.2], [14.2, 183.2], [14.5, 184.6], [14.2, 185.8], [13.2, 186.4], [12, 186], [11.2, 184.4], [9.6, 183], [7, 182.6], [5.6, 183.4], [4.4, 185], [3.6, 185.2]], O), steel);
  const spout = lathe([[0, 0], [2.1, 0], [2.5, 0.5], [2.5, 2.9], [2.2, 3.4, true], [0.9, 3.4, true], [0.7, 1.6], [0, 1.4]], { sides: 24 });
  spout.rotateX(Math.PI / 2);
  // Which way the low poly nozzle points
  let aim = 0, far = 0; const v = new THREE.Vector3();
  low.traverse((o) => { if (!o.isMesh || o.material.name !== "plastic") return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); const d = Math.hypot(v.x, v.z); if (d > far + 1e-5) { far = d; aim = Math.atan2(v.x, v.z); } } });
  // The furthest corner is on one side of the spout: aim at its middle
  const tips = []; low.traverse((o) => { if (!o.isMesh || o.material.name !== "plastic") return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (Math.hypot(v.x, v.z) > far - 0.002) tips.push(v.clone()); } });
  const mid = tips.reduce((a, b) => a.add(b), new THREE.Vector3()); aim = Math.atan2(mid.x, mid.z);
  const nozzle = merge(lathe([[3.4, 184, true], [3.4, 190], [8.4, 190], [9, 190.5], [9.15, 191.6], [8.9, 195], [8.5, 198.2], [8.0, 199.5], [7.2, 200.1], [5.8, 200], [4, 199.2], [2, 198.8], [0, 198.7]], { sides: 48 }), moved(spout, 0, 195.5, 8.6));
  nozzle.rotateY(aim);
  add(nozzle, plain("#d9d4c6", 0.42, 0, rng(8)));
  return out;
}
