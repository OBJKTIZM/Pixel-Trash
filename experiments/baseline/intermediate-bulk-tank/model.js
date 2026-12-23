import * as THREE from "three";

// Baseline of the intermediate bulk tank: a yellowed plastic tank in a cage of thin tubes on a steel pallet.
// The same painting, dent, bent bar and broken corner, on fewer corners.
// Metres. 1.2 long (X), 1.0 wide (Z), 1.16 tall. The front faces +Z.
// One atlas, 1024 px. Regions [x, y, w, h]:
const TEX = 1024;
const RC = {
  A: [0, 0, 1024, 250],      // tank side band, wrapped round the perimeter
  B: [0, 250, 512, 420],     // tank top, seen from above
  CV: [512, 250, 512, 85],   // cage verticals (u = height)
  CF: [512, 335, 512, 85],   // cage horizontals, front and back (u = x)
  CS: [512, 420, 512, 85],   // cage horizontals, sides (u = z)
  D: [512, 505, 512, 300],   // pallet
  E1: [0, 670, 256, 256],    // lid
  E2: [256, 670, 256, 256],  // tap, vent
};
const uvOf = (r, s, t) => [(r[0] + s * r[2]) / TEX, 1 - (r[1] + t * r[3]) / TEX];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------------------------------------------------------------- small parts */
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Collects triangles for one part.
function builder() {
  const pos = [], nrm = [], uv = [], idx = [];
  const add = (p, n, u, v) => { pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); uv.push(u, v); return pos.length / 3 - 1; };
  const P = (i) => V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const tri = (a, b, c, out) => {
    const A = P(a), f = P(b).sub(A).cross(P(c).sub(A));
    f.dot(out) < 0 ? idx.push(a, c, b) : idx.push(a, b, c);
  };
  const quad = ([a, b, c, d], out) => { tri(a, b, c, out); tri(b, d, c, out); };
  // a flat face over corners in order, n - 2 triangles, painted by where each corner is
  const face = (pts, out, uvFn) => {
    const o = out.clone().normalize(), ids = pts.map((p) => add(p, o, ...uvFn(p, o)));
    let lo = 0, hi = ids.length - 1;
    while (hi - lo > 1) { tri(ids[lo], ids[lo + 1], ids[hi], o); lo++; if (hi - lo > 1) { tri(ids[lo], ids[hi - 1], ids[hi], o); hi--; } }
  };
  const mesh = (name, mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.name = name; return m;
  };
  return { add, tri, quad, face, mesh };
}
const Y = V(0, 1, 0), Z = V(0, 0, 1);

function palletUV(x, y, z, nx, ny, nz) {
  if (Math.abs(ny) > 0.5) return [(x + 0.6) / 1.2, 0.7 * ((z + 0.5) / 1.0)];
  const t = 0.72 + 0.26 * clamp((0.15 - y) / 0.15, 0, 1);
  return Math.abs(nz) > Math.abs(nx) ? [(x + 0.6) / 1.2, t] : [(z + 0.5) / 1.0, t];
}

// ---------- the tank body: a lofted rounded box ----------
const HX = 0.54, HZ = 0.44, RCN = 0.09, NC = 2, FSEG = 4;
function ringPts(inset) {
  const hx = HX - inset, hz = HZ - inset, r = Math.max(0.03, RCN - inset * 0.6);
  const fx = hx - r, fz = hz - r;
  const P = [];
  const add = (x, z, nx, nz) => P.push({ x, z, nx, nz });
  const arc = (cx, cz, a0) => {
    for (let j = 0; j <= NC; j++) {
      const a = a0 + (j * Math.PI) / 2 / NC;
      add(cx + r * Math.cos(a), cz + r * Math.sin(a), Math.cos(a), Math.sin(a));
    }
  };
  arc(fx, fz, 0);
  for (let i = 1; i < FSEG; i++) add(fx - (2 * fx * i) / FSEG, hz, 0, 1);
  arc(-fx, fz, Math.PI / 2);
  add(-hx, 0, -1, 0);
  arc(-fx, -fz, Math.PI);
  add(0, -hz, 0, -1);
  arc(fx, -fz, Math.PI * 1.5);
  add(hx, 0, 1, 0);
  let s = 0;
  P[0].s = 0;
  for (let i = 1; i < P.length; i++) { s += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); P[i].s = s; }
  s += Math.hypot(P[0].x - P[P.length - 1].x, P[0].z - P[P.length - 1].z);
  P.total = s;
  return P;
}
const R0 = ringPts(0);
function sAt(face, v) {
  const P = R0, n = P.length, e = 1e-6;
  for (let i = 0; i < n; i++) {
    const A = P[i], B = P[(i + 1) % n];
    const sa = A.s, sb = i + 1 < n ? B.s : P.total;
    let ok, a, b;
    if (face === "f") { ok = A.z > HZ - e && B.z > HZ - e; a = A.x; b = B.x; }
    else if (face === "b") { ok = A.z < -HZ + e && B.z < -HZ + e; a = A.x; b = B.x; }
    else if (face === "l") { ok = A.x < -HX + e && B.x < -HX + e; a = A.z; b = B.z; }
    else { ok = A.x > HX - e && B.x > HX - e; a = A.z; b = B.z; }
    if (ok && Math.abs(b - a) > 1e-9 && v >= Math.min(a, b) - 1e-9 && v <= Math.max(a, b) + 1e-9)
      return (sa + ((sb - sa) * (v - a)) / (b - a)) / P.total;
  }
  return 0;
}
const Y0 = 0.17, YS = 0.86; // side band covers y 0.17 .. 1.03
const rowT = (y) => 1 - (y - Y0) / YS;

