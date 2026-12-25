import * as THREE from "three";

// Produce crate, baseline: 0.50 long (X), 0.30 wide (Z), 0.25 tall (Y). Front faces +Z.
// Each wall is two cut-out skins with the gaps through them, plus one strip of top edge per slat.
const PX_PER_M = 2048; // density of the source strips
const S = 860; // density of the atlas the model uses

function rngMaker(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The detailed model's wood strips and label art, copied. The panels below are cut from it.
function paintSource() {
  const rnd = rngMaker(7);
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d");
  g.fillStyle = "#777";
  g.fillRect(0, 0, 1024, 1024);

  const bases = [[170, 152, 122], [152, 140, 122], [180, 162, 130], [142, 133, 118], [162, 146, 120], [112, 98, 80]];
  for (let r = 0; r < 6; r++) {
    const y0 = r * 128;
    const b = bases[r];
    g.fillStyle = `rgb(${b[0]},${b[1]},${b[2]})`;
    g.fillRect(0, y0, 1024, 128);
    // bleached and grimy patches
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 1024, y = y0 + rnd() * 128, rx = 40 + rnd() * 140, ry = 8 + rnd() * 28;
      const light = rnd() < 0.5;
      g.fillStyle = light ? `rgba(215,205,185,${0.06 + rnd() * 0.1})` : `rgba(70,58,44,${0.05 + rnd() * 0.1})`;
      g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
    }
    // grain lines
    for (let i = 0; i < 170; i++) {
      const y = y0 + rnd() * 128, amp = 0.5 + rnd() * 2.2, ph = rnd() * 6, fr = 0.004 + rnd() * 0.012;
      g.strokeStyle = rnd() < 0.8 ? `rgba(60,46,30,${0.07 + rnd() * 0.16})` : `rgba(225,215,195,${0.08 + rnd() * 0.12})`;
      g.lineWidth = 0.6 + rnd() * 1.4;
      g.beginPath();
      const x0 = rnd() * 400, x1 = x0 + 250 + rnd() * 700;
      for (let x = x0; x <= Math.min(x1, 1024); x += 12) {
        const yy = y + Math.sin(x * fr + ph) * amp;
        x === x0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
      }
      g.stroke();
    }
    // knots
    const nk = r === 5 ? 1 : 1 + Math.floor(rnd() * 2);
    for (let k = 0; k < nk; k++) {
      const x = 80 + rnd() * 860, y = y0 + 34 + rnd() * 60;
      for (let q = 5; q > 0; q--) {
        g.strokeStyle = `rgba(55,38,24,${0.12 + 0.07 * (6 - q)})`;
        g.lineWidth = 1.5;
        g.beginPath(); g.ellipse(x, y, q * 5, q * 2.6, 0, 0, 7); g.stroke();
      }
      g.fillStyle = "rgba(45,30,18,0.7)";
      g.beginPath(); g.ellipse(x, y, 5, 2.6, 0, 0, 7); g.fill();
    }
    // grime on the long edges
    let gr = g.createLinearGradient(0, y0, 0, y0 + 128);
    gr.addColorStop(0, "rgba(40,32,24,0.28)");
    gr.addColorStop(0.1, "rgba(40,32,24,0)");
    gr.addColorStop(0.9, "rgba(40,32,24,0)");
    gr.addColorStop(1, "rgba(40,32,24,0.28)");
    g.fillStyle = gr; g.fillRect(0, y0, 1024, 128);
    // darker at both ends of the strip (grime near nails)
    for (const sx of [0, 1]) {
      gr = g.createLinearGradient(sx ? 1024 : 0, 0, sx ? 940 : 84, 0);
      gr.addColorStop(0, "rgba(35,28,20,0.3)");
      gr.addColorStop(1, "rgba(35,28,20,0)");
      g.fillStyle = gr; g.fillRect(sx ? 940 : 0, y0, 84, 128);
    }
    // nail heads and stains at the ends
    for (const nx of [20, 1004, 18, 1006]) {
      const ny = y0 + 40 + rnd() * 48;
      g.fillStyle = "rgba(40,30,25,0.8)";
      g.beginPath(); g.arc(nx, ny, 3.2, 0, 7); g.fill();
      g.fillStyle = "rgba(90,60,40,0.3)";
      g.fillRect(nx - 1.5, ny + 3, 3, 14 + rnd() * 18);
    }
    // shine of rust-free weather checks
    for (let i = 0; i < 6; i++) {
      g.strokeStyle = "rgba(40,30,20,0.35)"; g.lineWidth = 0.8;
      const x = rnd() * 900, y = y0 + 10 + rnd() * 108;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + rnd() * 90, y + (rnd() - 0.5) * 3); g.stroke();
    }
  }

  // Label art 512x256 at (0,768): sun-bleached paper
  g.save();
  g.translate(0, 768);
  g.fillStyle = "#e4dcc6"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(150,125,85,${0.03 + rnd() * 0.06})`;
    g.beginPath(); g.ellipse(rnd() * 512, rnd() * 256, 20 + rnd() * 70, 10 + rnd() * 30, 0, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(120,110,120,0.55)"; g.lineWidth = 6; g.strokeRect(14, 14, 484, 228);
  g.lineWidth = 2; g.strokeRect(24, 24, 464, 208);
  g.fillStyle = "rgba(150,90,80,0.45)"; g.fillRect(30, 30, 452, 50);
  g.fillStyle = "rgba(235,225,205,0.8)"; g.font = "bold 40px sans-serif"; g.textAlign = "center";
  g.fillText("VALE ORCHARD", 256, 68);
  g.fillStyle = "rgba(90,95,110,0.55)"; g.font = "bold 66px sans-serif"; g.fillText("PEARS", 256, 148);
  g.font = "bold 26px sans-serif"; g.fillText("GRADE B   NET 18 LB", 256, 190);
  g.font = "20px monospace"; g.fillText("LOT 0412-C", 256, 220);
  // stains and a sun-faded band
  g.fillStyle = "rgba(255,250,235,0.35)"; g.fillRect(300, 0, 212, 256);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = `rgba(110,85,50,${0.05 + rnd() * 0.07})`;
    g.beginPath(); g.ellipse(rnd() * 512, 150 + rnd() * 100, 25 + rnd() * 50, 6 + rnd() * 16, 0, 0, 7); g.fill();
  }
  g.restore();

  return c;
}

const H = 0.246, Y0 = 0.004, TOP = Y0 + H, h = 0.043;
const GAP = (H - 5 * h) / 4;
const slatY = (i) => Y0 + h / 2 + i * (h + GAP);

// The same random draws as the detailed model, so each slat gets the same piece of wood.
function woodCuts() {
  const rnd = rngMaker(99);
  const cut = (w, hh, d, row) => {
    const faces = [];
    for (let f = 0; f < 6; f++) {
      const ext = f < 2 ? [0, hh, d] : f < 4 ? [w, 0, d] : [w, hh, 0];
      const [L, Sh] = [0, 1, 2].filter((a) => ext[a] > 1e-6).sort((a, b) => ext[b] - ext[a]);
      const sx = 12 + Math.max(0, 1000 - ext[L] * PX_PER_M) * rnd();
      const sy = row * 128 + 2 + Math.max(0, 124 - ext[Sh] * PX_PER_M) * rnd();
      faces.push([sx, sy, Math.min(ext[L] * PX_PER_M, 1024 - sx), ext[Sh] * PX_PER_M]);
    }
    return faces; // +x, -x, +y, -y, +z, -z
  };
  const posts = {}, sides = {}, ends = {}, floor = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) posts[sx + "," + sz] = cut(0.03, 0.25, 0.03, 2 + ((sx + sz + 4) % 3));
  for (const sz of [-1, 1]) {
    sides[sz] = [];
    for (let i = 0; i < 5; i++) {
      const tilt = (rnd() - 0.5) * 0.006;
      const len = i === 3 && sz === 1 ? 0.5 : 0.5 - rnd() * 0.004;
      const hh = h - (i === 1 ? 0.004 : 0);
      sides[sz].push({ tilt, len, h: hh, f: cut(len, hh, 0.008, (i + (sz > 0 ? 1 : 3)) % 5) });
    }
  }
  for (const sx of [-1, 1]) {
    ends[sx] = [];
    for (let i = 0; i < 5; i++) {
      if (sx === 1 && i === 2) { ends[sx].push({ stub: true, f: cut(0.008, h, 0.07, 1) }); cut(0.008, h * 0.7, 0.03, 4); continue; }
      ends[sx].push({ f: cut(0.008, h, 0.284, (i + 2 + (sx > 0 ? 1 : 0)) % 5) });
    }
  }
  [-0.18, -0.09, 0, 0.09, 0.18].forEach((x, i) => {
    const turn = i === 3 ? 0.03 : (rnd() - 0.5) * 0.02;
    floor.push({ x, turn, f: cut(0.05, 0.008, 0.284, 5) });
  });
  return { posts, sides, ends, floor };
}

// What is left of the middle slat at +X: [z, height from the slat's middle]
const STUB = [[0.142, 0.0215], [0.084, 0.0215], [0.064, 0.012], [0.078, 0.008], [0.042, 0.003],
  [0.066, -0.004], [0.04, -0.011], [0.062, -0.014], [0.052, -0.021], [0.142, -0.0215]];
const LABEL = [[-0.07, -0.045], [0.07, -0.045], [0.07, -0.004], [0.052, 0.012], [0.058, 0.026],
  [0.036, 0.034], [0.034, 0.045], [-0.07, 0.045]];

function makeAtlas(src, cuts) {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d");
  // a source rectangle into a box, its "up" kept up
  const lay = (r, x, y, w, hh) => {
    g.save(); g.translate(x, y + hh); g.scale(1, -1);
    g.drawImage(src, r[0], r[1], r[2], r[3], 0, 0, w, hh);
    g.restore();
  };
  // the same, with the grain standing upright
  const stand = (r, x, y, w, hh) => {
    g.save(); g.transform(0, -1, 1, 0, x, y + hh);
    g.drawImage(src, r[0], r[1], r[2], r[3], 0, 0, hh, w);
    g.restore();
  };
  // a wall panel: u runs along the wall in metres, y is world height
  const panel = (x, y, u0, u1) => ({
    x, y, u0, u1, w: (u1 - u0) * S, h: H * S,
    px: (u) => x + (u - u0) * S,
    py: (v) => y + (TOP - v) * S,
    uv: (u, v) => [(x + (u - u0) * S) / 1024, 1 - (y + (TOP - v) * S) / 1024],
  });
  const out = { side: {}, sideIn: {}, end: {}, endIn: {}, ledge: {}, post: {} };

  for (const sz of [-1, 1]) {
    for (const inner of [false, true]) {
      const p = panel(sz > 0 ? 2 : 442, inner ? 220 : 2, -0.25, 0.25);
      (inner ? out.sideIn : out.side)[sz] = p;
      const face = (inner ? -sz : sz) > 0 ? 4 : 5;
      cuts.sides[sz].forEach((s, i) => {
        g.save(); g.translate(p.px(0), p.py(slatY(i))); g.rotate(-s.tilt);
        lay(s.f[face], -s.len / 2 * S, -s.h / 2 * S, s.len * S, s.h * S);
        g.restore();
      });
      // the corner block, seen through the gaps
      if (inner) for (const sx of [-1, 1]) {
        stand(cuts.posts[sx + "," + sz][sz > 0 ? 4 : 5], p.px(sx > 0 ? 0.212 : -0.242), p.py(TOP), 0.03 * S, H * S);
      }
    }
  }
  for (const sx of [-1, 1]) {
    for (const inner of [false, true]) {
      const x = inner ? (sx > 0 ? 526 : 775) : (sx > 0 ? 2 : 264);
      const p = inner ? panel(x, 438, -0.142, 0.142) : panel(x, 438, -0.15, 0.15);
      (inner ? out.endIn : out.end)[sx] = p;
      const face = (inner ? -sx : sx) > 0 ? 0 : 1;
      cuts.ends[sx].forEach((s, i) => {
        const top = p.py(slatY(i) + h / 2);
        if (!s.stub) { lay(s.f[face], p.px(-0.142), top, 0.284 * S, h * S); return; }
        g.save(); g.beginPath();
        STUB.forEach(([z, dy], k) => g[k ? "lineTo" : "moveTo"](p.px(z), p.py(slatY(i) + dy)));
        g.closePath(); g.clip();
        lay(s.f[face], p.px(0.04), top, 0.102 * S, h * S);
        g.fillStyle = "rgba(235,215,170,0.35)"; // fresh split wood
        g.fillRect(p.px(0.038), top, 0.03 * S, h * S);
        g.restore();
      });
      // corner blocks behind the gaps, or the side slats' ends on the outside
      for (const sz of [-1, 1]) {
        if (inner) stand(cuts.posts[sx + "," + sz][sx > 0 ? 0 : 1], p.px(sz > 0 ? 0.112 : -0.142), p.py(TOP), 0.03 * S, H * S);
        else cuts.sides[sz].forEach((s, i) => {
          stand(s.f[sx > 0 ? 0 : 1], p.px(sz > 0 ? 0.142 : -0.15), p.py(slatY(i) + s.h / 2 + s.tilt * sx * 0.25), 0.008 * S + 0.5, s.h * S);
        });
      }
      if (!inner && sx < 0) {
        // the torn label, pasted across three slats and the gaps between them
        g.save(); g.beginPath();
        LABEL.forEach(([z, y], k) => g[k ? "lineTo" : "moveTo"](p.px(z), p.py(0.135 + y)));
        g.closePath(); g.clip();
        g.drawImage(src, 0, 768, 512, 256, p.px(-0.07), p.py(0.18), 0.14 * S, 0.09 * S);
        g.restore();
      }
    }
  }

  // slat top edges: a thin strip each, with a little spare above and below
  const strip = (r, x, y, w) => { lay(r, x, y - 2, w, 11); return { u: (t) => (x + t * w) / 1024, v0: 1 - (y + 7) / 1024, v1: 1 - y / 1024 }; };
  let n = 0;
  for (const sz of [-1, 1]) out.ledge["z" + sz] = cuts.sides[sz].map((s) => strip(s.f[2], 364, 658 + 11 * n++, 430));
  n = 0;
  for (const sx of [-1, 1]) out.ledge["x" + sx] = cuts.ends[sx].map((s) => strip(s.f[2], 364, 768 + 11 * n++, 245));
  lay(cuts.ends[1][2].f[5], 616, 768, 12, 28);
  g.fillStyle = "rgba(45,32,20,0.35)"; g.fillRect(616, 768, 12, 28);
  out.stubEnd = [616 / 1024, 1 - 796 / 1024, 628 / 1024, 1 - 768 / 1024];

  // floor: five slats seen from above (canvas right is +X, down is +Z)
  const fl = { x: 2, y: 656 };
  fl.uv = (x, z) => [(fl.x + (x + 0.205) * S) / 1024, 1 - (fl.y + (z + 0.142) * S) / 1024];
  out.floor = fl;
  g.save(); g.beginPath(); g.rect(fl.x, fl.y, 0.41 * S, 0.284 * S); g.clip();
  for (const s of cuts.floor) {
    g.save();
    g.translate(fl.x + (s.x + 0.205) * S, fl.y + 0.142 * S); g.rotate(-s.turn);
    g.transform(0, 1, 1, 0, -0.025 * S, -0.147 * S);
    g.drawImage(src, ...s.f[2], 0, 0, 0.294 * S, 0.05 * S);
    g.restore();
  }
  g.restore();

  // corner blocks: the two faces that look into the crate, grain lying along the atlas
  let k = 0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const f = cuts.posts[sx + "," + sz];
    const at = [sx > 0 ? f[1] : f[0], sz > 0 ? f[5] : f[4]].map((r) => {
      const x = 364 + (k % 3) * 219, y = 882 + Math.floor(k / 3) * 30; k++;
      lay(r, x, y, 215, 26);
      return (y01, t) => [(x + y01 * 215) / 1024, 1 - (y + 26 - t * 26) / 1024];
    });
    const tx = 804 + (k / 2 - 1) * 30, ty = 660;
    lay(f[2], tx, ty, 26, 26);
    out.post[sx + "," + sz] = { x: at[0], z: at[1], top: (a, b) => [(tx + a * 26) / 1024, 1 - (ty + b * 26) / 1024] };
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, out };
}

// Triangle soup. Each triangle is wound to agree with its normal.
function soup() {
  const P = [], N = [], U = [], C = [];
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
  const tri = (v, shade = 1) => { // v: three of [position, normal, uv]
    va.fromArray(v[0][0]); vb.fromArray(v[1][0]).sub(va); vc.fromArray(v[2][0]).sub(va);
    const face = vb.cross(vc);
    const n = [0, 1, 2].map((a) => v[0][1][a] + v[1][1][a] + v[2][1][a]);
    const o = face.x * n[0] + face.y * n[1] + face.z * n[2] < 0 ? [v[0], v[2], v[1]] : v;
    for (const [p, nn, uv] of o) { P.push(...p); N.push(...nn); if (uv) U.push(...uv); C.push(shade, shade, shade); }
  };
  const quad = (p, n, uv, shade) => {
    const v = p.map((q, i) => [q, n, uv && uv[i]]);
    tri([v[0], v[1], v[2]], shade); tri([v[0], v[2], v[3]], shade);
  };
  const geometry = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    if (U.length) g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    if (U.length) g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
    return g;
  };
  return { tri, quad, geometry };
}

function buildWood(cuts, out) {
  const s = soup();
  // wall skin: u along the wall, at a fixed x or z
  const skin = (p, u0, u1, at, normal) => {
    const pts = [[u0, Y0], [u1, Y0], [u1, TOP], [u0, TOP]];
    s.quad(pts.map(([u, y]) => at(u, y)), normal, pts.map(([u, y]) => p.uv(u, y)));
  };
  for (const sz of [-1, 1]) {
    skin(out.side[sz], -0.25, 0.25, (u, y) => [u, y, sz * 0.15], [0, 0, sz]);
    skin(out.sideIn[sz], -0.242, 0.242, (u, y) => [u, y, sz * 0.142], [0, 0, -sz]);
    cuts.sides[sz].forEach((sl, i) => {
      const t = out.ledge["z" + sz][i], y = slatY(i) + sl.h / 2, x = sl.len / 2, d = sl.tilt * x;
      s.quad([[-x, y - d, sz * 0.142], [x, y + d, sz * 0.142], [x, y + d, sz * 0.15], [-x, y - d, sz * 0.15]], [0, 1, 0],
        [[t.u(0), t.v0], [t.u(1), t.v0], [t.u(1), t.v1], [t.u(0), t.v1]]);
    });
  }
  for (const sx of [-1, 1]) {
    skin(out.end[sx], -0.15, 0.15, (u, y) => [sx * 0.25, y, u], [sx, 0, 0]);
    skin(out.endIn[sx], -0.142, 0.142, (u, y) => [sx * 0.242, y, u], [-sx, 0, 0]);
    cuts.ends[sx].forEach((sl, i) => {
      const t = out.ledge["x" + sx][i], y = slatY(i) + h / 2, z0 = sl.stub ? 0.07 : -0.142;
      s.quad([[sx * 0.242, y, z0], [sx * 0.242, y, 0.142], [sx * 0.25, y, 0.142], [sx * 0.25, y, z0]], [0, 1, 0],
        [[t.u(0), t.v0], [t.u(1), t.v0], [t.u(1), t.v1], [t.u(0), t.v1]]);
    });
  }
  { // the broken end of the stub
    const [u0, v0, u1, v1] = out.stubEnd, y0 = slatY(2) - 0.018, y1 = slatY(2) + 0.006, z = 0.064;
    s.quad([[0.242, y0, z], [0.25, y0, z], [0.25, y1, z], [0.242, y1, z]], [0, 0, -1], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  }
  // floor: the slats' tops, and a darker copy below that stands for their sides
  for (const [y, shade] of [[0.012, 1], [0.004, 0.5]]) {
    const pts = [[-0.205, -0.142], [0.205, -0.142], [0.205, 0.142], [-0.205, 0.142]];
    s.quad(pts.map(([x, z]) => [x, y, z]), [0, 1, 0], pts.map(([x, z]) => out.floor.uv(x, z)), shade);
  }
  // corner blocks
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const t = out.post[sx + "," + sz];
    const xa = sx * 0.212, xb = sx * 0.242, za = sz * 0.112, zb = sz * 0.142;
    s.quad([[xa, 0, za], [xa, 0, zb], [xa, TOP, zb], [xa, TOP, za]], [-sx, 0, 0], [t.x(0, 0), t.x(0, 1), t.x(1, 1), t.x(1, 0)]);
    s.quad([[xa, 0, za], [xb, 0, za], [xb, TOP, za], [xa, TOP, za]], [0, 0, -sz], [t.z(0, 0), t.z(0, 1), t.z(1, 1), t.z(1, 0)]);
    s.quad([[xa, TOP, za], [xb, TOP, za], [xb, TOP, zb], [xa, TOP, zb]], [0, 1, 0], [t.top(0, 0), t.top(1, 0), t.top(1, 1), t.top(0, 1)]);
  }
  return s.geometry();
}

// Wire bands, 6 to 7 mm: a V in section, its ridge standing off the wood, lit as a flat strip.
function buildWire() {
  const s = soup();
  const W = 0.0035;
  // a run of stations [left foot, ridge, right foot, normal]
  const run = (st, ownNormals) => {
    for (let i = 0; i < st.length - 1; i++) {
      const a = st[i], b = st[i + 1];
      const na = ownNormals ? ownNormals[i] : a[3], nb = ownNormals ? ownNormals[i] : b[3];
      for (const k of [0, 1]) {
        const p = [a[k], na], q = [a[k + 1], na], r = [b[k + 1], nb], t = [b[k], nb];
        s.tri([p, q, r]); s.tri([p, r, t]);
      }
    }
  };
  const flat = (x, z, y, inset = 0) => [[x - W, y, z - inset], [x, y, z + inset], [x + W, y, z - inset]];
  // up the wall, over the top slat, ending flat on it
  const overTop = (x, sz) => {
    const st = (yf, zf, yr, zr) => [[x - W, yf, sz * zf], [x, yr, sz * zr], [x + W, yf, sz * zf]];
    run([st(0, 0.1505, 0, 0.1565), st(TOP + 0.0003, 0.1503, TOP + 0.0045, 0.1565), st(TOP + 0.0003, 0.143, TOP + 0.0045, 0.143)],
      [[0, 0, sz], [0, 1, 0]]);
  };
  for (const x of [-0.15, 0.15]) {
    overTop(x, -1);
    s.quad([[x - W, 0.005, -0.1505], [x + W, 0.005, -0.1505], [x + W, 0.005, 0.1505], [x - W, 0.005, 0.1505]], [0, 1, 0]);
  }
  overTop(-0.15, 1);
  // the snapped band, sprung out and curled over
  const zo = 0.1535, x = 0.15;
  const pts = [[0, 0, 0], [0, 0.07, 0.002], [0.01, 0.115, 0.014], [0.04, 0.185, 0.044], [0.052, 0.222, 0.04], [0.04, 0.24, 0.026], [0.022, 0.232, 0.02]]
    .map(([a, b, c]) => new THREE.Vector3(x + a, b, zo + c));
  const st = pts.map((p, i) => {
    const t = new THREE.Vector3();
    if (i > 0) t.add(p.clone().sub(pts[i - 1]).normalize());
    if (i < pts.length - 1) t.add(pts[i + 1].clone().sub(p).normalize());
    t.normalize();
    const f = new THREE.Vector3(0, 0, 1).addScaledVector(t, -t.z).normalize();
    const side = t.clone().cross(f).normalize().multiplyScalar(W);
    const foot = p.clone().addScaledVector(f, -W);
    return [foot.clone().sub(side).toArray(), p.clone().addScaledVector(f, W).toArray(), foot.clone().add(side).toArray(), f.toArray()];
  });
  run(st);
  const end = pts[pts.length - 1].clone().sub(pts[pts.length - 2]).normalize().toArray();
  const e = st[st.length - 1];
  s.tri([[e[0], end], [e[1], end], [e[2], end]]);
  return s.geometry();
}

export default function make(step) {
  if (step === "under") return null;
  const cuts = woodCuts();
  const { tex, out } = makeAtlas(paintSource(), cuts);
  const woodMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x848685, roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.name = "produce crate";
  const wood = new THREE.Mesh(buildWood(cuts, out), woodMat);
  wood.name = "crate wood";
  const wire = new THREE.Mesh(buildWire(), wireMat);
  wire.name = "wire bands";
  group.add(wood, wire);
  return group;
}
