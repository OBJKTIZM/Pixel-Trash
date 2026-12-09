import * as THREE from "three";

// Hot plate, single burner, found as junk. 280 x 250 x 75 mm, coil 150 mm across.
// Atlas (512 px): side strip, body top, drip pan, coil strip, three flat patches.

const W = 0.28, D = 0.25, H = 0.075;
const HW = W / 2, HD = D / 2, CR = 0.03;
const Y_FOOT = 0.012, Y_TOP = H;
const PAN_R = 0.105, PAN_R2 = 0.098, Y_PAN = 0.054;
const SIDE_H = 48; // px height of the side strip
const KNOB_X = 0.075, KNOB_Y = 0.037;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Mesh3 {
  constructor() { this.p = []; this.u = []; }
  tri(a, b, c, ua, ub, uc, hint) {
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    if (hint && n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) {
      [b, c] = [c, b]; [ub, uc] = [uc, ub];
    }
    this.p.push(...a, ...b, ...c);
    this.u.push(...ua, ...ub, ...uc);
  }
  quad(a, b, c, d, ua, ub, uc, ud, hint) {
    this.tri(a, b, c, ua, ub, uc, hint);
    this.tri(a, c, d, ua, uc, ud, hint);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.computeVertexNormals();
    return g;
  }
}

function outerRing(s, y) {
  const pts = [];
  const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let k = 0; k < 4; k++) {
    const cx = cs[k][0] * (HW - CR), cz = cs[k][1] * (HD - CR);
    for (let m = 0; m < 3; m++) {
      const a = ((k * 90 + m * 45) * Math.PI) / 180;
      pts.push([(cx + CR * Math.cos(a)) * s, y, (cz + CR * Math.sin(a)) * s]);
    }
  }
  return pts;
}

// atlas uv helpers (canvas px -> uv)
const uvPx = (x, y) => [x / 512, 1 - y / 512];
const uvTop = (x, z) => uvPx(((x + HW) * 256) / W, 64 + ((z + HD) * 230) / D);
const uvPan = (x, z) => uvPx(384 + x * 1000, 192 + z * 1000);
const PATCH = { ceramic: [32, 420], black: [96, 420], rubber: [160, 420] };
const uvPatch = (k) => uvPx(...PATCH[k]);