// ---------- texture ----------
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

const LEVELS = [0.17, 0.36, 0.55, 0.74, 0.93, 1.15];
const CX = 0.589, CZ = 0.489;
const XS = [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45];
const ZS = [-0.333, -0.167, 0, 0.167, 0.333];
const BENT_X = 0.15;
const TANK = { lx: 0.15, lz: -0.08 };

const CAGE_DARK = "#dfdfe0", DECK_DARK = "#d5d4d2";

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const R = rng(20261209);
  const rr = (a, b) => a + (b - a) * R();
  const gauss = () => (R() + R() + R() - 1.5) / 0.5;
  const pick = (a) => a[(R() * a.length) | 0];
  const region = (rc, fn) => {
    g.save(); g.beginPath(); g.rect(rc[0], rc[1], rc[2], rc[3]); g.clip();
    g.translate(rc[0], rc[1]); fn(rc[2], rc[3]); g.restore();
  };
  const lin = (w, h, stops, horizontal) => {
    const gr = horizontal ? g.createLinearGradient(0, 0, w, 0) : g.createLinearGradient(0, 0, 0, h);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  };
  const blot = (w, h, n, cols, rmin, rmax, a0, a1, wrap, y0 = 0, y1 = h) => {
    for (let i = 0; i < n; i++) {
      const x = rr(0, w), y = rr(y0, y1), r = rr(rmin, rmax), col = pick(cols), a = rr(a0, a1);
      for (const xx of wrap ? [x - w, x, x + w] : [x]) {
        const gr = g.createRadialGradient(xx, y, 0, xx, y, r);
        gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
        g.fillStyle = gr; g.fillRect(xx - r, y - r, 2 * r, 2 * r);
      }
    }
  };
  const grain = (w, h, n, sz = 3) => {
    for (let i = 0; i < n; i++) {
      const s = 1 + ((R() * sz) | 0);
      g.fillStyle = R() < 0.5 ? `rgba(255,252,235,${rr(0.04, 0.16)})` : `rgba(0,0,0,${rr(0.05, 0.18)})`;
      g.fillRect(rr(0, w), rr(0, h), s, s);
    }
  };
  const streak = (x, y, len, wid, col, a) => {
    for (let i = 0; i < len; i += 2) {
      const f = i / len;
      g.fillStyle = rgba(col, a * (1 - f) * (0.55 + 0.45 * R()));
      g.fillRect(x + Math.sin(i * 0.09 + x) * 0.8, y + i, wid * (1 - f * 0.5), 2);
    }
  };
  const rust = (cx, cy, rx, ry, n, wrapW) => {
    const cols = [[58, 32, 16], [92, 50, 24], [120, 66, 30], [150, 82, 38], [196, 108, 48]];
    for (let i = 0; i < n; i++) {
      const dx = gauss() * rx * 0.5, dy = gauss() * ry * 0.5;
      const col = R() < 0.12 ? cols[4] : R() < 0.35 ? cols[3] : R() < 0.6 ? cols[2] : R() < 0.8 ? cols[1] : cols[0];
      g.fillStyle = rgba(col, rr(0.12, 0.5));
      const s = 1 + R() * 4;
      let x = cx + dx; if (wrapW) x = ((x % wrapW) + wrapW) % wrapW;
      g.fillRect(x, cy + dy, s, s * rr(0.7, 1.6));
    }
  };
  const scratch = (w, h, n, col, lowBias) => {
    g.lineWidth = 0.7;
    for (let i = 0; i < n; i++) {
      const x = rr(0, w), y = lowBias ? h * (1 - Math.pow(R(), 2)) : rr(0, h);
      const a = rr(-0.5, 0.5) + (R() < 0.35 ? Math.PI / 2 : 0), l = rr(5, 30);
      g.strokeStyle = rgba(col, rr(0.1, 0.4));
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  };
  const crack = (x, y, len, col, a) => {
    g.strokeStyle = rgba(col, a); g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y);
    let ang = rr(0, 6.28);
    for (let i = 0; i < len; i += 4) {
      ang += rr(-0.7, 0.7); x += Math.cos(ang) * 4; y += Math.sin(ang) * 4; g.lineTo(x, y);
      if (R() < 0.12) { const bx = x, by = y; g.stroke(); g.beginPath(); g.moveTo(bx, by); ang += rr(-1, 1); }
    }
    g.stroke();
  };

  // ---- A: tank side ----
  region(RC.A, (w, h) => {
    lin(w, h, [[0, "#dcd6b9"], [0.45, "#cdc6a4"], [1, "#a39b76"]]);
    blot(w, h, 110, [[238, 233, 208], [172, 150, 92], [142, 140, 122], [118, 108, 78]], 18, 70, 0.1, 0.3, true);
    // moulded rib lines
    for (const y of [0.4, 0.78]) {
      const py = rowT(y) * h;
      g.fillStyle = "rgba(60,55,35,0.28)"; g.fillRect(0, py, w, 3);
      g.fillStyle = "rgba(255,250,225,0.3)"; g.fillRect(0, py + 3, w, 2);
    }
    // algae and grime, low
    lin(w, h, [[0, "rgba(60,90,35,0)"], [0.45, "rgba(60,90,35,0)"], [0.8, "rgba(58,88,34,0.45)"], [1, "rgba(40,62,28,0.7)"]]);
    g.save(); g.beginPath(); g.rect(0, h * 0.4, w, h * 0.6); g.clip();
    blot(w, h, 90, [[62, 98, 40], [88, 112, 52], [40, 60, 30], [100, 120, 60]], 8, 36, 0.15, 0.45, true, h * 0.4, h);
    g.restore();
    lin(w, h, [[0, "rgba(70,55,35,0)"], [0.6, "rgba(70,55,35,0.12)"], [1, "rgba(50,38,25,0.5)"]]);
    for (let i = 0; i < 70; i++) streak(rr(0, w), rr(h * 0.3, h * 0.75), rr(25, 90), rr(1, 4), pick([[60, 92, 36], [90, 80, 50], [45, 60, 30]]), rr(0.2, 0.5));
    // cage shadow and grime lines
    const bar = (u) => {
      const x = u * w;
      for (const xx of [x - w, x, x + w]) lin2(xx - 9, 18);
    };
    const lin2 = (x0, ww) => {
      const gr = g.createLinearGradient(x0, 0, x0 + ww, 0);
      gr.addColorStop(0, "rgba(40,35,20,0)"); gr.addColorStop(0.5, "rgba(40,35,20,0.28)"); gr.addColorStop(1, "rgba(40,35,20,0)");
      g.fillStyle = gr; g.fillRect(x0, 0, ww, h);
    };
    XS.concat([-CX, CX]).forEach((x) => { bar(sAt("f", clamp(x, -0.45, 0.45))); bar(sAt("b", clamp(x, -0.45, 0.45))); });
    ZS.forEach((z) => { bar(sAt("l", z)); bar(sAt("r", z)); });
    for (const y of LEVELS) {
      if (y < Y0 || y > 1.03) continue;
      const py = rowT(y) * h;
      const gr = g.createLinearGradient(0, py - 8, 0, py + 8);
      gr.addColorStop(0, "rgba(40,35,20,0)"); gr.addColorStop(0.5, "rgba(40,35,20,0.3)"); gr.addColorStop(1, "rgba(40,35,20,0)");
      g.fillStyle = gr; g.fillRect(0, py - 8, w, 16);
    }
    // bottom edge gunk and mud
    lin(w, h, [[0.9, "rgba(40,32,20,0)"], [1, "rgba(40,32,20,0.55)"]]);
    for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(70,55,35,${rr(0.15, 0.4)})`; g.fillRect(rr(0, w), h - rr(0, 24), rr(2, 9), rr(2, 8)); }
    // corner scuffs: pale chalky worn bands
    [1, 7, 11, 15].forEach((i) => {
      const u = (R0[i].s / R0.total) * w;
      for (let j = 0; j < 120; j++) {
        const x = u + gauss() * 7, y = rr(0, h);
        g.fillStyle = `rgba(240,236,214,${rr(0.1, 0.45)})`; g.fillRect(x, y, rr(1, 3), rr(3, 14));
      }
      g.fillStyle = "rgba(60,50,30,0.14)"; g.fillRect(u - 14, 0, 8, h);
    });
    // front label, torn and bleached
    const lu = sAt("f", -0.075) * w, lv = rowT(0.78) * h;
    g.save(); g.translate(lu, lv); g.scale(-1, 1); // the painting runs right to left on the front, so the print is turned to read
    g.fillStyle = "#e8e4d2"; g.beginPath(); g.moveTo(-20, -30); g.lineTo(18, -30); g.lineTo(21, -12); g.lineTo(17, 8); g.lineTo(20, 30); g.lineTo(-19, 30); g.lineTo(-22, 14); g.lineTo(-18, -4); g.closePath(); g.fill();
    g.fillStyle = "rgba(150,40,30,0.8)"; g.fillRect(-18, -27, 34, 9);
    g.fillStyle = "rgba(40,40,40,0.75)"; g.font = "bold 7px sans-serif"; g.fillText("KARLOW", -15, -20);
    g.font = "6px sans-serif"; g.fillText("BULK 1000 L", -16, -8); g.fillText("NOT FOR FOOD", -16, 2);
    g.fillRect(-16, 8, 30, 1); g.fillRect(-16, 12, 24, 1); g.fillRect(-16, 16, 28, 1);
    g.fillStyle = "rgba(190,175,120,0.4)"; g.fillRect(-22, -30, 44, 60);
    g.restore();
    // graduation strip
    const su = sAt("f", -0.375) * w;
    g.fillStyle = "rgba(25,25,25,0.7)"; g.fillRect(su - 6, rowT(0.95) * h, 12, (rowT(0.4) - rowT(0.95)) * h);
    g.fillStyle = "rgba(230,225,205,0.7)";
    for (let i = 0; i < 12; i++) g.fillRect(su - 6, rowT(0.4 + i * 0.05) * h, i % 2 ? 6 : 12, 1);
    // cracks, sun chalk at top
    lin(w, h, [[0, "rgba(245,242,225,0.35)"], [0.25, "rgba(245,242,225,0)"]]);
    for (let i = 0; i < 14; i++) crack(rr(0, w), rr(0, h * 0.3), rr(30, 80), [70, 60, 40], 0.4);
    scratch(w, h, 160, [60, 52, 36], true);
    scratch(w, h, 60, [245, 242, 225], false);
    grain(w, h, 26000);
  });

  // ---- B: tank top ----
  region(RC.B, (w, h) => {
    lin(w, h, [[0, "#e0dbc0"], [1, "#cfc8a6"]]);
    blot(w, h, 110, [[242, 238, 215], [170, 150, 95], [140, 138, 118], [100, 92, 60]], 15, 60, 0.1, 0.32);
    // moss and green stains in corners and round the neck
    blot(w, h, 50, [[60, 96, 40], [88, 112, 52]], 10, 40, 0.15, 0.4);
    const lx = ((TANK.lx + HX) / (2 * HX)) * w, lz = ((TANK.lz + HZ) / (2 * HZ)) * h;
    blot(w, h, 30, [[50, 80, 32], [40, 60, 28], [70, 55, 35]], 8, 30, 0.2, 0.45);
    for (let i = 0; i < 20; i++) { g.fillStyle = `rgba(55,75,35,${rr(0.2, 0.5)})`; const a = rr(0, 6.28), d = rr(55, 80); g.beginPath(); g.arc(lx + Math.cos(a) * d, lz + Math.sin(a) * d, rr(3, 12), 0, 6.28); g.fill(); }
    // water tide rings
    for (let i = 0; i < 6; i++) { g.strokeStyle = `rgba(110,90,50,${rr(0.1, 0.25)})`; g.lineWidth = rr(1, 3); g.beginPath(); g.ellipse(rr(0.2, 0.8) * w, rr(0.2, 0.8) * h, rr(30, 90), rr(20, 60), rr(0, 3), 0, 6.28); g.stroke(); }
    // dark edge grime where the top meets the sides
    for (const [x0, y0, x1, y1] of [[0, 0, 1, 0], [0, h, 1, h]]) { void x0; void x1; void y0; void y1; }
    lin(w, 40, [[0, "rgba(60,50,30,0.5)"], [1, "rgba(60,50,30,0)"]]);
    g.save(); g.translate(0, h); g.scale(1, -1); lin(w, 40, [[0, "rgba(60,50,30,0.5)"], [1, "rgba(60,50,30,0)"]]); g.restore();
    lin(40, h, [[0, "rgba(60,50,30,0.5)"], [1, "rgba(60,50,30,0)"]], true);
    g.save(); g.translate(w, 0); g.scale(-1, 1); lin(40, h, [[0, "rgba(60,50,30,0.5)"], [1, "rgba(60,50,30,0)"]], true); g.restore();
    // cage bar shadows across the top
    for (const z of [-CZ, CZ]) { /* bars are above, shown by shadow strips */ void z; }
    for (let i = 0; i < 40; i++) crack(rr(0, w), rr(0, h), rr(40, 120), [60, 52, 36], 0.35);
    for (let i = 0; i < 18; i++) crack(rr(0, w), rr(0, h), rr(20, 60), [245, 242, 225], 0.3);
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(90,60,30,${rr(0.2, 0.5)})`; g.fillRect(rr(0, w), rr(0, h), rr(3, 10), rr(2, 5)); } // dead leaf bits
    scratch(w, h, 120, [60, 52, 36], false);
    grain(w, h, 30000);
  });

  // ---- cage strips ----
  const weldXs = {
    CV: LEVELS.map((y) => (y / 1.2) * 512),
    CF: XS.concat([-CX, CX]).map((x) => ((x + 0.6) / 1.2) * 512),
    CS: ZS.concat([-CZ, CZ]).map((z) => ((z + 0.5) / 1.0) * 512),
  };
  for (const key of ["CV", "CF", "CS"]) {
    region(RC[key], (w, h) => {
      lin(w, h, [[0, "#9a9e9b"], [0.5, "#868a88"], [1, "#767a78"]]);
      blot(w, h, 90, [[176, 180, 177], [110, 114, 112], [136, 140, 136]], 3, 14, 0.15, 0.4);
      blot(w, h, 40, [[216, 214, 200], [200, 198, 184]], 8, 26, 0.12, 0.32); // white rust
      blot(w, h, 26, [[100, 76, 52], [80, 60, 40]], 6, 22, 0.12, 0.3);
      for (const x of weldXs[key]) {
        rust(x, h / 2, 20, 70, 160);
        blot(w, h, 1, [[225, 222, 208]], 12, 20, 0.35, 0.5);
        g.fillStyle = "rgba(210,208,195,0.35)"; g.fillRect(x - 6, 0, 12, h);
        rust(x, h / 2, 8, 50, 60);
      }
      // ends are corners: heavy rust
      rust(6, h / 2, 14, 70, 140); rust(w - 6, h / 2, 14, 70, 140);
      // long run rust where the zinc is gone
      for (let i = 0; i < 3; i++) rust(rr(30, w - 30), h / 2, rr(20, 60), 60, 140);
      lin(w, h, [[0, "rgba(30,28,20,0.18)"], [0.5, "rgba(30,28,20,0)"], [1, "rgba(30,28,20,0.25)"]]);
      scratch(w, h, 50, [50, 50, 46], false);
      grain(w, h, 6000, 2);
    });
  }

  // ---- D: pallet ----
  region(RC.D, (w, h) => {
    lin(w, h, [[0, "#7c7d77"], [0.7, "#6d6e68"], [1, "#4f4a40"]]);
    blot(w, h, 90, [[150, 152, 146], [90, 90, 84], [110, 80, 52], [60, 50, 40]], 10, 50, 0.12, 0.35);
    blot(w, h, 40, [[216, 214, 200]], 8, 30, 0.1, 0.25);
    // edges and lower rows rusted
    for (let i = 0; i < 50; i++) rust(rr(0, w), rr(0, h * 0.7), 40, 20, 120);
    for (let i = 0; i < 70; i++) rust(rr(0, w), rr(h * 0.72, h), 50, 14, 160);
    lin(w, h, [[0.7, "rgba(40,30,20,0)"], [1, "rgba(30,22,14,0.55)"]]);
    for (let i = 0; i < 70; i++) streak(rr(0, w), rr(h * 0.1, h * 0.75), rr(20, 70), rr(1, 4), [100, 56, 26], rr(0.25, 0.6));
    // oil and mud stains on the deck
    blot(w, h * 0.7, 12, [[25, 22, 18]], 20, 50, 0.3, 0.55);
    scratch(w, h, 160, [30, 28, 24], true);
    scratch(w, h, 40, [190, 190, 180], false);
    grain(w, h, 22000);
  });

  // ---- E1: lid ----
  region(RC.E1, (w, h) => {
    g.fillStyle = "#3d4955"; g.fillRect(0, 0, w, h);
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 100);
    gr.addColorStop(0, "#74828e"); gr.addColorStop(1, "#4a5662");
    g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, 100, 0, 6.28); g.fill();
    blot(w, h, 60, [[150, 160, 168], [80, 90, 100], [110, 105, 80], [60, 80, 50]], 8, 36, 0.12, 0.35);
    g.strokeStyle = "rgba(20,25,30,0.5)"; g.lineWidth = 2;
    for (const r of [99, 60]) { g.beginPath(); g.arc(w / 2, h / 2, r, 0, 6.28); g.stroke(); }
    // grip ridges
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.28; g.strokeStyle = "rgba(20,25,30,0.35)"; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 100, h / 2 + Math.sin(a) * 100); g.lineTo(w / 2 + Math.cos(a) * 112, h / 2 + Math.sin(a) * 112); g.stroke(); }
    // collar: grime and algae
    for (let i = 0; i < 200; i++) { const a = rr(0, 6.28), d = rr(100, 118); g.fillStyle = `rgba(${pick(["60,90,38", "70,55,35", "30,28,24"])},${rr(0.2, 0.55)})`; g.fillRect(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, rr(2, 6), rr(2, 6)); }
    // chewed edge: pale jagged bites
    for (let i = 0; i < 40; i++) { const a = rr(0.3, 2.6), d = rr(94, 100); g.fillStyle = `rgba(200,200,190,${rr(0.3, 0.7)})`; g.fillRect(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, rr(2, 7), rr(2, 7)); }
    for (let i = 0; i < 12; i++) crack(w / 2 + rr(-60, 60), h / 2 + rr(-60, 60), rr(20, 50), [20, 22, 26], 0.4);
    scratch(w, h, 80, [210, 214, 216], false);
    grain(w, h, 9000);
  });

  // ---- E2: tap, vent ----
  region(RC.E2, (w, h) => {
    lin(w, h, [[0, "#7f857c"], [1, "#5e645c"]]);
    blot(w, h, 50, [[170, 176, 168], [100, 80, 55], [60, 82, 52], [216, 214, 200]], 6, 30, 0.15, 0.4);
    for (let i = 0; i < 10; i++) rust(rr(0, w), rr(0, h), 40, 40, 400);
    for (let i = 0; i < 20; i++) streak(rr(0, w), rr(0, h * 0.6), rr(20, 70), rr(1, 3), [90, 50, 24], 0.5);
    scratch(w, h, 60, [40, 40, 36], false);
    grain(w, h, 8000);
  });

  // the detailed cage and deck were built inside out, so the sun darkened them; here they are lit rightly and painted darker
  g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = CAGE_DARK; g.fillRect(512, 250, 512, 255);
  g.fillStyle = DECK_DARK; g.fillRect(RC.D[0], RC.D[1], RC.D[2], RC.D[3] * 0.71); g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ---------------------------------------------------------------- the tank */
