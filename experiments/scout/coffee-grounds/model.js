import * as THREE from "three";

// Spent coffee filter: a slumped cone of pleated paper, torn at the rim,
// holding a dome of dark grounds with a dried cracked crust and mould.

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Builder {
  constructor() { this.p = []; this.u = []; this.i = []; }
  v(x, y, z, px, py) { // px,py in canvas pixels of the 512 atlas
    this.p.push(x, y, z);
    this.u.push(px / 512, 1 - py / 512);
    return this.p.length / 3 - 1;
  }
  t(a, b, c) { this.i.push(a, b, c); }
  pos(i) { return new THREE.Vector3(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]); }
  geometry(flat) {
    let g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i);
    if (flat) g = g.toNonIndexed();
    g.computeVertexNormals();
    return g;
  }
}

export default function make() {
  const R = rng(23);
  const rnd = (a, b) => a + (b - a) * R();
  const gauss = () => (R() + R() + R() - 1.5) * 1.4;
  const N = 16;
  const TAU = Math.PI * 2;

  // ---------------------------------------------------------------- paper
  const paper = new Builder();
  const ringsDef = [
    { y: 0.0, r: 0.010 },
    { y: 0.009, r: 0.019 },
    { y: 0.019, r: 0.028 },
    { y: 0.030, r: 0.037 },
    { y: 0.041, r: 0.044 },
    { y: 0.050, r: 0.0485 },
  ];
  const nR = ringsDef.length;
  const jit = ringsDef.map(() => Array.from({ length: N }, () => 1 + (R() - 0.5) * 0.08));
  const yjit = Array.from({ length: N }, () => (R() - 0.5) * 0.003);
  const dentA = 2.2; // front left
  const angd = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
  const drop = { 1: 0.005, 2: 0.014, 3: 0.007 }; // torn notch at the front right
  const ringPos = (j, i) => {
    const k = i % N;
    const t = j / (nR - 1);
    const th = (k / N) * TAU + 0.18 * t;
    const pleat = k % 2 === 0 ? 1 : 1 - 0.09 * Math.pow(t, 1.1);
    let r = ringsDef[j].r * jit[j][k] * pleat;
    const dent = Math.exp(-Math.pow(angd(th, dentA) / 0.55, 2));
    r *= 1 - 0.24 * dent * Math.min(1, t * 1.4);
    let y = ringsDef[j].y;
    if (j === nR - 1) { y += yjit[k]; if (drop[k]) y -= drop[k]; }
    else if (j === nR - 2 && drop[k]) y -= drop[k] * 0.35;
    const cx = -0.004 + 0.010 * Math.pow(t, 1.6);
    return { x: cx + r * Math.cos(th) * 1.02, y: y + (j === 0 ? 0 : 0), z: r * Math.sin(th) * 0.94, th, r, t };
  };
  const outer = [];
  for (let j = 0; j < nR; j++) {
    outer.push([]);
    for (let i = 0; i <= N; i++) {
      const p = ringPos(j, i);
      outer[j].push(paper.v(p.x, p.y, p.z, (i / N) * 512, 252 - (j / (nR - 1)) * 246));
    }
  }
  // bottom cap
  const capC = paper.v(-0.004, 0, 0, 256, 254);
  for (let i = 0; i < N; i++) paper.t(capC, outer[0][i], outer[0][i + 1]);
  // wall
  for (let j = 0; j < nR - 1; j++)
    for (let i = 0; i < N; i++) {
      const a = outer[j][i], b = outer[j][i + 1], c = outer[j + 1][i + 1], d = outer[j + 1][i];
      paper.t(a, d, c); paper.t(a, c, b);
    }

  // ---------------------------------------------------------------- grounds
  const gr = new Builder();
  const rimTop = Array.from({ length: N }, (_, i) => ringPos(nR - 1, i));
  const cxr = 0.0; // rim centre x offset used for dome centring
  const dc = new THREE.Vector3(-0.004 + 0.010 + 0.003, 0, 0);
  const edge = [], mid = [];
  const toUV = (x, z) => [128 + (x / 0.056) * 118, 384 + (z / 0.056) * 118];
  const yE = Array.from({ length: N }, (_, i) => {
    const th = (i / N) * TAU;
    return 0.0425 + 0.0030 * Math.sin(th + 1.0) + (R() - 0.5) * 0.003;
  });
  for (let i = 0; i <= N; i++) {
    const k = i % N, rp = rimTop[k];
    const x = dc.x + (rp.x - dc.x) * 0.93, z = rp.z * 0.93;
    const [pu, pv] = toUV(x, z);
    edge.push(gr.v(x, yE[k], z, pu, pv));
  }
  const yMidBase = 0.0525;
  const midY = [];
  for (let i = 0; i <= N; i++) {
    const k = i % N, rp = rimTop[k];
    const x = dc.x + (rp.x - dc.x) * 0.52, z = rp.z * 0.52;
    if (midY[k] === undefined) midY[k] = yMidBase + 0.0025 * Math.sin((k / N) * TAU * 2 + 0.7) + (R() - 0.5) * 0.003;
    const [pu, pv] = toUV(x, z);
    mid.push(gr.v(x, midY[k], z, pu, pv));
  }
  const [cu, cv] = toUV(dc.x + 0.001, 0.001);
  const top = gr.v(dc.x + 0.001, 0.0595, 0.001, cu, cv);
  for (let i = 0; i < N; i++) gr.t(top, mid[i + 1], mid[i]);
  for (let i = 0; i < N; i++) {
    const a = mid[i], b = mid[i + 1], c = edge[i + 1], d = edge[i];
    gr.t(a, b, c); gr.t(a, c, d);
  }
  // mould tufts: real bumps, set on mid-ring vertices and one on the edge
  const tufts = [];
  const tuftDefs = [
    { v: mid[2], r: 0.0075, h: 0.0042 },
    { v: mid[7], r: 0.0060, h: 0.0034 },
    { v: mid[12], r: 0.0080, h: 0.0046 },
    { v: edge[14], r: 0.0050, h: 0.0030 },
  ];
  for (const td of tuftDefs) {
    const c = gr.pos(td.v);
    const [pu, pv] = toUV(c.x, c.z);
    tufts.push({ x: pu, y: pv, r: td.r / 0.056 * 118 });
    const base = [];
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * TAU + 0.4;
      const rr = td.r * (0.85 + R() * 0.3);
      base.push(gr.v(c.x + rr * Math.cos(a), c.y - 0.0008, c.z + rr * Math.sin(a), pu + Math.cos(a) * 6, pv + Math.sin(a) * 6));
    }
    const apex = gr.v(c.x + (R() - 0.5) * 0.002, c.y + td.h, c.z + (R() - 0.5) * 0.002, pu, pv);
    for (let s = 0; s < 4; s++) gr.t(base[s], base[(s + 1) % 4], apex);
  }
  // inner paper band: rim -> where the grounds meet it
  const inner = [];
  for (let i = 0; i <= N; i++) {
    const k = i % N, rp = rimTop[k];
    inner.push(paper.v(rp.x, rp.y, rp.z, 256 + (i / N) * 256, 264));
  }
  const innerLow = [];
  for (let i = 0; i <= N; i++) {
    const e = gr.pos(edge[i]);
    innerLow.push(paper.v(e.x, e.y, e.z, 256 + (i / N) * 256, 330));
  }
  for (let i = 0; i < N; i++) {
    paper.t(inner[i], innerLow[i], innerLow[i + 1]);
    paper.t(inner[i], innerLow[i + 1], inner[i + 1]);
  }
  // torn flap hanging outside the wall at the back left
  {
    const a = outer[nR - 1][10], b = outer[nR - 1][12];
    const pa = paper.pos(a), pb = paper.pos(b);
    const mk = (p, out, dy, ux, uy) => {
      const rad = new THREE.Vector3(p.x + 0.0035, 0, p.z).normalize();
      return paper.v(p.x + rad.x * out, p.y + dy, p.z + rad.z * out, ux, uy);
    };
    const ta = mk(pa, 0.008, -0.014, (10 / N) * 512 + 4, 70);
    const tb = mk(pb, 0.006, -0.010, (12 / N) * 512 - 4, 62);
    paper.t(a, ta, tb); paper.t(a, tb, b);
  }

  // ---------------------------------------------------------------- texture
  const S = 512;
  const cv_ = document.createElement("canvas");
  cv_.width = cv_.height = S;
  const g = cv_.getContext("2d");
  const region = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
  const dab = (x, y, r, col, a) => {
    const gg = g.createRadialGradient(x, y, 0, x, y, r);
    gg.addColorStop(0, `rgba(${col},${a})`);
    gg.addColorStop(0.6, `rgba(${col},${a * 0.45})`);
    gg.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const speck = (x, y, s, col) => { g.fillStyle = col; g.fillRect(x, y, s, s); };
  const fibre = (x, y, len, ang, col, w) => {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y);
    g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); g.stroke();
  };
  const mouldCols = ["228,228,206", "200,214,170", "136,164,96", "96,144,108", "72,124,112", "22,24,20"];
  const mould = (cx, cy, spread, n, rmin, rmax) => {
    // soft halo, then many small dabs, pale ones rimmed, dark ones at the heart
    dab(cx, cy, spread * 1.3, "130,150,100", 0.10);
    for (let q = 0; q < n; q++) {
      const x = cx + gauss() * spread * 0.55, y = cy + gauss() * spread * 0.55;
      const r = rnd(rmin, rmax);
      const col = R() < 0.14 ? mouldCols[5] : mouldCols[Math.floor(R() * 5)];
      dab(x, y, r * 1.6, "190,192,176", 0.1);
      dab(x, y, r, col, rnd(0.35, 0.8));
    }
  };
  const tide = (x0, x1, y0, amp, ph, col, a, below) => {
    g.beginPath();
    for (let x = x0; x <= x1; x += 6) {
      const y = y0 + Math.sin(x * 0.045 + ph) * amp + Math.sin(x * 0.13 + ph * 2) * amp * 0.4 + gauss() * 1.2;
      x === x0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    const path = new Path2D();
    g.save();
    g.strokeStyle = `rgba(${col},${a * 1.6})`; g.lineWidth = 1.6; g.stroke();
    g.lineTo(x1, below); g.lineTo(x0, below); g.closePath();
    g.fillStyle = `rgba(${col},${a * 0.45})`; g.fill();
    g.restore();
  };

  // A: outside of the paper (atlas top half). x = round the cone, y = rim (top) to tip (bottom)
  region(0, 0, 512, 256, () => {
    const gg = g.createLinearGradient(0, 0, 0, 256);
    gg.addColorStop(0, "#957550"); gg.addColorStop(0.4, "#70502f"); gg.addColorStop(1, "#3a2210");
    g.fillStyle = gg; g.fillRect(0, 0, 512, 256);
    for (let k = 0; k < N; k++) {
      g.fillStyle = k % 2 ? "rgba(18,10,4,0.22)" : "rgba(220,170,100,0.10)";
      g.fillRect(k * 32, 0, 32, 256);
      g.fillStyle = "rgba(20,12,6,0.28)"; g.fillRect(k * 32, 0, 1.5, 256); // pleat creases
      g.fillStyle = "rgba(210,185,140,0.16)"; g.fillRect(k * 32 + 1.5, 0, 1, 256);
    }
    // soaked patches growing up from the bottom
    for (let q = 0; q < 90; q++) dab(R() * 512, 256 * (1 - Math.pow(R(), 1.5)), rnd(14, 50), "78,38,10", rnd(0.25, 0.5));
    for (let q = 0; q < 20; q++) dab(R() * 512, R() * 256, rnd(6, 20), "120,100,70", rnd(0.08, 0.16)); // grey damp bloom
    for (let q = 0; q < 10; q++) dab(R() * 512, R() * 140, rnd(10, 30), "175,135,80", 0.18); // dry pale patches up top
    // tide lines of the wet stain
    tide(0, 512, 150, 7, 0.6, "40,25,12", 0.28, 260);
    tide(0, 512, 95, 9, 2.3, "55,36,18", 0.2, 260);
    // paper fibres
    for (let q = 0; q < 3200; q++) {
      const light = R() < 0.5;
      fibre(R() * 512, R() * 256, rnd(2, 8), R() * TAU,
        light ? `rgba(225,185,120,${rnd(0.08, 0.22)})` : `rgba(35,22,12,${rnd(0.08, 0.22)})`, 1);
    }
    // grounds smeared and stuck on the paper
    for (let q = 0; q < 2600; q++) {
      const y = 256 * (1 - Math.pow(R(), 1.5));
      speck(R() * 512, y, R() < 0.8 ? 1 : 2, R() < 0.7 ? "rgba(25,16,10,0.85)" : "rgba(80,60,42,0.8)");
    }
    // mould, out from the damp creases and the rim
    [[60, 36], [175, 92], [318, 26], [430, 120], [250, 168], [110, 190], [488, 60], [372, 200]].forEach(([x, y], n) =>
      mould(x, y, rnd(20, 34), n < 4 ? 26 : 14, 2, 5));
    // torn rim fringe: pale fibres then a dark stained edge
    for (let x = 0; x < 512; x += 1) {
      const h = 3 + R() * 5;
      g.fillStyle = "rgba(40,26,14,0.8)"; g.fillRect(x, 0, 1, h);
      if (R() < 0.35) { g.fillStyle = "rgba(200,178,140,0.7)"; g.fillRect(x, h, 1, 2 + R() * 2); }
    }
    // dark wet line and grit where it lay
    const wl = g.createLinearGradient(0, 205, 0, 256);
    wl.addColorStop(0, "rgba(20,12,6,0)"); wl.addColorStop(1, "rgba(18,10,5,0.75)");
    g.fillStyle = wl; g.fillRect(0, 205, 512, 51);
    for (let q = 0; q < 1800; q++) {
      const y = 256 - Math.pow(R(), 2) * 70;
      speck(R() * 512, y, R() < 0.7 ? 1 : 2, R() < 0.6 ? "rgba(12,8,5,0.9)" : R() < 0.5 ? "rgba(140,125,100,0.8)" : "rgba(90,74,56,0.9)");
    }
  });

  // C: inside of the paper (bottom right quarter), darker, grimier
  region(256, 256, 256, 256, () => {
    const gg = g.createLinearGradient(0, 256, 0, 512);
    gg.addColorStop(0, "#6a4a2c"); gg.addColorStop(0.5, "#46301c"); gg.addColorStop(1, "#2c1c0e");
    g.fillStyle = gg; g.fillRect(256, 256, 256, 256);
    for (let q = 0; q < 40; q++) dab(256 + R() * 256, 256 + R() * 256, rnd(10, 36), "20,12,6", rnd(0.15, 0.35));
    for (let q = 0; q < 12; q++) dab(256 + R() * 256, 256 + R() * 70, rnd(10, 26), "170,130,80", 0.22);
    for (let q = 0; q < 1800; q++) {
      const light = R() < 0.4;
      fibre(256 + R() * 256, 256 + R() * 256, rnd(3, 11), R() * TAU, light ? `rgba(190,165,125,${rnd(0.1, 0.3)})` : `rgba(15,9,4,${rnd(0.15, 0.4)})`, 1);
    }
    for (let q = 0; q < 2200; q++) speck(256 + R() * 256, 256 + R() * 256, R() < 0.8 ? 1 : 2, R() < 0.75 ? "rgba(18,11,7,0.9)" : "rgba(95,72,52,0.8)");
    tide(256, 512, 300, 5, 1.1, "12,8,4", 0.35, 400);
    mould(300, 275, 22, 16, 2, 4.5); mould(420, 290, 26, 18, 2, 5); mould(360, 270, 16, 10, 1.5, 3.5);
  });

  // B: top of the grounds, seen from above (bottom left quarter)
  region(0, 256, 256, 256, () => {
    g.fillStyle = "#2c180b"; g.fillRect(0, 256, 256, 256);
    const rg = g.createRadialGradient(134, 384, 0, 134, 384, 122);
    rg.addColorStop(0, "#86613a"); rg.addColorStop(0.35, "#573820"); rg.addColorStop(0.75, "#30190b"); rg.addColorStop(1, "#24130a");
    g.fillStyle = rg; g.fillRect(0, 256, 256, 256);
    for (let q = 0; q < 50; q++) dab(10 + R() * 236, 266 + R() * 236, rnd(8, 24), R() < 0.5 ? "130,92,54" : "30,16,8", rnd(0.15, 0.35));
    const cols = ["#170c06", "#4a2e18", "#654022", "#7a5532", "#2a170b", "#946a40", "#0e0804"];
    for (let q = 0; q < 11000; q++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * 124;
      speck(128 + Math.cos(a) * rr, 384 + Math.sin(a) * rr, R() < 0.8 ? 1 : 2, cols[Math.floor(R() * cols.length)]);
    }
    // cracks in the dried crust
    for (let c = 0; c < 9; c++) {
      let x = 128 + gauss() * 22, y = 384 + gauss() * 22, a = R() * TAU;
      const pts = [[x, y]];
      const steps = 6 + Math.floor(R() * 8);
      for (let s = 0; s < steps; s++) {
        a += gauss() * 0.7; x += Math.cos(a) * rnd(5, 10); y += Math.sin(a) * rnd(5, 10);
        pts.push([x, y]);
        if (R() < 0.22) { // branch
          let bx = x, by = y, ba = a + (R() < 0.5 ? 1 : -1) * rnd(0.7, 1.4);
          g.strokeStyle = "rgba(12,7,4,0.85)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(bx, by);
          for (let b = 0; b < 3; b++) { ba += gauss() * 0.5; bx += Math.cos(ba) * rnd(4, 8); by += Math.sin(ba) * rnd(4, 8); g.lineTo(bx, by); }
          g.stroke();
        }
      }
      g.strokeStyle = "rgba(150,125,95,0.35)"; g.lineWidth = 2.6; g.beginPath(); pts.forEach(([px, py], n) => (n ? g.lineTo(px + 1, py + 1) : g.moveTo(px + 1, py + 1))); g.stroke();
      g.strokeStyle = "rgba(10,6,3,0.9)"; g.lineWidth = 1.2; g.beginPath(); pts.forEach(([px, py], n) => (n ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke();
    }
    // scraps of paper pulp
    for (let q = 0; q < 160; q++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * 118;
      fibre(128 + Math.cos(a) * rr, 384 + Math.sin(a) * rr, rnd(3, 8), R() * TAU, `rgba(210,165,105,${rnd(0.3, 0.6)})`, 1);
    }
    // wet shine near the damp edge
    for (let q = 0; q < 20; q++) {
      const a = R() * TAU, rr = 90 + R() * 30;
      dab(128 + Math.cos(a) * rr, 384 + Math.sin(a) * rr, rnd(3, 7), "175,160,140", 0.35);
    }
    // mould clusters, white-green to blue-green, black at the heart, big ones on the bumps
    tufts.forEach((t) => { mould(t.x, t.y, t.r * 2.6, 30, 2, 5); dab(t.x, t.y, t.r * 1.8, "110,140,84", 0.7); mould(t.x, t.y, t.r * 1.3, 20, 1.5, 3.5); dab(t.x, t.y, t.r * 0.7, "20,22,18", 0.5); });
    mould(100, 350, 16, 12, 1.5, 3.5); mould(170, 420, 14, 10, 1.5, 3.5); mould(196, 360, 10, 8, 1.5, 3);
  });

  const tex = new THREE.CanvasTexture(cv_);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const paperMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  const groundMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0, side: THREE.DoubleSide });

  const pg = paper.geometry(true);
  const gg2 = gr.geometry(false);
  // centre on the box, rest on the ground
  const box = new THREE.Box3();
  pg.computeBoundingBox(); gg2.computeBoundingBox();
  box.union(pg.boundingBox).union(gg2.boundingBox);
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  pg.translate(-cx, -box.min.y, -cz); gg2.translate(-cx, -box.min.y, -cz);

  const group = new THREE.Group();
  group.name = "coffee grounds";
  const m1 = new THREE.Mesh(pg, paperMat); m1.name = "filter paper";
  const m2 = new THREE.Mesh(gg2, groundMat); m2.name = "grounds";
  group.add(m1, m2);
  return group;
}
