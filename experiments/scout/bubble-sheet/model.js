import * as THREE from "three";

// Bubble sheet, folded over itself three times (four loose layers).
// One surface: a strip swept along a folded profile, rippled across its width.
const W = 0.35;       // sheet width (z)
const SEG_U = 84;     // columns along the strip
const SEG_V = 8;      // rows across it

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function profile() {
  const pts = [
    [-0.215, 0.007], [-0.12, 0.012], [0.0, 0.009], [0.12, 0.013], [0.205, 0.016],
    [0.246, 0.032], [0.236, 0.052],
    [0.15, 0.062], [0.03, 0.056], [-0.09, 0.064], [-0.195, 0.058],
    [-0.242, 0.075], [-0.232, 0.096],
    [-0.12, 0.100], [0.0, 0.092], [0.1, 0.098], [0.19, 0.092],
    [0.236, 0.108], [0.205, 0.120],
    [0.1, 0.110], [-0.02, 0.104], [-0.12, 0.112], [-0.19, 0.098],
  ].map(([x, y]) => new THREE.Vector3(x * 0.91, y, 0));
  const c = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const n = SEG_U + 1;
  const p = c.getSpacedPoints(n - 1);
  return p;
}

function noise1(x, seed) {
  // cheap smooth value noise
  const i = Math.floor(x), f = x - i;
  const h = (k) => { const s = Math.sin((k + seed) * 127.1) * 43758.5453; return s - Math.floor(s); };
  const t = f * f * (3 - 2 * f);
  return h(i) * (1 - t) + h(i + 1) * t;
}

