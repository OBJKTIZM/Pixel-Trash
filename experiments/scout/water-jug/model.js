import * as THREE from "three";

// One-gallon water jug, found junk: milky plastic gone cloudy and yellow,
// a wall pushed in, small screw cap on. Metres. Y up, front +Z, origin under the middle.

const TEX = 512;
const BODY_W = 400; // body wrap occupies canvas x 0..400, y 0..400
const H_TOP = 0.27;

function rnd(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const r = rnd(7);

  // milky, yellowed plastic base
  g.fillStyle = "#d8cfae";
  g.fillRect(0, 0, TEX, TEX);
  // vertical yellowing: browner toward the shoulder (sun side), dirtier at the foot
  let grad = g.createLinearGradient(0, 0, 0, 400);
  grad.addColorStop(0, "rgba(176,142,60,0.45)");
  grad.addColorStop(0.5, "rgba(214,196,140,0.0)");
  grad.addColorStop(0.9, "rgba(120,96,56,0.35)");
  grad.addColorStop(1, "rgba(86,70,46,0.55)");
  g.fillStyle = grad;
  g.fillRect(0, 0, TEX, 512);

  // cloudy blotches
  for (let i = 0; i < 160; i++) {
    const x = r() * TEX, y = r() * 440, rad = 8 + r() * 36;
    const a = 0.03 + r() * 0.07;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const warm = r() > 0.5;
    gr.addColorStop(0, warm ? `rgba(168,130,56,${a})` : `rgba(240,236,220,${a * 1.4})`);
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // molded horizontal grip ribs (y 0.045..0.12 -> canvas) as soft light/dark pairs
  const cy = (y) => (1 - y / H_TOP) * 400;
  for (const y of [0.032, 0.056, 0.080, 0.104, 0.128]) {
    const py = cy(y);
    g.fillStyle = "rgba(90,70,30,0.22)";
    g.fillRect(0, py, BODY_W, 3);
    g.fillStyle = "rgba(255,250,230,0.22)";
    g.fillRect(0, py + 3, BODY_W, 3);
  }
  // heavy dark seam line round the foot and a mould parting line down the corner seam
  g.fillStyle = "rgba(70,56,34,0.35)";
  g.fillRect(0, cy(0.012), BODY_W, 5);

  // label panel on the front face (x ~105..195), faded print
  const lx = 212, lw = 80, ly = cy(0.188), lh = cy(0.07) - cy(0.188);
  g.fillStyle = "rgba(228,220,192,0.88)";
  g.fillRect(lx, ly, lw, lh);
  g.fillStyle = "rgba(70,110,140,0.55)";
  g.fillRect(lx, ly, lw, 18);
  g.fillRect(lx, ly + lh - 14, lw, 14);
  // drop sign
  g.fillStyle = "rgba(60,108,150,0.6)";
  g.beginPath();
  g.moveTo(lx + lw / 2, ly + 28);
  g.quadraticCurveTo(lx + lw / 2 + 20, ly + 62, lx + lw / 2, ly + 70);
  g.quadraticCurveTo(lx + lw / 2 - 20, ly + 62, lx + lw / 2, ly + 28);
  g.fill();
  g.fillStyle = "rgba(50,70,90,0.6)";
  g.font = "bold 11px sans-serif";
  g.textAlign = "center";
  g.fillText("PURE SPRING", lx + lw / 2, ly + 92);
  g.font = "9px sans-serif";
  g.fillText("1 GALLON", lx + lw / 2, ly + 106);
  // peeled scrape across the label
  g.fillStyle = "rgba(216,207,174,0.7)";
  g.fillRect(lx + 4, ly + lh * 0.55, lw - 8, 5);
  // gradations on the left edge of the back face are skipped; scuffs:
  g.strokeStyle = "rgba(255,255,245,0.3)";
  g.lineWidth = 1;
  for (let i = 0; i < 50; i++) {
    const x = r() * BODY_W, y = r() * 330 + 30, l = 6 + r() * 28;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + l, y + (r() - 0.5) * 8);
    g.stroke();
  }
  // grime streaks down from the shoulder
  for (let i = 0; i < 20; i++) {
    const x = r() * BODY_W, y = 20 + r() * 40, l = 20 + r() * 120;
    const gr = g.createLinearGradient(0, y, 0, y + l);
    gr.addColorStop(0, "rgba(96,76,40,0.22)");
    gr.addColorStop(1, "rgba(96,76,40,0)");
    g.fillStyle = gr;
    g.fillRect(x, y, 2 + r() * 4, l);
  }
  // bottom dirt speckle
  for (let i = 0; i < 300; i++) {
    g.fillStyle = `rgba(60,48,30,${0.05 + r() * 0.2})`;
    g.fillRect(r() * BODY_W, 330 + r() * 70, 1 + r() * 3, 1 + r() * 3);
  }

  // plain strip (handle, base underside) y 400..440, a bit more translucent-yellow
  g.fillStyle = "#cdbf92";
  g.fillRect(0, 400, 410, 50);
  for (let i = 0; i < 120; i++) {
    g.fillStyle = `rgba(110,88,44,${0.05 + r() * 0.1})`;
    g.fillRect(r() * 410, 400 + r() * 50, 2 + r() * 6, 1 + r() * 2);
  }

  // cap region x 412..510, y 0..100: faded blue plastic with ridges
  g.fillStyle = "#4f7c9a";
  g.fillRect(412, 0, 100, 100);
  for (let i = 0; i < 100; i++) {
    g.fillStyle = `rgba(210,215,200,${0.03 + r() * 0.08})`;
    g.fillRect(412 + r() * 100, r() * 100, 2 + r() * 8, 1 + r() * 3);
  }
  g.fillStyle = "rgba(20,40,60,0.28)";
  for (let x = 414; x < 510; x += 12) g.fillRect(x, 0, 3, 100); // knurl ridges on the cap side

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const PX = 1 / TEX;
const uvBody = (u01, y) => [(u01 * BODY_W) * PX, 1 - ((1 - y / H_TOP) * 400) * PX];
const uvPlain = (a) => [(10 + a * 380) * PX, 1 - 420 * PX];
const uvCap = (a, b) => [(412 + a * 98) * PX, 1 - (b * 98) * PX];

// rounded-square ring, 12 points, corners on the diagonals
const N = 12;
function ringPoint(k, hw, round) {
  const th = THREE.MathUtils.degToRad(-45 + k * 30);
  const c = Math.cos(th), s = Math.sin(th);
  const e = THREE.MathUtils.lerp(0.4, 1.0, round); // 0.4 square-ish, 1 circle
  return [hw * Math.sign(c) * Math.pow(Math.abs(c), e), hw * Math.sign(s) * Math.pow(Math.abs(s), e)];
}

// u along the wrap by true arc length of a square ring, so print isn't stretched
const UCUM = (() => {
  const c = [0];
  for (let k = 1; k <= N; k++) {
    const [x0, z0] = ringPoint(k - 1, 0.075, 0), [x1, z1] = ringPoint(k % N, 0.075, 0);
    c.push(c[k - 1] + Math.hypot(x1 - x0, z1 - z0));
  }
  return c.map((v) => v / c[N]);
})();

function buildBody() {
  // [y, half width, roundness 0..1]
  const prof = [
    [0.000, 0.062, 0.0],
    [0.007, 0.073, 0.0],
    [0.060, 0.075, 0.0],
    [0.120, 0.075, 0.0],
    [0.170, 0.075, 0.05],
    [0.205, 0.070, 0.3],
    [0.238, 0.040, 0.85],
    [0.252, 0.0155, 1.0],
  ];
  const pos = [], uv = [], idx = [];
  prof.forEach(([y, hw, rd], i) => {
    for (let k = 0; k <= N; k++) {
      let [x, z] = ringPoint(k % N, hw, rd);
      // pushed-in wall on the front (+Z) face
      const kk = k % N;
      let yy = y;
      if (i >= 3 && i <= 5) {
        const w = { 3: [0, 0.5, 1.0, 1.0, 0.5, 0], 4: [0, 0.55, 1.0, 1.0, 0.55, 0], 5: [0, 0.2, 0.4, 0.4, 0.2, 0] }[i];
        const j = kk - 2; // front face vertices are k=2..7? (45..135 deg) -> k=4..7
      }
      pos.push(x, yy, z);
      const [u, v] = uvBody(1 - UCUM[k], y);
      uv.push(u, v);
    }
  });
  // dent: front face (+Z) spans corner k=3 (45deg)... compute by angle
  const dent = (ringIdx, depthByK) => {
    for (let k = 0; k <= N; k++) {
      const d = depthByK[k % N];
      if (!d) continue;
      const o = (ringIdx * (N + 1) + k) * 3;
      pos[o + 2] -= d; // push towards -Z (inward from the front)
      pos[o + 1] -= d * 0.15;
    }
  };
  // vertex angle = -45 + 30k : k=4 -> 75deg, k=5 -> 105deg; corners k=3 (45), k=6 (135)
  dent(3, { 3: 0.004, 4: 0.026, 5: 0.020, 6: 0.004 });
  dent(4, { 3: 0.008, 4: 0.040, 5: 0.034, 6: 0.008 });
  dent(5, { 4: 0.016, 5: 0.014 });
  // the dent also pulls the sides of the wall in slightly: fine for the silhouette
  // fix the seam's duplicate column to match (k=12 equals k=0)
  for (let i = 0; i < prof.length; i++) {
    const a = (i * (N + 1) + 0) * 3, b = (i * (N + 1) + N) * 3;
    pos[b] = pos[a]; pos[b + 1] = pos[a + 1]; pos[b + 2] = pos[a + 2];
  }
  const R = prof.length;
  for (let i = 0; i < R - 1; i++) {
    for (let k = 0; k < N; k++) {
      const a = i * (N + 1) + k, b = a + 1, c = a + (N + 1), d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  // bottom: fan from a centre vertex
  const cb = pos.length / 3;
  pos.push(0, 0, 0);
  uv.push(...uvPlain(0.5));
  for (let k = 0; k < N; k++) idx.push(cb, k, k + 1);
  // flip bottom winding to face down
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function buildCap() {
  const S = 8;
  const rings = [
    [0.255, 0.0175, 0.0],
    [0.260, 0.0185, 0.15],
    [0.270, 0.0185, 0.85],
  ];
  const pos = [], uv = [], idx = [];
  rings.forEach(([y, r], i) => {
    for (let k = 0; k <= S; k++) {
      const th = (k / S) * Math.PI * 2;
      pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
      uv.push(...uvCap(k / S * 0.92 + 0.02, i === 0 ? 0.35 : i === 1 ? 0.5 : 0.8));
    }
  });
  for (let i = 0; i < 2; i++) for (let k = 0; k < S; k++) {
    const a = i * (S + 1) + k, b = a + 1, c = a + S + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  // top disc
  const ct = pos.length / 3;
  pos.push(0, 0.2705, 0);
  uv.push(...uvCap(0.5, 0.9));
  const top = 2 * (S + 1);
  for (let k = 0; k < S; k++) idx.push(ct, top - (S + 1) + k + 1, top - (S + 1) + k);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function buildHandle() {
  // loop at the back-right corner, in the vertical plane along the diagonal (+X,-Z)
  const dir = new THREE.Vector3(1, 0, -1).normalize();
  const side = new THREE.Vector3(1, 0, 1).normalize();
  // [radial distance from the axis, y]
  const path = [
    [0.078, 0.172],
    [0.099, 0.182],
    [0.106, 0.208],
    [0.098, 0.236],
    [0.076, 0.244],
    [0.054, 0.236],
  ].map(([d, y]) => new THREE.Vector3().copy(dir).multiplyScalar(d).setY(y));
  const wTan = 0.008, wSide = 0.009; // half sizes of the section
  const pos = [], uv = [], idx = [];
  const S = 4;
  path.forEach((p, i) => {
    const t = new THREE.Vector3()
      .subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)])
      .normalize();
    const n = new THREE.Vector3().crossVectors(side, t).normalize(); // in the loop's plane, normal to the path
    const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    corners.forEach(([a, b], k) => {
      const q = p.clone().addScaledVector(n, a * wTan).addScaledVector(side, b * wSide);
      pos.push(q.x, q.y, q.z);
      uv.push(...uvPlain(0.1 + (i % 2) * 0.2 + k * 0.02));
    });
  });
  for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < S; k++) {
    const a = i * S + k, b = i * S + (k + 1) % S, c = a + S, d = b + S;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function finish(g) {
  g.computeVertexNormals();
  return g;
}

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({
    map: tex, color: 0xffffff, roughness: 0.5, metalness: 0.0, side: THREE.DoubleSide,
  });
  const group = new THREE.Group();
  group.name = "water-jug";
  for (const [n, g] of [["body", buildBody()], ["cap", buildCap()], ["handle", buildHandle()]]) {
    const m = new THREE.Mesh(finish(g), mat);
    m.name = n;
    group.add(m);
  }
  return group;
}
