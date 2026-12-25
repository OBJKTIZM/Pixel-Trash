// A warped vinyl record with a bite out of its rim, found as junk.
// 302 mm across, 3 mm thick. One 1024 px texture, painted here.
import * as THREE from "three";

const R = 0.151, T = 0.003, HOLE = 0.0037, LABEL = 0.050;
const SIDES = 32;
const BITE_AT = 3;                    // the rim corner the bite takes (about 34 deg: front right)
const WARP = 0.0069, WARP_AT = 2.62;  // half the edge lift, and where one crest sits

// atlas, in canvas pixels
const S = 1024;
const TOP = { x: 380, y: 380, r: 380 };
const UNDER = { x: 809, y: 809, r: 215 };
const PX = TOP.r / R;
const LS = Math.ceil(LABEL * PX) * 2;          // label square
const COPY = { x: 1022 - LS, y: 100 };         // second print of the label, for the lifting piece
const RIM = { x: 780, y: 20, w: 236, h: 24 };
const BREAK = { x: 780, y: 60, w: 236, h: 24 };

const FLAP = { from: 1.62, to: 2.80, hinge: 0.0320 }; // lifting part of the label (front left)

// ---------- noise ----------
function hash(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.3, y * 2.3, s + 1) * 0.3 + noise(x * 5.1, y * 5.1, s + 2) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; return c; };
const angDist = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

// ---------- outline ----------
function outline() {
  const step = (Math.PI * 2) / SIDES;
  const pts = [];
  for (let i = 0; i < SIDES; i++) {
    if (i === BITE_AT) {
      // the broken-out bite, between corners BITE_AT-1 and BITE_AT+1
      for (const [k, depth] of [[-0.74, 0.0135], [-0.22, 0.0270], [0.20, 0.0215], [0.66, 0.0235]])
        pts.push({ a: (i + k) * step, r: R - depth, broken: true });
    } else pts.push({ a: i * step, r: R, broken: false });
  }
  return pts;
}

// height of the warp at the rim; it falls off straight to the middle
function lift(a) {
  const p = a - WARP_AT;
  return WARP * Math.cos(2 * p) * (1 + 0.14 * Math.cos(p));
}
function topNormal(a) {
  const e = 1e-4, h = lift(a), dh = (lift(a + e) - lift(a - e)) / (2 * e);
  const c = Math.cos(a), s = Math.sin(a);
  return new THREE.Vector3(-(h * c - dh * s) / R, 1, -(h * s + dh * c) / R).normalize();
}
const at = (p, side) => new THREE.Vector3(p.r * Math.cos(p.a), (p.r / R) * lift(p.a) + side * T / 2, p.r * Math.sin(p.a));