function buildGeometry() {
  const P = profile();
  // arc length for uv
  const L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
  const total = L[L.length - 1];
  const pos = [], uv = [], idx = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    const tx = b.x - a.x, ty = b.y - a.y;
    const tl = Math.hypot(tx, ty) || 1;
    const nx = -ty / tl, ny = tx / tl; // profile normal
    const u = L[i] / total;
    // torn edge on the layer-C stretch at the +z side
    const torn = u > 0.74 && u < 0.94;
    for (let j = 0; j <= SEG_V; j++) {
      const v = j / SEG_V;
      let z = (v - 0.5) * W;
      if (j === SEG_V) {
        let e = 0.004 * (noise1(i * 0.5, 3) - 0.5);
        if (torn) {
          const k = (u - 0.74) / 0.2;
          const bite = Math.sin(k * Math.PI);
          e -= bite * (0.028 * noise1(i * 0.9, 11) + 0.014 * ((i % 3) === 0 ? 1 : 0));
        }
        z += e;
      }
      if (j === 0) z += 0.003 * (noise1(i * 0.4, 7) - 0.5);
      // soft ripple across and along, stronger in the open middle of layers
      const rip = 0.0065 * Math.sin(v * Math.PI * 2.2 + u * 17) * Math.sin(u * 9 + v * 2.0)
                + 0.004 * (noise1(i * 0.35 + v * 3, 21) - 0.5)
                + 0.011 * Math.sin(v * Math.PI) * Math.sin(u * Math.PI * 7) * 0.6;
      // the sheet bellies up in the middle of the width, flatter at the edges
      const bulge = 0.006 * Math.sin(v * Math.PI);
      // the last, free layer curls up at its end
      let curl = 0;
      if (u > 0.9) { const k = (u - 0.9) / 0.1; curl = 0.016 * k * k; }
      const d = rip + bulge + curl;
      let y = P[i].y + ny * d;
      // keep the bottom resting on the ground
      y = Math.max(y, 0.002);
      // twist the whole piece a little so it isn't a clean concertina
      const x = P[i].x + nx * d + 0.012 * (v - 0.5) * Math.sin(u * 6);
      pos.push(x, y, z);
      uv.push(u, v);
    }
  }
  for (let i = 0; i < P.length - 1; i++) {
    for (let j = 0; j < SEG_V; j++) {
      const a = i * (SEG_V + 1) + j, b = a + 1, c = a + SEG_V + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { g, total };
}

function makeTexture(total) {
  const cw = 1024, ch = 512;
  const c = document.createElement("canvas");
  c.width = cw; c.height = ch;
  const x = c.getContext("2d");
  const r = rng(42);
  const pxU = cw / total, pxV = ch / W; // px per metre in each direction
  // base: milky grey-clear film
  x.fillStyle = "#c9cdc8"; x.fillRect(0, 0, cw, ch);

  // popped patch region (in metres along u, across v)
  const pop = { u0: 0.66 * total, u1: 0.82 * total, v0: 0.14 * W, v1: 0.80 * W };
  const isPopped = (um, vm) => {
    const cx = (pop.u0 + pop.u1) / 2, cy = (pop.v0 + pop.v1) / 2;
    const a = (pop.u1 - pop.u0) / 2, b = (pop.v1 - pop.v0) / 2;
    const n = 0.8 + 0.5 * (Math.sin(um * 90) * Math.cos(vm * 70));
    return ((um - cx) / a) ** 2 + ((vm - cy) / b) ** 2 < 0.8 * n;
  };

  const pitch = 0.022; // 22 mm bubbles
  const rad = 0.0095;
  const rx = rad * pxU, ry = rad * pxV;
  const margin = 0.014;
  const rowH = pitch * 0.866;
  for (let row = 0; row * rowH < W; row++) {
    const vm = row * rowH + rowH / 2;
    if (vm < margin || vm > W - margin) continue;
    for (let col = 0; col * pitch < total; col++) {
      const um = col * pitch + (row % 2 ? pitch / 2 : 0) + pitch / 2;
      const px = um * pxU, py = vm * pxV;
      if (isPopped(um, vm)) {
        // flat wrinkled circle
        x.save();
        x.translate(px, py);
        x.fillStyle = "rgba(150,155,150,0.8)";
        x.beginPath(); x.ellipse(0, 0, rx * 0.95, ry * 0.95, 0, 0, 7); x.fill();
        x.strokeStyle = "rgba(255,255,255,0.45)"; x.lineWidth = 1;
        for (let k = 0; k < 4; k++) {
          const a = r() * 6.28, l = 0.5 + r() * 0.5;
          x.beginPath();
          x.moveTo(Math.cos(a) * rx * l * 0.2, Math.sin(a) * ry * l * 0.2);
          x.lineTo(Math.cos(a + 0.4) * rx * l, Math.sin(a + 0.4) * ry * l);
          x.stroke();
        }
        x.strokeStyle = "rgba(90,95,90,0.5)";
        x.beginPath(); x.ellipse(0, 0, rx * 0.95, ry * 0.95, 0, 0.3, 3.6); x.stroke();
        x.restore();
        continue;
      }
      // shadow underneath-right
      x.fillStyle = "rgba(60,65,60,0.28)";
      x.beginPath(); x.ellipse(px + rx * 0.22, py + ry * 0.22, rx * 1.02, ry * 1.02, 0, 0, 7); x.fill();
      // dome with a light gradient (light from upper left)
      x.save();
      x.translate(px, py); x.scale(rx, ry);
      const gr = x.createRadialGradient(-0.35, -0.38, 0.05, 0, 0, 1);
      gr.addColorStop(0, "#fbfcfa");
      gr.addColorStop(0.45, "#dfe3de");
      gr.addColorStop(0.85, "#b2b8b1");
      gr.addColorStop(1, "#8d948d");
      x.fillStyle = gr;
      x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill();
      // specular fleck
      x.fillStyle = "rgba(255,255,255,0.9)";
      x.beginPath(); x.ellipse(-0.38, -0.42, 0.22, 0.14, -0.6, 0, 7); x.fill();
      x.restore();
    }
  }
  // flat seal margins
  x.fillStyle = "rgba(205,208,203,0.9)";
  x.fillRect(0, 0, cw, margin * pxV);
  x.fillRect(0, ch - margin * pxV, cw, margin * pxV);
  x.strokeStyle = "rgba(120,125,120,0.35)"; x.lineWidth = 1;
  x.beginPath(); x.moveTo(0, margin * pxV); x.lineTo(cw, margin * pxV);
  x.moveTo(0, ch - margin * pxV); x.lineTo(cw, ch - margin * pxV); x.stroke();

  // faint dull-blue print on the margin: a dashed rule and small marks
  x.fillStyle = "rgba(70,95,125,0.45)";
  for (let k = 0; k < 40; k++) {
    const px = (k * 0.032 + 0.01) * pxU;
    x.fillRect(px, 0.005 * pxV, 0.014 * pxU, 2.2);
  }

  // water stain: pale tide-marked tan blotch
  for (const [su, sv, sr] of [[0.18, 0.7, 0.07], [0.78, 0.3, 0.06]]) {
    const cx = su * cw, cy = sv * ch, R = sr * pxU * 3.2;
    const g = x.createRadialGradient(cx, cy, R * 0.2, cx, cy, R);
    g.addColorStop(0, "rgba(150,125,80,0.0)");
    g.addColorStop(0.7, "rgba(150,125,80,0.18)");
    g.addColorStop(0.9, "rgba(120,95,55,0.34)");
    g.addColorStop(1, "rgba(120,95,55,0.0)");
    x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, R, R * 0.6, 0.3, 0, 7); x.fill();
  }
  // dust: low-opacity speckle and a general grey haze
  x.fillStyle = "rgba(120,110,95,0.10)"; x.fillRect(0, 0, cw, ch);
  for (let k = 0; k < 5000; k++) {
    const a = r() * 0.16;
    x.fillStyle = `rgba(${90 + r() * 40|0},${80 + r() * 30|0},${65 + r() * 30|0},${a})`;
    const s = 1 + r() * 2.5;
    x.fillRect(r() * cw, r() * ch, s, s);
  }
  // grime along the edges
  for (const e of [0, 1]) {
    const gy = e ? ch : 0;
    const g = x.createLinearGradient(0, gy, 0, e ? ch - 40 : 40);
    g.addColorStop(0, "rgba(85,75,60,0.35)"); g.addColorStop(1, "rgba(85,75,60,0)");
    x.fillStyle = g; x.fillRect(0, e ? ch - 40 : 0, cw, 40);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export default function make() {
  const group = new THREE.Group();
  const { g, total } = buildGeometry();
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(total),
    roughness: 0.38,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = "bubble sheet";
  group.add(mesh);
  return group;
}
