import * as THREE from "three";

// Car crusher, 6.0 long x 2.6 deep x 3.4 tall. Built along X with the front at +Z, then turned.
const TEX = 1024;
const PAD = 2;
const TURN = THREE.MathUtils.degToRad(15);

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), fx), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), fx), fy),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), fx), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), fx), fy),
    fz);
}
const fbm = (p, f, o = 0) =>
  noise(p.x * f + o, p.y * f, p.z * f) * 0.55 +
  noise(p.x * f * 2.3, p.y * f * 2.3 + o, p.z * f * 2.3) * 0.3 +
  noise(p.x * f * 5.1, p.y * f * 5.1, p.z * f * 5.1 + o) * 0.15;

// ---------- colours ----------
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const C = {
  ochre: rgb(0x6f6147), plate: rgb(0x685b43), steel: rgb(0x72706a), rod: rgb(0x85827b),
  dark: rgb(0x464641), cavity: rgb(0x2c2b28), iron: rgb(0x5a564f), cover: rgb(0x525a4c),
  pipe: rgb(0x4d4c48), oxide: rgb(0x3d3c3a), rustA: rgb(0x524030), rustB: rgb(0x5d4a39),
  oil: rgb(0x2e2a23), worn: rgb(0x7c7971), dust: rgb(0x96938a), paper: rgb(0xaaa28d),
};
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

function rust(col, amount, p) {
  if (amount <= 0) return col;
  let r = mix(C.rustA, C.rustB, smooth(0.3, 0.7, fbm(p, 4, 17)));
  r = mul(r, 1 - 0.07 * smooth(0.62, 0.82, noise(p.x * 38, p.y * 38, p.z * 38)));
  return mix(col, r, clamp(amount));
}
// one continuous soft band with a ragged upper edge, fading out
function rising(p, h, base, amp) {
  const edge = base + amp * (fbm(p, 1.8, 3) - 0.5) * 2 + 0.05 * (noise(p.x * 19, p.y * 7, p.z * 19) - 0.5);
  return 0.88 * smooth(edge + 0.15, edge - 0.1, h);
}
// thin even pale haze, a little thicker on what faces up
const dust = (col, n) => mix(col, C.dust, n.y > 0.6 ? 0.13 : 0.07);

// ---------- plate frame (crooked by a few degrees, +X end low) ----------
const PLATE = new THREE.Matrix4().makeRotationZ(THREE.MathUtils.degToRad(-3.6)).setPosition(0.55, 1.52, 0);
const PLATE_INV = PLATE.clone().invert();
const CYL_X = [-0.72, 1.82];
const CYL_Z = [0.73, -0.73];

// ---------- painters ----------
function paint(kind, p, n) {
  let c;
  const uneven = 1 + (fbm(p, 1.7, 9) - 0.5) * 0.17;
  switch (kind) {
    case "bed": {
      c = dust(mul(C.ochre, uneven), n);
      if (n.y > 0.6) {
        // deck: the film rises only from the post feet
        let a = 0;
        for (const px of [-1.69, 2.76]) for (const pz of [1.05, -1.05]) {
          const d = Math.hypot(p.x - px, p.z - pz) + 0.14 * (fbm(p, 3.5, 1) - 0.5);
          a = Math.max(a, 0.86 * smooth(0.75, 0.28, d));
        }
        c = rust(c, a, p);
      } else c = rust(c, rising(p, p.y - 0.09, 0.23, 0.09), p);
      break;
    }
    case "skid": c = rust(mul(C.ochre, uneven * 0.8), 0.8, p); break;
    case "post": {
      c = dust(mul(C.ochre, uneven), n);
      c = rust(c, rising(p, p.y - 0.62, 0.4, 0.14), p);
      break;
    }
    case "flange": c = rust(mul(C.ochre, uneven * 0.9), 0.85, p); break;
    case "beam": c = dust(mul(C.ochre, uneven), n); break;
    case "plate": {
      const q = p.clone().applyMatrix4(PLATE_INV);
      c = dust(mul(C.plate, uneven), n);
      // oil film under the cylinders
      let oil = 0;
      for (const cx of CYL_X) for (const cz of CYL_Z) {
        const lx = cx - 0.55;
        if (q.y > 0.255 && n.y > 0.6) {
          const d = Math.hypot(q.x - lx, q.z - cz) + 0.16 * (fbm(p, 4, 31) - 0.5);
          oil = Math.max(oil, 0.82 * smooth(0.62, 0.16, d));
        } else if (cz * q.z > 0 && Math.abs(n.z) > 0.5) {
          const dx = Math.abs(q.x - lx) + 0.14 * (fbm(p, 5, 7) - 0.5);
          oil = Math.max(oil, 0.72 * smooth(0.42, 0.02, dx) * smooth(-0.2, 0.3, q.y + 0.2 * (fbm(p, 6, 2) - 0.5)));
        }
      }
      c = mix(c, C.oil, oil);
      // paint rubbed to steel along the lower edge
      const e = -0.138 + 0.07 * (fbm(p, 4.5, 11) - 0.5) + 0.02 * (noise(p.x * 30, p.y * 30, p.z * 30) - 0.5);
      let w = smooth(e + 0.018, e - 0.018, q.y);
      if (n.y < -0.6) w *= 0.35 + 0.65 * smooth(0.3, 0.05, Math.min(1.91 - Math.abs(q.x), 1.18 - Math.abs(q.z)));
      c = mix(c, mul(C.worn, 0.92 + 0.16 * fbm(p, 9)), 0.92 * w);
      break;
    }
    case "barrel": {
      c = mul(C.steel, uneven);
      const h = p.y - 2.2;
      if (h < 0.11) c = mul(c, 0.86);
      if (Math.abs(h - 0.12) < 0.012) c = mul(c, 0.68);
      if (Math.abs(h - 0.097) < 0.01) c = mul(c, 1.18);
      c = mix(c, C.oil, 0.6 * smooth(0.3, 0.02, h + 0.08 * (fbm(p, 9) - 0.5)));
      break;
    }
    case "rod": {
      c = mul(C.rod, uneven);
      const q = p.clone().applyMatrix4(PLATE_INV);
      c = mix(c, C.oil, 0.62 * Math.max(smooth(0.6, 0.36, q.y), smooth(2.02, 2.2, p.y)));
      break;
    }
    case "boss": c = mix(mul(C.steel, uneven * 0.9), C.oil, 0.45 + 0.25 * fbm(p, 7)); break;
    case "head": c = mul(C.steel, uneven * 0.92); break;
    case "dark": c = mul(C.dark, uneven); break;
    case "cavity": c = mul(C.cavity, uneven * (n.y > 0.5 ? 1.25 : 1)); break;
    case "iron": c = mul(C.iron, uneven); c = mix(c, C.oil, 0.35 * smooth(1.0, 0.68, p.y + 0.2 * (fbm(p, 6) - 0.5))); break;
    case "cover": c = mul(C.cover, uneven); break;
    case "pulley": c = mul(C.rod, uneven * 0.9); break;
    case "pipe": c = mul(C.pipe, uneven * 1.05); break;
    case "exhaust": c = mul(C.oxide, uneven * 1.03); break;
    case "hole": c = mul(C.cavity, 0.8); break;
    case "sign": c = mul(C.paper, 1 + (uneven - 1) * 0.8); break;
    case "signback": c = mul(C.steel, uneven * 0.85); break;
    default: c = [128, 128, 128];
  }
  return c;
}

