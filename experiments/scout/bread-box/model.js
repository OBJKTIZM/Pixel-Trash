import * as THREE from "three";

// Roll-top bread box: tin, 420 x 270 x 200 mm, lid stuck half open.

const HW = 0.21;          // half width over the end panels
const IN = 0.2;           // inner face of the end panels
const CZ = -0.025, CY = 0.04, R = 0.16; // quarter round of the front
const LR = 0.148;         // lid radius
const LX = 0.197;         // half width of the lid
const rad = Math.PI / 180;

// ---------- texture ----------
const SIZE = 1024;
const REG = {
  lid:    { x: 0,   y: 0,   w: 640, h: 390 },
  shell:  { x: 656, y: 0,   w: 360, h: 552 },
  endL:   { x: 4,   y: 404, w: 316, h: 236 },
  endR:   { x: 332, y: 404, w: 316, h: 236 },
  inner:  { x: 4,   y: 660, w: 316, h: 236 },
  rim:    { x: 332, y: 660, w: 684, h: 36 },
  handle: { x: 332, y: 720, w: 400, h: 60 },
};

// lid arc: local angle 5 (upper edge) to 90 (lower edge), then the bead
const PHI0 = 5, PHI1 = 90;
const lidLen = LR * (PHI1 - PHI0) * rad, BEAD = 0.007;
const openAt = (x) => 45 + 3 * (x / LX);   // stuck a little crooked

// shell cross-section (z, y), from the front lip round to the top edge
const SHELL = [
  [0.122, 0.043], [0.131, 0.043], [0.131, 0.004], [-0.131, 0.004],
  [-0.131, 0.196], [CZ, 0.196], [CZ + 0.003, 0.1915],
];
const shellS = [0];
for (let i = 1; i < SHELL.length; i++) {
  shellS.push(shellS[i - 1] + Math.hypot(SHELL[i][0] - SHELL[i - 1][0], SHELL[i][1] - SHELL[i - 1][1]));
}
const shellLen = shellS[shellS.length - 1];

// end panel outline (z, y)
const OUT = [[-0.135, 0], [0.135, 0]];
for (let i = 0; i <= 6; i++) {
  const t = (90 - 15 * i) * rad;
  OUT.push([CZ + R * Math.sin(t), CY + R * Math.cos(t)]);
}
OUT.push([-0.135, 0.2]);