// ---------- texture ----------
function paintLabel() {
  const c = document.createElement("canvas");
  c.width = c.height = LS;
  const g = c.getContext("2d");
  const m = LS / 2, rr = LABEL * PX;
  g.fillStyle = "#743a32";
  g.fillRect(0, 0, LS, LS);

  // print, in faded cream and black
  const cream = "#c6b8a0", ink = "#2e201d";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.strokeStyle = "rgba(198,184,160,0.55)";
  g.lineWidth = 1.5;
  g.beginPath(); g.arc(m, m, rr * 0.91, 0, Math.PI * 2); g.stroke();
  g.fillStyle = cream;
  g.font = "bold 33px Helvetica, Arial, sans-serif";
  g.fillText("MERRIN", m, m - rr * 0.57);
  g.font = "bold 13px Helvetica, Arial, sans-serif";
  g.fillText("S  O  U  N  D", m, m - rr * 0.35);
  g.fillRect(m - rr * 0.52, m - rr * 0.23, rr * 1.04, 2);
  g.fillStyle = ink;
  g.font = "bold 14px Helvetica, Arial, sans-serif";
  g.fillText("STEREO", m - rr * 0.55, m);
  g.fillText("SIDE A", m + rr * 0.55, m);
  g.font = "bold 16px Helvetica, Arial, sans-serif";
  g.fillText("THE LOW TIDE", m, m + rr * 0.29);
  g.font = "12px Helvetica, Arial, sans-serif";
  g.fillText("1  Paper Rooms   3:12", m, m + rr * 0.47);
  g.fillText("2  Slow Harbour   4:05", m, m + rr * 0.60);
  g.fillStyle = cream;
  g.font = "bold 14px Helvetica, Arial, sans-serif";
  g.fillText("33 RPM", m, m + rr * 0.77);

  // pressed ring and spindle collar
  for (const [r, col, w] of [[rr * 0.70, "rgba(40,16,12,0.22)", 2], [rr * 0.70 + 2, "rgba(214,180,164,0.16)", 1.5],
                             [HOLE * PX + 5, "rgba(214,184,170,0.20)", 1.5], [HOLE * PX + 2, "rgba(30,12,10,0.55)", 3]]) {
    g.strokeStyle = col; g.lineWidth = w;
    g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.stroke();
  }

  const img = g.getImageData(0, 0, LS, LS), d = img.data;
  for (let y = 0; y < LS; y++) for (let x = 0; x < LS; x++) {
    const i = (y * LS + x) * 4;
    const col = [d[i], d[i + 1], d[i + 2]];
    // sun fade and worn ink: soft, slow
    mix(col, [140, 104, 92], 0.07 + 0.20 * smooth(0.45, 0.85, fbm(x / 46, y / 46, 11)));
    mix(col, [128, 80, 70], 0.35 * smooth(0.62, 0.9, fbm(x / 7, y / 7, 14)));
    // water stain: a ragged soaked patch with a darker tide edge
    const dx = x - (m + rr * 0.60), dy = y - (m + rr * 0.34);
    const q = Math.hypot(dx, dy * 1.12) / (rr * 0.64)
      + (fbm(x / 30, y / 30, 21) - 0.5) * 0.6 + (noise(x / 6, y / 6, 25) - 0.5) * 0.12;
    if (q < 1.08) {
      const inside = 1 - smooth(0.96, 1.05, q);
      mix(col, [96, 70, 48], inside * (0.26 + 0.2 * fbm(x / 18, y / 18, 29)));
      const tide = Math.exp(-Math.pow((q - 0.92) / 0.12, 2));
      mix(col, [60, 38, 26], tide * (0.14 + 0.46 * noise(x / 17, y / 17, 31)));
    }
    mix(col, [176, 156, 136], 0.16 * Math.exp(-Math.pow((q - 1.14) / 0.08, 2))); // pale ghost outside it
    const n = (noise(x / 1.6, y / 1.6, 5) - 0.5) * 13 + (hash(x, y, 6) - 0.5) * 6;
    d[i] = col[0] + n; d[i + 1] = col[1] + n; d[i + 2] = col[2] + n;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// groove bands, in mm from the middle
const BANDS = [[58.5, 77], [79.5, 99], [101.5, 126], [128.5, 145.5]];

function vinyl(rmm, a, x, y, seed) {
  const col = [17, 17, 19];
  // slow unevenness
  const slow = (fbm(x / 70, y / 70, seed) - 0.5) * 9;
  const band = BANDS.findIndex(([p, q]) => rmm > p && rmm < q);
  // the soft grey sheen: two broad opposite wedges, as grooves catch light
  const wedge = Math.pow(Math.max(0, Math.cos(2 * (a + 0.85))), 3);
  const fan = 0.8 + 0.4 * noise(a * 14, 0.5, seed + 3);
  let sheen = wedge * fan * (band >= 0 ? 38 : 20) + 1;
  let v = slow + sheen;
  if (band >= 0) {
    const [p, q] = BANDS[band];
    const edge = smooth(p, p + 0.8, rmm) * smooth(q, q - 0.8, rmm);
    const ridge = Math.sin((rmm / 1.35) * Math.PI * 2 + noise(rmm / 4, 0.3, 40) * 2);
    const loud = 0.45 + 0.9 * noise(rmm / 2.6, band * 7.3, 41);
    v += ridge * (3.2 + wedge * 9) * loud * edge + [2, -1.5, 1, -0.5][band];
  } else if (rmm > 56 && rmm < 146) {
    v -= 6; // smooth gaps between songs and the run-out
  }
  // the gap edges, light above and dark below
  for (const [p, q] of BANDS) {
    v += 13 * Math.exp(-Math.pow((rmm - p + 0.5) / 0.55, 2)) - 8 * Math.exp(-Math.pow((rmm - q - 0.5) / 0.5, 2));
  }
  v += 15 * Math.exp(-Math.pow((rmm - 149) / 0.8, 2)) - 7 * Math.exp(-Math.pow((rmm - 147.4) / 0.7, 2)); // raised lip
  v += 8 * Math.exp(-Math.pow((rmm - 54) / 0.45, 2));  // run-out groove
  v += 10 * Math.exp(-Math.pow((rmm - 50.9) / 0.6, 2)); // edge round the label
  return [col[0] + v, col[1] + v, col[2] + v * 1.04];
}

// thin pale grey dust over the back-left half, with a soft ragged border
function dust(col, xm, zm, x, y) {
  const along = (-0.62 * xm - 0.78 * zm) / R; // +1 at the dusty side
  const q = along + (fbm(x / 120, y / 120, 51) - 0.5) * 0.8 + (fbm(x / 26, y / 26, 55) - 0.5) * 0.2;
  const k = smooth(-0.15, 0.55, q);
  if (k <= 0) return col;
  const thick = 0.27 + 0.11 * smooth(0.25, 0.75, fbm(x / 80, y / 80, 57)) + 0.08 * smooth(0.55, 1.0, Math.hypot(xm, zm) / R);
  mix(col, [138, 137, 132], k * thick);
  const fl = (noise(x / 1.7, y / 1.7, 58) - 0.5) * 17 * k;
  col[0] += fl; col[1] += fl; col[2] += fl;
  return col;
}

function paintAtlas(pts) {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  g.fillStyle = "#222224";
  g.fillRect(0, 0, S, S);

  const label = paintLabel();
  const ld = label.getContext("2d").getImageData(0, 0, LS, LS).data;
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const put = (x, y, col, alpha = 255) => {
    const i = (y * S + x) * 4;
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = alpha;
  };

  // the break, as line pieces on the ground plan, for its pale chipped edge
  const breaks = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    if (p.broken || q.broken)
      breaks.push([p.r * Math.cos(p.a), p.r * Math.sin(p.a), q.r * Math.cos(q.a), q.r * Math.sin(q.a)]);
  });
  const fromBreak = (x, z) => Math.min(...breaks.map(([ax, az, bx, bz]) => {
    const vx = bx - ax, vz = bz - az, t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz));
    return Math.hypot(x - ax - vx * t, z - az - vz * t);
  }));

  for (const face of [TOP, UNDER]) {
    const under = face === UNDER;
    const px = face.r / R;
    for (let y = face.y - face.r - 1; y <= face.y + face.r + 1; y++) {
      for (let x = face.x - face.r - 1; x <= face.x + face.r + 1; x++) {
        if (x < 0 || y < 0 || x >= S || y >= S) continue;
        const dx = x + 0.5 - face.x, dy = y + 0.5 - face.y;
        const rad = Math.hypot(dx, dy) / px;
        if (rad > R + 0.004) continue;
        const xm = (under ? -dx : dx) / px, zm = dy / px;
        const a = Math.atan2(dy, dx), rmm = rad * 1000;
        let col = vinyl(rmm, a, x, y, under ? 70 : 2);

        if (rad < LABEL) {
          const lx = clamp(Math.round(LS / 2 + dx * PX / px - 0.5), 0, LS - 1);
          const ly = clamp(Math.round(LS / 2 + dy * PX / px - 0.5), 0, LS - 1);
          const i = (ly * LS + lx) * 4;
          col = [ld[i], ld[i + 1], ld[i + 2]];
          if (under) { mix(col, [110, 66, 58], 0.45); } // side B: plain and dim
          else {
            // where the paper has come away: old glue and torn fibre
            const mid = (FLAP.from + FLAP.to) / 2, half = (FLAP.to - FLAP.from) / 2;
            const t = angDist(a, mid) / half;
            const inner = FLAP.hinge + 0.014 * t * t;
            if (t < 1 && rad > inner) {
              const k = smooth(inner, inner + 0.0022, rad);
              const paste = [142, 124, 98];
              mix(paste, [92, 74, 56], smooth(0.35, 0.75, fbm(x / 9, y / 9, 61)));
              mix(col, paste, k);
              mix(col, [40, 27, 22], 0.60 * (1 - smooth(0.002, 0.014, rad - inner)));
              const n = (noise(x / 1.5, y / 1.5, 62) - 0.5) * 16;
              col[0] += n; col[1] += n; col[2] += n;
            }
          }
          col = [col[0], col[1], col[2]];
        } else {
          const n = (noise(x / 1.6, y / 1.6, 7) - 0.5) * 6 + (hash(x, y, 8) - 0.5) * 3;
          col[0] += n; col[1] += n; col[2] += n;
        }
        if (!under) {
          dust(col, xm, zm, x, y);
          const e = fromBreak(xm, zm);
          if (e < 0.004) mix(col, [92, 90, 89], (1 - smooth(0.0005, 0.0012 + 0.0024 * noise(x / 7, y / 7, 66), e)) * 0.7);
        }
        put(x, y, col, rad < HOLE ? 0 : 255);
      }
    }
  }

  // rim: dull black wall with a lit upper corner; the break: greyer, rough
  for (const [area, broken] of [[RIM, false], [BREAK, true]]) {
    for (let y = area.y - 8; y < area.y + area.h + 8; y++) for (let x = area.x - 6; x < area.x + area.w + 6; x++) {
      if (x >= S) continue;
      const t = clamp((y - area.y) / area.h); // 0 top, 1 bottom
      let v = broken ? 52 : 22;
      v += broken ? (fbm(x / 9, y / 5, 80) - 0.5) * 44 : (fbm(x / 30, y / 30, 81) - 0.5) * 10;
      v += (noise(x / 1.6, y / 1.6, 82) - 0.5) * (broken ? 16 : 7);
      v += 30 * (1 - smooth(0.05, 0.32, t)) - 8 * smooth(0.65, 1, t);
      put(x, y, [v + 1, v, v + (broken ? -1 : 2)]);
    }
  }
  g.putImageData(img, 0, 0);

  // the lifting paper keeps its own print, with a pale torn edge and some dust
  g.drawImage(label, COPY.x, COPY.y);
  const f = g.getImageData(COPY.x, COPY.y, LS, LS), e = f.data;
  const rr = LABEL * PX;
  for (let y = 0; y < LS; y++) for (let x = 0; x < LS; x++) {
    const i = (y * LS + x) * 4;
    const dx = x + 0.5 - LS / 2, dy = y + 0.5 - LS / 2, r = Math.hypot(dx, dy);
    const col = [e[i], e[i + 1], e[i + 2]];
    mix(col, [196, 182, 154], smooth(rr - 10 - 7 * noise(x / 8, y / 8, 90), rr - 4, r) * 0.9);
    dust(col, dx / PX, dy / PX, TOP.x + dx, TOP.y + dy);
    e[i] = col[0]; e[i + 1] = col[1]; e[i + 2] = col[2];
  }
  g.putImageData(f, COPY.x, COPY.y);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