const DENT = { x: 0.15, y: 0.645, depth: 0.03 };
function buildTank(B, under) {
  // the ring's corner points, two pieces to a corner; its middles lie on straight lines
  const COL = under ? [0, 2, 6, 8, 10, 12, 14, 16] : [0, 1, 2, 6, 7, 8, 10, 11, 12, 14, 15, 16], N = COL.length, G = N / 4;
  const dentAt = (x, y) => DENT.depth * Math.exp(-((x - DENT.x) ** 2 / (2 * 0.1 ** 2) + (y - DENT.y) ** 2 / (2 * 0.12 ** 2)));
  const nrm = (p, slope) => V(p.nx, slope, p.nz).normalize();
  // rings of the side: height, how far in, the slope its shading takes from the detailed shape
  const side = [[0.152, 0.035, -1.3], [0.195, 0.002, -0.1], [0.62, -0.012, 0], [0.98, 0, 0.11], [1.03, 0.02, 0.4]];
  const grid = side.map(([y, ins, slope]) => {
    const P = ringPts(ins);
    return [...COL, 0].map((i, k) => B.add(V(P[i].x, y, P[i].z), nrm(P[i], slope), ...uvOf(RC.A, k === N ? 1 : P[i].s / P.total, clamp(rowT(y), 0.004, 0.996))));
  });
  // five corners for the dent: three on the ring across it, one over and one under
  const spot = (x, y, ins) => {
    const e = 0.02, dx = (dentAt(x + e, y) - dentAt(x - e, y)) / (2 * e), dy = (dentAt(x, y + e) - dentAt(x, y - e)) / (2 * e);
    return B.add(V(x, y, HZ - ins - dentAt(x, y)), V(dx, dy, 1).normalize(), ...uvOf(RC.A, sAt("f", x), rowT(y)));
  };
  const E = [spot(0.33, 0.62, -0.012), spot(DENT.x, 0.62, -0.012), spot(-0.03, 0.62, -0.012)], U = spot(DENT.x, 0.84, -0.0047), D = spot(DENT.x, 0.42, -0.0054);
  for (let r = 0; r < side.length - 1; r++) for (let k = 0; k < N; k++) {
    const [a, b, c, d] = [grid[r][k], grid[r][k + 1], grid[r + 1][k], grid[r + 1][k + 1]];
    if (k === G - 1 && (r === 1 || r === 2)) { // the front, a and c at its right, b and d at its left
      const [M, lo, hi] = r === 1 ? [D, [a, b], [c, ...E, d]] : [U, [c, d], [a, ...E, b]];
      B.tri(lo[0], lo[1], M, Z); B.tri(lo[0], hi[0], M, Z); B.tri(lo[1], hi[4], M, Z);
      for (let i = 0; i < 4; i++) B.tri(hi[i], hi[i + 1], M, Z);
    } else { const p = ringPts(0), m = V(p[COL[k]].nx + p[COL[(k + 1) % N]].nx, 0, p[COL[k]].nz + p[COL[(k + 1) % N]].nz); B.quad([a, b, c, d], m); }
  }
  // the tank is open underneath, on the deck; this piece closes it over the deck's broken corner
  B.face([[0.36, 0.05], [0.505, 0.05], [0.505, 0.336], [0.485, 0.385], [0.36, 0.385]].map(([x, z]) => V(x, 0.152, z)), Y.clone().negate(), (p) => uvOf(RC.A, 0.3 + p.x * 0.3, 0.97 - p.z * 0.1));
  // the top: over the edge to four corners, then to the middle
  const uvT = (p) => uvOf(RC.B, clamp((p.x + HX) / (2 * HX), 0.01, 0.99), clamp((p.z + HZ) / (2 * HZ), 0.01, 0.99));
  const top = (y, ins, slope, cols) => { const P = ringPts(ins); return cols.map((i) => { const p = V(P[i].x, y, P[i].z); return B.add(p, nrm(P[i], slope), ...uvT(p)); }); };
  const t0 = top(1.03, 0.02, 1.33, COL), t1 = top(1.06, 0.06, 2.6, COL), t2 = top(1.0835, 0.19, 9, [1, 7, 11, 15]);
  for (let k = 0; k < N; k++) { const n = (k + 1) % N; B.quad([t0[k], t0[n], t1[k], t1[n]], Y); }
  for (let q = 0; q < 4; q++) { const n = (q + 1) % 4; for (let i = 1; i < G; i++) B.tri(t1[q * G + i - 1], t1[q * G + i], t2[q], Y); B.quad([t1[q * G + G - 1], t1[n * G], t2[q], t2[n]], Y); }
  const mid = V(0, 1.09, 0), m = B.add(mid, Y, ...uvT(mid));
  for (let q = 0; q < 4; q++) B.tri(t2[q], t2[(q + 1) % 4], m, Y);
}

