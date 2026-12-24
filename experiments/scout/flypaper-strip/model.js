import * as THREE from "three";

// A used fly ribbon: cardboard tube, paper hanging loop, one sticky strip in four loose half-twists,
// its torn far end folded back and stuck to itself. Built in millimetres, returned in metres.

const MM = 0.001;
const W = 45, HW = W / 2;              // ribbon width
const R = 12, TL = 52, SIDES = 10;     // tube
const TX = -166;                       // tube centre along the length

// canvas regions, px
const ROWS = [{ y: 4, h: 108 }, { y: 120, h: 108 }];
const TUBE = { x: 4, y: 236, w: 188, h: 272 };
const CAP = { x: 262, y: 298, r: 52 };
const LOOP = { x: 208, y: 420, w: 296, h: 26 };

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- ribbon stations
// each station: left and right edge points (mm)
function ribbonStations() {
  const st = [];
  const at = (x, y, z, cx = 0, cy = 0, cz = 1, skew = 0) => {
    st.push({
      a: new THREE.Vector3(x - cx * HW + skew, y - cy * HW, z - cz * HW),
      b: new THREE.Vector3(x + cx * HW - skew, y + cy * HW, z + cz * HW),
      c: new THREE.Vector3(x, y, z),
    });
  };
  // out of a slot in the tube's side and down to the ground
  at(TX + R * Math.cos(Math.PI / 10) - 0.05, R, 0);
  at(TX + 19, 6.2, 0.2);
  at(TX + 27, 1.6, 0.6);
  at(TX + 40, 0.3, 1);
  // four half-twists of uneven length
  const halves = [91, 60, 87, 48];
  const rise = [0.86, 0.66, 0.8, 0.52];   // how upright each twist still stands
  let x = TX + 40;
  halves.forEach((len, k) => {
    for (const t of [0.22, 0.4, 0.6, 0.78, 1]) {
      const th = Math.PI * (k + t - (0.2 * Math.sin(2 * Math.PI * t)) / (2 * Math.PI));
      const s = Math.abs(Math.sin(th)) < 1e-6 ? 0 : Math.sin(th);
      const px = x + len * t;
      const z = 6.5 * Math.sin((px + 128) / 57) + 2 * Math.sin((px + 40) / 27);
      // the twist has flopped over: the upright part leans along the length
      const up = rise[k], lean = Math.sqrt(1 - up * up);
      at(px, 0.3 + Math.abs(s) * up * HW, z, s * lean, s * up, Math.cos(th));
    }
    x += len;
  });
  // flat tail, a soft fold, and the flap laid back on itself at a slant
  const z0 = st[st.length - 1].c.z;
  at(x + 40, 0.3, z0, 0, 0, 1, 3);
  at(x + 47, 1.8, z0 + 0.5, 0, 0, 1, 5);
  at(x + 46, 5.2, z0 + 1, 0, 0, 1, 5.5);
  at(x + 37, 4.6, z0 + 2, 0, 0, 1, 5);
  at(x + 19, 1.7, z0 + 5, -0.13, 0, 0.99, 3);
  return st;
}

