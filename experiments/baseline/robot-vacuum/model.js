// Baseline of the scout's robot vacuum.
import * as THREE from "three";

const TW = 1024;
const K = 256 / 0.18; // px per metre on the top and bottom discs
const PI = Math.PI;

function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}
const vOf = (py) => 1 - py / TW;
const topUV = (x, z) => [(256 + x * K) / TW, vOf(256 + z * K)];
const botUV = (x, z) => [(768 + x * K) / TW, vOf(256 + z * K)];
const patchUV = (i) => [(i * 64 + 32) / TW, vOf(792)];

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TW;
  const ctx = cv.getContext("2d");
  const R = rng(77);
  const rr = (a, b) => a + (b - a) * R();
  const clip = (x, y, w, h) => { ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); };
  const blob = (x, y, rad, col, al) => {
    const gr = ctx.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = al * 1.6; ctx.fillStyle = gr;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rr(0, PI)); ctx.scale(1, rr(0.45, 1)); ctx.translate(-x, -y);
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); ctx.restore();
  };
  const line = (x1, y1, x2, y2, col, al, w) => {
    ctx.globalAlpha = al; ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  };
  ctx.fillStyle = "#555"; ctx.fillRect(0, 0, TW, TW);

  // ---------- top lid (0,0,512,512), +Z is up in the picture ----------
  ctx.save(); clip(0, 0, 512, 512);
  ctx.globalAlpha = 1; ctx.fillStyle = "#d3c8aa"; ctx.fillRect(0, 0, 512, 512);
  let g = ctx.createRadialGradient(230, 220, 10, 256, 256, 250);
  g.addColorStop(0, "rgba(255,248,225,0.35)"); g.addColorStop(1, "rgba(120,100,60,0.0)");
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  // seams
  ctx.lineWidth = 2; ctx.strokeStyle = "#8d856d"; ctx.globalAlpha = 0.6;
  ctx.beginPath(); ctx.arc(256, 256, 0.15 * K, 0, 2 * PI); ctx.stroke();
  ctx.beginPath(); ctx.arc(256, 256, 0.092 * K, 0, 2 * PI); ctx.stroke();
  // hatch at the rear with a finger dip
  ctx.beginPath(); ctx.roundRect(256 - 78, 66, 156, 150, 10); ctx.stroke();
  ctx.globalAlpha = 0.5; ctx.fillStyle = "#a79f86";
  ctx.beginPath(); ctx.roundRect(256 - 24, 200, 48, 14, 7); ctx.fill();
  // faded teal ring round the pod
  ctx.globalAlpha = 0.85; ctx.strokeStyle = "#6f8b88"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(256, 256, 0.057 * K, 0, 2 * PI); ctx.stroke();
  // pod rim and top
  ctx.globalAlpha = 1; ctx.fillStyle = "#c9bfa2";
  ctx.beginPath(); ctx.arc(256, 256, 0.046 * K, 0, 2 * PI); ctx.fill();
  ctx.strokeStyle = "#9b927a"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(256, 256, 0.045 * K, 0, 2 * PI); ctx.stroke();
  ctx.fillStyle = "#6c8987"; ctx.beginPath(); ctx.arc(256, 256, 30, 0, 2 * PI); ctx.fill();
  ctx.fillStyle = "#587371"; ctx.beginPath(); ctx.arc(256, 256, 21, 0, 2 * PI); ctx.fill();
  ctx.strokeStyle = "#e6e0cc"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(256, 256, 11, 0.7, 5.6); ctx.stroke();
  line(256, 243, 256, 256, "#e6e0cc", 1, 3);
  ctx.fillStyle = "#5d5b55";
  ctx.beginPath(); ctx.arc(256 - 47, 256, 6, 0, 2 * PI); ctx.fill();
  ctx.beginPath(); ctx.arc(256 + 47, 256, 6, 0, 2 * PI); ctx.fill();
  // invented print near the front
  ctx.fillStyle = "#8f8977"; ctx.font = "bold 24px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("D U S T R A", 256, 410);
  ctx.font = "13px sans-serif"; ctx.fillText("AUTO SWEEP  Q5", 256, 432);
  // grime, heavier toward the rim
  for (let i = 0; i < 420; i++) {
    const th = rr(0, 2 * PI), f = i % 3 ? 0.55 + 0.45 * R() : R();
    const d = 0.17 * K * f;
    blob(256 + Math.cos(th) * d, 256 + Math.sin(th) * d, rr(4, 22), i % 5 ? "#5c4b32" : "#3e3a30", rr(0.03, 0.09));
  }
  for (let i = 0; i < 160; i++) {
    const th = rr(0, 2 * PI), d = 0.17 * K * Math.sqrt(R());
    blob(256 + Math.cos(th) * d, 256 + Math.sin(th) * d, rr(3, 14), "#a8a49a", rr(0.04, 0.1));
  }
  for (let i = 0; i < 6; i++) blob(rr(150, 360), rr(150, 380), rr(30, 55), "#6d5c40", 0.06);
  // scratches
  for (let i = 0; i < 140; i++) {
    const x = rr(70, 440), y = rr(70, 440), a = rr(-0.6, 0.2) + (i % 4 === 0 ? 1.4 : 0), l = rr(18, 110);
    line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, i % 3 ? "#f2ecd8" : "#5f5642", i % 3 ? 0.4 : 0.28, rr(0.7, 1.5));
  }
  for (let i = 0; i < 7; i++) {
    const d = rr(0.07, 0.14) * K, a0 = rr(0, 6), a1 = a0 + rr(0.3, 1.1);
    ctx.globalAlpha = 0.35; ctx.strokeStyle = i % 2 ? "#f4eedb" : "#5b5240"; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(256, 256, d, a0, a1); ctx.stroke();
  }
  // dark rim
  g = ctx.createRadialGradient(256, 256, 0.14 * K, 256, 256, 0.172 * K);
  g.addColorStop(0, "rgba(70,55,35,0)"); g.addColorStop(1, "rgba(70,55,35,0.5)");
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  ctx.restore();

  // ---------- underside (512,0,512,512) ----------
  ctx.save(); clip(512, 0, 512, 512);
  ctx.globalAlpha = 1; ctx.fillStyle = "#4c4b47"; ctx.fillRect(512, 0, 512, 512);
  const bx = (x) => 768 + x * K, bz = (z) => 256 + z * K;
  const rect = (x, z, w, h, col, rad) => {
    ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.beginPath();
    ctx.roundRect(bx(x) - (w * K) / 2, bz(z) - (h * K) / 2, w * K, h * K, rad); ctx.fill();
  };
  rect(0, 0.005, 0.12, 0.03, "#232322", 8);       // main brush slot
  rect(0, 0.005, 0.1, 0.012, "#3a3a38", 4);
  rect(-0.095, -0.01, 0.034, 0.056, "#202020", 6); // wheel wells
  rect(0.095, -0.01, 0.034, 0.056, "#202020", 6);
  rect(0, -0.09, 0.1, 0.075, "#55544f", 6);       // battery door
  ctx.strokeStyle = "#2c2b29"; ctx.lineWidth = 2; ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.roundRect(bx(0) - 0.05 * K, bz(-0.09) - 0.0375 * K, 0.1 * K, 0.075 * K, 6); ctx.stroke();
  ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(bx(0), bz(0.105), 0.016 * K, 0, 2 * PI); ctx.fill();
  rect(-0.04, 0.135, 0.02, 0.006, "#a79f88", 2);   // charge contacts
  rect(0.04, 0.135, 0.02, 0.006, "#a79f88", 2);
  ctx.fillStyle = "#171717";
  [[-0.1, 0.11], [0.1, 0.11], [-0.06, 0.135], [0.06, 0.135]].forEach(([x, z]) => { // cliff sensors
    ctx.beginPath(); ctx.arc(bx(x), bz(z), 6, 0, 2 * PI); ctx.fill();
  });
  ctx.strokeStyle = "#2a2a28"; ctx.lineWidth = 3;
  [[-0.092, 0.077], [0.092, 0.077]].forEach(([x, z]) => {
    ctx.beginPath(); ctx.arc(bx(x), bz(z), 15, 0, 2 * PI); ctx.stroke();
  });
  for (let i = 0; i < 260; i++) {
    const th = rr(0, 2 * PI), d = rr(0, 0.16) * K;
    blob(768 + Math.cos(th) * d, 256 + Math.sin(th) * d, rr(4, 18), i % 4 ? "#2e2a22" : "#8a8678", rr(0.05, 0.12));
  }
  ctx.restore();

  // ---------- bumper strip (0,530,1024,95): x = angle -90..90, y = 0.068 down to 0.022 ----------
  ctx.save(); clip(0, 530, 1024, 95);
  ctx.globalAlpha = 1; ctx.fillStyle = "#5a5853"; ctx.fillRect(0, 530, 1024, 95);
  g = ctx.createLinearGradient(0, 530, 0, 625);
  g.addColorStop(0, "rgba(255,250,235,0.14)"); g.addColorStop(0.5, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.3)");
  ctx.fillStyle = g; ctx.fillRect(0, 530, 1024, 95);
  line(0, 541, 1024, 541, "#2f2e2b", 0.7, 2);
  ctx.fillStyle = "#2b2c2e"; ctx.globalAlpha = 1; // smoked sensor window
  ctx.beginPath(); ctx.roundRect(372, 560, 280, 34, 15); ctx.fill();
  ctx.fillStyle = "#151617";
  [412, 512, 612].forEach((x) => { ctx.beginPath(); ctx.arc(x, 577, 9, 0, 2 * PI); ctx.fill(); });
  ctx.fillStyle = "#74827f"; ctx.globalAlpha = 0.8; ctx.fillRect(250, 598, 524, 5); // faded teal stripe
  for (let i = 0; i < 260; i++) blob(rr(0, 1024), rr(535, 622), rr(3, 14), i % 3 ? "#2e2a22" : "#9d988c", rr(0.05, 0.14));
  for (let i = 0; i < 70; i++) { const x = rr(0, 1024), y = rr(545, 618); line(x, y, x + rr(20, 120), y + rr(-2, 2), "#a8a396", rr(0.12, 0.3), rr(1, 2.5)); }
  // the crack, where the bumper is split at 35 degrees (x about 711)
  let cx = 704, cy = 541;
  ctx.globalAlpha = 1; ctx.strokeStyle = "#171615"; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(cx, cy);
  const pts = [[cx]];
  for (let k = 1; k <= 9; k++) { cx = 711 + rr(-9, 9); cy = 541 + k * 9.5; ctx.lineTo(cx, cy); }
  ctx.stroke();
  ctx.globalAlpha = 0.45; ctx.strokeStyle = "#cfc9b6"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(706, 541);
  for (let k = 1; k <= 9; k++) ctx.lineTo(716 + rr(-8, 8), 541 + k * 9.5);
  ctx.stroke();
  ctx.globalAlpha = 0.9; ctx.strokeStyle = "#1c1b1a"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(709, 575); ctx.lineTo(676, 566); ctx.lineTo(652, 572); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(722, 590); ctx.lineTo(752, 598); ctx.lineTo(775, 594); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(318, 541); ctx.lineTo(322, 556); ctx.lineTo(312, 571); ctx.stroke();
  ctx.restore();

  // ---------- rear skirt strip (0,635,1024,90): x = angle 90..270, y = 0.068 down to 0.022 ----------
  ctx.save(); clip(0, 635, 1024, 90);
  ctx.globalAlpha = 1; ctx.fillStyle = "#d1c6a8"; ctx.fillRect(0, 635, 1024, 90);
  g = ctx.createLinearGradient(0, 635, 0, 725);
  g.addColorStop(0, "rgba(255,250,235,0.18)"); g.addColorStop(0.6, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(60,45,25,0.42)");
  ctx.fillStyle = g; ctx.fillRect(0, 635, 1024, 90);
  line(0, 646, 1024, 646, "#8d856d", 0.6, 2);
  ctx.fillStyle = "#6f8b88"; ctx.globalAlpha = 0.8; ctx.fillRect(0, 700, 1024, 5);
  ctx.fillStyle = "#4a463d"; ctx.globalAlpha = 0.95;
  for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.roundRect(512 + i * 17 - 3, 662, 6, 28, 3); ctx.fill(); }
  line(310, 646, 310, 725, "#8d856d", 0.5, 2); line(714, 646, 714, 725, "#8d856d", 0.5, 2);
  for (let i = 0; i < 280; i++) blob(rr(0, 1024), rr(640, 724), rr(3, 15), i % 3 ? "#5c4b32" : "#3e3a30", rr(0.04, 0.12));
  for (let i = 0; i < 60; i++) { const x = rr(0, 1024), y = rr(650, 720); line(x, y, x + rr(15, 90), y + rr(-2, 2), i % 2 ? "#f0eadb" : "#5f5642", 0.25, rr(0.8, 1.6)); }
  ctx.restore();

  // ---------- flat colour patches (y 760..824) ----------
  const patch = (i, col) => { ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.fillRect(i * 64, 760, 64, 64); };
  patch(0, "#5c5b57"); patch(1, "#566770"); patch(2, "#bbb39a"); patch(3, "#8f918c"); patch(4, "#2f2f2e");
  ctx.save(); clip(0, 760, 320, 64);
  for (let i = 0; i < 150; i++) blob(rr(0, 320), rr(760, 824), rr(2, 8), i % 2 ? "#2e2a22" : "#9a9588", 0.12);
  ctx.restore();
  ctx.globalAlpha = 1;

  // ---------- added for the baseline ----------
  // the dark chassis showing under the two side strips
  ctx.fillStyle = "#4c4b47"; ctx.fillRect(0, 625, 1024, 8); ctx.fillRect(0, 725, 1024, 16);
  // the dropped piece's ledge, seen past the lid's edge, is bumper grey
  ctx.fillStyle = "#5a5853";
  ctx.beginPath(); ctx.arc(256, 256, 0.18 * K, 0, (55 * PI) / 180); ctx.arc(256, 256, 0.17 * K, (55 * PI) / 180, 0, true); ctx.fill();
  // the bare right spindle, painted on the underside
  ctx.fillStyle = "#8f918c"; ctx.beginPath();
  ctx.arc(768 + 0.0996 * K, 256 + 0.0836 * K, 0.004 * K, 0, 2 * PI); ctx.fill();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const rad = (d) => (d * PI) / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const around = (t, r, y) => V(r * Math.sin(t), y, r * Math.cos(t));