function rng(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const g = cv.getContext("2d");
  const rnd = rng(71);

  const dab = (x, y, r, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(0.55, `rgba(${col},${a * 0.7})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };

  const CREAM = "#bcae8a";
  g.fillStyle = CREAM;
  g.fillRect(0, 0, SIZE, SIZE);

  const clip = (r, fn) => {
    g.save();
    g.beginPath();
    g.rect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
    g.clip();
    fn();
    g.restore();
  };

  // slow soft unevenness
  for (const k of Object.keys(REG)) {
    const r = REG[k];
    clip(r, () => {
      const n = Math.round((r.w * r.h) / 2600) + 6;
      for (let i = 0; i < n; i++) {
        const col = rnd() < 0.5 ? "118,104,74" : "232,224,196";
        dab(r.x + rnd() * r.w, r.y + rnd() * r.h, 22 + rnd() * 55, col, 0.07 + rnd() * 0.07);
      }
    });
  }
  // inside is a shade duller
  clip(REG.inner, () => {
    g.fillStyle = "rgba(92,84,66,0.2)";
    g.fillRect(REG.inner.x - 3, REG.inner.y - 3, REG.inner.w + 6, REG.inner.h + 6);
  });

  // a ragged band of rust along a line; (nx, ny) points from the seam into the sheet
  const rustLine = (x0, y0, x1, y1, nx, ny, width) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    let w = 1;
    const steps = Math.ceil(len / 2.2);
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const px = x0 + (x1 - x0) * f, py = y0 + (y1 - y0) * f;
      w += (rnd() - 0.5) * 0.42;
      w = Math.max(0.3, Math.min(1.75, w));
      const d = width * w;
      // pale tan bleed ahead of the rust
      dab(px + nx * d * 0.9 + (rnd() - 0.5) * 5, py + ny * d * 0.9 + (rnd() - 0.5) * 5, 4 + rnd() * 7, "156,122,76", 0.16);
      for (let j = 0; j < 5; j++) {
        const o = rnd() * rnd() * d * 1.15;
        dab(px + nx * o + (rnd() - 0.5) * 4, py + ny * o + (rnd() - 0.5) * 4,
          2 + rnd() * 4.5, rnd() < 0.6 ? "118,80,50" : "140,100,62", 0.34);
      }
      dab(px + nx * rnd() * 3, py + ny * rnd() * 3, 3 + rnd() * 3.5, "96,64,42", 0.55);
      if (rnd() < 0.3) dab(px + nx * rnd() * d * 0.6, py + ny * rnd() * d * 0.6, 1.4, "70,48,34", 0.5);
    }
  };
  // a soft run going down the canvas
  const run = (x, y, length, w) => {
    for (let t = 0; t < length; t += 2) {
      const f = 1 - t / length;
      x += (rnd() - 0.5) * 0.9;
      dab(x + (rnd() - 0.5) * 2, y + t, w * (0.45 + 0.55 * f) + rnd(), "128,90,54", 0.05 + 0.17 * f);
    }
  };
  // a pressed bead: soft dark line with a soft light edge beside it
  const bead = (pts, closed) => {
    g.lineJoin = g.lineCap = "round";
    const stroke = (dx, dy, col, w) => {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy)));
      if (closed) g.closePath();
      g.stroke();
    };
    stroke(0, 0, "rgba(100,88,62,0.14)", 7);
    stroke(0, 0.8, "rgba(96,84,58,0.28)", 2.6);
    stroke(0, -2.6, "rgba(244,237,212,0.4)", 2.6);
  };

  // end panels
  for (const side of ["endL", "endR"]) {
    const r = REG[side];
    const s = side === "endR" ? -1 : 1;
    const P = (z, y) => [r.x + ((s * z + 0.135) / 0.27) * r.w, r.y + (1 - y / 0.2) * r.h];
    clip(r, () => {
      const inset = 0.014, pts = [P(-0.135 + inset, inset + 0.004), P(0.135 - inset, inset + 0.004)];
      for (let i = 0; i <= 8; i++) {
        const t = (90 - (90 * i) / 8) * rad;
        pts.push(P(CZ + (R - inset) * Math.sin(t), CY + (R - inset) * Math.cos(t)));
      }
      pts.push(P(-0.135 + inset, 0.2 - inset));
      bead(pts, true);
      const bl = P(-0.135, 0), br = P(0.135, 0), tl = P(-0.135, 0.2);
      // bottom seam
      rustLine(Math.min(bl[0], br[0]), bl[1], Math.max(bl[0], br[0]), br[1], 0, -1, 14);
      // back edge
      const nx = bl[0] < br[0] ? 1 : -1;
      rustLine(tl[0], tl[1], bl[0], bl[1], nx, 0, 12);
      run(tl[0] + nx * 12, tl[1] + 12, 85, 5);
      run(tl[0] + nx * 22, tl[1] + 70, 55, 3.5);
      // heavier in the back bottom corner
      for (let i = 0; i < 110; i++) {
        const a = rnd() * rnd() * 42, b = rnd() * rnd() * 34;
        dab(bl[0] + nx * a, bl[1] - b, 2.5 + rnd() * 5, rnd() < 0.5 ? "112,76,48" : "142,104,64", 0.26);
      }
      // short stretch of top edge near the back corner
      rustLine(tl[0], tl[1], tl[0] + nx * 62, tl[1], 0, 1, 6);
    });
  }

  // shell: unrolled, v runs from the front lip to the top edge
  {
    const r = REG.shell;
    const Y = (s) => r.y + (s / shellLen) * r.h;
    const x0 = r.x, x1 = r.x + r.w;
    clip(r, () => {
      const lipBottom = Y(shellS[2]), backBottom = Y(shellS[3]), backTop = Y(shellS[4]);
      // bottom seam, on the lip and behind
      rustLine(x0, lipBottom, x1, lipBottom, 0, -1, 9);
      rustLine(x0, lipBottom, x1, lipBottom, 0, 1, 8);
      rustLine(x0, backBottom, x1, backBottom, 0, -1, 9);
      rustLine(x0, backBottom, x1, backBottom, 0, 1, 15);
      // back edge: on the top and down the back
      rustLine(x0, backTop, x1, backTop, 0, 1, 8);
      rustLine(x0, backTop, x1, backTop, 0, -1, 13);
      // runs down the back face (towards smaller v)
      for (const [fx, l] of [[0.09, 70], [0.16, 38], [0.71, 56], [0.93, 92]]) {
        for (let t = 0; t < l; t += 2) {
          const f = 1 - t / l;
          dab(x0 + fx * r.w + (rnd() - 0.5) * 3, backTop - 8 - t, 2 + 4 * f, "128,90,54", 0.06 + 0.17 * f);
        }
      }
      // corner builds
      for (const [cx, cy] of [[x0, backTop], [x1, backTop], [x0, backBottom], [x1, lipBottom]]) {
        for (let i = 0; i < 80; i++) {
          const dx = (rnd() - 0.5) * 70 * rnd(), dy = (rnd() - 0.5) * 40 * rnd();
          dab(cx + dx, cy + dy, 2.5 + rnd() * 5, rnd() < 0.5 ? "112,76,48" : "140,102,62", 0.28);
        }
      }
      // rolled edge of the lip
      g.fillStyle = "rgba(246,240,218,0.45)";
      g.fillRect(x0, Y(shellS[1]), r.w, 2.5);
      g.fillStyle = "rgba(90,78,54,0.28)";
      g.fillRect(x0, Y(shellS[1]) + 6, r.w, 2.5);
    });
  }

  // lid
  {
    const r = REG.lid;
    const total = lidLen + BEAD;
    const X = (x) => r.x + ((x + LX) / (2 * LX)) * r.w;
    const Y = (s) => r.y + (s / total) * r.h;       // s: metres down the lid
    const S = (phi) => LR * (phi - PHI0) * rad;
    const pxm = r.w / (2 * LX);
    clip(r, () => {
      // pressed beads near both ends
      for (const x of [-0.176, 0.176]) bead([[X(x), Y(S(8))], [X(x), Y(S(87))]], false);
      // the word
      const word = document.createElement("canvas");
      word.width = r.w; word.height = r.h;
      const w = word.getContext("2d");
      const cap = 0.043 * pxm;
      w.fillStyle = "#62392e";
      w.font = `bold ${Math.round(cap / 0.716)}px Helvetica, Arial, sans-serif`;
      w.textBaseline = "alphabetic";
      const letters = "BREAD".split(""), gap = 0.009 * pxm;
      const widths = letters.map((c) => w.measureText(c).width);
      let cx = r.w / 2 - (widths.reduce((a, b) => a + b, 0) + gap * 4) / 2;
      const base = Y(S(66.5)) - r.y + cap / 2;
      letters.forEach((c, i) => { w.fillText(c, cx, base); cx += widths[i] + gap; });
      // worn: faded unevenly, thin in places
      w.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 520; i++) {
        const x = r.w * 0.18 + rnd() * r.w * 0.64, y = base - cap + rnd() * cap * 1.1;
        const rr = 2 + rnd() * rnd() * 13;
        const gr = w.createRadialGradient(x, y, 0, x, y, rr);
        gr.addColorStop(0, `rgba(0,0,0,${0.15 + rnd() * 0.4})`);
        gr.addColorStop(1, "rgba(0,0,0,0)");
        w.fillStyle = gr;
        w.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      }
      g.globalAlpha = 0.95;
      g.drawImage(word, r.x, r.y);
      g.globalAlpha = 1;

      // paint rubbed off round the handle: primer halo, then bare tin, then a little brown
      const hy = Y(S(83));
      const blob = (bx, by, sx, sy, n, col, a, sz) => {
        for (let i = 0; i < n; i++) {
          const t = rnd() * Math.PI * 2, m = Math.sqrt(rnd());
          dab(bx + Math.cos(t) * m * sx, by + Math.sin(t) * m * sy, sz * (0.4 + rnd()), col, a);
        }
      };
      // ragged patch of bare tin: a tan primer edge, then grey metal with small broken margins
      const worn = [[0, 10, 0.062 * pxm, 22], [-0.068, 0, 25, 21], [0.07, 4, 31, 24], [0.012, 21, 0.036 * pxm, 15]];
      for (const [x, dy, sx, sy] of worn) blob(X(x), hy + dy, sx * 1.22, sy * 1.25, 190, "146,116,76", 0.3, 4.5);
      for (const [x, dy, sx, sy] of worn) blob(X(x), hy + dy, sx, sy, 210, "134,131,119", 0.6, 4);
      for (const [x, dy, sx, sy] of worn) blob(X(x), hy + dy, sx * 0.6, sy * 0.55, 60, "156,154,142", 0.3, 5);
      blob(X(-0.015), hy + 29, 55, 8, 60, "116,80,50", 0.26, 3.5);
      blob(X(0.072), hy + 20, 17, 11, 30, "116,80,50", 0.34, 3.5);
      // fixings at the handle feet
      for (const x of [-0.057, 0.057]) {
        dab(X(x), hy, 17, "70,56,40", 0.5);
      }
      // hem along the lower edge
      g.fillStyle = "rgba(92,80,56,0.3)";
      g.fillRect(r.x, Y(lidLen) - 4, r.w, 3);
      g.fillStyle = "rgba(242,235,208,0.4)";
      g.fillRect(r.x, Y(lidLen) + 1, r.w, 3);
    });
  }

  // rim of the end panels: folded edge, rust where it runs along the floor and the back
  {
    const r = REG.rim;
    const lens = OUT.map((p, i) => Math.hypot(OUT[(i + 1) % OUT.length][0] - p[0], OUT[(i + 1) % OUT.length][1] - p[1]));
    const all = lens.reduce((a, b) => a + b, 0);
    const U = (s) => r.x + (s / all) * r.w;
    clip(r, () => {
      g.fillStyle = "rgba(250,244,222,0.2)";
      g.fillRect(r.x, r.y + 5, r.w, 6);
      const bottomEnd = U(lens[0]), backStart = U(all - lens[OUT.length - 1]);
      for (const y of [r.y + 4, r.y + r.h - 4]) {
        rustLine(r.x, y, bottomEnd, y, 0, y < r.y + 18 ? 1 : -1, 14);
        rustLine(backStart, y, r.x + r.w, y, 0, y < r.y + 18 ? 1 : -1, 14);
      }
      // the top back corner
      for (let i = 0; i < 90; i++) {
        dab(backStart + (rnd() - 0.5) * 60 * rnd(), r.y + rnd() * r.h, 3 + rnd() * 5, "124,86,54", 0.3);
      }
    });
  }

  // handle strip: dull plated steel, brown where it meets its fixings
  {
    const r = REG.handle;
    clip(r, () => {
      g.fillStyle = "#8a877a";
      g.fillRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
      for (let i = 0; i < 60; i++) {
        dab(r.x + rnd() * r.w, r.y + rnd() * r.h, 10 + rnd() * 26, rnd() < 0.5 ? "90,86,74" : "190,188,176", 0.16);
      }
      for (const fx of [0.06, 0.94]) {
        for (let i = 0; i < 50; i++) {
          dab(r.x + fx * r.w + (rnd() - 0.5) * 34, r.y + rnd() * r.h, 2 + rnd() * 5, "112,84,58", 0.22);
        }
        dab(r.x + fx * r.w, r.y + r.h * 0.5, 9, "60,54,44", 0.75);
        dab(r.x + fx * r.w - 2, r.y + r.h * 0.5 - 2, 4.5, "192,188,172", 0.8);
      }
    });
  }

  // fine grain everywhere, 2 px
  const gn = document.createElement("canvas");
  gn.width = gn.height = SIZE / 2;
  const gg = gn.getContext("2d");
  const id = gg.createImageData(SIZE / 2, SIZE / 2);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = rnd() < 0.5 ? 0 : 255;
    id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
    id.data[i + 3] = Math.floor(rnd() * 17);
  }
  gg.putImageData(id, 0, 0);
  g.drawImage(gn, 0, 0, SIZE, SIZE);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
const uvOf = (r, u, v) => [(r.x + u * r.w) / SIZE, 1 - (r.y + v * r.h) / SIZE];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function mesher() {
  const tris = [];
  const tri = (p, t, want) => {
    const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
    if (want && n.dot(want) < 0) { p = [p[0], p[2], p[1]]; t = [t[0], t[2], t[1]]; n.negate(); }
    tris.push({ p, t, n: n.normalize() });
  };
  const quad = (p, t, want) => {
    tri([p[0], p[1], p[2]], [t[0], t[1], t[2]], want);
    tri([p[0], p[2], p[3]], [t[0], t[2], t[3]], want);
  };
  const build = () => {
    const key = (v) => `${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)}`;
    const at = new Map();
    for (const f of tris) for (const v of f.p) {
      const k = key(v);
      if (!at.has(k)) at.set(k, []);
      at.get(k).push(f);
    }
    const pos = [], nor = [], uv = [];
    for (const f of tris) f.p.forEach((v, i) => {
      const s = V(0, 0, 0);
      for (const o of at.get(key(v))) if (o.n.dot(f.n) > 0.8) s.add(o.n);
      s.normalize();
      pos.push(v.x, v.y, v.z);
      nor.push(s.x, s.y, s.z);
      uv.push(...f.t[i]);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return geo;
  };
  return { tri, quad, build };
}

// one end panel; side -1 left, +1 right (dented, sprung from its seam)
function endPanel(m, side) {
  const sprung = side > 0;
  const clamp = (a) => Math.max(0, Math.min(1, a));
  // sprung: held at the floor and the front, out at the top back corner
  const spring = (z, y) => (sprung ? 0.02 * Math.pow(clamp(y / 0.2), 1.4) * clamp((0.11 - z) / 0.245) : 0);
  const at = (z, y, outer, push = 0) => V(side * ((outer ? HW : IN) + spring(z, y) - push), y, z);
  const reg = side < 0 ? REG.endL : REG.endR;
  const uvFace = (z, y, outer) => {
    const u = (-side * z + 0.135) / 0.27;
    return uvOf(outer ? reg : REG.inner, u, 1 - y / 0.2);
  };

  // the dent: a ring of untouched tin round a short creased hollow
  const ring = sprung
    ? [[-0.082, 0.07], [-0.02, 0.03], [0.072, 0.028], [0.058, 0.094], [0.004, 0.152], [-0.052, 0.148]]
    : [];
  const deep = sprung ? [[-0.022, 0.106, 0.024], [0.03, 0.064, 0.017]] : [];

  const contour = OUT.map((p) => new THREE.Vector2(p[0], p[1]));
  const hole = ring.map((p) => new THREE.Vector2(p[0], p[1]));
  const faces = THREE.ShapeUtils.triangulateShape(contour, sprung ? [hole] : []);
  const all = OUT.concat(ring).map((p) => [p[0], p[1], 0]).concat(deep);
  const R0 = OUT.length, D0 = R0 + ring.length;
  if (sprung) {
    const r = (i) => R0 + i, a = D0, b = D0 + 1;
    faces.push([r(0), r(1), a], [r(1), b, a], [r(1), r(2), b], [r(2), r(3), b],
      [r(3), r(4), b], [r(4), a, b], [r(4), r(5), a], [r(5), r(0), a]);
  }
  for (const outer of [true, false]) {
    const want = V(outer ? side : -side, 0, 0);
    for (const f of faces) {
      m.tri(f.map((i) => at(all[i][0], all[i][1], outer, all[i][2])),
        f.map((i) => uvFace(all[i][0], all[i][1], outer)), want);
    }
  }
  // folded edge round the outline
  const lens = OUT.map((p, i) => Math.hypot(OUT[(i + 1) % OUT.length][0] - p[0], OUT[(i + 1) % OUT.length][1] - p[1]));
  const total = lens.reduce((a, b) => a + b, 0);
  let s = 0;
  OUT.forEach((p, i) => {
    const q = OUT[(i + 1) % OUT.length];
    const dz = q[0] - p[0], dy = q[1] - p[1];
    const want = V(0, -dz, dy); // outward for an outline run bottom, front, top, back
    const u0 = s / total, u1 = (s + lens[i]) / total;
    s += lens[i];
    m.quad([at(p[0], p[1], true), at(q[0], q[1], true), at(q[0], q[1], false), at(p[0], p[1], false)],
      [uvOf(REG.rim, u0, 0), uvOf(REG.rim, u1, 0), uvOf(REG.rim, u1, 1), uvOf(REG.rim, u0, 1)], want);
  });
}

function shell(m) {
  for (let i = 0; i < SHELL.length - 1; i++) {
    const [z0, y0] = SHELL[i], [z1, y1] = SHELL[i + 1];
    const v0 = shellS[i] / shellLen, v1 = shellS[i + 1] / shellLen;
    const dz = z1 - z0, dy = y1 - y0;
    const want = V(0, dz, -dy); // outside of the box
    m.quad([V(-IN, y0, z0), V(IN, y0, z0), V(IN, y1, z1), V(-IN, y1, z1)],
      [uvOf(REG.shell, 0, v0), uvOf(REG.shell, 1, v0), uvOf(REG.shell, 1, v1), uvOf(REG.shell, 0, v1)], want);
  }
}

const onLid = (x, phi, r) => {
  const t = (phi - openAt(x)) * rad;
  return V(x, CY + r * Math.cos(t), CZ + r * Math.sin(t));
};

function lid(m) {
  const total = lidLen + BEAD, N = 6;
  const phis = [];
  for (let i = 0; i <= N; i++) phis.push(PHI0 + ((PHI1 - PHI0) * i) / N);
  for (let i = 0; i < N; i++) {
    const a = phis[i], b = phis[i + 1];
    const v0 = (LR * (a - PHI0) * rad) / total, v1 = (LR * (b - PHI0) * rad) / total;
    const mid = onLid(0, (a + b) / 2, LR);
    m.quad([onLid(-LX, a, LR), onLid(LX, a, LR), onLid(LX, b, LR), onLid(-LX, b, LR)],
      [uvOf(REG.lid, 0, v0), uvOf(REG.lid, 1, v0), uvOf(REG.lid, 1, v1), uvOf(REG.lid, 0, v1)],
      V(0, mid.y - CY, mid.z - CZ));
  }
  // turned-out hem on the lower edge
  const t = (PHI1 - openAt(0)) * rad;
  m.quad([onLid(-LX, PHI1, LR), onLid(LX, PHI1, LR), onLid(LX, PHI1, LR + BEAD), onLid(-LX, PHI1, LR + BEAD)],
    [uvOf(REG.lid, 0, lidLen / total), uvOf(REG.lid, 1, lidLen / total), uvOf(REG.lid, 1, 1), uvOf(REG.lid, 0, 1)],
    V(0, -Math.sin(t), Math.cos(t)));
}

function handle(m) {
  const PHI = 83;
  // point at x, d metres down the slope, h metres off the lid
  const P = (x, d, h) => onLid(x, PHI + d / LR / rad, LR + h);
  const out = (x) => onLid(x, PHI, 1).sub(V(x, CY, CZ)).normalize();
  const down = (x) => { const n = out(x); return V(0, -n.z, n.y); };
  const box = (x0, x1, d, h0, h1, ends, uvx) => {
    const c = (x, sd, h) => P(x, sd * d, h);
    const u = (a, b) => [uvOf(REG.handle, uvx(x0), a), uvOf(REG.handle, uvx(x1), a), uvOf(REG.handle, uvx(x1), b), uvOf(REG.handle, uvx(x0), b)];
    const n = out((x0 + x1) / 2), t = down((x0 + x1) / 2);
    if (ends) {
      m.quad([c(x0, -1, h1), c(x1, -1, h1), c(x1, 1, h1), c(x0, 1, h1)], u(0.05, 0.95), n);
      m.quad([c(x0, -1, h0), c(x1, -1, h0), c(x1, 1, h0), c(x0, 1, h0)], u(0.4, 0.6), n.clone().negate());
    }
    for (const sd of [-1, 1]) {
      m.quad([c(x0, sd, h0), c(x1, sd, h0), c(x1, sd, h1), c(x0, sd, h1)], u(0.3, 0.55), t.clone().multiplyScalar(sd));
    }
    for (const [x, sx] of [[x0, -1], [x1, 1]]) {
      m.quad([c(x, -1, h0), c(x, 1, h0), c(x, 1, h1), c(x, -1, h1)],
        [uvOf(REG.handle, 0.4, 0.3), uvOf(REG.handle, 0.45, 0.3), uvOf(REG.handle, 0.45, 0.6), uvOf(REG.handle, 0.4, 0.6)],
        V(sx, 0, 0));
    }
  };
  const L = 0.068;
  box(-L, L, 0.0075, 0.009, 0.015, true, (x) => (x + L) / (2 * L));
  for (const x of [-0.057, 0.057]) {
    box(x - 0.007, x + 0.007, 0.0055, -0.002, 0.009, false, (q) => 0.3 + (q - x) * 4);
  }
}

export default function make() {
  const map = paint();
  const tin = new THREE.MeshStandardMaterial({ map, roughness: 0.56, metalness: 0.12, side: THREE.DoubleSide });
  const plate = new THREE.MeshStandardMaterial({ map, roughness: 0.4, metalness: 0.55 });
  const group = new THREE.Group();
  group.name = "bread_box";

  const mesh = (name, mat, fn) => {
    const m = mesher();
    fn(m);
    const o = new THREE.Mesh(m.build(), mat);
    o.name = name;
    return o;
  };

  group.add(mesh("body", tin, shell));
  group.add(mesh("end_left", tin, (m) => endPanel(m, -1)));
  group.add(mesh("end_right", tin, (m) => endPanel(m, 1)));
  const top = mesh("lid", tin, lid);
  top.add(mesh("handle", plate, handle));
  group.add(top);
  return group;
}