// ---------- geometry collector with a texture atlas ----------
const meshes = new Map();
const regions = [];
function bucket(name, mat = "paint") {
  if (!meshes.has(name)) meshes.set(name, { pos: [], nrm: [], uv: [], mat });
  return meshes.get(name);
}
function vert(b, p, n, reg, u, v) {
  b.pos.push(p.x, p.y, p.z);
  b.nrm.push(n.x, n.y, n.z);
  b.uv.push([reg, u, v]);
}
function region(wm, hm, dens, map, kind, decal) {
  regions.push({ wm: Math.max(wm, 0.02), hm: Math.max(hm, 0.02), dens, map, kind, decal });
  return regions.length - 1;
}

// planar convex polygon; out = rough outward direction
function face(name, mat, kind, pts, out, opt = {}) {
  const b = bucket(name, mat);
  const P = pts.map((a) => (a.isVector3 ? a.clone() : V(...a)));
  const n = V(0, 0, 0);
  for (let i = 1; i < P.length - 1; i++)
    n.add(P[i].clone().sub(P[0]).cross(P[i + 1].clone().sub(P[0])));
  n.normalize();
  if (n.dot(V(...out)) < 0) { n.negate(); P.reverse(); }
  const U = Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0).cross(n).normalize();
  if (Math.abs(n.y) > 0.9) U.addScaledVector(n, -U.dot(n)).normalize();
  const W = n.clone().cross(U).normalize();
  const us = P.map((p) => p.dot(U)), vs = P.map((p) => p.dot(W));
  const u0 = Math.min(...us), v0 = Math.min(...vs);
  const wm = Math.max(...us) - u0, hm = Math.max(...vs) - v0;
  const base = P[0].clone().addScaledVector(U, u0 - us[0]).addScaledVector(W, v0 - vs[0]);
  const map = (u, v) => ({ p: base.clone().addScaledVector(U, u).addScaledVector(W, v), n });
  const reg = region(wm, hm, opt.dens ?? 100, map, kind, opt.decal);
  regions[reg].edges = opt.edges ?? true;
  for (let i = 1; i < P.length - 1; i++)
    for (const k of [0, i, i + 1]) vert(b, P[k], n, reg, us[k] - u0, vs[k] - v0);
}