const tangent = (t) => V(Math.cos(t), 0, -Math.sin(t)); // toward rising t
const lean = (t, e) => around(t, Math.cos(rad(e)), Math.sin(rad(e))); // a normal, e degrees up

// Loose triangles. Each corner is { p, n, uv }; a face is turned to look toward `out`,
// or keeps the order given when `out` is false.
function soup() {
  const pos = [], nor = [], uv = [];
  const tri = (a, b, c, out) => {
    const f = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    const want = out || a.n.clone().add(b.n).add(c.n);
    for (const v of out !== false && f.dot(want) < 0 ? [a, c, b] : [a, b, c]) {
      pos.push(v.p.x, v.p.y, v.p.z); nor.push(v.n.x, v.n.y, v.n.z); uv.push(...v.uv);
    }
  };
  const quad = (a, b, c, d, out) => { tri(a, b, c, out); tri(a, c, d, out); };
  const mesh = (name, mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  };
  // a face with flat shading
  const flat = (pts, uvs, out) => {
    const n = out.clone().normalize();
    const c = pts.map((p) => ({ p, n, uv: uvs }));
    for (let i = 1; i < c.length - 1; i++) tri(c[0], c[i], c[i + 1], out);
  };
  return { tri, quad, flat, mesh };
}

// Stitch two rings of different counts. Each runs by rising t and ends where it starts, one turn on.
function zip(S, lo, hi) {
  let i = 0, j = 0;
  while (i < lo.length - 1 || j < hi.length - 1) {
    // a step edge waits for the corner under it, so the end of the loose piece stays closed
    const takeHi = i >= lo.length - 1 ||
      (j < hi.length - 1 && hi[j + 1].t <= lo[i + 1].t + (hi[j].step ? -1e-9 : 1e-9));
    if (takeHi) {
      S.tri(lo[i], hi[j + 1], hi[j], false);
      j++;
    } else {
      S.tri(lo[i], lo[i + 1], hi[j], false);
      i++;
    }
  }
}

