import * as THREE from "three";

// Pressure washer, baseline: the scout's pressure washer with the fewest triangles that still look as detailed.
// Metres. Y up, front +Z, wheels and handle at the back (-Z). Painting copied from the detailed model.

const TEX = 1024;
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// cells in the atlas: x, y, w, h (canvas pixels, y down)
const CELL = {
  frame: [0, 0, 256, 1024],
  motor: [256, 0, 512, 256],
  pump: [256, 256, 512, 256],
  tyre: [256, 512, 256, 256],
  tape: [512, 512, 256, 256],
  cord: [768, 512, 256, 256],
  box: [256, 768, 256, 256],
  brass: [512, 768, 256, 256],
  wheel: [768, 128, 256, 256],
  motorEnd: [768, 0, 128, 128],
  pumpEnd: [896, 0, 128, 128],
};


const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Collects triangles for one part. Texture places are 0..1 inside a cell.
function part() {
  const pos = [], nor = [], uvs = [], idx = [];
  const vert = (p, n, cell, u, v) => {
    const [x, y, w, h] = CELL[cell];
    pos.push(p.x, p.y, p.z);
    nor.push(n.x, n.y, n.z);
    uvs.push((x + 3 + u * (w - 6)) / TEX, 1 - (y + 3 + (1 - v) * (h - 6)) / TEX);
    return pos.length / 3 - 1;
  };
  const geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    return g;
  };
  return { vert, idx, geo };
}

// A tube along a path, with slanted joints. radii: one, or one per point. lean: how far each corner's normal leans
// back to its flat face. caps: [start, end].
function tube(P, pts, radii, { sides = 3, turn = 0, lean = 0.2, cell = "frame", caps = [0, 0], v0 = 0, v1 = 1 } = {}) {
  const n = pts.length, rings = [], lens = [0];
  for (let i = 1; i < n; i++) lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = lens[n - 1];
  let nrm = null;
  for (let i = 0; i < n; i++) {
    const d1 = pts[Math.max(i, 1)].clone().sub(pts[Math.max(i, 1) - 1]).normalize();
    const d2 = pts[Math.min(i + 1, n - 1)].clone().sub(pts[Math.min(i + 1, n - 1) - 1]).normalize();
    const t = d1.clone().add(d2).normalize();
    if (!nrm) nrm = Math.abs(t.x) < 0.9 ? V(1, 0, 0) : V(0, 1, 0);
    nrm = nrm.clone().addScaledVector(t, -nrm.dot(t)).normalize();
    const bin = V().crossVectors(t, nrm);
    const bend = d2.clone().sub(d1), stretch = 1 / Math.max(d1.dot(t), 0.5) - 1;
    if (bend.length() > 1e-5) bend.normalize(); else bend.set(0, 0, 0);
    const r = Array.isArray(radii) ? radii[i] : radii;
    const at = (a) => nrm.clone().multiplyScalar(Math.cos(a)).addScaledVector(bin, Math.sin(a));
    const ring = [];
    for (let k = 0; k <= sides; k++) {
      const o = at(turn + (k / sides) * Math.PI * 2);
      const p = o.clone().addScaledVector(bend, o.dot(bend) * stretch).multiplyScalar(r).add(pts[i]);
      ring.push({ p, o });
    }
    rings.push({ ring, t, face: (k) => at(turn + ((k + 0.5) / sides) * Math.PI * 2) });
  }
  for (let k = 0; k < sides; k++) {
    const ua = k / sides, ub = (k + 1) / sides;
    let last = null;
    for (let i = 0; i < n; i++) {
      const { ring, face } = rings[i], f = face(k), v = v0 + (v1 - v0) * (lens[i] / total);
      const a = P.vert(ring[k].p, ring[k].o.clone().lerp(f, lean).normalize(), cell, ua, v);
      const b = P.vert(ring[k + 1].p, ring[k + 1].o.clone().lerp(f, lean).normalize(), cell, ub, v);
      if (last) P.idx.push(last[0], last[1], a, last[1], b, a);
      last = [a, b];
    }
  }
  [0, n - 1].forEach((i, e) => {
    if (!caps[e]) return;
    const { ring, t } = rings[i], nn = t.clone().multiplyScalar(e ? 1 : -1), c = [];
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      c.push(P.vert(ring[k].p, nn, cell, 0.5 + Math.cos(a) * 0.3, 0.25 + Math.sin(a) * 0.1));
    }
    for (let k = 1; k < sides - 1; k++) e ? P.idx.push(c[0], c[k], c[k + 1]) : P.idx.push(c[0], c[k + 1], c[k]);
  });
  return total;
}