function ribbonGeometry(tex) {
  const st = ribbonStations();
  const last = st[st.length - 1];
  // ragged torn edge: four points across
  const tip = [
    [-11, 0, -1.0], [3, 0, -0.4], [-18, 0, 0.14], [-3, 0, 1.0],
  ].map(([dx, , f]) => new THREE.Vector3(last.c.x + dx, 1.2, last.c.z + 2 + f * HW));

  const s = [0];
  for (let i = 1; i < st.length; i++) s.push(s[i - 1] + st[i].c.distanceTo(st[i - 1].c));
  const tipLen = 19;
  const total = s[s.length - 1] + tipLen;

  // split into the two texture rows at the station nearest the middle
  let cut = 0;
  for (let i = 0; i < s.length; i++) if (s[i] <= total / 2 + 6) cut = i;
  const rowLen = Math.max(s[cut], total - s[cut]);
  const pxmm = 506 / rowLen;

  const pos = [], uv = [], idx = [];
  const push = (p, row, along, v) => {
    const r = ROWS[row];
    const cx = 3 + (along - (row ? s[cut] : 0)) * pxmm;
    const cy = r.y + 2 + (1 - v) * (r.h - 4);
    pos.push(p.x * MM, p.y * MM, p.z * MM);
    uv.push(cx / 512, 1 - cy / 512);
    return pos.length / 3 - 1;
  };
  const dup = [];
  let prev = [push(st[0].a, 0, 0, 0), push(st[0].b, 0, 0, 1)];
  for (let i = 1; i < st.length; i++) {
    const row = i <= cut ? 0 : 1;
    if (i - 1 === cut) {
      const again = [push(st[cut].a, 1, s[cut], 0), push(st[cut].b, 1, s[cut], 1)];
      dup.push([prev[0], again[0]], [prev[1], again[1]]);
      prev = again;
    }
    const cur = [push(st[i].a, row, s[i], 0), push(st[i].b, row, s[i], 1)];
    idx.push(prev[0], prev[1], cur[1], prev[0], cur[1], cur[0]);
    prev = cur;
  }
  const t = tip.map((p, i) => {
    const v = (p.z - (last.c.z + 2)) / W + 0.5;
    const along = s[s.length - 1] + (last.c.x - p.x);
    return push(p, 1, Math.min(along, total), Math.max(0, Math.min(1, v)));
  });
  idx.push(prev[0], prev[1], t[1], prev[0], t[1], t[0], prev[1], t[3], t[2], prev[1], t[2], t[1]);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (const [i, j] of dup) {
    const v = new THREE.Vector3().fromBufferAttribute(n, i).add(new THREE.Vector3().fromBufferAttribute(n, j)).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    n.setXYZ(j, v.x, v.y, v.z);
  }
  tex.layout = { s, cut, total, pxmm, torn: [prev[0], t[0], t[1], t[2], t[3], prev[1]].map((i) => [uv[2 * i] * 512, (1 - uv[2 * i + 1]) * 512]) };
  return g;
}