// box with chosen faces; m places it
function box(name, mat, kind, x0, x1, y0, y1, z0, z1, skip = "", opt = {}) {
  const m = opt.m;
  const T = (x, y, z) => { const p = V(x, y, z); if (m) p.applyMatrix4(m); return p; };
  const D = (x, y, z) => { const d = V(x, y, z); if (m) d.transformDirection(m); return [d.x, d.y, d.z]; };
  const F = {
    f: [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]],
    b: [[[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1]],
    l: [[[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]],
    r: [[[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0]],
    t: [[[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0]],
    d: [[[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]],
  };
  for (const k in F) {
    if (skip.includes(k)) continue;
    const dens = opt.dens ?? { f: 120, t: 90, r: 80, l: 85, b: 55, d: 35 }[k];
    face(name, mat, kind, F[k][0].map((a) => T(...a)), D(...F[k][1]), { dens, decal: opt.decals?.[k] });
  }
}

// tube along a path: radius per point, smooth round the section
function tube(name, mat, kind, path, radii, sides, opt = {}) {
  const b = bucket(name, mat);
  const P = path.map((a) => (a.isVector3 ? a : V(...a)));
  const R = Array.isArray(radii) ? radii : P.map(() => radii);
  const T = P.map((p, i) => {
    const a = i > 0 ? p.clone().sub(P[i - 1]).normalize() : null;
    const c = i < P.length - 1 ? P[i + 1].clone().sub(p).normalize() : null;
    return a && c ? a.add(c).normalize() : a || c;
  });
  let ref = Math.abs(T[0].y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0);
  const frames = T.map((t) => {
    ref = ref.clone().addScaledVector(t, -ref.dot(t)).normalize();
    return [ref, t.clone().cross(ref).normalize()];
  });
  const len = [0];
  for (let i = 1; i < P.length; i++) len.push(len[i - 1] + P[i].distanceTo(P[i - 1]));
  const L = len[len.length - 1];
  const circ = 2 * Math.PI * Math.max(...R);
  const dir = (i, k) => {
    const a = (k / sides) * Math.PI * 2 + (opt.phase ?? 0);
    return frames[i][0].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames[i][1], Math.sin(a));
  };
  const map = (u, v) => {
    let i = 0;
    while (i < P.length - 2 && v > len[i + 1]) i++;
    const t = clamp((v - len[i]) / (len[i + 1] - len[i] || 1));
    const a = (u / circ) * Math.PI * 2 + (opt.phase ?? 0);
    const n = frames[i][0].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames[i][1], Math.sin(a));
    const r = R[i] + (R[i + 1] - R[i]) * t;
    return { p: P[i].clone().lerp(P[i + 1], t).addScaledVector(n, r), n };
  };
  const reg = region(circ, L, opt.dens ?? 90, map, kind);
  for (let i = 0; i < P.length - 1; i++) {
    const seg = P[i + 1].clone().sub(P[i]);
    for (let k = 0; k < sides; k++) {
      const q = [[i, k], [i, k + 1], [i + 1, k + 1], [i + 1, k]].map(([ii, kk]) => {
        const d = dir(ii, kk);
        const p = P[ii].clone().addScaledVector(d, R[ii]);
        let n = d;
        if (!opt.soft) {
          const dr = R[i + 1] - R[i], l = seg.length();
          n = d.clone().multiplyScalar(l).addScaledVector(seg.clone().normalize(), -dr).normalize();
        }
        return { p, n, u: (kk / sides) * circ, v: len[ii] };
      });
      const tri = [[0, 1, 2], [0, 2, 3]];
      for (const t of tri) for (const j of t) vert(b, q[j].p, q[j].n, reg, q[j].u, q[j].v);
    }
  }
  const cap = (i, out, ck) => {
    const pts = [];
    for (let k = 0; k < sides; k++) pts.push(P[i].clone().addScaledVector(dir(i, k), R[i]));
    face(name, mat, ck, pts, [out.x, out.y, out.z], { dens: 80, edges: false });
  };
  if (opt.capStart) cap(0, T[0].clone().negate(), opt.capStart === true ? kind : opt.capStart);
  if (opt.capEnd) cap(P.length - 1, T[P.length - 1], opt.capEnd === true ? kind : opt.capEnd);
}

// ---------- decals ----------
function ink(ctx, text, x, y, size, color, maxW, alpha = 0.85) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px Arial, Helvetica, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const w = ctx.measureText(text).width;
  ctx.translate(x, y);
  if (maxW && w > maxW) ctx.scale(maxW / w, 1);
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
// a groove or rib: soft dark line with a light line beside it
function groove(ctx, x0, y0, x1, y1, d) {
  const v = x0 === x1;
  const w = Math.max(1, d * 0.014);
  ctx.fillStyle = "rgba(30,24,14,0.42)";
  ctx.fillRect(x0, y0, v ? w : x1 - x0, v ? y1 - y0 : w);
  ctx.fillStyle = "rgba(235,222,190,0.2)";
  ctx.fillRect(v ? x0 + w : x0, v ? y0 : y0 + w, v ? w : x1 - x0, v ? y1 - y0 : w);
}
function bolt(ctx, x, y, r) {
  ctx.fillStyle = "rgba(25,20,12,0.5)";
  ctx.beginPath(); ctx.arc(x + r * 0.25, y + r * 0.35, r, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(190,180,155,0.45)";
  ctx.beginPath(); ctx.arc(x - r * 0.1, y - r * 0.15, r * 0.72, 0, 7); ctx.fill();
}
function louvres(ctx, x, y, w, h, count) {
  ctx.fillStyle = "rgba(160,158,146,0.35)";
  ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  ctx.fillStyle = "#282724";
  ctx.fillRect(x, y, w, h);
  const step = h / count;
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = "#55544e";
    ctx.fillRect(x + 2, y + i * step + step * 0.12, w - 4, step * 0.5);
    ctx.fillStyle = "rgba(175,172,160,0.5)";
    ctx.fillRect(x + 2, y + i * step + step * 0.12, w - 4, Math.max(1, step * 0.13));
  }
}

// ---------- the machine ----------
function build() {
  meshes.clear();
  regions.length = 0;

  // bed: thick slab with small top bevel
  const prof = [[0.09, 1.3], [0.52, 1.3], [0.55, 1.27], [0.55, -1.27], [0.52, -1.3], [0.09, -1.3]];
  const outs = [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 1, -1], [0, 0, -1], [0, -1, 0]];
  const bedFront = (ctx, x, y, w, h) => {
    const d = w / 6;
    for (const m of [1.08, 1.55, 2.6, 3.65, 4.7]) groove(ctx, x + m * d, y + 2, x + m * d, y + h - 2, d);
    for (let m = 0.2; m < 6; m += 0.52) bolt(ctx, x + m * d + (m > 3 ? 7 : 0), y + h * 0.2, d * 0.022);
  };
  const bedTop = (ctx, x, y, w, h) => {
    const d = w / 6;
    for (const m of [1.15, 2.5, 3.85, 5.2]) groove(ctx, x + m * d, y + 3, x + m * d, y + h - 3, d);
    groove(ctx, x + 1.15 * d, y + h / 2, x + w - 3, y + h / 2, d);
  };
  for (let i = 0; i < 6; i++) {
    const [y0, z0] = prof[i], [y1, z1] = prof[(i + 1) % 6];
    face("frame", "paint", "bed", [[-3, y0, z0], [3, y0, z0], [3, y1, z1], [-3, y1, z1]], outs[i],
      { dens: [130, 90, 80, 50, 55, 20][i], decal: i === 0 ? bedFront : i === 2 ? bedTop : null });
  }
  for (const s of [-1, 1])
    face("frame", "paint", "bed", prof.map(([y, z]) => [3 * s, y, z]), [s, 0, 0], { dens: 80 });
  for (const x of [-2.55, 0.1, 2.6])
    box("frame", "paint", "skid", x - 0.2, x + 0.2, 0, 0.09, -1.2, 1.2, "t", { dens: 45 });

  // posts: chamfered square, fat
  const h = 0.21, c = 0.05;
  const oct = [[-h + c, h], [h - c, h], [h, h - c], [h, -h + c], [h - c, -h], [-h + c, -h], [-h, -h + c], [-h, h - c]];
  const PX = [-1.69, 2.76], PZ = [1.05, -1.05];
  for (const px of PX) for (const pz of PZ) {
    for (let i = 0; i < 8; i++) {
      const [ax, az] = oct[i], [bx, bz] = oct[(i + 1) % 8];
      const front = pz > 0 && i <= 1;
      face("frame", "paint", "post",
        [[px + ax, 0.55, pz + az], [px + bx, 0.55, pz + bz], [px + bx, 2.72, pz + bz], [px + ax, 2.72, pz + az]],
        [ax + bx, 0, az + bz], {
          dens: front ? 110 : pz > 0 ? 70 : 48,
          decal: i % 2 === 0 ? (ctx, x, y, w, hh) => {
            const d = hh / 2.17;
            groove(ctx, x + 1, y + 0.2 * d, x + w - 1, y + 0.2 * d, d);
          } : null,
        });
    }
    const s = Math.sign(pz);
    box("frame", "paint", "flange", px - 0.26, px + 0.26, 0.55, 0.64, Math.min(s * 0.8, s * 1.27), Math.max(s * 0.8, s * 1.27), "d", { dens: 70 });
    // gusset under the top beam
    const ix = px < 0 ? px + h : px - h, dx = px < 0 ? 0.42 : -0.42;
    const tri = (z) => [[ix, 2.72, z], [ix + dx, 2.72, z], [ix, 2.3, z]];
    face("frame", "paint", "beam", tri(pz + 0.05), [0, 0, 1], { dens: pz > 0 ? 100 : 40 });
    face("frame", "paint", "beam", tri(pz - 0.05), [0, 0, -1], { dens: 45 });
    face("frame", "paint", "beam",
      [[ix + dx, 2.72, pz - 0.05], [ix + dx, 2.72, pz + 0.05], [ix, 2.3, pz + 0.05], [ix, 2.3, pz - 0.05]],
      [Math.sign(dx), -1, 0], { dens: 50 });
  }

  // top frame
  const topFront = (ctx, x, y, w, hh) => {
    const d = w / 4.87;
    for (const m of [0.42, 4.45]) groove(ctx, x + m * d, y + 2, x + m * d, y + hh - 2, d);
    for (let m = 0.1; m < 4.87; m += 0.3) if (m < 1.25 || m > 3.65) bolt(ctx, x + m * d, y + hh * 0.18, d * 0.02);
    ink(ctx, "DANGER  \u2022  KEEP CLEAR", x + w * 0.505, y + hh * 0.56, hh * 0.56, "#2c2923", w * 0.46, 0.86);
  };
  box("frame", "paint", "beam", -1.9, 2.97, 2.72, 3.15, 0.84, 1.26, "", { decals: { f: topFront } });
  box("frame", "paint", "beam", -1.9, 2.97, 2.72, 3.15, -1.26, -0.84, "", { dens: 55 });
  for (const [x, w] of [[-1.71, 0.38], [-0.72, 0.4], [0.55, 0.2], [1.82, 0.4], [2.78, 0.38]])
    box("frame", "paint", "beam", x - w / 2, x + w / 2, 2.76, 3.11, -0.84, 0.84, "fb", { dens: 65 });

  // press plate
  const rect = (y, hx, hz) => [[-hx, y, hz], [hx, y, hz], [hx, y, -hz], [-hx, y, -hz]]
    .map((a) => V(...a).applyMatrix4(PLATE));
  const rings = [rect(-0.2, 1.87, 1.14), rect(-0.155, 1.91, 1.18), rect(-0.03, 1.91, 1.18), rect(-0.03, 1.83, 1.05), rect(0.26, 1.83, 1.05)];
  const sideOut = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const out = [...sideOut[i]];
    if (r === 0) out[1] = -1;
    if (r === 2) { out[0] *= 0.01; out[2] *= 0.01; out[1] = 1; }
    face("press_plate", "paint", "plate", [rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i]], out,
      { dens: i === 0 ? 125 : i === 2 ? 50 : 75, edges: r !== 0 });
  }
  face("press_plate", "paint", "plate", rings[4], [0, 1, 0], {
    dens: 85,
    decal: (ctx, x, y, w, hh) => {
      const d = w / 3.66;
      for (const m of [0.95, 1.83, 2.71]) groove(ctx, x + m * d, y + 3, x + m * d, y + hh - 3, d);
    },
  });
  face("press_plate", "paint", "plate", rings[0], [0, -1, 0], { dens: 30 });
  // stiffener ribs, front and back
  const rib = (x, s) => {
    const a = 0.065;
    const P = (px, y, z) => V(px, y, s * z).applyMatrix4(PLATE);
    const d = (x2, y2, z2) => { const v = V(x2, y2, z2 * s).transformDirection(PLATE); return [v.x, v.y, v.z]; };
    const opt = { dens: s > 0 ? 110 : 45 };
    face("press_plate", "paint", "plate", [P(x - a, -0.03, 1.17), P(x + a, -0.03, 1.17), P(x + a, 0.26, 1.09), P(x - a, 0.26, 1.09)], d(0, 0.3, 1), opt);
    face("press_plate", "paint", "plate", [P(x - a, 0.26, 1.09), P(x + a, 0.26, 1.09), P(x + a, 0.26, 1.05), P(x - a, 0.26, 1.05)], d(0, 1, 0), opt);
    for (const e of [-1, 1])
      face("press_plate", "paint", "plate", [P(x + e * a, -0.03, 1.05), P(x + e * a, -0.03, 1.17), P(x + e * a, 0.26, 1.09), P(x + e * a, 0.26, 1.05)], d(e, 0, 0), opt);
  };
  for (const x of [-1.7, -0.84, 0, 0.84, 1.7]) rib(x, 1);
  for (const x of [-0.84, 0.84]) rib(x, -1);

  // cylinders: barrel, rod, clevis block on the plate, square head on top
  for (const cx of CYL_X) for (const cz of CYL_Z) {
    const fr = cz > 0 ? 1 : 0.55;
    tube("cylinders", "steel", "barrel", [[cx, 2.2, cz], [cx, 2.76, cz]], 0.17, 12, { capStart: true, dens: 100 * fr });
    box("press_plate", "steel", "boss", cx - 0.55 - 0.16, cx - 0.55 + 0.16, 0.26, 0.37, cz - 0.16, cz + 0.16, "d", { m: PLATE, dens: 65 * fr });
    const top = V(cx - 0.55, 0.37, cz).applyMatrix4(PLATE);
    const at = V(cx, top.y + (cx - top.x) * Math.tan(THREE.MathUtils.degToRad(-3.6)) - 0.012, cz);
    tube("rods", "steel", "rod", [at, V(cx, 2.22, cz)], 0.1, 10, { dens: 100 * fr });
    box("cylinders", "steel", "head", cx - 0.17, cx + 0.17, 3.11, 3.32, cz - 0.17, cz + 0.17, "d", {
      dens: 70 * fr,
      decals: { t: (ctx, x, y, w, hh) => { for (const a of [0.17, 0.83]) for (const b of [0.17, 0.83]) bolt(ctx, x + a * w, y + b * hh, w * 0.08); } },
    });
  }

  // engine housing on the -X end
  const X0 = -3.0, X1 = -1.93, ZH = 1.14, YT = 2.15, YB = 0.55;
  const DX0 = -2.83, DX1 = -2.11, DY0 = 0.66, DY1 = 1.74, ZI = 0.4;
  const H = "engine_housing";
  const quad = (x0, x1, y0, y1, opt) => face(H, "paint", "dark", [[x0, y0, ZH], [x1, y0, ZH], [x1, y1, ZH], [x0, y1, ZH]], [0, 0, 1], { dens: 130, edges: false, ...opt });
  quad(X0, X1, YB, DY0);
  quad(X0, X1, DY1, 2.07, {
    decal: (ctx, x, y, w, hh) => louvres(ctx, x + w * 0.19, y + hh * 0.18, w * 0.62, hh * 0.66, 4),
  });
  quad(X0, DX0, DY0, DY1, {
    decal: (ctx, x, y, w, hh) => { for (const b of [0.06, 0.94]) bolt(ctx, x + w * 0.45, y + hh * b, w * 0.11); },
  });
  quad(DX1, X1, DY0, DY1, {
    decal: (ctx, x, y, w, hh) => {
      for (const b of [0.06, 0.94]) bolt(ctx, x + w * 0.55, y + hh * b, w * 0.1);
      ctx.fillStyle = "rgba(170,162,140,0.75)";
      ctx.fillRect(x + w * 0.14, y + hh * 0.2, w * 0.72, hh * 0.13);
      ink(ctx, "No.", x + w * 0.5, y + hh * 0.235, w * 0.32, "#27251f", w * 0.6);
      ink(ctx, "4", x + w * 0.5, y + hh * 0.29, w * 0.46, "#27251f", w * 0.6);
    },
  });
  face(H, "paint", "dark", [[X0, 2.07, ZH], [X1, 2.07, ZH], [X1, YT, 1.06], [X0, YT, 1.06]], [0, 1, 1], { dens: 90 });
  face(H, "paint", "dark", [[X0, 2.07, -ZH], [X1, 2.07, -ZH], [X1, YT, -1.06], [X0, YT, -1.06]], [0, 1, -1], { dens: 45 });
  face(H, "paint", "dark", [[X0, YT, 1.06], [X1, YT, 1.06], [X1, YT, -1.06], [X0, YT, -1.06]], [0, 1, 0], {
    dens: 75,
    decal: (ctx, x, y, w, hh) => {
      const d = w / 1.07;
      groove(ctx, x + 3, y + hh * 0.42, x + w - 3, y + hh * 0.42, d);
    },
  });
  face(H, "paint", "dark", [[X1, YB, -ZH], [X0, YB, -ZH], [X0, 2.07, -ZH], [X1, 2.07, -ZH]], [0, 0, -1], {
    dens: 55,
    decal: (ctx, x, y, w, hh) => { groove(ctx, x + w / 2, y + 3, x + w / 2, y + hh - 3, w / 1.07); louvres(ctx, x + w * 0.1, y + hh * 0.12, w * 0.32, hh * 0.3, 6); },
  });
  const endShape = (x) => [[x, YB, ZH], [x, 2.07, ZH], [x, YT, 1.06], [x, YT, -1.06], [x, 2.07, -ZH], [x, YB, -ZH]];
  face(H, "paint", "dark", endShape(X0), [-1, 0, 0], {
    dens: 100,
    decal: (ctx, x, y, w, hh) => {
      louvres(ctx, x + w * 0.1, y + hh * 0.14, w * 0.8, hh * 0.68, 13);
      ctx.fillStyle = "#4a4944";
      ctx.fillRect(x + w * 0.493, y + hh * 0.14, w * 0.016, hh * 0.68);
      for (const a of [0.05, 0.95]) for (const b of [0.1, 0.5, 0.92]) bolt(ctx, x + w * a, y + hh * b, w * 0.012);
    },
  });
  face(H, "paint", "dark", endShape(X1), [1, 0, 0], { dens: 50 });
  // inside the doorway
  const inside = (pts, out) => face(H, "paint", "cavity", pts, out, { dens: 55, edges: false });
  inside([[DX0, DY0, ZI], [DX1, DY0, ZI], [DX1, DY1, ZI], [DX0, DY1, ZI]], [0, 0, 1]);
  inside([[DX0, DY0, ZI], [DX0, DY0, ZH], [DX0, DY1, ZH], [DX0, DY1, ZI]], [1, 0, 0]);
  inside([[DX1, DY0, ZI], [DX1, DY0, ZH], [DX1, DY1, ZH], [DX1, DY1, ZI]], [-1, 0, 0]);
  inside([[DX0, DY0, ZI], [DX1, DY0, ZI], [DX1, DY0, ZH], [DX0, DY0, ZH]], [0, 1, 0]);
  inside([[DX0, DY1, ZI], [DX1, DY1, ZI], [DX1, DY1, ZH], [DX0, DY1, ZH]], [0, -1, 0]);
  for (const y of [0.82, 1.5])
    box(H, "steel", "head", DX0 - 0.065, DX0 - 0.005, y, y + 0.12, ZH, ZH + 0.035, "b", { dens: 90 });

  // engine block
  box("engine", "steel", "iron", -2.74, -2.2, DY0, 1.2, ZI, 0.96, "bd", { dens: 90,
    decals: { f: (ctx, x, y, w, hh) => { groove(ctx, x + 2, y + hh * 0.3, x + w - 2, y + hh * 0.3, w / 0.54); for (const a of [0.1, 0.9]) for (const b of [0.14, 0.86]) bolt(ctx, x + w * a, y + hh * b, w * 0.035); } } });
  box("engine", "steel", "cover", -2.68, -2.26, 1.2, 1.38, 0.52, 0.9, "bd", { dens: 90,
    decals: { f: (ctx, x, y, w, hh) => { for (const a of [0.2, 0.5, 0.8]) bolt(ctx, x + w * a, y + hh * 0.5, w * 0.04); } } });
  tube("engine", "steel", "pulley", [[-2.47, 0.93, 0.96], [-2.47, 0.93, 1.04]], 0.17, 10, { capEnd: true, dens: 90 });
  regions[regions.length - 1].decal = (ctx, x, y, w, hh) => bolt(ctx, x + w / 2, y + hh / 2, w * 0.17);
  tube("engine", "steel", "pipe", [[-2.36, 1.38, 0.72], [-2.36, 1.53, 0.76], [-2.17, 1.56, 0.82], [-2.11, 1.56, 0.82]], 0.055, 4, { soft: true });
  tube("engine", "steel", "iron", [[-2.6, 1.3, 0.9], [-2.66, 1.24, 1.02], [-2.74, 1.02, 1.02], [-2.77, 0.66, 0.98]], 0.045, 4, { soft: true });

  // exhaust stack with muffler and turned tip
  tube("exhaust", "steel", "exhaust",
    [[-2.58, 2.15, -0.3], [-2.58, 2.36, -0.3], [-2.58, 2.84, -0.3], [-2.58, 2.93, -0.3], [-2.58, 3.25, -0.3], [-2.74, 3.33, -0.3]],
    [0.075, 0.17, 0.17, 0.075, 0.075, 0.075], 8, { capEnd: "hole", dens: 80 });

  // hydraulic pipes along the top
  for (const s of [1, -1]) {
    const z = 1.02 * s, f = s > 0 ? 1 : 0.55;
    tube("pipes", "steel", "pipe",
      [[-2.02, 2.14, z], [-2.02, 3.11, z], [-1.93, 3.2, z], [1.72, 3.2, z], [1.82, 3.2, z - 0.1 * s], [1.82, 3.2, 0.89 * s]],
      0.045, 4, { soft: true, dens: 60 * f });
    tube("pipes", "steel", "pipe", [[-0.72, 3.2, z], [-0.72, 3.2, 0.89 * s]], 0.045, 4, { soft: true, dens: 60 * f });
  }

  // warning sign on the near post, lower part bent out
  const sx0 = 2.56, sx1 = 2.96, z = 1.266, t = 0.014;
  const tl = [sx0, 2.0, z + t], tr = [sx1, 2.0, z + t];
  const ml = [sx0, 1.62, z + t], mr = [sx1, 1.74, z + t];
  const bl = [sx0 + 0.01, 1.47, z + t + 0.035], br = [sx1 + 0.015, 1.51, z + t + 0.16];
  const lerpW = 0.4, top = 2.0, bot = 1.47;
  const signArt = (ctx, x, y, w, hh, rg) => {
    // one layout over the whole sign, clipped to this piece
    const d = w / rg.wm;
    const X = (m) => x + (sx0 + m - rg.uMin) * d;
    const Y = (py) => y + (rg.vMax - py) * d;
    ctx.fillStyle = "rgba(124,62,52,0.92)";
    ctx.fillRect(X(0.02), Y(top - 0.02), 0.36 * d, 0.1 * d);
    ink(ctx, "DANGER", X(0.2), Y(top - 0.07), 0.08 * d, "#cfc6ae", 0.32 * d, 0.95);
    // wording sits above the fold, the symbol runs across it
    ink(ctx, "CRUSH ZONE", X(0.2), Y(1.832), 0.058 * d, "#2b2822", 0.36 * d, 0.95);
    ink(ctx, "KEEP OUT", X(0.2), Y(1.771), 0.058 * d, "#2b2822", 0.34 * d, 0.95);
    ctx.strokeStyle = "#2b2822"; ctx.lineWidth = 0.016 * d; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(X(0.2), Y(1.695)); ctx.lineTo(X(0.28), Y(1.565)); ctx.lineTo(X(0.12), Y(1.565)); ctx.closePath(); ctx.stroke();
    ink(ctx, "!", X(0.2), Y(1.607), 0.07 * d, "#2b2822", null, 0.95);
  };
  const piece = (pts) => {
    face("warning_sign", "paint", "sign", pts, [0, 0, 1], { dens: 200, decal: signArt });
    const r = regions[regions.length - 1];
    r.uMin = Math.min(...pts.map((p) => p[0]));
    r.vMax = Math.max(...pts.map((p) => p[1]));
    face("warning_sign", "paint", "signback", pts.map((p) => [p[0], p[1], p[2] - t]), [0, 0, -1], { dens: 40 });
  };
  piece([tl, tr, mr, ml]);
  piece([ml, mr, br, bl]);
  const loop = [tl, tr, mr, br, bl, ml];
  const outw = [[0, 1, 0], [1, 0, 0], [1, 0, 0], [0, -1, 0], [-1, 0, 0], [-1, 0, 0]];
  loop.forEach((a, i) => {
    const b = loop[(i + 1) % loop.length];
    face("warning_sign", "paint", "signback", [a, b, [b[0], b[1], b[2] - t], [a[0], a[1], a[2] - t]], outw[i], { dens: 60, edges: false });
  });
}