// A round shape lying along x. prof: [x, radius, v]. ends: the cell painted on each flat end, or null.
function lathe(P, prof, { sides, turn, cell, ends = [null, null], at, flat = null }) {
  const angs = [];
  for (let k = 0; k <= sides; k++) angs.push(k);
  const th = (k) => Math.PI / 2 + turn + (k / sides) * Math.PI * 2;
  // a flat tyre: the corner at the very bottom goes, its neighbours sit on the ground
  const ks = angs.filter((k) => flat === null || Math.cos(th(k)) > -0.99);
  const seg = [[-1, 0]];
  for (let i = 1; i < prof.length; i++) {
    const dx = prof[i][0] - prof[i - 1][0], dr = prof[i][1] - prof[i - 1][1], l = Math.hypot(dx, dr);
    seg.push([-dr / l, dx / l]);
  }
  seg.push([1, 0]);
  if (!ends[0]) seg[0] = seg[1];
  if (!ends[1]) seg[prof.length] = seg[prof.length - 1];
  const point = (i, k) => {
    let y = prof[i][1] * Math.cos(th(k));
    if (flat !== null) y = Math.max(y, flat);
    return V(at.x + prof[i][0], at.y + y, at.z + prof[i][1] * Math.sin(th(k)));
  };
  let last = null;
  prof.forEach(([, , v], i) => {
    const nx = seg[i][0] + seg[i + 1][0], nr = seg[i][1] + seg[i + 1][1];
    const row = ks.map((k) =>
      P.vert(point(i, k), V(nx, nr * Math.cos(th(k)), nr * Math.sin(th(k))).normalize(), cell, k / sides, v));
    if (last) for (let j = 0; j < row.length - 1; j++) P.idx.push(last[j], last[j + 1], row[j], last[j + 1], row[j + 1], row[j]);
    last = row;
  });
  ends.forEach((c, e) => {
    if (!c) return;
    const i = e ? prof.length - 1 : 0, r = prof[i][1] * 2, nn = V(e ? 1 : -1, 0, 0);
    const f = ks.slice(0, -1).map((k) => {
      const p = point(i, k);
      return P.vert(p, nn, c, 0.5 + (p.z - at.z) / r, 0.5 + (p.y - at.y) / r);
    });
    for (let k = 1; k < f.length - 1; k++) e ? P.idx.push(f[0], f[k], f[k + 1]) : P.idx.push(f[0], f[k + 1], f[k]);
  });
}

// A box, with the whole cell on every face.
function box(P, size, at, cell) {
  const g = new THREE.BoxGeometry(...size), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) {
    const q = [0, 1, 2, 3].map((j) => {
      const i = f * 4 + j;
      return P.vert(V().fromBufferAttribute(p, i).add(at), V().fromBufferAttribute(n, i), cell, uv.getX(i), uv.getY(i));
    });
    P.idx.push(q[0], q[2], q[1], q[2], q[3], q[1]);
  }
}