function builder() {
  const pos = [], nor = [], uv = [];
  return {
    tri(...v) { for (const [p, n, t] of v) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(t[0] / S, 1 - t[1] / S); } },
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}

function disc(pts) {
  const b = builder();
  const n = pts.length;
  const uvTop = (v) => [TOP.x + v.x * PX, TOP.y + v.z * PX];
  const uvUnder = (v) => [UNDER.x - v.x * UNDER.r / R, UNDER.y + v.z * UNDER.r / R];
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const pt = at(p, 1), qt = at(q, 1), pb = at(p, -1), qb = at(q, -1);
    const ct = new THREE.Vector3(0, T / 2, 0), cb = new THREE.Vector3(0, -T / 2, 0);
    let half = q.a - p.a; if (half < 0) half += Math.PI * 2;
    const mid = topNormal(p.a + half / 2), np = topNormal(p.a), nq = topNormal(q.a);
    b.tri([ct, mid, uvTop(ct)], [qt, nq, uvTop(qt)], [pt, np, uvTop(pt)]);
    b.tri([cb, mid.clone().negate(), uvUnder(cb)], [pb, np.clone().negate(), uvUnder(pb)], [qb, nq.clone().negate(), uvUnder(qb)]);

    // the wall round the edge
    const broken = p.broken || q.broken;
    let n1, n2;
    if (broken) {
      const flat = new THREE.Vector3().subVectors(qt, pt).cross(new THREE.Vector3(0, -1, 0)).setY(0).normalize(); // outward
      n1 = n2 = flat;
    } else {
      n1 = new THREE.Vector3(Math.cos(p.a), 0, Math.sin(p.a));
      n2 = new THREE.Vector3(Math.cos(q.a), 0, Math.sin(q.a));
    }
    const area = broken ? BREAK : RIM;
    const u1 = area.x + (i % 8) / 9 * area.w, u2 = u1 + area.w / 9;
    const t1 = [u1, area.y], t2 = [u2, area.y], b1 = [u1, area.y + area.h], b2 = [u2, area.y + area.h];
    b.tri([pt, n1, t1], [qt, n2, t2], [qb, n2, b2]);
    b.tri([pt, n1, t1], [qb, n2, b2], [pb, n1, b1]);
  }
  return b.done();
}