// ---------- pack and paint the atlas ----------
function pack(scale) {
  const order = regions.map((r, i) => i);
  for (const r of regions) {
    r.w = Math.min(TEX - 2 * PAD, Math.max(3, Math.ceil(r.wm * r.dens * scale)));
    r.h = Math.min(TEX - 2 * PAD, Math.max(3, Math.ceil(r.hm * r.dens * scale)));
    r.turn = r.h > r.w;
    r.bw = (r.turn ? r.h : r.w) + PAD * 2;
    r.bh = (r.turn ? r.w : r.h) + PAD * 2;
  }
  order.sort((a, b) => regions[b].bh - regions[a].bh || regions[b].bw - regions[a].bw);
  // skyline packing
  const sky = new Int32Array(TEX);
  for (const i of order) {
    const r = regions[i];
    let best = 1e9, bx = -1;
    for (let x = 0; x + r.bw <= TEX; x += 2) {
      let y = 0;
      for (let k = x; k < x + r.bw && y < best; k++) if (sky[k] > y) y = sky[k];
      if (y < best) { best = y; bx = x; }
    }
    if (bx < 0 || best + r.bh > TEX) return false;
    r.x = bx + PAD; r.y = best + PAD;
    sky.fill(best + r.bh, bx, bx + r.bw);
  }
  return true;
}

