import * as THREE from "three";

// Septic tank lid, baseline. The plate is one flat polygon, the eight ribs are four bars crossing under the centre boss,
// the ring rib is a tent of two bands, and the underside's hollow is one dark floor.
// The painting is the detailed model's own, plus what left the mesh.
const TAU = Math.PI * 2, S = 1333.3; // texture px per metre on the top disc
const rng = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const topUV = (x, z) => [(400 + x * S) / 1024, 1 - (400 + z * S) / 1024];
const PLATE = 0.075, TOP = 0.096;

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d");
  const R = rng(11);
  const rr = (a, b) => a + (b - a) * R();
  const col = (k, a) => `rgba(${k[0]},${k[1]},${k[2]},${a})`;
  const blob = (x, y, r, k, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col(k, a)); gr.addColorStop(1, col(k, 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const line = (x0, y0, x1, y1, w, k, a) => {
    g.strokeStyle = col(k, a); g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  const pp = (r, deg) => { const t = deg * Math.PI / 180; return [400 + r * S * Math.cos(t), 400 + r * S * Math.sin(t)]; };
  const specks = (x0, y0, w, h, n, base) => {
    for (let i = 0; i < n; i++) {
      const v = R() < 0.5 ? 255 : 0;
      g.fillStyle = col(v ? [210, 225, 200] : [20, 30, 20], rr(0.04, 0.16));
      g.fillRect(x0 + R() * w, y0 + R() * h, rr(1, 4), rr(1, 3));
    }
  };


  function LATE() {
    const rib = (t) => Math.abs(((t + 22.5) % 45) - 22.5);
    // dried mud caked in the angles between ribs, round bosses, in the grip
    const mud = (x, y, r, a) => { blob(x, y, r, [92, 80, 62], a); blob(x + rr(-3, 3), y + rr(-3, 3), r * 0.6, [118, 104, 82], a * 0.6); };
    for (let i = 0; i < 520; i++) {
      const t = rr(0, 360), r = R() < 0.6 ? rr(0.17, 0.27) : rr(0.05, 0.15);
      const near = rib(t) < 10 || Math.abs(r - 0.16) < 0.03;
      if (!near && R() < 0.8) continue;
      const [x, y] = pp(r, t); mud(x, y, rr(8, 24), rr(0.3, 0.55));
    }
    for (let k = 0; k < 8; k++) { const [x, y] = pp(0.235, 22.5 + 45 * k); for (let q = 0; q < 14; q++) mud(x + rr(-34, 34), y + rr(-34, 34), rr(6, 14), rr(0.25, 0.5)); }
    const [gx, gy] = pp(0.222, 90); for (let q = 0; q < 40; q++) mud(gx + rr(-52, 52), gy + rr(-30, 30), rr(6, 16), rr(0.3, 0.55));
    // cracked, flaking mud edges: pale hairlines and flakes
    for (let i = 0; i < 150; i++) {
      const [x, y] = pp(rr(0.06, 0.27), rr(0, 360)); let qx = x, qy = y;
      g.strokeStyle = R() < 0.6 ? "rgba(150,138,112,0.5)" : "rgba(34,28,20,0.5)"; g.lineWidth = 1; g.beginPath(); g.moveTo(qx, qy);
      for (let s = 0; s < 3; s++) { qx += rr(-9, 9); qy += rr(-9, 9); g.lineTo(qx, qy); } g.stroke();
    }
    // moss and lichen: low corners, inside edge of the rim
    for (let i = 0; i < 420; i++) {
      const t = rr(0, 360), edge = R() < 0.4, r = edge ? rr(0.262, 0.272) : rr(0.17, 0.26);
      if (!edge && rib(t) > 9) continue;
      const [x, y] = pp(r, t);
      blob(x, y, rr(5, 15), R() < 0.55 ? [104, 112, 34] : [22, 34, 20], rr(0.35, 0.65));
    }
    for (let i = 0; i < 14; i++) {
      const [x, y] = pp(rr(0.06, 0.26), rr(0, 360)), rad = rr(7, 16);
      g.strokeStyle = "rgba(196,200,168,0.55)"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.stroke();
      g.strokeStyle = "rgba(196,200,168,0.3)"; g.beginPath(); g.arc(x, y, rad * 0.55, 0, TAU); g.stroke();
    }
    // soft pale scuffs on rib tops and the rim edge
    for (let k = 0; k < 8; k++) for (let q = 0; q < 12; q++) {
      const [x, y] = pp(rr(0.06, 0.255), 45 * k + rr(-2, 2)); blob(x, y, rr(8, 18), [176, 180, 150], rr(0.15, 0.3));
    }
    for (let i = 0; i < 160; i++) { const [x, y] = pp(rr(0.282, 0.3), rr(0, 360)); blob(x, y, rr(6, 14), [186, 190, 160], rr(0.15, 0.3)); }
  }
  // 1. base: sun-faded green plastic
  g.fillStyle = "#47502f"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) {
    const x = rr(0, 800), y = rr(0, 800);
    const sun = 1 - (x + y) / 1600; // paler upper-left
    blob(x, y, rr(30, 110), R() < sun + 0.1 ? [150, 154, 124] : [34, 40, 24], rr(0.06, 0.16));
  }
  for (let i = 0; i < 60; i++) blob(rr(0, 800), rr(0, 800), rr(40, 120), [120, 105, 70], 0.1);
  // 2. grain
  specks(0, 0, 800, 800, 22000);

  // moulded shading painted in: rib shadows, ring shadows
  for (let k = 0; k < 8; k++) {
    const d = 45 * k;
    for (const s of [-1, 1]) {
      const rend = k === 2 ? 0.17 : 0.262;
      const a = pp(0.045, d), b = pp(rend, d);
      const nx = -Math.sin(d * Math.PI / 180), ny = Math.cos(d * Math.PI / 180);
      const off = s * 0.0165 * S;
      line(a[0] + nx * off, a[1] + ny * off, b[0] + nx * off, b[1] + ny * off, 7, [20, 28, 18], 0.3);
      line(a[0] + nx * off * 1.6, a[1] + ny * off * 1.6, b[0] + nx * off * 1.6, b[1] + ny * off * 1.6, 12, [20, 28, 18], 0.12);
      // chalky rib tops
      const o2 = s * 0.004 * S;
      for (let q = 0; q < 14; q++) {
        const t0 = R(), t1 = Math.min(1, t0 + rr(0.04, 0.15));
        line(a[0] + (b[0] - a[0]) * t0 + nx * o2, a[1] + (b[1] - a[1]) * t0 + ny * o2,
          a[0] + (b[0] - a[0]) * t1 + nx * o2, a[1] + (b[1] - a[1]) * t1 + ny * o2, rr(2, 5), [170, 176, 148], 0.12);
      }
    }
  }
  for (const rm of [0.148, 0.172]) {
    g.strokeStyle = col([18, 26, 16], 0.32); g.lineWidth = 8;
    g.beginPath(); g.arc(400, 400, rm * S - (rm < 0.16 ? 4 : -4), 0, TAU); g.stroke();
  }
  g.strokeStyle = col([195, 210, 185], 0.22); g.lineWidth = 6; g.setLineDash([30, 14, 60, 22]);
  g.beginPath(); g.arc(400, 400, 0.16 * S, 0, TAU); g.stroke(); g.setLineDash([]);

  // 3. grime in ribs and grooves: mud, moss, dark dirt
  for (let i = 0; i < 1100; i++) {
    const t = rr(0, 360), r = rr(0.05, 0.27), [x, y] = pp(r, t);
    const nearRib = Math.abs(((t + 22.5) % 45) - 22.5) < 6;
    const nearRing = Math.abs(r - 0.16) < 0.022;
    const k = R();
    if (nearRing || nearRib) {
      if (k < 0.45) blob(x, y, rr(5, 16), [95, 78, 52], rr(0.1, 0.3)); // dried mud
      else if (k < 0.8) blob(x, y, rr(4, 14), [82, 112, 36], rr(0.1, 0.3)); // moss
      else blob(x, y, rr(4, 10), [20, 20, 14], 0.25);
    } else if (R() < 0.6) blob(x, y, rr(6, 24), [92, 78, 54], 0.14);
  }
  for (let i = 0; i < 18; i++) { // big mud pats in low corners
    const t = rr(0, 360), r = rr(0.07, 0.24), [x, y] = pp(r, t);
    for (let q = 0; q < 26; q++) blob(x + rr(-30, 30), y + rr(-22, 22), rr(6, 20), [100, 82, 56], rr(0.06, 0.15));
  }
  // 4. rim wear: chalky pale broken band, dark grime on the step
  for (let i = 0; i < 320; i++) {
    const t = rr(0, 360), [x, y] = pp(rr(0.28, 0.298), t);
    blob(x, y, rr(4, 11), [205, 215, 190], rr(0.1, 0.3));
  }
  for (let i = 0; i < 240; i++) {
    const t = rr(0, 360), [x, y] = pp(rr(0.268, 0.276), t);
    blob(x, y, rr(4, 9), [40, 34, 22], rr(0.12, 0.3));
  }
  // chipped corner at 45 deg
  for (let i = 0; i < 40; i++) {
    const [x, y] = pp(rr(0.27, 0.3), 45 + rr(-12, 12));
    blob(x, y, rr(5, 12), [200, 205, 178], 0.25);
  }
  // 5. bolts: halos, runs
  for (let k = 0; k < 8; k++) {
    const d = 22.5 + 45 * k, [x, y] = pp(0.235, d);
    blob(x, y, 44, [58, 38, 24], 0.5); blob(x, y, 28, [44, 26, 16], 0.55);
    const ux = Math.cos(d * Math.PI / 180), uy = Math.sin(d * Math.PI / 180);
    for (let q = 0; q < 6; q++) {
      const w = rr(-14, 14), L = rr(30, 85);
      line(x + uy * w * -1, y + ux * w, x + ux * L + uy * -w, y + uy * L + ux * w, rr(2, 5), [70, 42, 26], rr(0.25, 0.45));
    }
    if (k === 5) { // missing bolt: dark hole, rust ring
      blob(x, y, 24, [30, 16, 8], 0.8);
      g.fillStyle = "#0c0a08"; g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill();
      g.strokeStyle = "rgba(150,80,30,0.8)"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 14, 0, TAU); g.stroke();
    } else {
      blob(x, y, 20, [60, 45, 30], 0.35);
    }
  }
  // grip pocket shadow and grime
  const [gx, gy] = pp(0.222, 90);
  blob(gx, gy, 46, [10, 18, 10], 0.55);
  for (let q = 0; q < 30; q++) blob(gx + rr(-50, 50), gy + rr(-28, 28), rr(5, 12), [96, 80, 54], 0.2);
  // cracked rib at 135 deg: jagged hairline across rib and onto plate
  {
    const [cx, cy] = pp(0.2, 135);
    const d = 135 * Math.PI / 180, ux = Math.cos(d), uy = Math.sin(d), nx = -uy, ny = ux;
    let px = cx + nx * -34, py = cy + ny * -34;
    g.strokeStyle = "rgba(200,205,180,0.4)"; g.lineWidth = 9; g.beginPath(); g.moveTo(px, py);
    const sv = [[px, py]];
    for (let s = 1; s <= 12; s++) { px = cx + nx * (-34 + s * 5.7) + ux * rr(-5, 5); py = cy + ny * (-34 + s * 5.7) + uy * rr(-5, 5); g.lineTo(px, py); sv.push([px, py]); }
    g.stroke();
    g.strokeStyle = "rgba(14,12,8,0.95)"; g.lineWidth = 3.5; g.beginPath(); sv.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke();
    g.strokeStyle = "rgba(80,66,44,0.5)"; g.lineWidth = 1.5; g.beginPath(); sv.forEach((q, i) => (i ? g.lineTo(q[0] + 1, q[1]) : g.moveTo(q[0] + 1, q[1]))); g.stroke();
    for (let f = 0; f < 4; f++) {
      const sgn = f < 2 ? 1 : -1, bx = cx + nx * 34 * sgn, by = cy + ny * 34 * sgn;
      g.strokeStyle = "rgba(12,16,10,0.6)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(bx, by);
      let qx = bx, qy = by; for (let s = 0; s < 6; s++) { qx += nx * sgn * 8 + ux * rr(-8, 8) + (f % 2 ? 4 : -4); qy += ny * sgn * 8 + uy * rr(-8, 8); g.lineTo(qx, qy); }
      g.stroke();
    }
    blob(cx, cy, 26, [90, 78, 46], 0.3);
  }
  // sun crazing: fine cracks on the top
  for (let i = 0; i < 45; i++) {
    let x = rr(60, 740), y = rr(60, 740);
    g.strokeStyle = col([15, 25, 14], 0.35); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 4; s++) { x += rr(-12, 12); y += rr(-12, 12); g.lineTo(x, y); }
    g.stroke();
  }
  // 6. scratches
  for (let i = 0; i < 170; i++) {
    const [x, y] = pp(rr(0.04, 0.29), rr(0, 360)), a = rr(0.1, 1.2) + (R() < 0.6 ? 0 : 1.5), L = rr(8, 34);
    line(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, rr(1, 2), R() < 0.75 ? [190, 195, 168] : [14, 20, 12], rr(0.06, 0.16));
  }
  specks(0, 0, 800, 800, 9000);
  LATE();

  // ---- side strip, rows 810..1010 ----
  const y0 = 810, hh = 200;
  const grad = g.createLinearGradient(0, y0, 0, y0 + hh);
  grad.addColorStop(0, "#5c6648"); grad.addColorStop(0.45, "#3a4630"); grad.addColorStop(1, "#272c1c");
  g.fillStyle = grad; g.fillRect(0, y0, 1024, hh);
  for (let i = 0; i < 220; i++) blob(rr(0, 1024), rr(y0, y0 + hh), rr(20, 70), R() < 0.5 ? [150, 172, 140] : [34, 50, 32], rr(0.05, 0.12));
  specks(0, y0, 1024, hh, 16000);
  for (let i = 0; i < 260; i++) { // vertical runs of dirt
    const x = rr(0, 1024), L = rr(15, 110);
    line(x, y0 + rr(0, 30), x + rr(-2, 2), y0 + L, rr(1, 4), R() < 0.7 ? [70, 58, 38] : [20, 30, 16], rr(0.08, 0.25));
  }
  for (let i = 0; i < 300; i++) blob(rr(0, 1024), rr(y0 + 130, y0 + hh), rr(6, 22), R() < 0.6 ? [82, 66, 42] : [60, 85, 30], rr(0.1, 0.3)); // mud, moss low
  for (let i = 0; i < 360; i++) blob(rr(0, 1024), y0 + rr(0, 14), rr(4, 12), [205, 218, 195], rr(0.1, 0.3)); // worn rim edge
  for (let i = 0; i < 300; i++) blob(rr(0, 1024), y0 + hh - rr(0, 12), rr(4, 12), [200, 205, 180], rr(0.08, 0.25)); // worn foot edge
  for (let i = 0; i < 140; i++) { const x = rr(0, 1024), y = rr(y0, y0 + hh), a = rr(-0.5, 0.5), L = rr(10, 40); line(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, rr(1, 2), R() < 0.7 ? [220, 232, 210] : [14, 20, 12], rr(0.2, 0.45)); }
  for (let i = 0; i < 500; i++) blob(rr(0, 1024), y0 + hh - rr(0, 90) * R(), rr(5, 18), [84, 72, 54], rr(0.2, 0.45));
  // chip near the chipped corner (u=45/360) and a crack running down
  for (let i = 0; i < 30; i++) blob(1024 * 0.125 + rr(-30, 30), y0 + rr(0, 30), rr(4, 10), [225, 232, 214], 0.35);
  { let x = 1024 * 0.375, y = y0; g.strokeStyle = "rgba(10,14,8,0.7)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 9; s++) { x += rr(-5, 5); y += 9; g.lineTo(x, y); } g.stroke(); }

  // ---- underside swatch ----
  g.fillStyle = "#2a3326"; g.fillRect(850, 75, 150, 150);
  for (let i = 0; i < 80; i++) blob(rr(850, 1000), rr(75, 225), rr(10, 30), R() < 0.5 ? [70, 60, 40] : [14, 18, 12], rr(0.1, 0.25));
  specks(850, 75, 150, 150, 2500);
  // ---- rusty bolt swatch ----
  g.fillStyle = "#3a2418"; g.fillRect(850, 300, 150, 100);
  for (let i = 0; i < 80; i++) blob(rr(850, 1000), rr(300, 400), rr(6, 20), R() < 0.5 ? [84, 48, 26] : [24, 14, 10], rr(0.15, 0.35));
  for (let i = 0; i < 120; i++) blob(rr(850, 1000), rr(300, 400), rr(1.5, 4), [130, 76, 34], rr(0.15, 0.35));
  specks(850, 300, 150, 100, 1500);

  paintCuts(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = THREE.RepeatWrapping; // the side strip runs once round, starting at the bite
  return t;
}

// What the mesh no longer holds: the centre boss's round side and the gap under the grip.
function paintCuts(g) {
  // the centre boss: lit from the upper left, with a darker foot
  const ring = (r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(400, 400, r * S, 0, TAU); g.stroke(); };
  ring(0.044, 6, "rgba(16,24,14,0.12)");
  ring(0.16, 4, "rgba(186,194,160,0.14)"); // the ring rib's light top edge
  g.strokeStyle = "rgba(180,188,150,0.16)"; g.lineWidth = 5; g.beginPath(); g.arc(400, 400, 0.039 * S, Math.PI * 0.85, Math.PI * 1.65); g.stroke();
  // grip face: the plastic as it is at the grip, with the finger gap dark under the bar
  g.drawImage(g.canvas, 340, 672, 120, 44, 850, 430, 150, 60);
  const gap = g.createLinearGradient(0, 462, 0, 490);
  gap.addColorStop(0, "rgba(12,17,10,0.75)"); gap.addColorStop(1, "rgba(28,36,20,0.4)");
  g.fillStyle = gap; g.fillRect(873, 462, 104, 28);
  g.fillStyle = "rgba(180,188,150,0.35)"; g.fillRect(850, 430, 150, 4);
  // the ring rib's own strip: the plate's paint unrolled round the ring, so it can't wander off a ring of straight pieces
  const from = g.getImageData(0, 0, 800, 800).data, strip = g.createImageData(36, 800);
  for (let v = 0; v < 800; v++) for (let u = 0; u < 36; u++) {
    const a = (v / 800) * TAU, r = (0.148 + (0.024 * (u + 0.5)) / 36) * S;
    const i = (Math.round(400 + r * Math.sin(a)) * 800 + Math.round(400 + r * Math.cos(a))) * 4;
    strip.data.set(from.subarray(i, i + 4), (v * 36 + u) * 4);
  }
  g.putImageData(strip, 812, 0);
}

const rad = (d) => (d * Math.PI) / 180;

class Mesher {
  constructor() { this.p = []; this.n = []; this.uv = []; this.i = []; }
  v(p, n, uv) { this.p.push(...p); const l = Math.hypot(...n); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.uv.push(...uv); return this.p.length / 3 - 1; }
  // a flat polygon with its own corners, facing the way its corners turn
  face(pts, uvs) {
    const [a, b, c] = pts.map((p) => new THREE.Vector3(...p));
    const n = b.sub(a).cross(c.sub(a)).normalize().toArray();
    const ids = pts.map((p, i) => this.v(p, n, uvs ? uvs[i] : topUV(p[0], p[2])));
    for (let i = 1; i < ids.length - 1; i++) this.i.push(ids[0], ids[i], ids[i + 1]);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i); return g;
  }
}

