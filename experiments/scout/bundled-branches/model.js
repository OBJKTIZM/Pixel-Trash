import * as THREE from "three";

// A tied bundle of cut branches, lying along X. Cut ends at -X, twigs at +X.

let seed = 20261223;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rr = (a, b) => a + (b - a) * rnd();

/* ---------------- the one texture ---------------- */

const SIZE = 1024;
// atlas regions, in pixels: [x, y, w, h]
const R = {
  bark: [0, 0, 1024, 168],
  dark: [0, 172, 1024, 168],
  moss: [0, 344, 1024, 168],
  peel: [0, 516, 1024, 168],
  end: [0, 700, 250, 250],
  wood: [262, 700, 250, 250],
  string: [524, 700, 500, 56],
  leafA: [524, 772, 244, 244],
  leafB: [776, 772, 244, 244],
};

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d");

  g.fillStyle = "#776a5c"; g.fillRect(0, 0, SIZE, SIZE); // no dark bleed between regions
  const clip = ([x, y, w, h], fn) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(x, y, w, h); g.restore();
  };
  const dab = (x, y, rx, ry, col, a, rot = 0) => {
    g.globalAlpha = a; g.fillStyle = col;
    g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
  };
  const grain = (x, y, w, h, n, a) => {
    for (let i = 0; i < n; i++)
      dab(x + rnd() * w, y + rnd() * h, rr(0.7, 2.2), rr(0.6, 1.4), rnd() < 0.5 ? "#2c241c" : "#c4b8a4", a * rr(0.5, 1));
  };

  const barkBase = (x, y, w, h, base = "#76695b") => {
    g.fillStyle = base; g.fillRect(x, y, w, h);
    // slow unevenness
    for (let i = 0; i < 260; i++)
      dab(x + rnd() * w, y + rnd() * h, rr(20, 80), rr(8, 30), ["#857a6c", "#63564a", "#7d6a55", "#7c776e"][(rnd() * 4) | 0], 0.14);
    // furrows along the stick, broken and of many widths
    for (let i = 0; i < 180; i++) {
      const fx = x + rnd() * w, fy = y + rnd() * h, len = rr(14, 62), th = rr(1, 2.6), rot = rr(-0.07, 0.07);
      dab(fx, fy, len, th, "#3f342a", rr(0.2, 0.46), rot);
      dab(fx + rr(-5, 5), fy - th - 1, len * 0.75, th * 0.8, "#aa9c88", rr(0.14, 0.3), rot);
    }
    // short lenticels across the stick
    for (let i = 0; i < 90; i++)
      dab(x + rnd() * w, y + rnd() * h, rr(1, 2), rr(3, 9), "#b3a591", rr(0.18, 0.34));
    grain(x, y, w, h, 3800, 0.2);
  };

  clip(R.bark, (x, y, w, h) => barkBase(x, y, w, h, "#817567"));
  clip(R.dark, (x, y, w, h) => barkBase(x, y, w, h, "#635547"));

  // moss: v = 0.5 of this strip is the underside of a stick
  clip(R.moss, (x, y, w, h) => {
    barkBase(x, y, w, h);
    // damp darkening below
    for (let i = 0; i < 320; i++)
      dab(x + rnd() * w, y + h * (0.5 + (rnd() - 0.5) * 0.66), rr(10, 34), rr(8, 22), "#342f22", 0.13);
    // clumps of soft dabs, patchy along the length
    let cx = x - 20;
    while (cx < x + w) {
      const len = rr(45, 130), cy = y + h * (0.46 + (rnd() - 0.5) * 0.16), spread = h * rr(0.26, 0.36);
      for (let i = 0; i < len * 5.5; i++) {
        const u = rnd() * 2 - 1, v = (rnd() + rnd() + rnd()) / 1.5 - 1;
        const fall = 1 - u * u * 0.7;
        dab(cx + u * len * 0.6 + rr(-6, 6), cy + v * spread * 1.45 * fall + rr(-6, 6), rr(2, 8), rr(2, 6),
          ["#56682c", "#6e7d36", "#848f44", "#475626"][(rnd() * 4) | 0], rr(0.34, 0.7));
      }
      cx += len * rr(0.8, 1.35);
    }
    grain(x, y + h * 0.2, w, h * 0.6, 900, 0.18);
  });

  // bark stripped off in ragged lengths, smooth pale wood under it
  clip(R.peel, (x, y, w, h) => {
    barkBase(x, y, w, h);
    const patch = (u0, u1) => {
      const a = x + u0 * w, b = x + u1 * w;
      const half = (t) => Math.min(1, Math.sin(Math.max(0.03, Math.min(0.97, t)) * Math.PI) * 1.7);
      const vc = 0.17; // top and front of the stick (v wraps)
      const stamp = (col, grow, al, n) => {
        for (let i = 0; i < n; i++) {
          const t = rnd(), px = a + (b - a) * t + rr(-7, 7);
          const edge = 0.8 + 0.3 * Math.sin(t * 17 + u0 * 40) * Math.sin(t * 7 + 2);
          const hw = Math.max(0, h * 0.27 * half(t) * edge + grow);
          const py = vc * h + (rnd() * 2 - 1) * hw;
          for (const wrap of [-h, 0, h]) dab(px, y + py + wrap, rr(5, 13), rr(3, 7), col, al);
        }
      };
      stamp("#43321f", 7, 0.55, 280);
      stamp("#b7996c", 0, 0.9, 460);
      stamp("#c9ae80", -8, 0.4, 140);
      // strands of bark still hanging on, and the grain of the wood
      for (let i = 0; i < 70; i++) {
        const t = rr(0.06, 0.94), py = vc * h + rr(-1, 1) * h * 0.2 * half(t);
        for (const wrap of [-h, 0, h])
          dab(a + (b - a) * t, y + py + wrap, rr(14, 46), rr(0.7, 1.6), rnd() < 0.7 ? "#86673f" : "#dcc597", 0.42);
      }
      for (const end of [a, b])
        for (let i = 0; i < 6; i++) {
          const py = vc * h + rr(-0.22, 0.22) * h, dir = end === a ? 1 : -1;
          for (const wrap of [-h, 0, h]) dab(end + dir * rr(4, 30), y + py + wrap, rr(14, 34), rr(2, 4), "#5a4631", 0.75);
        }
    };
    patch(0.3, 0.54);
    patch(0.69, 0.79);
    grain(x, y, w, h, 1800, 0.14);
  });

  // sawn end: rings, a bark rim, two hairline checks
  clip(R.end, (x, y, w, h) => {
    const cx = x + w / 2, cy = y + h / 2, rad = w / 2;
    g.fillStyle = "#4a3c2f"; g.fillRect(x, y, w, h);
    const disc = (r, col, al = 1) => {
      g.globalAlpha = al; g.fillStyle = col; g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const t = (i / 40) * Math.PI * 2, q = r * (1 + 0.025 * Math.sin(t * 3 + 1) + 0.02 * Math.sin(t * 5));
        g.lineTo(cx + Math.cos(t) * q, cy + Math.sin(t) * q);
      }
      g.fill(); g.globalAlpha = 1;
    };
    disc(rad * 0.86, "#c7a97c");
    disc(rad * 0.62, "#bd9a6c");
    disc(rad * 0.3, "#a7835a");
    for (const r of [0.74, 0.55, 0.44, 0.24, 0.15]) {
      for (let i = 0; i < 110; i++) {
        const t = rnd() * Math.PI * 2, q = rad * r * (1 + 0.025 * Math.sin(t * 3 + 1));
        dab(cx + Math.cos(t) * q, cy + Math.sin(t) * q, rr(4, 9), rr(1.2, 3), "#8c6b45", 0.3, t + Math.PI / 2);
      }
    }
    dab(cx + 4, cy - 3, 9, 8, "#6e5033", 0.8);
    for (let i = 0; i < 300; i++)
      dab(x + rnd() * w, y + rnd() * h, rr(6, 20), rr(6, 16), rnd() < 0.5 ? "#8d7256" : "#e0c699", 0.09);
    g.fillStyle = "#5d442c";
    for (const t of [0.7, 3.9]) {
      g.beginPath();
      g.moveTo(cx + Math.cos(t - 0.025) * rad * 0.85, cy + Math.sin(t - 0.025) * rad * 0.85);
      g.lineTo(cx + Math.cos(t + 0.025) * rad * 0.85, cy + Math.sin(t + 0.025) * rad * 0.85);
      g.lineTo(cx + Math.cos(t + 0.12) * rad * 0.2, cy + Math.sin(t + 0.12) * rad * 0.2);
      g.fill();
    }
    grain(x, y, w, h, 700, 0.18);
  });

  // split pale wood: long fibres
  clip(R.wood, (x, y, w, h) => {
    g.fillStyle = "#bfa278"; g.fillRect(x, y, w, h);
    for (let i = 0; i < 170; i++)
      dab(x + rnd() * w, y + rnd() * h, rr(24, 90), rr(1, 3.4), rnd() < 0.55 ? "#836642" : "#dcc599", rr(0.2, 0.5));
    grain(x, y, w, h, 600, 0.18);
  });

  // twisted twine
  clip(R.string, (x, y, w, h) => {
    g.fillStyle = "#b8a276"; g.fillRect(x, y, w, h);
    for (let px = x - h; px < x + w; px += rr(11, 17)) {
      for (let k = 0; k < 14; k++) {
        const t = k / 13;
        dab(px + t * h * 0.7, y + t * h, rr(3, 5), 5, "#6d5a3b", 0.34);
        dab(px + t * h * 0.7 + 7, y + t * h, 3, 4, "#dac89c", 0.25);
      }
    }
    for (let i = 0; i < 70; i++) dab(x + rnd() * w, y + rnd() * h, rr(10, 40), rr(6, 16), "#5e5138", 0.14);
    g.fillStyle = "rgba(60,46,28,0.35)"; g.fillRect(x, y, w, 8); g.fillRect(x, y + h - 8, w, 8);
  });

  // two dry leaves on a clear ground; stalk at the left
  for (const [region, col, dark] of [[R.leafA, "#96713f", "#5f4325"], [R.leafB, "#82633c", "#4f3a22"]]) {
    g.clearRect(region[0], region[1], region[2], region[3]);
    clip(region, (x, y, w, h) => {
      const m = y + h / 2;
      g.save();
      g.beginPath();
      g.moveTo(x + 26, m);
      g.bezierCurveTo(x + 55, m - 92, x + 140, m - 104, x + 172, m - 58);
      g.lineTo(x + 192, m - 60);
      g.quadraticCurveTo(x + 200, m - 24, x + 236, m - 8);
      g.quadraticCurveTo(x + 205, m + 20, x + 196, m + 50);
      g.lineTo(x + 166, m + 46);
      g.bezierCurveTo(x + 130, m + 100, x + 52, m + 76, x + 26, m);
      g.closePath();
      g.fillStyle = col; g.fill();
      g.clip();
      for (let i = 0; i < 130; i++)
        dab(x + rnd() * w, y + rnd() * h, rr(6, 26), rr(5, 18), [dark, "#b38d52", "#6e5530"][(rnd() * 3) | 0], 0.2);
      grain(x, y, w, h, 500, 0.2);
      g.strokeStyle = dark; g.lineCap = "round"; g.globalAlpha = 0.8;
      g.lineWidth = 5; g.beginPath(); g.moveTo(x + 26, m); g.quadraticCurveTo(x + 130, m - 8, x + 232, m - 8); g.stroke();
      g.lineWidth = 2.5;
      for (const [bx, dy] of [[64, -52], [78, 46], [112, -62], [126, 50], [160, -44], [172, 30]]) {
        g.beginPath(); g.moveTo(x + bx, m - 4); g.quadraticCurveTo(x + bx + 22, m + dy * 0.45, x + bx + 42, m + dy); g.stroke();
      }
      g.restore();
      g.fillStyle = dark; g.fillRect(x + 4, m - 4, 28, 8);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------------- mesh helpers ---------------- */

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const uvIn = (region, u, v) => [
  (region[0] + 1 + u * (region[2] - 2)) / SIZE,
  1 - (region[1] + 1 + v * (region[3] - 2)) / SIZE,
];

class Build {
  constructor() { this.p = []; this.n = []; this.t = []; }
  vert(q) {
    this.p.push(q.p.x, q.p.y, q.p.z);
    this.n.push(q.n.x, q.n.y, q.n.z);
    this.t.push(q.uv[0], q.uv[1]);
  }
  tri(a, b, c) { this.vert(a); this.vert(b); this.vert(c); }
  // a flat triangle whose face looks toward `out`
  flat(pts, uvs, out) {
    const n = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
    const order = [0, 1, 2];
    if (n.dot(out) < 0) { n.negate(); order.splice(1, 2, 2, 1); }
    for (const i of order) this.vert({ p: pts[i], n, uv: uvs[i] });
  }
  mesh(material, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, material);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// ring frames along a path; angle 0 is the top of the stick
function rings(pts, radii, sides, twist = 0) {
  return pts.map((p, i) => {
    const d = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const ref = Math.abs(d.y) > 0.92 ? V(1, 0, 0) : V(0, 1, 0);
    const side = d.clone().cross(ref).normalize();
    const up = side.clone().cross(d).normalize();
    const out = [];
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2 + twist;
      const n = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
      out.push({ p: p.clone().addScaledVector(n, radii[i]), n, v: k / sides });
    }
    return out;
  });
}

const barkU = (x, shift) => Math.min(1, Math.max(0, 0.02 + ((x + 0.66) / 1.32) * 0.9 + shift));

// tube; if the last radius is 0 the end closes to a point
// `ends` shapes and closes the ends, before the sides are laid, so they stay joined
function tube(b, pts, radii, sides, region, shift, flip = false, ends = null) {
  const rs = rings(pts, radii, sides);
  if (ends) ends(rs);
  const q = (i, k) => ({ p: rs[i][k].p, n: rs[i][k].n, uv: uvIn(region, barkU(rs[i][k].p.x, shift), flip ? 1 - rs[i][k].v : rs[i][k].v) });
  for (let i = 0; i < pts.length - 1; i++) {
    for (let k = 0; k < sides; k++) {
      if (radii[i + 1] === 0) b.tri(q(i, k), q(i, k + 1), q(i + 1, k));
      else {
        b.tri(q(i, k), q(i, k + 1), q(i + 1, k));
        b.tri(q(i + 1, k), q(i, k + 1), q(i + 1, k + 1));
      }
    }
  }
  return rs;
}

// a lopper cut: the end ring slid along the stick into a slant, then capped
function cutCap(b, ring, outward, slant) {
  const sides = ring.length - 1;
  for (let k = 0; k <= sides; k++) {
    const a = (k / sides) * Math.PI * 2;
    ring[k].p.x += slant * Math.cos(a);
  }
  const uv = (k) => {
    const a = (k / sides) * Math.PI * 2;
    return uvIn(R.end, 0.5 + 0.485 * Math.sin(a), 0.5 - 0.485 * Math.cos(a));
  };
  return () => {
    for (let k = 1; k < sides - 1; k++)
      b.flat([ring[0].p, ring[k].p, ring[k + 1].p], [uv(0), uv(k), uv(k + 1)], outward);
  };
}

// a snapped end: a ragged split face with two long slivers standing off it
function splinter(b, sheet, ring, dir, r) {
  const sides = ring.length - 1;
  const centre = V(0, 0, 0);
  for (let k = 0; k < sides; k++) centre.add(ring[k].p);
  centre.divideScalar(sides);
  const jag = [];
  for (let k = 0; k < sides; k++) jag.push((k % 2 ? 0.75 : -0.1) * r * rr(0.7, 1.3));
  for (let k = 0; k <= sides; k++) ring[k].p.addScaledVector(dir, jag[k % sides]);
  const core = centre.clone().addScaledVector(dir, r * 0.6).add(V(0, r * 0.25, 0));
  const uv = (u, v) => uvIn(R.wood, u, v);
  for (let k = 0; k < sides; k++) {
    const p0 = ring[k].p, p1 = ring[k + 1].p;
    b.flat([p0, p1, core], [uv(0.1, k / sides), uv(0.1, (k + 1) / sides), uv(0.9, 0.5)], dir);
  }
  for (const [k, len] of [[0, 2.5], [Math.floor(sides / 2), 1.5]]) {
    const p0 = ring[k].p, p1 = ring[k + 1].p;
    const tip = p0.clone().lerp(p1, 0.3).lerp(centre, 0.1).addScaledVector(dir, r * len);
    sheet.flat([p0.clone(), p0.clone().lerp(p1, 0.7), tip], [uv(0.05, 0.2), uv(0.05, 0.6), uv(0.95, 0.4)],
      p0.clone().sub(centre));
  }
}

/* ---------------- the bundle ---------------- */

export default function make() {
  seed = 20261223;
  const tex = paint();
  const solid = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0 });
  const sheet = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.95, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const wood = new Build(), thin = new Build();

  const YC = 0.158; // axis of the bundle at the ties
  const XA = -0.34, XB = 0.2;

  // [z, y] at the ties (from the axis), radius, look
  const S = [
    // thick
    { z: 0.042, y: 0.070, r: 0.035, k: "snap" },
    { z: -0.052, y: 0.040, r: 0.037, k: "" },
    { z: 0.064, y: -0.010, r: 0.033, k: "peel" },
    { z: -0.012, y: -0.064, r: 0.039, k: "moss" },
    // medium
    { z: 0.047, y: -0.073, r: 0.027, k: "moss" },
    { z: -0.074, y: -0.032, r: 0.028, k: "moss" },
    { z: -0.020, y: 0.090, r: 0.025, k: "peel" },
    { z: 0.004, y: 0.004, r: 0.030, k: "" },
    { z: -0.083, y: 0.012, r: 0.022, k: "" },
    // thin
    { z: 0.092, y: 0.034, r: 0.018, k: "" },
    { z: 0.086, y: -0.050, r: 0.017, k: "moss" },
    { z: 0.010, y: 0.050, r: 0.019, k: "" },
    { z: -0.056, y: -0.073, r: 0.017, k: "moss" },
  ];
  // where each stick ends: cut end x, tip x, and how far it fans out
  const CUT = [-0.60, -0.63, -0.57, -0.64, -0.585, -0.61, -0.55, -0.625, -0.575, -0.535, -0.615, -0.645, -0.58];
  const TIP = [0.0, 0.52, 0.56, 0.47, 0.54, 0.60, 0.50, 0.61, 0.45, 0.53, 0.615, 0.59, 0.55];

  const attach = []; // places for twigs and leaves

  S.forEach((s, i) => {
    const thick = i < 4, small = i >= 9;
    const sides = thick ? 5 : small || i === 7 ? 3 : 4; // 7 is buried, only its ends show
    const region = s.k === "peel" ? R.peel : s.k === "moss" ? R.moss : [1, 9].includes(i) ? R.dark : i % 4 === 3 || i === 0 ? R.dark : R.bark;
    const flip = s.k === "moss" && s.z < 0; // moss reaches round the side that shows
    const shift = s.k === "peel" ? 0 : rr(-0.02, 0.09);
    const r = s.r;
        const at = (x, f, dy = 0, dz = 0) => V(x, YC + s.y * f + dy, s.z * f + dz);
    const bottom = s.y < -0.045;

    const cutX = CUT[i];
    const start = at(cutX, rr(1.22, 1.5), rr(-0.012, 0.012), rr(-0.014, 0.014));
    if (bottom) start.y = r * 0.93;

    const pts = [start, at(XA, 1.0)];
    const radii = [r * 1.04, r];
    if ([2, 6, 9].includes(i)) { // the crooked ones
      pts.push(at(rr(-0.13, 0.0), rr(1.1, 1.22), rr(-0.016, 0.016), rr(-0.02, 0.02)));
      radii.push(r * 0.97);
    }
    pts.push(at(XB, 1.0));
    radii.push(r * 0.9);

    if (s.k === "snap") {
      // breaks just past the second tie; the far half drops, held by a sliver
      const brk = V(0.33, YC + s.y * 1.15 + 0.012, s.z * 1.35);
      pts.push(brk); radii.push(r * 0.86);
      let stub; // the rim of the break, on the standing stick
      tube(wood, pts, radii, sides, region, shift, false, (rs) => {
        stub = rs[rs.length - 1];
        cutCap(wood, rs[0], V(-1, 0, 0), r * 0.3)();
        const d = brk.clone().sub(pts[pts.length - 2]).normalize();
        splinter(wood, thin, rs[rs.length - 1], d, r * 0.86);
      });

      const b0 = brk.clone().add(V(0.03, -0.042, 0.042));
      const b1 = b0.clone().add(V(0.11, -0.125, 0.04));
      const b2 = b0.clone().add(V(0.22, -0.215, 0.025));
      b2.y = Math.max(b2.y, 0.012);
      tube(wood, [b0, b1, b2], [r * 0.86, r * 0.58, 0], 4, R.dark, 0.05, false,
        (fr) => {
          splinter(wood, thin, fr[0], b0.clone().sub(b1).normalize(), r * 0.86);
          // the strip of bark that still holds it, from rim edge to rim edge
          const edge = (ring, to) => {
            let best = 0;
            const d = (k) => ring[k].p.distanceTo(to) + ring[k + 1].p.distanceTo(to);
            for (let k = 1; k < ring.length - 1; k++) if (d(k) < d(best)) best = k;
            return [ring[best].p, ring[best + 1].p];
          };
          const [a0, a1] = edge(stub, b0);
          let [c0, c1] = edge(fr[0], brk);
          if (a0.distanceTo(c0) > a0.distanceTo(c1)) [c0, c1] = [c1, c0];
          const uv = (u, v) => uvIn(R.dark, 0.5 + u * 0.05, v);
          const out = V(0, 0.4, 1);
          thin.flat([a0, a1, c1], [uv(0, 0.3), uv(0, 0.6), uv(1, 0.6)], out);
          thin.flat([a0, c1, c0], [uv(0, 0.3), uv(1, 0.6), uv(1, 0.3)], out);
        });
      attach.push({ p: b1, d: b2.clone().sub(b1).normalize(), tip: b2 });
      return;
    }

    const tipX = TIP[i];
    const tip = at(tipX, rr(1.45, 1.8), rr(-0.02, 0.026), rr(-0.025, 0.025));
    if (bottom) tip.y = r * 0.2 + 0.004;
    if (thick || [4, 5, 9].includes(i)) {
      const knee = pts[pts.length - 1].clone().lerp(tip, rr(0.4, 0.5))
        .add(V(0, bottom ? -0.006 : rr(-0.022, 0.026), rr(-0.026, 0.026)));
      knee.y = Math.max(knee.y, r * 0.6);
      pts.push(knee);
      radii.push(r * 0.48);
    }
    pts.push(tip);
    radii.push(0);

    const slant = r * rr(0.15, 0.38) * (rnd() < 0.5 ? -1 : 1);
    tube(wood, pts, radii, sides, region, shift, flip, (rs) => cutCap(wood, rs[0], V(-1, 0, 0), slant)());
    if (s.y > -0.06) attach.push({ p: pts[pts.length - 2], d: tip.clone().sub(pts[pts.length - 2]).normalize(), tip, i });
  });

  // side twigs off the thin ends
  const twigTips = [];
  let n = 0;
  attach.forEach((a) => {
    if (n >= 6 || a.i === undefined) return;
    const from = a.p.clone().addScaledVector(a.d, rr(0.02, 0.06));
    const sz = Math.sign(a.p.z || 1) * (rnd() < 0.8 ? 1 : -1);
    const dir = V(rr(0.5, 1), rr(-0.05, 0.8), sz * rr(0.25, 0.8)).normalize();
    const len = rr(0.11, 0.17);
    const end = from.clone().addScaledVector(dir, len);
    end.x = Math.min(end.x, 0.64);
    end.z = THREE.MathUtils.clamp(end.z, -0.155, 0.155);
    end.y = Math.min(end.y, 0.322);
    if (n % 2 === 0) {
      const mid = from.clone().lerp(end, 0.55).add(V(0, rr(0.008, 0.02), rr(-0.018, 0.018)));
      mid.y = Math.min(mid.y, 0.31);
      tube(wood, [from, mid, end], [0.0085, 0.0052, 0], 3, R.dark, rr(-0.02, 0.08));
    } else tube(wood, [from, end], [0.0075, 0], 3, R.bark, rr(-0.02, 0.08));
    twigTips.push({ p: end.clone().addScaledVector(dir, -0.022), d: dir }); // the stalk laps the twig
    n++;
  });

  // dry leaves, a few, each one folded along its midrib
  const leaf = (base, dir, len, region, roll) => {
    const d = dir.clone().normalize();
    const side = d.clone().cross(V(0, 1, 0)).normalize();
    const up = side.clone().cross(d).normalize();
    side.applyAxisAngle(d, roll); up.applyAxisAngle(d, roll);
    const P = (u, v, lift) => base.clone().addScaledVector(d, u * len)
      .addScaledVector(side, (v - 0.5) * len).addScaledVector(up, lift * len);
    const uv = (u, v) => uvIn(region, u, v);
    const a = P(0, 0.5, 0), c = P(1, 0.5, -0.08);
    const l = P(0.5, 0.04, 0.17), r = P(0.5, 0.96, 0.11);
    thin.flat([a, l, c], [uv(0, 0.5), uv(0.5, 0.0), uv(1, 0.5)], up);
    thin.flat([a, c, r], [uv(0, 0.5), uv(1, 0.5), uv(0.5, 1.0)], up);
  };
  twigTips.slice(0, 5).forEach((a, k) => {
    const d = V(rr(-0.1, 0.9), rr(-0.75, 0.15), (a.p.z >= 0 || k > 2 ? 1 : -1) * rr(0.05, 0.3)).normalize();
    leaf(a.p, d, rr(0.082, 0.1), k % 2 ? R.leafB : R.leafA, rr(-0.5, 0.5) + (a.p.z >= 0 ? 0.55 : -0.55));
  });

  /* twine */
  const circles = (scale) => S.map((s) => ({ z: s.z * scale, y: s.y * scale, r: s.r * 0.95 }));
  const hull = (x, th, extra) => {
    const dz = Math.sin(th), dy = Math.cos(th);
    let best = -1e9, bz = 0, by = 0;
    for (const c of circles(1)) {
      const h = c.z * dz + c.y * dy + c.r;
      if (h > best) { best = h; bz = c.z + dz * c.r; by = c.y + dy * c.r; }
    }
    return V(x, YC + by + dy * extra, bz + dz * extra);
  };
  const ribbon = (path, normals, width, closed) => {
    let along = 0;
    const count = closed ? path.length : path.length - 1;
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % path.length;
      const seg = path[j].clone().sub(path[i]);
      const L = seg.length();
      const widthAt = (k) => {
        const tg = path[(k + 1) % path.length].clone().sub(path[closed ? (k - 1 + path.length) % path.length : Math.max(0, k - 1)]);
        if (!closed && k === path.length - 1) tg.copy(path[k]).sub(path[k - 1]);
        return tg.cross(normals[k]).normalize().multiplyScalar(width / 2);
      };
      const wi = widthAt(i), wj = widthAt(j);
      const u0 = (along % 0.4) / 0.45, u1 = u0 + Math.min(0.1, L / 0.45);
      along += L;
      const q = (p, nn, u, v) => ({ p, n: nn, uv: uvIn(R.string, u, v) });
      const a = q(path[i].clone().sub(wi), normals[i], u0, 0), b = q(path[i].clone().add(wi), normals[i], u0, 1);
      const c = q(path[j].clone().add(wj), normals[j], u1, 1), d = q(path[j].clone().sub(wj), normals[j], u1, 0);
      // wind so the front face looks outward
      const fn = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
      if (fn.dot(normals[i]) >= 0) { thin.tri(a, b, c); thin.tri(a, c, d); }
      else { thin.tri(a, c, b); thin.tri(a, d, c); }
    }
  };
  const N = 12;
  const loop = (x, slack) => {
    const path = [], normals = [];
    for (let i = 0; i < N; i++) {
      const th = (i / N) * Math.PI * 2;
      const sag = slack * Math.pow((1 - Math.cos(th)) / 2, 1.5); // 0 on top, most below
      const front = Math.max(0, Math.sin(th));
      const p = hull(x + slack * 1.3 * Math.sin(th) + slack * 0.6 * (1 - Math.cos(th)), th,
        0.006 + slack * (0.4 * front + 0.12 * Math.abs(Math.sin(th))));
      p.y -= sag * 1.15 + slack * 0.7 * front;
      p.y = Math.max(p.y, 0.006);
      path.push(p);
      normals.push(V(0, Math.cos(th), Math.sin(th)));
    }
    ribbon(path, normals, 0.017, true);
    return path;
  };
  const tight = loop(XA, 0);
  const loose = loop(XB, 0.062);

  const tail = (from, steps, width) => {
    const path = [from, ...steps.map(([x, y, z]) => from.clone().add(V(x, y, z)))];
    for (const p of path) p.y = Math.max(p.y, 0.005);
    ribbon(path, path.map(() => V(0, 0.35, 1).normalize()), width, false);
  };
  // the tight knot, on the front, with two short ends
  const kA = tight[2].clone().add(V(0, 0, 0.006));
  tail(kA, [[-0.028, -0.028, 0.016], [-0.035, -0.075, 0.018]], 0.014);
  tail(kA, [[0.026, -0.012, 0.018], [0.052, -0.052, 0.022]], 0.014);
  // the slack one has come half undone and trails to the ground
  const kB = loose[3].clone().add(V(0, 0, 0.006));
  tail(kB, [[0.022, -0.07, 0.014], [0.035, -kB.y + 0.006, 0.016], [0.14, -kB.y + 0.005, 0.004]], 0.016);
  tail(kB, [[-0.03, -0.04, 0.03], [-0.04, -0.092, 0.038]], 0.015);

  const group = new THREE.Group();
  group.name = "bundled branches";
  const a = wood.mesh(solid, "branches"), b = thin.mesh(sheet, "twine and leaves");
  group.add(a, b);

  // rest it on the ground, centred
  const box = new THREE.Box3().setFromObject(group);
  const off = V(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  for (const m of [a, b]) m.geometry.translate(off.x, off.y, off.z);
  return group;
}