function atlas() {
  let lo = 0.2, hi = 2.5;
  for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (pack(m)) lo = m; else hi = m; }
  pack(lo);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#6f6147";
  ctx.fillRect(0, 0, TEX, TEX);
  for (const r of regions) {
    // paint upright on its own canvas, then place (turned if it packed that way)
    const W = r.w + PAD * 2, H = r.h + PAD * 2;
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const c2 = cv.getContext("2d");
    const img = c2.createImageData(W, H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const u = clamp((i - PAD + 0.5) / r.w) * r.wm;
      const v = (1 - clamp((j - PAD + 0.5) / r.h)) * r.hm;
      const { p, n } = r.map(u, v);
      const col = paint(r.kind, p, n);
      const g = 1 + (hash(i >> 1, j >> 1, r.x * 7 + r.y) - 0.5) * 0.085 + (hash(i, j, 5) - 0.5) * 0.035;
      const o = (j * W + i) * 4;
      img.data[o] = col[0] * g; img.data[o + 1] = col[1] * g; img.data[o + 2] = col[2] * g; img.data[o + 3] = 255;
    }
    c2.putImageData(img, 0, 0);
    if (r.decal) {
      c2.save();
      c2.beginPath(); c2.rect(PAD, PAD, r.w, r.h); c2.clip();
      r.decal(c2, PAD, PAD, r.w, r.h, r);
      c2.restore();
    }
    if (r.edges && r.w > 8 && r.h > 8) {
      c2.fillStyle = "rgba(232,220,192,0.17)";
      c2.fillRect(PAD, PAD, r.w, 1.5);
      c2.fillStyle = "rgba(20,16,10,0.22)";
      c2.fillRect(PAD, PAD + r.h - 1.5, r.w, 1.5);
      c2.fillStyle = "rgba(20,16,10,0.1)";
      c2.fillRect(PAD, PAD, 1.2, r.h);
      c2.fillRect(PAD + r.w - 1.2, PAD, 1.2, r.h);
    }
    ctx.save();
    if (r.turn) {
      ctx.translate(r.x - PAD, r.y - PAD + W);
      ctx.rotate(-Math.PI / 2);
    } else ctx.translate(r.x - PAD, r.y - PAD);
    ctx.drawImage(cv, 0, 0);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  build();
  const map = atlas();
  const mats = {
    paint: new THREE.MeshStandardMaterial({ map, roughness: 0.82, metalness: 0.08, name: "paint" }),
    steel: new THREE.MeshStandardMaterial({ map, roughness: 0.64, metalness: 0.3, name: "steel" }),
  };
  const uvOf = ([reg, u, v]) => {
    const r = regions[reg];
    const a = (u / r.wm) * r.w, b = (1 - v / r.hm) * r.h; // upright pixel position
    const x = r.turn ? r.x + b : r.x + a;
    const y = r.turn ? r.y + r.w - a : r.y + b;
    return [x / TEX, 1 - y / TEX];
  };
  const root = new THREE.Group();
  root.name = "car_crusher";
  const turned = new THREE.Group();
  turned.rotation.y = TURN;
  root.add(turned);
  // one mesh per part
  for (const [name, m] of meshes) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(m.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(m.nrm, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(m.uv.flatMap(uvOf), 2));
    const mesh = new THREE.Mesh(g, mats[m.mat]);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    turned.add(mesh);
  }
  return root;
}