export default function make() {
  const group = new THREE.Group();
  group.name = "hot-plate";

  // ---- perimeter u for the side strip ----
  const ring1 = outerRing(1, 0);
  const cum = [0];
  for (let i = 0; i < 12; i++) {
    const a = ring1[i], b = ring1[(i + 1) % 12];
    cum.push(cum[i] + Math.hypot(b[0] - a[0], b[2] - a[2]));
  }
  const total = cum[12];
  const uf = cum.map((c) => c / total);
  const uFront0 = uf[2]; // x = +0.11 end of the front face
  const uAtX = (x) => 1 - (uFront0 + (ring1[2][0] - x) / total);
  const uvSide = (i, y) => uvPx((1 - uf[i]) * 512, SIDE_H * (1 - y / H));

  // ---- body ----
  const body = new Mesh3();
  const A = outerRing(0.95, 0), C = outerRing(1, Y_FOOT), E = outerRing(0.985, Y_TOP);
  const radial = (a, b) => [(a[0] + b[0]) / 2, 0.15, (a[2] + b[2]) / 2];

  function wall(r0, r1) {
    for (let i = 0; i < 12; i++) {
      const j = (i + 1) % 12;
      body.quad(r0[i], r0[j], r1[j], r1[i],
        uvSide(i, r0[i][1]), uvSide(i + 1, r0[j][1]), uvSide(i + 1, r1[j][1]), uvSide(i, r1[i][1]),
        radial(r0[i], r0[j]));
    }
  }
  wall(A, C);
  wall(C, E);

  // underside, one 12-gon
  for (let i = 1; i < 11; i++) {
    body.tri(A[0], A[i], A[i + 1], uvPatch("rubber"), uvPatch("rubber"), uvPatch("rubber"), [0, -1, 0]);
  }

  // top band: body outline -> pan rim (pan points spaced evenly, paired with the body's corner groups)
  const panPt = (r, y, k) => {
    const a = ((15 + 30 * k) * Math.PI) / 180;
    return [r * Math.cos(a), y, r * Math.sin(a)];
  };
  // body ring index i -> pan angle slot: corner k points 0,1,2 -> slots 3k, 3k+1, 3k+2.
  // slot angle runs counter-clockwise in x,z; slot 0 sits at 15 deg (toward +z once z is the sine axis).
  const rim = [], floor = [], rimPan = [];
  for (let i = 0; i < 12; i++) {
    rim.push(panPt(PAN_R, Y_TOP, i));
    floor.push(panPt(PAN_R2, Y_PAN, i));
  }
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12;
    body.quad(E[i], E[j], rim[j], rim[i],
      uvTop(E[i][0], E[i][2]), uvTop(E[j][0], E[j][2]), uvTop(rim[j][0], rim[j][2]), uvTop(rim[i][0], rim[i][2]),
      [0, 1, 0]);
    // pan wall
    const mx = (rim[i][0] + rim[j][0]) / 2, mz = (rim[i][2] + rim[j][2]) / 2;
    body.quad(rim[i], rim[j], floor[j], floor[i],
      uvPan(rim[i][0], rim[i][2]), uvPan(rim[j][0], rim[j][2]), uvPan(floor[j][0], floor[j][2]), uvPan(floor[i][0], floor[i][2]),
      [-mx, 0.2, -mz]);
  }
  // pan floor, one 12-gon
  for (let i = 1; i < 11; i++) {
    body.tri(floor[0], floor[i], floor[i + 1],
      uvPan(floor[0][0], floor[0][2]), uvPan(floor[i][0], floor[i][2]), uvPan(floor[i + 1][0], floor[i + 1][2]), [0, 1, 0]);
  }

  // ---- control knob stub, on the front edge ----
  const knob = new Mesh3();
  const kz0 = 0.121, kz1 = 0.133, kr = 0.009, ks = 6;
  const kf = [], kb = [];
  for (let i = 0; i < ks; i++) {
    const a = (i / ks) * Math.PI * 2;
    kb.push([KNOB_X + kr * Math.cos(a), KNOB_Y + kr * Math.sin(a), kz0]);
    kf.push([KNOB_X + kr * Math.cos(a), KNOB_Y + kr * Math.sin(a), kz1]);
  }
  const kuv = uvPatch("black");
  for (let i = 0; i < ks; i++) {
    const j = (i + 1) % ks;
    knob.quad(kb[i], kb[j], kf[j], kf[i], kuv, kuv, kuv, kuv,
      [(kb[i][0] + kb[j][0]) / 2 - KNOB_X, (kb[i][1] + kb[j][1]) / 2 - KNOB_Y, 0]);
  }
  for (let i = 1; i < ks - 1; i++) knob.tri(kf[0], kf[i], kf[i + 1], kuv, kuv, kuv, [0, 0, 1]);

  // ---- coil: flat ribbon spiral with an outer wall, sagging between two legs ----
  const coil = new Mesh3();
  const TURNS = 2.25, PER = 11, N = Math.round(TURNS * PER);
  const R0 = 0.012, R1 = 0.0725, YB = 0.060, RH = 0.003, RW = 0.0026;
  const TH0 = 0.5;
  const sag = (th, f) => {
    const s = 0.5 - 0.5 * Math.cos(2 * (th - TH0));
    return 0.0065 * s * (0.4 + 0.6 * f) * (1 + 0.3 * Math.sin(th - TH0)) / 1.3;
  };
  const coilPt = (j) => {
    const f = j / N, th = f * TURNS * Math.PI * 2, r = R0 + (R1 - R0) * f;
    return { f, th, r, y: YB - sag(th, f) };
  };
  const cv = (f, row) => uvPx(8 + f * 496, row);
  for (let j = 0; j < N; j++) {
    const p = coilPt(j), q = coilPt(j + 1);
    const ring = (c, dr, dy) => [(c.r + dr) * Math.cos(c.th), c.y + dy, (c.r + dr) * Math.sin(c.th)];
    const a0 = ring(p, -RW, RH), a1 = ring(p, RW, RH), a2 = ring(p, RW, 0);
    const b0 = ring(q, -RW, RH), b1 = ring(q, RW, RH), b2 = ring(q, RW, 0);
    coil.quad(a0, b0, b1, a1, cv(p.f, 328), cv(q.f, 328), cv(q.f, 336), cv(p.f, 336));
    coil.quad(a1, b1, b2, a2, cv(p.f, 336), cv(q.f, 336), cv(q.f, 346), cv(p.f, 346));
  }

  // ---- two small ceramic legs under the coil ----
  const legs = new Mesh3();
  const legUv = uvPatch("ceramic");
  for (const th of [TH0 + 2 * Math.PI, TH0 + 3 * Math.PI]) {
    const f = th / (TURNS * Math.PI * 2);
    const r = R0 + (R1 - R0) * f;
    const cx = r * Math.cos(th), cz = r * Math.sin(th);
    const yb = Y_PAN - 0.001, yt = YB - sag(th, f) + 0.0005;
    const h = 0.0035;
    const pts = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([dx, dz]) => [cx + dx, cz + dz]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      legs.quad([pts[i][0], yb, pts[i][1]], [pts[j][0], yb, pts[j][1]], [pts[j][0], yt, pts[j][1]], [pts[i][0], yt, pts[i][1]],
        legUv, legUv, legUv, legUv, [(pts[i][0] + pts[j][0]) / 2 - cx, 0, (pts[i][1] + pts[j][1]) / 2 - cz]);
    }
    legs.quad([pts[0][0], yt, pts[0][1]], [pts[1][0], yt, pts[1][1]], [pts[2][0], yt, pts[2][1]], [pts[3][0], yt, pts[3][1]],
      legUv, legUv, legUv, legUv, [0, 1, 0]);
  }

  // ---- texture ----
  const tex = drawAtlas({ uAtX, total });
  const mBody = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.2, flatShading: true });
  const mCoil = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.5, flatShading: true, side: THREE.DoubleSide });
  const mPart = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0.05, flatShading: true });

  const add = (m, mat, name) => {
    const mesh = new THREE.Mesh(m.geometry(), mat);
    mesh.name = name;
    group.add(mesh);
  };
  add(body, mBody, "body");
  add(coil, mCoil, "coil");
  add(legs, mPart, "legs");
  add(knob, mPart, "knob-stub");
  return group;
}