// height of the top face as built (flat triangles), under a point
function faceY(pts, x, z) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = at(pts[i], 1), q = at(pts[(i + 1) % n], 1);
    const det = p.x * q.z - q.x * p.z;
    const u = (x * q.z - q.x * z) / det, v = (p.x * z - x * p.z) / det;
    if (u >= -1e-9 && v >= -1e-9 && u + v <= 1.4) return T / 2 + u * (p.y - T / 2) + v * (q.y - T / 2);
  }
  return T / 2;
}

// the piece of label that has come unstuck: four faces, eight triangles
function flap(pts) {
  const b = builder();
  const rise = [0, 0.0062, 0.0100, 0.0058, 0];
  const inner = [], outer = [], ti = [], to = [];
  for (let k = 0; k <= 4; k++) {
    const t = k / 4 * 2 - 1;
    const a = FLAP.from + (FLAP.to - FLAP.from) * k / 4;
    const ri = FLAP.hinge + 0.014 * t * t, ro = LABEL - rise[k] * 0.45;
    const put = (r, up, list, uvs, flatR) => {
      const x = r * Math.cos(a), z = r * Math.sin(a);
      list.push(new THREE.Vector3(x, faceY(pts, x, z) + up, z));
      uvs.push([COPY.x + LS / 2 + flatR * Math.cos(a) * PX, COPY.y + LS / 2 + flatR * Math.sin(a) * PX]);
    };
    put(ri, 0.00035, inner, ti, ri);
    put(ro, 0.00045 + rise[k], outer, to, LABEL);
  }
  const tris = [];
  for (let k = 0; k < 4; k++) {
    tris.push([[inner, ti, k], [inner, ti, k + 1], [outer, to, k + 1]]);
    tris.push([[inner, ti, k], [outer, to, k + 1], [outer, to, k]]);
  }
  // smooth normals along the curl
  const acc = new Map();
  for (const tri of tris) {
    const [p, q, r] = tri.map(([l, , k]) => l[k]);
    const f = new THREE.Vector3().subVectors(q, p).cross(new THREE.Vector3().subVectors(r, p));
    if (f.y < 0) throw new Error("flap winding");
    for (const [l, , k] of tri) acc.set(l[k], (acc.get(l[k]) || new THREE.Vector3()).add(f));
  }
  for (const tri of tris) b.tri(...tri.map(([l, t, k]) => [l[k], acc.get(l[k]).clone().normalize(), t[k]]));
  return b.done();
}

