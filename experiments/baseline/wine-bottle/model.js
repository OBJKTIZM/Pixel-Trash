import * as THREE from "three";

// Wine bottle, baseline. 75 mm across, 300 mm tall.
// Y up, origin on the ground under the middle, front (+Z) faces the label.

const H = 300; // mm
const WMM = 233; // perimeter of the 12-sided body in mm (texture width)
const BODY = 12; // sides round the body and shoulder
const NECK = 10; // sides round the neck, lip and mouth

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// A ring: radius and height (mm), sides, normal lean above level (degrees), texture height (mm).
const ring = (r, y, n, deg, v = y) => ({ r, y, n, deg, v });

// Each band joins two rings. Where two bands hand over the same ring object they share corners.
function bands() {
  const punt = [ring(0, 9, BODY, -106), ring(32, 0, BODY, -106)];
  const heel = [ring(32, 0, BODY, -52), ring(37.5, 5.5, BODY, 0)];
  const wall = [
    heel[1],
    ring(37.5, 162, BODY, 1.5),
    ring(35.4, 188, BODY, 12), // shoulder
    ring(27.4, 211.5, BODY, 24),
    ring(17.2, 231, BODY, 23),
    ring(12.4, 246, NECK, 6), // start of the neck
    ring(12.1, 266, NECK, 0),
  ];
  const ledge = [ring(12.1, 266, NECK, -85, 266.5), ring(13.35, 266, NECK, -85, 266.5)]; // the foil's step
  const foil = [ring(13.35, 266, NECK, 0), ring(13.35, 287, NECK, 0)];
  const under = [ring(13.35, 287, NECK, -70), ring(15.8, 288, NECK, -70)];
  const out = [ring(15.8, 288, NECK, -4), ring(15.8, 297, NECK, 4, 296.5)];
  const top = [ring(15.8, 297, NECK, 48, 298.5), ring(12, 300, NECK, 60, 298.5)];
  const mouth = [ring(12, 300, NECK, 178, 298.5), ring(0, 284, NECK, 170, 298.5)];
  const chain = (rs) => rs.slice(1).map((b, i) => [rs[i], b]);
  return [punt, heel, ...chain(wall), ledge, foil, under, out, top, mouth];
}