export default function make(step) {
  const under = step === "under";
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.85, metalness: 0.05, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.name = "intermediate bulk tank baseline";
  const part = (name, fn) => { const b = builder(); fn(b); group.add(b.mesh(name, mat)); };
  const down = Y.clone().negate();

  part("tank", (b) => buildTank(b, under));

  // a round piece in its own space (axis up from y0 to y1), placed by m. at(x, y, z) says where it is painted from
  const drum = (b, m, r, y0, y1, n, rect, at, { top = true, foot = false, turn = 0.5, lean = 0.15 } = {}) => {
    const uv = (p) => { const s = at(p.x, p.y, p.z); return uvOf(rect, clamp(s[0], 0.03, 0.97), clamp(s[1], 0.03, 0.97)); };
    const pt = (i, y) => { const t = ((i + turn) / n) * Math.PI * 2; return V(r * Math.cos(t), y, r * Math.sin(t)); }, go = (p) => p.clone().applyMatrix4(m), dir = (v) => v.clone().transformDirection(m);
    for (let i = 0; i < n; i++) {
      const f = pt(i + 0.5, 0).normalize();
      b.quad([[i, y0], [i + 1, y0], [i, y1], [i + 1, y1]].map(([k, y]) => { const p = pt(k, y); return b.add(go(p), dir(V(p.x, 0, p.z).normalize().lerp(f, lean).normalize()), ...uv(p)); }), dir(f));
    }
    const inv = m.clone().invert(), lid = (y, o) => b.face(Array.from({ length: n }, (_, i) => go(pt(i, y))), dir(o), (p) => uv(p.clone().applyMatrix4(inv)));
    if (top) lid(y1, Y);
    if (foot) lid(y0, down);
  };
  const move = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

  /* lid and vent */
  const lidUV = (x, y, z) => [0.5 + x / 0.28, 0.5 + z / 0.28], onLid = move(TANK.lx, 0, TANK.lz);
  part("lid", (b) => {
    drum(b, onLid, 0.1255, 1.08, 1.098, 12, RC.E1, lidUV, { turn: 0 });
    drum(b, onLid, 0.1085, 1.0975, 1.122, 12, RC.E1, lidUV, { turn: 0 });
  });
  part("vent", (b) => drum(b, move(TANK.lx + 0.2, 0, TANK.lz + 0.16), 0.0305, 1.08, 1.1, 6, RC.E2, (x, y, z) => [0.5 + x * 6, 0.5 + z * 6], { turn: 0 }));

  /* the tap on the front, low left */
  const tx = -0.375, ty = 0.27, tapUV = (x, y, z) => [0.5 + x * 5, 0.5 + z * 5 + y * 0.3];
  part("tap", (b) => {
    const out = move(tx, ty, 0.44).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    drum(b, out, 0.047, -0.004, 0.016, 8, RC.E2, tapUV);
    drum(b, out, 0.031, 0.0155, 0.062, 7, RC.E2, tapUV);
    drum(b, move(tx, ty - 0.07, 0.49), 0.0232, 0, 0.055, 6, RC.E2, tapUV, { top: false });
    drum(b, move(tx, ty - 0.1, 0.49), 0.031, 0, 0.026, 7, RC.E2, tapUV, { foot: true });
    drum(b, move(tx, ty + 0.025, 0.476), 0.012, 0, 0.042, 3, RC.E2, tapUV, { top: false, turn: 0.25 });
    prism(b, rect2(-0.045, -0.01, 0.045, 0.01), 0, 0.012, () => [0.4, 0.4], { m: move(tx, ty + 0.065, 0.476).multiply(new THREE.Matrix4().makeRotationY(0.5)) });
  });

  /* the pallet; the skids' upper sides are under the deck */
  part("pallet", (b) => {
    prism(b, [[-0.6, -0.5], [0.6, -0.5], [0.6, 0.09], [0.52, 0.12], [0.47, 0.2], [0.41, 0.24], [0.385, 0.31], [0.44, 0.35], [0.6, 0.35], [0.6, 0.5], [-0.6, 0.5]], 0.128, 0.15, palletUV);
    for (const z of [-0.4, 0, 0.4]) prism(b, rect2(-0.6, z - 0.05, z > 0.3 ? 0.47 : 0.6, z + 0.05), 0, 0.128, palletUV, { top: false });
    prism(b, rect2(0, -0.1, 0.15, 0.1), -0.008, 0.008, palletUV, { m: move(0.4, 0.15, 0.22).multiply(new THREE.Matrix4().makeRotationZ(-1.05)) });
  });

  /* the cage: tubes of two faces, an open V with its edge outward, drawn from both sides */
  part("cage", (b) => {
    // pts along the tube; out: where its edge points
    const wire = (pts, r, out, rect, sOf) => {
      const o = out.clone().normalize(), n = pts.length;
      const rows = pts.map((p, i) => {
        const t = pts[Math.min(i + 1, n - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize(), e = o.clone().addScaledVector(t, -o.dot(t)).normalize(), s = t.clone().cross(e);
        return [-1, 0, 1].map((k) => { const d = e.clone().multiplyScalar(k ? -0.5 : 1).addScaledVector(s, k * 0.866); return { p: p.clone().addScaledVector(d, r), d, f: (j) => e.clone().multiplyScalar(0.5).addScaledVector(s, j * 0.866) }; });
      });
      for (const j of [-1, 1]) {
        const ids = rows.map((row, i) => [row[1], row[1 + j]].map((c, q) => b.add(c.p, c.d.clone().lerp(c.f(j), 0.2).normalize(), ...uvOf(rect, clamp(sOf(pts[i]), 0.01, 0.99), 0.5 + j * q * 0.33))));
        for (let i = 0; i < n - 1; i++) b.quad([ids[i][0], ids[i][1], ids[i + 1][0], ids[i + 1][1]], rows[i][1].f(j));
      }
    };
    const vs = (p) => p.y / 1.2, hf = (p) => (p.x + 0.6) / 1.2, hs = (p) => p.z + 0.5;
    const RH = 0.0106, RV = 0.009;
    for (const y of LEVELS) for (const s of [-1, 1]) {
      wire([V(-CX, y, s * CZ), V(CX, y, s * CZ)], RH, V(0, 0, s), RC.CF, hf);
      wire([V(s * CX, y, -CZ), V(s * CX, y, CZ)], RH, V(s, 0, 0), RC.CS, hs);
    }
    for (const x of XS) for (const s of [-1, 1]) {
      const ys = s > 0 && x === BENT_X ? [[0.17, 0.5], [0.55, 0.5], [0.645, 0.44], [0.74, 0.5], [1.15, 0.5]] : [[0.17, s * CZ], [1.15, s * CZ]];
      wire(ys.map(([y, z]) => V(x, y, z)), RV, V(0, 0, s), RC.CV, vs);
    }
    for (const z of ZS) for (const s of [-1, 1]) wire([V(s * CX, 0.17, z), V(s * CX, 1.15, z)], RV, V(s, 0, 0), RC.CV, vs);
    // the corner posts, two faces as well, their edge at the cage's corner
    for (const x of [-1, 1]) for (const z of [-1, 1]) wire([V(x * CX, 0.15, z * CZ), V(x * CX, 1.16, z * CZ)], 0.013, V(x, 0, z), RC.CV, vs);
  });
  return group;
}

const rect2 = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
// a flat shape (its corners as x, z) with straight sides from y0 to y1
function prism(b, poly, y0, y1, uvFn, { m = new THREE.Matrix4(), top = true } = {}) {
  const go = (p) => p.clone().applyMatrix4(m), dir = (v) => v.clone().transformDirection(m);
  const uv = (p, n) => { const s = uvFn(p.x, p.y, p.z, n.x, n.y, n.z); return uvOf(RC.D, clamp(s[0], 0.02, 0.98), clamp(s[1], 0.02, 0.98)); };
  const tris = THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(p[0], p[1])), []);
  for (const [y, n] of [[y1, Y], [y0, Y.clone().negate()]]) {
    if (!top && y === y1) continue;
    const ids = poly.map(([x, z]) => { const p = V(x, y, z); return b.add(go(p), dir(n), ...uv(p, n)); });
    for (const t of tris) b.tri(ids[t[0]], ids[t[1]], ids[t[2]], dir(n));
  }
  let area = 0;
  poly.forEach((a, i) => { const c = poly[(i + 1) % poly.length]; area += a[0] * c[1] - c[0] * a[1]; });
  poly.forEach((a, i) => {
    const c = poly[(i + 1) % poly.length], n = V(c[1] - a[1], 0, a[0] - c[0]).multiplyScalar(Math.sign(area)).normalize();
    b.quad([[a, y0], [a, y1], [c, y0], [c, y1]].map(([q, y]) => { const p = V(q[0], y, q[1]); return b.add(go(p), dir(n), ...uv(p, n)); }), dir(n));
  });
}