// ---------- texture ----------
function makeTexture(info) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const R = rng(7);
  const gauss = () => (R() + R() + R() + R() - 2) / 0.58;

  const fill = (name, col) => {
    const [x, y, w, h] = CELL[name];
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  const grime = (name, n, cols, rmin, rmax, alpha) => {
    const [x, y, w, h] = CELL[name];
    for (let i = 0; i < n; i++) {
      g.globalAlpha = alpha * (0.4 + R() * 0.6);
      g.fillStyle = cols[(R() * cols.length) | 0];
      g.beginPath();
      g.arc(x + R() * w, y + R() * h, rmin + R() * (rmax - rmin), 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  };

  // frame: drawn in millimetres (u across 69 mm, s along the tube)
  fill("frame", "#c6bc95");
  grime("frame", 500, ["#a89f7c", "#d3cba8", "#9c9479", "#b8ad88"], 2, 9, 0.12);
  g.save();
  g.beginPath();
  g.rect(...CELL.frame);
  g.clip();
  const L = info.total * 1000;
  const U = 69.1;
  const TURN = 105 / 360; // the frame's faces start this far round, so the paint starts there too
  g.setTransform(256 / U, 0, 0, -1024 / L, 0, 1024);
  const dab = (u, s, r, col, a) => {
    g.globalAlpha = a;
    g.fillStyle = col;
    for (let k = -1; k <= 1; k++) {
      g.beginPath();
      g.arc(u - TURN * U + k * U, s, r, 0, 7);
      g.fill();
    }
  };
  const dark = ["#3f2616", "#4e2f1b", "#5d3a22", "#6d4527"];
  const rustPatch = (s, u, rad, dir, stretch = 1.5) => {
    rad *= 1.7;
    // pale lifted paint edge
    for (let i = 0; i < 70; i++) {
      const a = R() * 6.283, d = 0.8 + R() * 0.5;
      dab(u + Math.cos(a) * rad * d * 0.9, s + Math.sin(a) * rad * d * stretch, 0.7 + R() * 1.4, "#e8e1c6", 0.35);
    }
    // wide soft brown haze
    for (let i = 0; i < 120; i++) {
      dab(u + gauss() * rad * 0.5, s + gauss() * rad * 0.6 * stretch, 1.5 + R() * 3, "#6d4527", 0.07);
    }
    // body of the rust
    for (let i = 0; i < 360; i++) {
      const x = gauss() * rad * 0.42, y = gauss() * rad * 0.5 * stretch;
      const e = Math.hypot(x / rad, y / (rad * stretch));
      const col = e < 0.45 ? dark[(R() * 2) | 0] : dark[2 + ((R() * 2) | 0)];
      dab(u + x, s + y, 0.6 + R() * 2.2, col, 0.12 + R() * 0.14);
      if (e > 0.5 && R() < 0.12) dab(u + x, s + y, 0.4 + R() * 0.8, "#b4642a", 0.45);
    }
    // pitting
    for (let i = 0; i < 40; i++) dab(u + gauss() * rad * 0.4, s + gauss() * rad * 0.5 * stretch, 0.3 + R() * 0.5, "#24150c", 0.7);
    // streaks running down
    for (let k = 0; k < 6; k++) {
      let x = u + gauss() * rad * 0.4, y = s + dir * rad * 0.5 * stretch;
      const len = 40 + R() * 110, w = 0.8 + R() * 1.5;
      for (let t = 0; t < len; t += 4) {
        x += (R() - 0.5) * 0.6;
        y += dir * 4;
        dab(x, y, w, "#5b3a24", 0.17 * (1 - t / len));
      }
    }
  };
  const chip = (s, u, r) => {
    for (let i = 0; i < 10; i++) dab(u + gauss() * r * 0.5, s + gauss() * r, r * 0.3 + R(), "#e8e1c6", 0.4);
    for (let i = 0; i < 20; i++) dab(u + gauss() * r * 0.35, s + gauss() * r * 0.8, r * 0.2 + R() * 0.7, dark[(R() * 4) | 0], 0.4);
  };
  const S = info.keys; // arclengths in mm of the original corners
  // left side: foot, bend at the base, bend by the axle
  rustPatch(S.A + 25, 8, 14, -1, 1.2);
  rustPatch(S.B, 40, 20, -1, 1.7);
  rustPatch(S.C + 20, 20, 24, -1, 1.8);
  rustPatch(S.C + 150, 52, 10, -1, 2.2);
  // right side
  rustPatch(S.A2 - 25, 30, 18, 1, 1.2);
  rustPatch(S.B2, 6, 24, 1, 1.7);
  rustPatch(S.C2 - 20, 44, 18, 1, 1.8);
  // the bend in the handle, where it was bent: chipped paint
  rustPatch(S.K, 20, 11, 1, 1.4);
  chip(S.K + 60, 55, 5);
  chip(S.E2 + 70, 10, 4);
  // chips along the handle bar and top corners
  chip(S.F + 5, 30, 4);
  chip(S.F2 - 5, 60, 4);
  chip((S.F + S.F2) / 2 + 60, 5, 3.5);
  chip(S.E + 200, 62, 4);
  g.restore();
  g.globalAlpha = 1;

  // motor shell: aged grey-cream with a faded teal ring and vent slots
  fill("motor", "#85816f");
  grime("motor", 600, ["#8e8a7d", "#bdb9ab", "#7c786b", "#c5c1b3"], 3, 14, 0.1);
  {
    const [x, y, w, h] = CELL.motor;
    // end discs: darker
    g.fillStyle = "#8a8679";
    g.fillRect(x, y + h * (8 / 9), w, h / 9);
    g.fillRect(x, y, w, h / 9);
    // teal faded ring (the ring flat)
    g.globalAlpha = 0.85;
    g.fillStyle = "#6f8a86";
    g.fillRect(x, y + h * (4 / 9), w, h / 9);
    g.globalAlpha = 1;
    // vent slots on both body bands
    for (const band of [2, 6]) {
      for (let i = 0; i < 16; i++) {
        g.fillStyle = "#2a2822";
        g.fillRect(x + (i / 16) * w + 8, y + h * (1 - (band + 0.65) / 9), w / 64, h / 9 * 0.3);
      }
    }
    // dirt streaks and a rust chip on the corner of the end disc
    for (let i = 0; i < 60; i++) {
      g.globalAlpha = 0.06 + R() * 0.07;
      g.fillStyle = "#4a3f33";
      g.fillRect(x + R() * w, y + h * 0.1 + R() * h * 0.5, 2 + R() * 4, 20 + R() * 80);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 120; i++) {
      g.globalAlpha = 0.14 + R() * 0.12;
      g.fillStyle = dark[(R() * 4) | 0];
      g.beginPath();
      g.arc(x + 70 + gauss() * 14, y + h * 0.9 + gauss() * 4, 0.8 + R() * 2.2, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  // pump: dull chrome, fine pitting, brown haze at the edges
  fill("pump", "#6f7276");
  grime("pump", 500, ["#76797d", "#a2a5a8", "#6c6f72"], 2, 10, 0.12);
  {
    const [x, y, w, h] = CELL.pump;
    for (let i = 0; i < 500; i++) {
      const edge = R() < 0.5 ? R() * 0.16 : 1 - R() * 0.16;
      g.globalAlpha = 0.07 + R() * 0.12;
      g.fillStyle = ["#6a4a30", "#7d5a3a", "#55392a"][(R() * 3) | 0];
      g.beginPath();
      g.arc(x + R() * w, y + edge * h, 1 + R() * 3.5, 0, 7);
      g.fill();
    }
    g.globalAlpha = 0.8;
    for (let i = 0; i < 300; i++) {
      g.fillStyle = "#3b2c22";
      g.fillRect(x + R() * w, y + R() * h, 1, 1);
    }
    g.globalAlpha = 1;
  }

  // wheel: hub on the bottom 2/7, tyre above
  {
    const [x, y, w, h] = CELL.tyre;
    g.fillStyle = "#1e1e1c";
    g.fillRect(x, y, w, h);
    g.fillStyle = "#8d8f8b";
    g.fillRect(x, y + h * (5 / 7), w, h * (2 / 7));
    grime("tyre", 300, ["#34332f", "#12120f", "#47453e"], 2, 8, 0.25);
    for (let i = 0; i < 90; i++) {
      g.globalAlpha = 0.1 + R() * 0.15;
      g.fillStyle = ["#6d4527", "#5d3a22", "#7d4a26"][(R() * 3) | 0];
      g.beginPath();
      g.arc(x + R() * w, y + h * (5 / 7) - 1 + gauss() * 8, 1 + R() * 3, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    // tread marks
    g.fillStyle = "#0e0e0c";
    for (let i = 0; i < 16; i++) g.fillRect(x + (i / 16) * w, y + h * 0.18, 5, h * 0.3);
  }

  // tape on the grip
  {
    const [x, y, w, h] = CELL.tape;
    g.fillStyle = "#2b2a27";
    g.fillRect(x, y, w, h);
    g.strokeStyle = "#454239";
    g.lineWidth = 2;
    for (let i = -6; i < 26; i++) {
      g.beginPath();
      g.moveTo(x, y + i * 12);
      g.lineTo(x + w, y + i * 12 + 40);
      g.stroke();
    }
    grime("tape", 200, ["#555146", "#1a1917", "#6a6558"], 1, 5, 0.25);
  }

  fill("cord", "#262522");
  grime("cord", 120, ["#3a3935", "#171715"], 1, 5, 0.3);

  // junction box with an invented label
  fill("box", "#b7af98");
  grime("box", 300, ["#9a9279", "#c9c1a9", "#8a826c"], 2, 12, 0.14);
  {
    const [x, y, w, h] = CELL.box;
    g.fillStyle = "#d8d1bb";
    g.fillRect(x + 22, y + 60, w - 44, h - 120);
    g.fillStyle = "#6f8a86";
    g.fillRect(x + 22, y + 60, w - 44, 30);
    g.fillStyle = "#3c3a34";
    g.font = "bold 26px sans-serif";
    g.textAlign = "center";
    g.fillText("AQUAJET", x + w / 2, y + 140);
    g.font = "bold 18px sans-serif";
    g.fillText("1700 PSI", x + w / 2, y + 172);
    g.fillStyle = "#8a4a34";
    g.beginPath();
    g.moveTo(x + w / 2, y + 186);
    g.lineTo(x + w / 2 + 14, y + 210);
    g.lineTo(x + w / 2 - 14, y + 210);
    g.fill();
    grime("box", 160, ["#7b735d", "#a89f84"], 2, 9, 0.18);
  }

  fill("brass", "#9b8446");
  grime("brass", 300, ["#7f6c38", "#b09a58", "#5f5a3c"], 2, 8, 0.2);
  {
    const [x, y, w, h] = CELL.brass;
    for (let i = 0; i < 300; i++) {
      g.globalAlpha = 0.1 + R() * 0.15;
      g.fillStyle = ["#4f6a55", "#5a4a2c"][(R() * 2) | 0];
      g.fillRect(x + R() * w, y + R() * h, 2 + R() * 3, 2 + R() * 3);
    }
    g.globalAlpha = 1;
  }

  // --- the flat round faces, painted as circles: hub and tyre wall, motor end, pump end ---
  const round = (name) => {
    const [x, y, w] = CELL[name];
    return [x + w / 2, y + w / 2, w / 2 - 3];
  };
  {
    const [cx, cy, r] = round("wheel"), mm = r / 91; // pixels per millimetre
    fill("wheel", "#1e1e1c");
    grime("wheel", 260, ["#34332f", "#12120f", "#47453e"], 2, 7, 0.22);
    const disc = (rad, col) => { g.fillStyle = col; g.beginPath(); g.arc(cx, cy, rad * mm, 0, 7); g.fill(); };
    disc(52, "#0f0f0d");
    disc(49.5, "#7b7d79"); // the sloping edge of the hub
    disc(41, "#a3a5a0");
    disc(40, "#8d8f8b");
    for (let i = 0; i < 170; i++) {
      const a = R() * 6.283, d = Math.sqrt(R()) * 48;
      g.globalAlpha = 0.25 * (0.4 + R() * 0.6);
      g.fillStyle = ["#34332f", "#5a574d", "#47453e"][(R() * 3) | 0];
      g.beginPath(); g.arc(cx + Math.cos(a) * d * mm, cy + Math.sin(a) * d * mm, 1.5 + R() * 4, 0, 7); g.fill();
    }
    for (let i = 0; i < 110; i++) {
      const a = R() * 6.283, d = 49 + gauss() * 3;
      g.globalAlpha = 0.12 + R() * 0.16;
      g.fillStyle = ["#6d4527", "#5d3a22", "#7d4a26"][(R() * 3) | 0];
      g.beginPath(); g.arc(cx + Math.cos(a) * d * mm, cy + Math.sin(a) * d * mm, 1 + R() * 3, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
  fill("motorEnd", "#8a8679");
  grime("motorEnd", 120, ["#8e8a7d", "#bdb9ab", "#7c786b", "#6b675b"], 2, 9, 0.14);
  fill("pumpEnd", "#6f7276");
  grime("pumpEnd", 120, ["#76797d", "#a2a5a8", "#6c6f72"], 2, 9, 0.14);
  {
    const [cx, cy, r] = round("pumpEnd");
    for (let i = 0; i < 160; i++) {
      const a = R() * 6.283, d = r * (1 - R() * 0.2);
      g.globalAlpha = 0.08 + R() * 0.12;
      g.fillStyle = ["#6a4a30", "#7d5a3a", "#55392a"][(R() * 3) | 0];
      g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1 + R() * 3, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
  { // the step behind the outlet's head
    const [x, y, w, h] = CELL.brass;
    g.fillStyle = "#6e5c30";
    g.fillRect(x, y + h * 0.225, w, 9);
    g.fillStyle = "#c4ad68";
    g.fillRect(x, y + h * 0.225 - 7, w, 7);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make(step) {
  if (step === "under") return null;
  const deg = Math.PI / 180;
  const parts = [];
  const add = (name, metal, build) => {
    const P = part();
    build(P);
    parts.push([name, metal, P.geo()]);
  };

  // --- frame: one bent tube, foot to foot over the handle ---
  const X = 0.12;
  const orig = {
    A: V(-X, 0.035, 0.178), B: V(-X, 0.035, -0.03), C: V(-X, 0.12, -0.115), E: V(-X, 0.5, -0.15),
    F: V(-X, 0.883, -0.17), F2: V(X, 0.875, -0.19), K: V(X + 0.006, 0.66, -0.168),
    E2: V(X, 0.5, -0.15), C2: V(X, 0.12, -0.115), B2: V(X, 0.035, -0.03), A2: V(X, 0.035, 0.178),
  };
  const order = ["A", "B", "C", "E", "F", "F2", "K", "E2", "C2", "B2", "A2"];
  // joints: 1 is a slanted cut at the corner, 2 cuts it once, 3 rounds it with two pieces
  const joints = { B: [2, 0.028], C: [2, 0.028], F: [3, 0.032], F2: [3, 0.026], C2: [2, 0.028], B2: [2, 0.028] };
  const raw = order.map((k) => orig[k]), path = [];
  raw.forEach((p, i) => {
    const [n, d] = joints[order[i]] ?? [1, 0];
    if (n === 1) return path.push(p);
    const p1 = p.clone().add(raw[i - 1].clone().sub(p).setLength(d));
    const p2 = p.clone().add(raw[i + 1].clone().sub(p).setLength(d));
    if (n === 2) path.push(p1, p2);
    else path.push(p1, p1.clone().add(p2).addScaledVector(p, 2).multiplyScalar(0.25), p2);
  });
  let total = 0;
  add("frame", false, (P) => { total = tube(P, path, 0.01256, { turn: 105 * deg }); });
  const keys = {}, cum = [];
  let acc = 0;
  raw.forEach((p, i) => cum.push((acc += i ? p.distanceTo(raw[i - 1]) : 0)));
  order.forEach((k, i) => (keys[k] = (cum[i] / acc) * total * 1000));

  add("front bar", false, (P) =>
    tube(P, [V(X + 0.01, 0.035, 0.18), V(-X - 0.01, 0.035, 0.18)], 0.01256, { turn: 75 * deg, caps: [1, 1] }));
  add("middle bar", false, (P) =>
    tube(P, [V(X, 0.42, -0.138), V(-X, 0.42, -0.138)], 0.01026, { turn: 75 * deg }));
  add("rubber feet", false, (P) => {
    for (const sx of [-1, 1]) box(P, [0.04, 0.022, 0.05], V(sx * X, 0.011, 0.17), "cord");
  });
  add("skid plate", false, (P) => box(P, [0.23, 0.01, 0.2], V(0, 0.05, 0.02), "cord"));

  // --- grips: on the bar's own line, so the tube no longer cuts through them ---
  const bar = (x) => orig.F.clone().lerp(orig.F2, (x + X) / (2 * X));
  const grip = { sides: 6, lean: 0.2, cell: "tape", caps: [1, 1] };
  add("taped grip", false, (P) => tube(P, [bar(-0.112), bar(-0.015)], 0.0176, grip));
  add("grip", false, (P) => tube(P, [bar(0.035), bar(0.101)], 0.0152, grip));

  // --- motor and pump: one line of round shapes along x; the pump closes the motor's right end ---
  const q = 1.01, C = V(-0.045, 0.135, 0.02);
  add("motor", false, (P) => lathe(P, [
    [-0.07, 0.055], [-0.055, 0.07], [-0.015, 0.07], [-0.01, 0.078], [0.01, 0.078], [0.015, 0.07], [0.055, 0.07], [0.07, 0.055],
  ].map(([x, r], i) => [x, r * q, (i + 1) / 9]), { sides: 10, turn: 9 * deg, cell: "motor", ends: ["motorEnd", null], at: C }));
  add("pump", true, (P) => {
    lathe(P, [[0.07, 0.054 * q, 0.12], [0.12, 0.056 * q, 0.6], [0.136, 0.042 * q, 0.8]],
      { sides: 10, turn: 9 * deg, cell: "pump", ends: [null, "pumpEnd"], at: C });
    box(P, [0.07, 0.045, 0.07], V(0.06, 0.2, 0.02), "pump");
  });
  add("brass outlets", true, (P) => {
    const o = { sides: 6, lean: 0.15, cell: "brass", caps: [0, 1] };
    tube(P, [V(0.045, 0.2, 0.053), V(0.045, 0.2, 0.104)], [0.0112, 0.0145], o);
    tube(P, [V(0.082, 0.2, 0.053), V(0.082, 0.2, 0.085)], 0.0138, { ...o, v1: 0.6 });
  });

  // --- box on the middle bar, with a cut cord ---
  add("box", false, (P) => box(P, [0.1, 0.07, 0.05], V(-0.05, 0.395, -0.1), "box"));
  add("cord", false, (P) => tube(P,
    [V(-0.0795, 0.363, -0.1), V(-0.085, 0.32, -0.095), V(-0.07, 0.28, -0.08), V(-0.05, 0.255, -0.065)],
    0.0064, { cell: "cord", caps: [0, 1] }));

  // --- wheels: outside the rails; the right tyre is flat, and its wheel sits down on the ground ---
  const tyre = [[-0.019, 0.089, 6 / 7], [-0.009, 0.099, 5 / 7], [0.009, 0.099, 4 / 7], [0.019, 0.089, 3 / 7]];
  const wheel = { sides: 12, turn: 0, cell: "tyre", ends: ["wheel", "wheel"] };
  add("left wheel", false, (P) => lathe(P, tyre, { ...wheel, at: V(-0.155, 0.1, -0.087) }));
  add("right wheel", false, (P) => lathe(P, tyre, { ...wheel, at: V(0.155, 0.08, -0.087), flat: -0.079 }));

  const map = makeTexture({ total, keys });
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0 });
  const metal = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.25 });
  const group = new THREE.Group();
  group.name = "pressure washer";
  for (const [name, isMetal, g] of parts) {
    const m = new THREE.Mesh(g, isMetal ? metal : mat);
    m.name = name;
    group.add(m);
  }
  return group;
}