export default function make(step) {
  const under = step === "under";
  const R = rng(5);
  const boltUV = () => [(925 + (R() - 0.5) * 40) / 1024, 1 - (350 + (R() - 0.5) * 30) / 1024];
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.92, color: new THREE.Color(0.78, 0.78, 0.76), metalness: 0.0, side: THREE.DoubleSide });
  const group = new THREE.Group();
  const add = (name, m) => { const o = new THREE.Mesh(m.geo(), mat); o.name = name; group.add(o); return o; };
  const at = (deg, r, y) => [r * Math.cos(rad(deg)), y, r * Math.sin(rad(deg))];

  // ---- the disc: corners round it in degrees from +X toward +Z. Three of them make the bite, the rest are even.
  const mid = 16; // the even run round: 18 corners in all
  const turns = [30, 45, 60];
  for (let k = 1; k < mid; k++) turns.push(60 + (330 * k) / mid);
  const n = turns.length;
  const lid = new Mesher();
  const bite = (d, y, r) => (d === 45 ? [r - 0.004, y - 0.02] : [r, y]);
  const wide = 1.004; // fewer corners, so a touch wider to keep the average width
  // the flat rim tips toward the bite at its two shoulders, as smooth shading did on the detailed model
  const tip = (d) => (d === 30 ? 0.13 : d === 60 ? -0.13 : 0);
  // one band between two rings, smooth round the disc; each ring is [radius, height], nicked where it is the rim
  const band = (lo, hi, nrm, uv) => {
    const rows = [lo, hi].map(([r, y, rim], j) => Array.from({ length: n + 1 }, (_, i) => {
      const d = i === n ? turns[0] + 360 : turns[i], [rr, yy] = rim ? bite(turns[i % n], y, r) : [r, y];
      const [c, s] = [Math.cos(rad(d)), Math.sin(rad(d))], p = [rr * wide * c, yy, rr * wide * s];
      const t = rim && nrm[1] === 1 ? tip(turns[i % n]) : 0;
      return lid.v(p, [nrm[0] * c - t * s, nrm[1], nrm[0] * s + t * c], uv(p, d, y));
    }));
    for (let i = 0; i < n; i++) lid.i.push(rows[0][i], rows[1][i], rows[0][i + 1], rows[0][i + 1], rows[1][i], rows[1][i + 1]);
  };
  const top = (p) => topUV(p[0], p[2]);
  const side = (p, d, y) => [d / 360, 1 - (1010 - (y / 0.1) * 200) / 1024];
  band([0.3, 0, false], [0.3, 0.1, true], [1, 0], side);
  band([0.3, 0.1, true], [0.28, 0.1, true], [0, 1], top);
  band([0.28, 0.1, true], [0.272, PLATE, false], [-0.95, 0.31], top);
  // the plate: its corners stand out into the rim, where the wall hides them
  const flat = (y, r, corners, uv, from = 0) => {
    const ids = Array.from({ length: corners }, (_, i) => { const p = at(from + (360 * i) / corners, r, y); return lid.v(p, [0, 1, 0], uv(p)); });
    for (let i = 1; i < corners - 1; i++) lid.i.push(ids[0], ids[i + 1], ids[i]);
  };
  flat(PLATE, 0.291, 9, top, 10);
  // underside: the hollow was near black, so it is a dark floor just inside the foot of the wall
  const ceil = turns.map((d) => { const p = at(d, 0.2999 * wide, 0.006); return lid.v(p, [0, -1, 0], [(925 + p[0] * 250) / 1024, 1 - (150 + p[2] * 250) / 1024]); });
  for (let i = 1; i < n - 1; i++) lid.i.push(ceil[0], ceil[i], ceil[i + 1]);
  add("lid", lid);

  // ---- ribs: four bars right across, crossing under the boss
  const ribs = new Mesher();
  const rib = (theta, r0, r1, dy0 = 0, dy1 = 0, wb = 0.032, wt = 0.02) => {
    const c = Math.cos(theta), s = Math.sin(theta);
    const P = (r, w, y) => [r * c - w * s, y, r * s + w * c];
    const b = (e, sd) => P(e ? r1 : r0, (sd * wb) / 2, PLATE - 0.001);
    const t = (e, sd) => P(e ? r1 : r0, (sd * wt) / 2, TOP + (e ? dy1 : dy0));
    ribs.face([t(0, -1), t(0, 1), t(1, 1), t(1, -1)]);
    ribs.face([b(0, -1), t(0, -1), t(1, -1), b(1, -1)]);
    ribs.face([b(0, 1), b(1, 1), t(1, 1), t(0, 1)]);
    ribs.face([b(0, -1), b(0, 1), t(0, 1), t(0, -1)]);
    ribs.face([b(1, -1), t(1, -1), t(1, 1), b(1, 1)]);
  };
  rib(0, -0.256, 0.256);
  rib(rad(45), -0.256, 0.256);
  rib(rad(90), -0.256, 0.17);
  rib(rad(135), -0.256, 0.197);
  rib(rad(135), 0.205, 0.256, -0.009, -0.002); // the cracked rib's outer end, dropped
  // centre boss: a lid over the crossing
  ribs.face(Array.from({ length: 8 }, (_, i) => at(22.5 - 45 * i, 0.048, TOP + 0.0012)));
  add("ribs", ribs);

  // ---- ring rib: a tent of two leaning bands
  const ringRib = new Mesher();
  const M = 16; // corners on every rib and halfway between
  const rows = [[0.172, PLATE - 0.001, 0.9, 0.44], [0.16, TOP, 0, 1], [0.148, PLATE - 0.001, -0.9, 0.44]].map(([r, y, out, up]) => Array.from({ length: M + 1 }, (_, i) => {
    const d = (360 * i) / M, p = at(d, r, y);
    return ringRib.v(p, [Math.cos(rad(d)) * out, up, Math.sin(rad(d)) * out], [(812 + ((r - 0.148) / 0.024) * 36) / 1024, 1 - ((i / M) * 800) / 1024]);
  }));
  for (let j = 0; j < 2; j++) for (let i = 0; i < M; i++) ringRib.i.push(rows[j][i], rows[j + 1][i], rows[j][i + 1], rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1]);
  add("ring rib", ringRib);

  // ---- bolt bosses and bolts
  const bosses = new Mesher(), bolts = new Mesher();
  for (let k = 0; k < 8; k++) {
    const d = rad(22.5 + 45 * k), cx = 0.235 * Math.cos(d), cz = 0.235 * Math.sin(d);
    const ring = (m, r, y, off = 0) => Array.from({ length: m }, (_, i) => { const a = rad(off) - (i / m) * TAU; return [cx + r * Math.cos(a), y, cz + r * Math.sin(a)]; });
    const post = (mesh, m, r0, r1, y0, y1, off, uv) => {
      const lo = ring(m, r0, y0, off), hi = ring(m, r1, y1, off);
      for (let i = 0; i < m; i++) { const j = (i + 1) % m, q = [lo[i], lo[j], hi[j], hi[i]]; mesh.face(q, uv && q.map(uv)); }
      mesh.face(hi, uv && hi.map(uv));
    };
    post(bosses, 5, 0.028, 0.023, PLATE - 0.001, 0.089, 18);
    if (k !== 5) post(bolts, under ? 4 : 5, under ? 0.0145 : 0.0136, under ? 0.0145 : 0.0136, 0.089, 0.098, under ? 45 : 90, boltUV);
  }
  add("bosses", bosses);
  add("bolts", bolts);

  // ---- finger grip: one block, its gap painted
  const grip = new Mesher();
  const x = 0.046, y0 = PLATE - 0.001, y1 = 0.106, z0 = 0.212, z1 = 0.236;
  const gap = (pts) => pts.map(([px, py]) => [(850 + ((px + x) / (2 * x)) * 150) / 1024, 1 - (490 - ((py - y0) / (y1 - y0)) * 60) / 1024]);
  const front = [[-x, y0, z1], [x, y0, z1], [x, y1, z1], [-x, y1, z1]], back = [[x, y0, z0], [-x, y0, z0], [-x, y1, z0], [x, y1, z0]];
  grip.face(front, gap(front));
  grip.face(back, gap(back));
  grip.face([[-x, y1, z1], [x, y1, z1], [x, y1, z0], [-x, y1, z0]]);
  grip.face([[-x, y0, z0], [-x, y0, z1], [-x, y1, z1], [-x, y1, z0]]);
  grip.face([[x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]]);
  add("grip", grip);

  return group;
}