function buildGeometry() {
  const pos = [], nor = [], uv = [], idx = [];
  const made = new Map();
  const corners = (g) => {
    if (made.has(g)) return made.get(g);
    const list = [];
    const point = g.r === 0; // a centre point gets one corner per side, for its texture place
    for (let k = 0; k <= g.n - (point ? 1 : 0); k++) {
      const f = (k + (point ? 0.5 : 0)) / g.n;
      const phi = Math.PI + f * Math.PI * 2; // front (+Z) lands at u = 0.5
      const s = Math.sin(phi), c = Math.cos(phi), a = (g.deg * Math.PI) / 180;
      list.push(pos.length / 3);
      pos.push((g.r * s) / 1000, g.y / 1000, (g.r * c) / 1000);
      nor.push(Math.cos(a) * s, Math.sin(a), Math.cos(a) * c);
      uv.push(f, g.v / H);
    }
    made.set(g, list);
    return list;
  };
  for (const [lo, hi] of bands()) {
    const A = corners(lo), B = corners(hi);
    if (lo.r === 0) {
      for (let k = 0; k < hi.n; k++) idx.push(A[k], B[k + 1], B[k]);
      continue;
    }
    if (hi.r === 0) {
      for (let k = 0; k < lo.n; k++) idx.push(A[k], A[k + 1], B[k]);
      continue;
    }
    // walk both rings by angle, so a 12-sided ring can join a 10-sided one
    let i = 0, j = 0;
    while (i < lo.n || j < hi.n) {
      const lower = j >= hi.n || (i < lo.n && (i + 1) / lo.n <= (j + 1) / hi.n);
      if (lower) { idx.push(A[i], A[i + 1], B[j]); i++; }
      else { idx.push(A[i], B[j + 1], B[j]); j++; }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

function buildTexture() {
  const N = 512;
  const cv = document.createElement("canvas");
  cv.width = N; cv.height = N;
  const ctx = cv.getContext("2d");
  const sx = N / WMM, sy = N / H;
  // work in mm: x across the wrap, y height above the ground
  ctx.setTransform(sx, 0, 0, -sy, 0, N);
  const rand = rng(7);
  const FRONT = WMM / 2;

  // dark green glass
  ctx.fillStyle = "#1f4a2e";
  ctx.fillRect(0, 0, WMM, H);
  for (let i = 0; i < 46; i++) {
    ctx.fillStyle = rand() < 0.5 ? "rgba(120,190,140,0.05)" : "rgba(0,10,5,0.12)";
    ctx.fillRect(rand() * WMM, 0, 1 + rand() * 5, H);
  }
  // baked shine: soft vertical streaks beside the label
  for (const [x, w, a] of [[40, 5, 0.22], [47, 2, 0.14], [194, 4, 0.16], [215, 2, 0.1]]) {
    const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
    g.addColorStop(0, "rgba(170,230,190,0)");
    g.addColorStop(0.5, `rgba(170,230,190,${a})`);
    g.addColorStop(1, "rgba(170,230,190,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - w, 30, 2 * w, 130);
  }
  // shoulder and neck shine
  ctx.fillStyle = "rgba(170,230,190,0.12)";
  ctx.fillRect(100, 200, 4, 64);

  // grime toward the base
  const gg = ctx.createLinearGradient(0, 0, 0, 55);
  gg.addColorStop(0, "rgba(40,28,12,0.65)");
  gg.addColorStop(1, "rgba(40,28,12,0)");
  ctx.fillStyle = gg;
  ctx.fillRect(0, 0, WMM, 55);

  // paper label helper
  const label = (cx, w, y0, y1, seed, front) => {
    const r = rng(seed);
    const x0 = cx - w / 2, x1 = cx + w / 2;
    ctx.save();
    ctx.beginPath();
    // ragged outline
    const pts = [];
    for (let x = x0; x <= x1; x += 6) pts.push([x, y0 + (r() - 0.5) * 2]);
    for (let y = y0; y <= y1; y += 6) pts.push([x1 + (r() - 0.5) * 2, y]);
    for (let x = x1; x >= x0; x -= 6) pts.push([x, y1 + (r() - 0.5) * 2]);
    for (let y = y1; y >= y0; y -= 6) pts.push([x0 + (r() - 0.5) * 2, y]);
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts) ctx.lineTo(p[0], p[1]);
    ctx.closePath();
    ctx.fillStyle = "#cfc3a0";
    ctx.fill();
    ctx.clip();
    // paper tone and water stains
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(${90 + r() * 40},${70 + r() * 30},40,${0.03 + r() * 0.07})`;
      const rr = 3 + r() * 14;
      ctx.beginPath();
      ctx.arc(x0 + r() * w, y0 + r() * (y1 - y0), rr, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  };

  // glue residue where the label is gone is handled by the glass; add a tide line and mould specks later
  // FRONT label
  const lw = 92, ly0 = 42, ly1 = 148;
  label(FRONT, lw, ly0, ly1, 3, true);
  ctx.save();
  ctx.beginPath();
  ctx.rect(FRONT - lw / 2, ly0, lw, ly1 - ly0);
  ctx.clip();
  // print, invented
  ctx.fillStyle = "#5b1d24";
  ctx.fillRect(FRONT - lw / 2 + 4, ly1 - 8, lw - 8, 1.2);
  ctx.fillRect(FRONT - lw / 2 + 4, ly0 + 7, lw - 8, 1.2);
  const txt = (s, y, size, color, weight) => {
    ctx.save();
    ctx.translate(FRONT, y);
    ctx.scale(1, -1);
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.font = `${weight} ${size}px Georgia, serif`;
    ctx.fillText(s, 0, 0);
    ctx.restore();
  };
  txt("VALE DE MARLO", ly1 - 22, 9, "#4a1a20", "bold");
  // crest
  ctx.strokeStyle = "#5b1d24";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(FRONT, ly1 - 46, 12, 0, 7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(FRONT, ly1 - 46, 9, 0, 7);
  ctx.stroke();
  ctx.fillStyle = "#7a5a22";
  ctx.beginPath();
  ctx.moveTo(FRONT, ly1 - 56); ctx.lineTo(FRONT + 6, ly1 - 40); ctx.lineTo(FRONT - 6, ly1 - 40);
  ctx.closePath();
  ctx.fill();
  txt("RESERVA", ly0 + 24, 6.5, "#4a1a20", "bold");
  txt("2009", ly0 + 15, 6, "#5b1d24", "normal");
  txt("750 ml", ly0 + 3.5, 3.4, "#5b1d24", "normal");
  // peeled bottom-left corner: bare glass with glue residue
  ctx.fillStyle = "#44512f";
  ctx.beginPath();
  ctx.moveTo(FRONT - lw / 2 - 2, ly0 - 2);
  ctx.lineTo(FRONT - lw / 2 + 38, ly0 - 2);
  ctx.lineTo(FRONT - lw / 2 + 24, ly0 + 9);
  ctx.lineTo(FRONT - lw / 2 + 14, ly0 + 20);
  ctx.lineTo(FRONT - lw / 2 + 5, ly0 + 31);
  ctx.lineTo(FRONT - lw / 2 - 2, ly0 + 38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(20,60,35,0.7)";
  ctx.beginPath();
  ctx.moveTo(FRONT - lw / 2 - 2, ly0 - 2);
  ctx.lineTo(FRONT - lw / 2 + 30, ly0 - 2);
  ctx.lineTo(FRONT - lw / 2 + 16, ly0 + 7);
  ctx.lineTo(FRONT - lw / 2 + 6, ly0 + 22);
  ctx.lineTo(FRONT - lw / 2 - 2, ly0 + 28);
  ctx.closePath();
  ctx.fill();
  // right edge missing strip
  ctx.fillStyle = "#3b4a2b";
  ctx.beginPath();
  ctx.moveTo(FRONT + lw / 2 + 2, ly0 + 40);
  ctx.lineTo(FRONT + lw / 2 - 7, ly0 + 52);
  ctx.lineTo(FRONT + lw / 2 - 3, ly0 + 66);
  ctx.lineTo(FRONT + lw / 2 + 2, ly0 + 70);
  ctx.closePath();
  ctx.fill();
  // curled flap, top right: paper's back side, lighter
  ctx.fillStyle = "#e6dcc0";
  ctx.beginPath();
  ctx.moveTo(FRONT + lw / 2 + 2, ly1 + 2);
  ctx.lineTo(FRONT + lw / 2 - 26, ly1 + 2);
  ctx.lineTo(FRONT + lw / 2 + 2, ly1 - 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(60,40,20,0.4)";
  ctx.beginPath();
  ctx.moveTo(FRONT + lw / 2 - 26, ly1);
  ctx.lineTo(FRONT + lw / 2, ly1 - 22);
  ctx.stroke();
  // mould and rust specks
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = `rgba(${40 + rand() * 50},${30 + rand() * 30},20,${0.2 + rand() * 0.4})`;
    ctx.fillRect(FRONT - lw / 2 + rand() * lw, ly0 + rand() * (ly1 - ly0), 0.5 + rand() * 1.6, 0.5 + rand() * 1.6);
  }
  ctx.restore();

  // BACK label (wraps the seam), narrow strip
  for (const cx of [0, WMM]) {
    label(cx, 56, 70, 128, 11, false);
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - 28, 70, 56, 58);
    ctx.clip();
    ctx.fillStyle = "#5b1d24";
    for (let i = 0; i < 7; i++) ctx.fillRect(cx - 22, 78 + i * 6, 14 + ((i * 7) % 5) * 6, 1.1);
    ctx.fillStyle = "#222";
    for (let i = 0; i < 20; i++) ctx.fillRect(cx - 22 + i * 1.8, 116 - ((i * 5) % 3), 0.9, 7);
    ctx.fillStyle = "#3b4a2b";
    ctx.beginPath();
    ctx.moveTo(cx + 30, 70); ctx.lineTo(cx + 8, 70); ctx.lineTo(cx + 30, 100);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // foil capsule on the neck, torn open at the top
  const r2 = rng(21);
  ctx.beginPath();
  const top = (x) => 284 + 3 * Math.sin(x / 9) + 2 * Math.sin(x / 3.7 + 1)
    - (x > 130 && x < 185 ? 15 * Math.sin(((x - 130) / 55) * Math.PI) : 0)
    + (x > 20 && x < 60 ? 9 * Math.sin(((x - 20) / 40) * Math.PI) : 0);
  ctx.moveTo(0, 266);
  ctx.lineTo(WMM, 266);
  for (let x = WMM; x >= 0; x -= 3) ctx.lineTo(x, top(x) + (r2() - 0.5) * 2.5);
  ctx.closePath();
  const fg = ctx.createLinearGradient(0, 266, 0, 294);
  fg.addColorStop(0, "#5c1a1c");
  fg.addColorStop(1, "#7a2a28");
  ctx.fillStyle = fg;
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = r2() < 0.5 ? "rgba(210,170,120,0.28)" : "rgba(20,5,5,0.25)";
    ctx.fillRect(r2() * WMM, 266, 0.5 + r2() * 1.5, 30);
  }
  ctx.fillStyle = "rgba(140,110,70,0.35)";
  for (let i = 0; i < 30; i++) ctx.fillRect(r2() * WMM, 266 + r2() * 20, 1 + r2() * 4, 0.8 + r2() * 2);
  ctx.restore();

  // glass lip: lighter wear on the bead and mouth
  ctx.fillStyle = "rgba(150,210,170,0.18)";
  ctx.fillRect(0, 294, WMM, 3);
  // plain dark strip for the bore
  ctx.fillStyle = "#10281a";
  ctx.fillRect(0, 297.5, WMM, 3);

  // fine dust over everything
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = rand() < 0.5 ? "rgba(200,190,160,0.07)" : "rgba(0,0,0,0.1)";
    ctx.fillRect(rand() * WMM, rand() * H, 0.5 + rand() * 1.4, 0.5 + rand() * 1.4);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make(step) {
  if (step === "under") return null;
  const group = new THREE.Group();
  group.name = "wine bottle";
  const mat = new THREE.MeshStandardMaterial({
    map: buildTexture(),
    roughness: 0.3,
    metalness: 0.0,
  });
  const mesh = new THREE.Mesh(buildGeometry(), mat);
  mesh.name = "bottle";
  group.add(mesh);
  return group;
}