function drawAtlas({ uAtX, total }) {
  const S = 512;
  let cv;
  if (typeof document !== "undefined") { cv = document.createElement("canvas"); cv.width = cv.height = S; }
  else cv = new OffscreenCanvas(S, S);
  const g = cv.getContext("2d");
  const rand = rng(7);
  const R = (a, b) => a + (b - a) * rand();

  g.fillStyle = "#3a342c";
  g.fillRect(0, 0, S, S);

  // ---------- side strip (0,0,512,48) ----------
  {
    const grd = g.createLinearGradient(0, 0, 0, SIDE_H);
    grd.addColorStop(0, "#cabf99");
    grd.addColorStop(0.6, "#b8ac86");
    grd.addColorStop(1, "#8d7f5f");
    g.fillStyle = grd;
    g.fillRect(0, 0, S, SIDE_H);
    // yellow wash blotches
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(150,120,50,${R(0.04, 0.1)})`;
      g.fillRect(R(0, S), R(0, SIDE_H), R(10, 60), R(4, 20));
    }
    // grime streaks running down
    for (let i = 0; i < 70; i++) {
      const x = R(0, S);
      g.fillStyle = `rgba(60,45,25,${R(0.05, 0.18)})`;
      g.fillRect(x, R(0, 20), R(1, 3), R(10, 40));
    }
    // rust along the foot
    for (let i = 0; i < 90; i++) {
      const x = R(0, S), y = SIDE_H - R(0, 12);
      g.fillStyle = `rgba(${R(110, 150) | 0},${R(50, 70) | 0},20,${R(0.3, 0.7)})`;
      g.beginPath(); g.ellipse(x, y, R(2, 9), R(1, 4), 0, 0, 7); g.fill();
    }
    // chips
    for (let i = 0; i < 60; i++) {
      g.fillStyle = rand() < 0.5 ? "#6a3a1e" : "#43362a";
      g.fillRect(R(0, S), R(0, SIDE_H), R(1, 3), R(1, 2));
    }
    // foot band darker
    g.fillStyle = "rgba(30,26,22,0.55)";
    g.fillRect(0, SIDE_H - 8, S, 8);
    // top edge worn bright
    g.fillStyle = "rgba(235,225,190,0.25)";
    g.fillRect(0, 0, S, 2);

    // dial scale around the knob on the front face
    const kx = uAtX(KNOB_X) * S;
    const ky = SIDE_H * (1 - KNOB_Y / H);
    const mmx = (total / S) * 1000, mmy = (H / SIDE_H) * 1000; // mm per px
    g.strokeStyle = "#2a2118";
    g.lineWidth = 1;
    for (let k = 0; k <= 8; k++) {
      const a = ((-225 + k * (270 / 8)) * Math.PI) / 180;
      const c = Math.cos(a), s = Math.sin(a);
      const r0 = k % 2 ? 12.5 : 11.5, r1 = 15;
      g.beginPath();
      g.moveTo(kx + (c * r0) / mmx, ky + (s * r0) / mmy);
      g.lineTo(kx + (c * r1) / mmx, ky + (s * r1) / mmy);
      g.stroke();
    }
    g.fillStyle = "#8a2a18"; // hot end mark
    g.beginPath(); g.ellipse(kx + (Math.cos(0.8) * 17) / mmx, ky + (Math.sin(0.8) * 17) / mmy, 2, 2, 0, 0, 7); g.fill();
    // rust streak under the knob
    g.fillStyle = "rgba(120,60,25,0.45)";
    g.fillRect(kx - 3, ky + 6, 3, 14);
    // nameplate
    const px = uAtX(-0.045) * S;
    g.fillStyle = "#3b352c";
    g.fillRect(px - 28, ky - 7, 56, 14);
    g.fillStyle = "#cfc6a8";
    g.font = "bold 8px sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("WARMO HP-1", px, ky + 0.5);
  }

  // ---------- body top (0,64,256,230) ----------
  {
    const x0 = 0, y0 = 64, w = 256, h = 230;
    g.fillStyle = "#b9ae8a";
    g.fillRect(x0, y0, w, h);
    const cx = x0 + w / 2, cy = y0 + h / 2;
    // scorch around the pan rim
    const rad = g.createRadialGradient(cx, cy, 90, cx, cy, 150);
    rad.addColorStop(0, "rgba(40,28,16,0.75)");
    rad.addColorStop(0.5, "rgba(80,55,25,0.3)");
    rad.addColorStop(1, "rgba(80,55,25,0)");
    g.fillStyle = rad;
    g.fillRect(x0, y0, w, h);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = `rgba(${R(70, 140) | 0},${R(40, 70) | 0},20,${R(0.1, 0.4)})`;
      g.beginPath(); g.ellipse(R(x0, x0 + w), R(y0, y0 + h), R(2, 10), R(2, 8), R(0, 3), 0, 7); g.fill();
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(40,30,20,${R(0.1, 0.35)})`;
      g.fillRect(R(x0, x0 + w), R(y0, y0 + h), R(1, 4), R(1, 3));
    }
    // rusty outer edge
    g.strokeStyle = "rgba(110,55,22,0.55)"; g.lineWidth = 6;
    g.strokeRect(x0 + 3, y0 + 3, w - 6, h - 6);
  }

  // ---------- drip pan (256,64,256,256) ----------
  {
    const cx = 384, cy = 192;
    g.fillStyle = "#1b1713";
    g.fillRect(256, 64, 256, 256);
    // wall, slightly lighter and rusty at the lip
    const grd = g.createRadialGradient(cx, cy, 0, cx, cy, 106);
    grd.addColorStop(0, "#14110e");
    grd.addColorStop(0.5, "#201a14");
    grd.addColorStop(0.8, "#2c2218");
    grd.addColorStop(0.93, "#3b2a1a");
    grd.addColorStop(1, "#51331c");
    g.fillStyle = grd;
    g.beginPath(); g.arc(cx, cy, 106, 0, 7); g.fill();
    // burnt rings
    g.lineWidth = 3;
    for (const [r, a] of [[30, 0.3], [52, 0.25], [74, 0.3]]) {
      g.strokeStyle = `rgba(110,75,40,${a})`;
      g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
    }
    // rust spatter and ash
    for (let i = 0; i < 90; i++) {
      const a = R(0, 6.28), r = R(20, 104);
      g.fillStyle = rand() < 0.7 ? `rgba(${R(120, 170) | 0},${R(60, 80) | 0},25,${R(0.2, 0.55)})` : `rgba(120,115,105,${R(0.1, 0.3)})`;
      g.beginPath(); g.ellipse(cx + r * Math.cos(a), cy + r * Math.sin(a), R(1, 5), R(1, 3.5), a, 0, 7); g.fill();
    }
  }

  // ---------- coil strip (0,320,512,40) ----------
  {
    g.fillStyle = "#7b4a2b";
    g.fillRect(0, 320, S, 40);
    for (let x = 0; x < S; x += 2) {
      const t = rand();
      g.fillStyle = t < 0.3 ? "#8c5430" : t < 0.55 ? "#5a3520" : t < 0.6 ? "#9c8a78" : "#764527";
      g.fillRect(x, 320, R(1, 3), 40);
    }
    // darker burnt stretch
    g.fillStyle = "rgba(25,15,10,0.4)";
    g.fillRect(150, 320, 90, 40);
  }

  // ---------- patches ----------
  g.fillStyle = "#8f8676"; g.fillRect(0, 400, 64, 40);   // ceramic, grubby
  g.fillStyle = "#191714"; g.fillRect(64, 400, 64, 40);  // black stub
  g.fillStyle = "#26231f"; g.fillRect(128, 400, 64, 40); // underside

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