// how it really lies: the supporting plane under the middle
function restOn(points) {
  const n = points.length, a = new THREE.Vector3(), b = new THREE.Vector3();
  let best = null;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    const p = points[i], q = points[j], r = points[k];
    const m = a.subVectors(q, p).cross(b.subVectors(r, p)).clone();
    if (Math.abs(m.y) < 1e-9) continue;
    m.normalize(); if (m.y < 0) m.negate();
    // is the middle over this triangle?
    const side = (s, t) => (t.x - s.x) * (0 - s.z) - (t.z - s.z) * (0 - s.x);
    const d1 = side(p, q), d2 = side(q, r), d3 = side(r, p);
    if (!((d1 >= -1e-9 && d2 >= -1e-9 && d3 >= -1e-9) || (d1 <= 1e-9 && d2 <= 1e-9 && d3 <= 1e-9))) continue;
    if (points.every((s) => m.dot(a.subVectors(s, p)) > -2e-6)) { best = m; break; }
  }
  return best || new THREE.Vector3(0, 1, 0);
}

export default function make() {
  const pts = outline();
  const map = paintAtlas(pts);
  const vinylMat = new THREE.MeshStandardMaterial({ map, roughness: 0.46, metalness: 0, alphaTest: 0.5 });
  vinylMat.name = "vinyl";
  const paperMat = new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  paperMat.name = "label paper";

  const body = disc(pts), peel = flap(pts);
  const up = restOn(pts.map((p) => at(p, -1)));
  const turn = new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(0, 1, 0));
  body.applyQuaternion(turn);
  peel.applyQuaternion(turn);
  body.computeBoundingBox();
  const floor = -body.boundingBox.min.y;
  body.translate(0, floor, 0);
  peel.translate(0, floor, 0);

  const group = new THREE.Group();
  group.name = "vinyl record";
  const record = new THREE.Mesh(body, vinylMat);
  record.name = "record";
  const label = new THREE.Mesh(peel, paperMat);
  label.name = "label flap";
  for (const m of [record, label]) { m.castShadow = true; m.receiveShadow = true; }
  group.add(record, label);
  return group;
}