export default function make(step) {
  if (step === "under") return null;
  const grp = new THREE.Group();
  grp.name = "robot vacuum";
  const tex = paint();
  const main = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.04 });
  const thin = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });

  // ----- the body: one shell, the bumper painted on it, its cracked-off end dropped and pushed out -----
  const bumperUV = (t, y) => [(t + PI / 2) / PI, vOf(620 - ((y - 0.022) / 0.046) * 80)];
  const skirtUV = (t, y) => [(t - PI / 2) / PI, vOf(725 - ((y - 0.022) / 0.046) * 85)];
  const segs = [];
  const run = (a, b, n, kind) => { for (let i = 0; i < n; i++) segs.push([rad(a + ((b - a) * i) / n), rad(a + ((b - a) * (i + 1)) / n), kind]); };
  run(-90, 35, 8, "bumper");
  run(35, 90, 4, "loose");
  run(90, 270, 12, "rear");
  const shape = { bumper: [0.171, 0], loose: [0.1755, -0.003], rear: [0.171, 0] };
  // corners of the wall's foot (y 0.026), its head (0.066) and the lid's edge
  const wall = (t, kind, y, e) => {
    const [r, dy] = shape[kind];
    const uvf = kind === "rear" ? skirtUV : bumperUV;
    return { t, p: around(t, r, y + dy), n: lean(t, e), uv: uvf(t, y) };
  };
  const lid = (t, r, y, e) => {
    const p = around(t, r, y);
    return { t, p, n: lean(t, e), uv: topUV(p.x, p.z) };
  };
  const under = (t, kind) => ({
    t, p: around(t, 0.154, 0.0165), n: lean(t, -68),
    uv: (kind === "rear" ? skirtUV : bumperUV)(t, 0.0165),
  });

  const S = soup();
  for (const [a, b, kind] of segs) {
    S.quad(wall(a, kind, 0.026, -22), wall(b, kind, 0.026, -22), wall(b, kind, 0.066, 18), wall(a, kind, 0.066, 18));
    // the band over the wall is lid: the picture from above
    const head = (t) => { const c = wall(t, kind, 0.066, 24); return { ...c, uv: topUV(c.p.x, c.p.z) }; };
    S.quad(head(a), head(b), lid(b, 0.154, 0.077, 68), lid(a, 0.154, 0.077, 68));
  }
  // the two ends of the loose piece
  for (const [t, from, to, dir] of [[rad(35), "bumper", "loose", -1], [rad(90), "rear", "loose", 1]]) {
    const out = tangent(t).multiplyScalar(dir);
    const dark = patchUV(dir < 0 ? 4 : 0);
    const f = (kind, y) => ({ ...wall(t, kind, y, 0), n: out, uv: dark });
    S.quad(f(from, 0.026), f(to, 0.026), f(to, 0.066), f(from, 0.066), out);
    S.tri(f(from, 0.066), f(to, 0.066), { p: around(t, 0.154, 0.077), n: out, uv: dark }, out);
  }
  // chamfer under the wall: 12 corners below, the wall's own above
  const footA = [], footB = [];
  for (let k = 0; k <= 12; k++) {
    const t = rad(-90 + 30 * k);
    footA.push(under(t, k <= 6 ? "bumper" : "rear"));
  }
  // one strip picture each side of the seam, so the chamfer is stitched in two halves
  const half = (kinds, lo, stepOut) => {
    const list = segs.filter((s) => kinds.includes(s[2]));
    const hi = [];
    list.forEach(([a, b, kind], i) => {
      if (i === 0 || list[i - 1][2] !== kind) {
        const c = wall(a, kind, 0.026, -22);
        hi.push(c);
      }
      hi.push(wall(b, kind, 0.026, -22));
    });
    // mark the jumps between the loose piece and its neighbours
    hi.forEach((c, i) => { if (hi[i + 1] && Math.abs(hi[i + 1].t - c.t) < 1e-9) c.step = true; });
    if (stepOut) {
      const last = hi[hi.length - 1];
      last.step = true;
      hi.push({ ...wall(last.t, "rear", 0.026, -22), uv: bumperUV(last.t, 0.026) });
    }
    zip(S, lo, hi);
  };
  half(["bumper", "loose"], footA.slice(0, 7), true);
  half(["rear"], [under(rad(90), "rear"), ...footA.slice(7)], false);
  // flat underside
  S.flat(footA.slice(0, 12).map((c) => c.p), [0, 0], V(0, -1, 0));
  const body = S.mesh("body", main);
  { // lay the underside picture on the flat face (the last 10 triangles)
    const p = body.geometry.attributes.position, u = body.geometry.attributes.uv;
    for (let i = p.count - 30; i < p.count; i++) u.setXY(i, ...botUV(p.getX(i), p.getZ(i)));
  }
  grp.add(body);

  // ----- lid: one cone from its edge to the foot of the pod, then the pod -----
  const L = soup();
  const edge = segs.map(([a]) => lid(a, 0.154, 0.077, 68));
  edge.push(lid(rad(270), 0.154, 0.077, 68));
  const pod = [];
  for (let k = 0; k <= 12; k++) pod.push(lid(rad(-90 + 30 * k), 0.045, 0.0835, 87));
  zip(L, edge, pod);
  grp.add(L.mesh("lid", main));
  const P = soup();
  // the rim's painted ring, sampled once for the whole wall, so it doesn't stripe
  const side = (t, r, y) => ({ ...lid(t, r, y, 8), uv: topUV(0.046 * Math.sin(t), 0.046 * Math.cos(t)) });
  const topRing = [];
  for (let k = 0; k < 12; k++) {
    const a = rad(-90 + 30 * k), b = rad(-60 + 30 * k);
    P.quad(side(a, 0.045, 0.0835), side(b, 0.045, 0.0835), side(b, 0.044, 0.09), side(a, 0.044, 0.09));
    topRing.push(lid(a, 0.044, 0.09, 90));
  }
  for (let i = 1; i < 11; i++) P.tri(topRing[0], topRing[i], topRing[i + 1], V(0, 1, 0));
  grp.add(P.mesh("button pod", main));

  // ----- wheels and caster: only what shows under the body -----
  const roller = (name, x, z, w, top, sole) => {
    const W = soup();
    const prof = [[-top, 0.0165], [-sole, 0], [sole, 0], [top, 0.0165]];
    const at = (s, [dz, y]) => V(x + (s * w) / 2, y, z + dz);
    const uv = patchUV(4);
    for (let i = 0; i < 3; i++) {
      const out = V(0, -1, i - 1);
      W.flat([at(-1, prof[i]), at(1, prof[i]), at(1, prof[i + 1]), at(-1, prof[i + 1])], uv, out);
    }
    for (const s of [-1, 1]) W.flat(prof.map((q) => at(s, q)), uv, V(s, 0, 0));
    grp.add(W.mesh(name, main));
  };
  roller("left wheel", -0.095, -0.01, 0.026, 0.0205, 0.01);
  roller("right wheel", 0.095, -0.01, 0.026, 0.0205, 0.01);
  roller("caster", 0, 0.105, 0.016, 0.011, 0.006);

  // ----- the one side brush, on a three-sided hub -----
  const bAng = rad(-50), hx = 0.13 * Math.sin(bAng), hz = 0.13 * Math.cos(bAng);
  const H = soup();
  const corner = (k, y) => V(hx + 0.01 * Math.sin((k * 2 * PI) / 3), y, hz + 0.01 * Math.cos((k * 2 * PI) / 3));
  for (let k = 0; k < 3; k++) {
    H.flat([corner(k, 0.008), corner(k + 1, 0.008), corner(k + 1, 0.0165), corner(k, 0.0165)], patchUV(2), around(((k + 0.5) * 2 * PI) / 3, 1, 0));
  }
  H.flat([0, 1, 2].map((k) => corner(k, 0.008)), patchUV(2), V(0, -1, 0));
  grp.add(H.mesh("brush hub", main));
  const B = soup();
  for (let k = 0; k < 3; k++) {
    const a = bAng + (k * 2 * PI) / 3 + 0.45, dx = Math.sin(a), dz = Math.cos(a);
    const len = k === 2 ? 0.044 : 0.058;
    const at = (d, w, y) => V(hx + dx * d + dz * w, y, hz + dz * d - dx * w);
    const root = at(0.008, 0, 0.0135), tip = at(len, 0, 0.0115);
    const l = at(len, -0.007, 0.008), r = at(len, 0.007, 0.008);
    if (k === 0) { // the one that sticks out: a shallow V, so it holds up from the side
      for (const [far, near] of [[l, at(0.008, -0.004, 0.0095)], [r, at(0.008, 0.004, 0.0095)]]) {
        B.flat([root, tip, far, near], patchUV(1), V(0, 1, 0));
      }
    } else { // under the body: one flat strip each
      B.flat([root, l, r], patchUV(1), V(0, 1, 0));
      B.flat([root, at(0.008, -0.004, 0.0095), l], patchUV(1), V(0, 1, 0));
    }
  }
  grp.add(B.mesh("side brush", thin));
  return grp;
}