// ---------------------------------------------------------------- tube
function tubeGeometry() {
  const pos = [], nor = [], uv = [], idx = [];
  const push = (x, y, z, nx, ny, nz, cx, cy) => {
    pos.push((TX + x) * MM, (R + y) * MM, z * MM);
    nor.push(nx, ny, nz);
    uv.push(cx / 512, 1 - cy / 512);
    return pos.length / 3 - 1;
  };
  const ang = (i) => -Math.PI / 2 + (i / SIDES) * Math.PI * 2;
  const ring = [];
  for (let i = 0; i <= SIDES; i++) {
    const c = Math.cos(ang(i)), sn = Math.sin(ang(i));
    const cy = TUBE.y + TUBE.h * (1 - i / SIDES);
    ring.push([
      push(R * c, R * sn, TL / 2, c, sn, 0, TUBE.x, cy),
      push(R * c, R * sn, -TL / 2, c, sn, 0, TUBE.x + TUBE.w, cy),
    ]);
  }
  for (let i = 0; i < SIDES; i++) {
    const [a, b] = ring[i], [d, c] = ring[i + 1];
    idx.push(a, b, c, a, c, d);
  }
  for (const side of [1, -1]) {
    const v = [];
    for (let i = 0; i < SIDES; i++) {
      const c = Math.cos(ang(i)), sn = Math.sin(ang(i));
      v.push(push(R * c, R * sn, (side * TL) / 2, 0, 0, side, CAP.x + side * c * CAP.r, CAP.y - sn * CAP.r));
    }
    for (let i = 1; i < SIDES - 1; i++)
      side > 0 ? idx.push(v[0], v[i], v[i + 1]) : idx.push(v[0], v[i + 1], v[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------- paper hanging loop
function loopGeometry() {
  const x0 = TX - R * Math.cos(Math.PI / 10);
  const path = [
    [x0, 12.5, -3], [TX - 23, 0.5, -5.5], [TX - 37, 0.3, -11], [TX - 46, 0.3, -1],
    [TX - 39, 0.3, 10], [TX - 25, 0.5, 6], [x0, 11.5, 3],
  ].map((p) => new THREE.Vector3(...p));
  const s = [0];
  for (let i = 1; i < path.length; i++) s.push(s[i - 1] + path[i].distanceTo(path[i - 1]));
  const pos = [], uv = [], idx = [];
  path.forEach((p, i) => {
    const d = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]);
    let side = new THREE.Vector3(-d.z, 0, d.x).normalize();
    if (i === 0 || i === path.length - 1) side.set(0, 0, i ? -1 : 1);
    for (const k of [-1, 1]) {
      const q = p.clone().addScaledVector(side, k * 3.6);
      pos.push(q.x * MM, q.y * MM, q.z * MM);
      uv.push((LOOP.x + 2 + (s[i] / s[s.length - 1]) * (LOOP.w - 4)) / 512, 1 - (LOOP.y + LOOP.h / 2 - k * (LOOP.h / 2 - 3)) / 512);
    }
    if (i) {
      const a = 2 * i - 2;
      idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- paint
function paint(canvas, L) {
  const g = canvas.getContext("2d");
  const rand = rng(77);
  const R_ = (a, b) => a + rand() * (b - a);
  const blob = (x, y, rx, ry, col, a) => {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(0.6, `rgba(${col},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  const clip = (x, y, w, h, fn) => {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    fn();
    g.restore();
  };

  g.fillStyle = "#83582c";
  g.fillRect(0, 0, 512, 512);

  const px = L.pxmm;
  const rowOf = (mm) => (mm <= L.s[L.cut] ? [0, 3 + mm * px] : [1, 3 + (mm - L.s[L.cut]) * px]);

  ROWS.forEach((r, row) => {
    clip(0, r.y - 3, 512, r.h + 6, () => {
      // slow unevenness of the glue: thin amber places and thick brown ones
      for (let i = 0; i < 46; i++)
        blob(R_(0, 512), r.y + R_(0, r.h), R_(18, 55), R_(12, 36), rand() < 0.5 ? "164,118,58" : "88,54,24", R_(0.16, 0.38));
      // cream paper margins, soft ragged edge of the glue
      for (const [edge, dir] of [[r.y, 1], [r.y + r.h, -1]]) {
        g.fillStyle = "#b6a277";
        g.fillRect(0, dir > 0 ? edge - 4 : edge - 3, 512, 7);
        let w = 4;
        for (let x = 0; x < 512; x += 2.5) {
          w = Math.max(1, Math.min(9, w + R_(-1.6, 1.6)));
          blob(x, edge + dir * (w - 3), R_(3, 7), R_(2.5, 5), "184,164,120", R_(0.3, 0.75));
          if (rand() < 0.4) blob(x, edge + dir * (w + R_(0, 4)), R_(3, 7), R_(2, 5), "140,100,52", 0.55);
        }
      }
    });
  });

  // bare paper leader where it leaves the tube
  clip(0, ROWS[0].y - 3, 512, ROWS[0].h + 6, () => {
    g.fillStyle = "#b9a880";
    g.fillRect(0, ROWS[0].y - 3, 17 * px, ROWS[0].h + 6);
    for (let y = ROWS[0].y - 3; y < ROWS[0].y + ROWS[0].h + 3; y += 3)
      for (let k = 0; k < 4; k++) blob(17 * px + R_(-7, 9), y, R_(5, 9), R_(3, 6), "185,168,128", R_(0.35, 0.8));
  });

  // the flap stuck down: a little darker where two glued faces meet
  const flapFrom = L.total - 62;
  {
    const [row, x] = rowOf(flapFrom + 18);
    const r = ROWS[row];
    clip(0, r.y, 512, r.h, () => {
      for (let i = 0; i < 70; i++)
        blob(x + R_(0, 44 * px), r.y + R_(12, r.h - 12), R_(9, 22), R_(7, 15), "92,56,24", R_(0.08, 0.2));
    });
  }

  // grey dust, thick toward the torn end
  const dust = (mm, n, spread, a) => {
    const [row, x] = rowOf(mm);
    const r = ROWS[row];
    clip(0, r.y, 512, r.h, () => {
      const y = r.y + R_(8, r.h - 8);
      blob(x + R_(-8, 8), y, spread * R_(0.8, 1.4), spread * R_(0.6, 1.1), "112,108,98", a * 0.4);
      for (let i = 0; i < n; i++)
        blob(x + R_(-spread, spread), y + R_(-spread, spread) * 0.8, R_(1.2, 3.8), R_(1, 2.8), rand() < 0.6 ? "132,128,118" : "82,76,66", R_(0.2, a));
    });
  };
  for (let i = 0; i < 70; i++) dust(L.total * (1 - Math.pow(rand(), 1.7) * 0.4), 24, 18, 0.66);
  for (let i = 0; i < 7; i++) dust(R_(30, L.total * 0.55), 10, 11, 0.4);

  // dead flies
  const fly = (x, y, ang, k) => {
    g.save();
    g.translate(x, y);
    // a soft wet ring of glue round the body
    blob(0, 0, 14 * k, 12 * k, "84,48,18", 0.38);
    g.rotate(ang);
    g.scale(k, k);
    g.strokeStyle = "rgba(42,30,20,0.85)";
    g.lineWidth = 1.3;
    g.lineCap = "round";
    for (const sd of [-1, 1])
      for (const [ax, bx, by] of [[3, 9, 9], [0, -1, 11], [-3, -10, 8]]) {
        g.beginPath();
        g.moveTo(ax, sd * 2);
        g.lineTo((ax + bx) / 2 + R_(-1, 1), sd * by * R_(0.55, 0.75));
        g.lineTo(bx + R_(-2, 2), sd * by * R_(0.7, 1));
        g.stroke();
      }
    for (const sd of [-1, 1]) {
      g.save();
      g.rotate(sd * R_(-0.75, -0.3));
      g.fillStyle = `rgba(158,148,128,${R_(0.4, 0.6)})`;
      g.beginPath();
      g.ellipse(-6, sd * 2.5, 8.5, 3.2, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    g.fillStyle = "#2b231d";
    for (const [cx, rx, ry] of [[-4, 5.2, 3.9], [2, 3.8, 3.5], [6.6, 2.5, 3]]) {
      g.beginPath();
      g.ellipse(cx, 0, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
    blob(1, -1, 4, 2.5, "140,128,110", 0.55);
    blob(-5, -1.2, 3.5, 2, "130,120,104", 0.4);
    g.restore();
  };
  // where along the strip (share of its length) and where across it (-1..1)
  const flies = [
    [0.13, -0.3], [0.2, 0.45], [0.31, 0.1], [0.34, -0.5], [0.43, 0.35],
    [0.51, -0.2], [0.56, 0.5],
    [0.62, -0.45], [0.645, 0.15], [0.67, 0.55], [0.695, -0.1], [0.715, -0.6],
    [0.735, 0.35], [0.755, -0.3], [0.77, 0.05], [0.785, 0.6], [0.8, -0.5],
    [0.815, 0.25], [0.83, -0.1], [0.845, -0.55], [0.86, 0.45],
    [0.875, 0.0], [0.89, -0.35], [0.905, 0.3], [0.915, -0.6],
    [0.93, 0.05], [0.945, 0.5], [0.955, -0.25], [0.97, 0.2], [0.985, -0.45],
  ];
  for (const [f, across] of flies) {
    const [row, x] = rowOf(f * L.total + R_(-2, 2));
    const r = ROWS[row];
    clip(0, r.y, 512, r.h, () => fly(x, r.y + r.h / 2 + across * (r.h / 2 - 17), R_(0, Math.PI * 2), R_(0.9, 1.25)));
  }

  // torn end: soft pale fibre where the paper core shows
  for (let i = 1; i < L.torn.length; i++) {
    const [ax, ay] = L.torn[i - 1], [bx, by] = L.torn[i];
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 3);
    for (let j = 0; j <= n; j++)
      blob(ax + ((bx - ax) * j) / n + R_(-3, 3), ay + ((by - ay) * j) / n + R_(-3, 3), R_(3, 8), R_(3, 7), "190,172,130", R_(0.25, 0.7));
  }

  // tube: faded red card
  clip(TUBE.x - 4, TUBE.y - 6, TUBE.w + 8, TUBE.h + 10, () => {
    g.fillStyle = "#9d554a";
    g.fillRect(TUBE.x - 4, TUBE.y - 6, TUBE.w + 8, TUBE.h + 10);
    for (let i = 0; i < 26; i++)
      blob(TUBE.x + R_(0, TUBE.w), TUBE.y + R_(0, TUBE.h), R_(20, 55), R_(16, 45), rand() < 0.5 ? "180,120,104" : "118,60,52", R_(0.12, 0.26));
    // wound-card seam
    for (const [off, col] of [[0, "rgba(70,32,28,0.45)"], [2.5, "rgba(214,160,140,0.4)"]]) {
      g.strokeStyle = col;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(TUBE.x - 4, TUBE.y + 232 + off);
      g.lineTo(TUBE.x + TUBE.w + 4, TUBE.y + 176 + off);
      g.stroke();
    }
    // label, on top of the tube (half way round from the bottom)
    const cx = TUBE.x + TUBE.w / 2, cy = TUBE.y + TUBE.h * 0.5;
    g.fillStyle = "#d2c29c";
    g.fillRect(cx - 74, cy - 28, 148, 56);
    g.fillStyle = "#7c3a32";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 27px Arial, Helvetica, sans-serif";
    g.fillText("STILLWING", cx, cy - 10, 138);
    g.font = "bold 17px Arial, Helvetica, sans-serif";
    g.fillText("FLY RIBBON", cx, cy + 15, 130);
    for (let i = 0; i < 40; i++)
      blob(cx + R_(-76, 76), cy + R_(-34, 34), R_(5, 16), R_(4, 10), "190,160,130", R_(0.06, 0.2));
    // slot the ribbon leaves by (a quarter round from the bottom)
    blob(TUBE.x + TUBE.w / 2, TUBE.y + TUBE.h * 0.75, TUBE.w * 0.52, 7, "58,28,20", 0.75);
    // rolled card ends
    for (const x of [TUBE.x, TUBE.x + TUBE.w]) {
      g.fillStyle = "rgba(196,150,122,0.55)";
      g.fillRect(x - 4, TUBE.y - 6, 9, TUBE.h + 10);
      g.fillStyle = "rgba(80,38,32,0.4)";
      g.fillRect(x + (x === TUBE.x ? 5 : -7), TUBE.y - 6, 2, TUBE.h + 10);
    }
  });

  // tube end: card wall round a dark core
  const disc = (r, col) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(CAP.x, CAP.y, r, 0, Math.PI * 2);
    g.fill();
  };
  disc(CAP.r + 7, "#97534a");
  disc(CAP.r * 0.82, "#b59e78");
  disc(CAP.r * 0.56, "#6e5539");
  blob(CAP.x, CAP.y + 4, CAP.r * 0.55, CAP.r * 0.55, "48,34,22", 0.95);
  for (let i = 0; i < 30; i++)
    blob(CAP.x + R_(-40, 40), CAP.y + R_(-40, 40), R_(5, 16), R_(5, 14), rand() < 0.5 ? "196,176,140" : "88,62,42", R_(0.08, 0.22));

  // loop: twisted paper band
  clip(LOOP.x - 4, LOOP.y - 4, LOOP.w + 8, LOOP.h + 8, () => {
    g.fillStyle = "#c6b58e";
    g.fillRect(LOOP.x - 4, LOOP.y - 4, LOOP.w + 8, LOOP.h + 8);
    for (let i = 0; i < 30; i++) blob(LOOP.x + R_(0, LOOP.w), LOOP.y + R_(0, LOOP.h), R_(12, 30), R_(6, 14), "150,128,92", R_(0.12, 0.3));
    g.fillStyle = "rgba(110,90,60,0.35)";
    g.fillRect(LOOP.x - 4, LOOP.y + LOOP.h / 2 - 1, LOOP.w + 8, 2);
    g.fillStyle = "rgba(238,228,200,0.45)";
    g.fillRect(LOOP.x - 4, LOOP.y + LOOP.h / 2 + 1, LOOP.w + 8, 2);
  });

  // fine paper grain over everything
  const img = g.getImageData(0, 0, 512, 512);
  const d = img.data;
  const noise = new Float32Array(257 * 257);
  for (let i = 0; i < noise.length; i++) noise[i] = rand() - 0.5;
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      const i = (y * 512 + x) * 4;
      const n = noise[(y >> 1) * 257 + (x >> 1)] * 13 + (rand() - 0.5) * 9;
      d[i] += n;
      d[i + 1] += n;
      d[i + 2] += n * 0.85;
    }
  g.putImageData(img, 0, 0);
}

export default function make() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const info = {};
  const ribbonGeo = ribbonGeometry(info);
  paint(canvas, info.layout);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const glue = new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0, side: THREE.DoubleSide });
  const card = new THREE.MeshStandardMaterial({ map, roughness: 0.9, metalness: 0 });
  const paper = new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });

  const group = new THREE.Group();
  group.name = "flypaper strip";
  for (const [name, geo, mat] of [
    ["ribbon", ribbonGeo, glue],
    ["tube", tubeGeometry(), card],
    ["loop", loopGeometry(), paper],
  ]) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  return group;
}
