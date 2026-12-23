// Wood pallet, baseline: the GMA 48 by 40 stringer pallet (12 deck boards, 3 notched stringers), bare pale wood with nails.
// Built from field-guide/probes/wood-pallet/build.js with its sizes written in; the texture painting is copied from there.
import * as THREE from "three";

// Metres. Length (X) 1.219, width (Z) 1.016, height 0.121.
const L = 1.219, W = 1.0160365, H = 0.121;
const T = 0.016, LW = 0.14;                           // board thickness, lead board width
const ST = 0.035, ND = 0.03471, R = 0.0260325;        // stringer thickness, notch depth, notch corner radius
const Y0 = T, Y1 = H - T;                             // the stringers, between the decks
const NOTCH_TOP = Y0 + ND;

// The notch, left of the middle (the other one is its mirror): the detailed notch runs from N0 to N1. Its outer corner here
// starts at the lead board's edge (6 mm further out), so the stringer's bottom left of it is covered and needs no triangles.
const N0 = -0.4635, N1 = -0.2345625, EDGE = -L / 2 + LW, MID_EDGE = -0.2285625;

const ZS = [W / 2 - ST / 2, 0, -(W / 2 - ST / 2)];
const TOP_X = [[-0.6095, -0.4695], [-0.387167, -0.298167], [-0.215833, -0.126833], [-0.0445, 0.0445], [0.126833, 0.215833], [0.298167, 0.387167], [0.4695, 0.6095]];
const BOTTOM_X = [[-0.6095, -0.4695], [-0.2285625, -0.1395625], [-0.0445, 0.0445], [0.1395625, 0.2285625], [0.4695, 0.6095]];

// ---------- Stringer notches ----------
// A corner is a list of points [x, y, nx, ny]; the normals come from the detailed round (straight up the side, straight down
// on the top's flat). `bottom` is where it leaves the stringer's bottom, `side` the detailed notch's side, dir -1 the left corner.
const S = Math.SQRT1_2;
const corners = {
  // two straight pieces: bottom, the middle of the round, the start of the top's flat
  round: (bottom, side, dir) => [[bottom, Y0, -dir, 0], [side - dir * R * (1 - S), NOTCH_TOP - R * (1 - S), -dir * S, -S], [side - dir * R, NOTCH_TOP, 0, -1]],
  // one slant: bottom, top
  slant: (bottom, side, dir) => [[bottom, Y0, -dir, 0], [side - dir * SLANT, NOTCH_TOP, 0, -1]],
};
const SLANT = 0.014;   // how far in from the notch's side a slant reaches the top
// The corners of the half left of the middle, walked left to right: the outer notch's two, then the same mirrored for the
// other notch. `inner` is where the corner nearer the middle starts.
function notchCorners(kind, inner) {
  const left = [corners[kind](EDGE, N0, -1), corners[kind](inner, N1, 1).reverse()];
  const mirror = (c) => c.map(([x, y, nx, ny]) => [-x, y, -nx, ny]).reverse();
  return [...left, ...[...left].reverse().map(mirror)];   // four corners, left to right
}

// ---------- Texture layout (the detailed model's: every face its own spot) ----------
const brokenSpot = [0.905, 0.005, 0.995, 0.495];
function facesOf(pc) {
  const [a0, a1, b0, b1] = pc.box0, [c0, c1] = pc.c;
  const all = {
    capLo: { first: pc.A, second: pc.B, fr: [a0, a1], sr: [b0, b1], fixed: [pc.C, c0] },
    capHi: { first: pc.A, second: pc.B, fr: [a0, a1], sr: [b0, b1], fixed: [pc.C, c1] },
    a0: { first: pc.B, second: pc.C, fr: [b0, b1], sr: [c0, c1], fixed: [pc.A, a0] },
    a1: { first: pc.B, second: pc.C, fr: [b0, b1], sr: [c0, c1], fixed: [pc.A, a1] },
    b0: { first: pc.A, second: pc.C, fr: [a0, a1], sr: [c0, c1], fixed: [pc.B, b0] },
    b1: { first: pc.A, second: pc.C, fr: [a0, a1], sr: [c0, c1], fixed: [pc.B, b1] },
  };
  const out = {};
  for (const [key, f] of Object.entries(all)) out[key] = { ...f, key, piece: pc, grain: f.first === pc.len ? "first" : f.second === pc.len ? "second" : "end" };
  return out;
}
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const rectMap = (rc, f, s) => { f = clamp01(f); s = clamp01(s); return rc.rot ? [rc.u0 + (rc.u1 - rc.u0) * s, rc.v0 + (rc.v1 - rc.v0) * f] : [rc.u0 + (rc.u1 - rc.u0) * f, rc.v0 + (rc.v1 - rc.v0) * s]; };
const uvOn = (face, p) => rectMap(face.rect, (p[face.first] - face.fr[0]) / (face.fr[1] - face.fr[0]), (p[face.second] - face.sr[0]) / (face.sr[1] - face.sr[0]));

function layoutOf(pieces, n) {
  const faces = pieces.flatMap((pc) => Object.values(pc.faces));
  const tops = faces.filter((f) => f.piece.role === "top" && f.key === "capHi").sort((a, b) => a.piece.order - b.piece.order);
  const across = (f) => (f.grain === "first" ? f.sr[1] - f.sr[0] : f.fr[1] - f.fr[0]);
  const gap = 2 / n, total = tops.reduce((s, f) => s + across(f), 0), room = 0.5 - 0.006 - gap * tops.length;
  let v = 0.5 + 0.004;
  for (const f of tops) { const h = (across(f) / total) * room; f.rect = { u0: 0.004, u1: 0.996, v0: v, v1: v + h, rot: f.grain !== "first" }; v += h + gap; }
  const rest = faces.filter((f) => !tops.includes(f)).map((f) => {
    const w = (f.fr[1] - f.fr[0]) * 1000, h = (f.sr[1] - f.sr[0]) * 1000;
    return w >= h ? { f, W: w, H: h, rot: false } : { f, W: h, H: w, rot: true };
  }).sort((a, b) => b.H - a.H || b.W - a.W);
  const region = [0.004, 0.004, brokenSpot[0] - 0.006, 0.496], RW = (region[2] - region[0]) * n, RH = (region[3] - region[1]) * n, g = 2;
  const tryAt = (s) => {
    let x = 0, y = 0, rowH = 0;
    const out = [];
    for (const it of rest) {
      const w = Math.max(1, it.W * s), h = Math.max(1, it.H * s);
      if (w > RW) return null;
      if (x + w > RW) { y += rowH + g; x = 0; rowH = 0; }
      if (y + h > RH) return null;
      out.push([it, x, y, w, h]);
      x += w + g; rowH = Math.max(rowH, h);
    }
    return out;
  };
  let lo = 0.01, hi = 4;
  for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (tryAt(mid)) lo = mid; else hi = mid; }
  for (const [it, x, y, w, h] of tryAt(lo)) it.f.rect = { u0: region[0] + x / n, v0: region[1] + y / n, u1: region[0] + (x + w) / n, v1: region[1] + (y + h) / n, rot: it.rot };
  return faces;
}

// ---------- Painting (the detailed model's) ----------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hexOf = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const scale = (hex, f) => hexOf(rgbOf(hex).map((v) => v * f));
const mix = (a, b, t) => hexOf(rgbOf(a).map((v, i) => v + (rgbOf(b)[i] - v) * t));
const WOOD = "#d8c293", SEED = 7;

function paint(ctx, n, faces, nails) {
  const R2 = (rc, color) => { ctx.fillStyle = color; ctx.fillRect(rc.u0 * n, rc.v0 * n, (rc.u1 - rc.u0) * n, (rc.v1 - rc.v0) * n); };
  ctx.fillStyle = "#2a241d"; ctx.fillRect(0, 0, n, n);
  for (const f of faces) {
    const rand = rng(SEED * 101 + f.piece.order * 13 + f.key.length * 7 + f.piece.role.length);
    const base = scale(WOOD, f.piece.shade * (f.outer ? 1 : 0.6));
    R2(f.rect, base);
    const rc = f.rect, wpx = (rc.u1 - rc.u0) * n, hpx = (rc.v1 - rc.v0) * n;
    const alongU = (f.grain === "first") !== !!rc.rot;
    ctx.globalAlpha = 0.5;
    if (f.grain === "end") {
      ctx.save(); ctx.beginPath(); ctx.rect(rc.u0 * n, rc.v0 * n, wpx, hpx); ctx.clip();
      ctx.strokeStyle = scale(base, 0.72); ctx.lineWidth = 1;
      const cx = rc.u0 * n + wpx * (0.3 + rand() * 0.4), cy = rc.v0 * n - hpx * (0.5 + rand());
      for (let k = 1; k < 8; k++) { ctx.beginPath(); ctx.ellipse(cx, cy, k * Math.max(wpx, hpx) * 0.22, k * Math.max(wpx, hpx) * 0.22, 0, 0, 7); ctx.stroke(); }
      ctx.restore();
    } else {
      const lines = Math.max(2, Math.round((alongU ? hpx : wpx) / 3));
      for (let k = 0; k < lines; k++) {
        ctx.fillStyle = scale(base, 0.8 + rand() * 0.12);
        const o = rand();
        if (alongU) ctx.fillRect(rc.u0 * n, rc.v0 * n + o * hpx, wpx, Math.max(0.6, hpx * 0.015));
        else ctx.fillRect(rc.u0 * n + o * wpx, rc.v0 * n, Math.max(0.6, wpx * 0.015), hpx);
      }
    }
    ctx.globalAlpha = 1;
  }
  const spot = { u0: brokenSpot[0], v0: brokenSpot[1], u1: brokenSpot[2], v1: brokenSpot[3] };
  R2(spot, scale(mix(WOOD, "#f1e4c4", 0.5), 1.05));
  ctx.globalAlpha = 0.5; for (let k = 0; k < 40; k++) R2({ ...spot, u0: spot.u0 + ((spot.u1 - spot.u0) * k) / 40, u1: spot.u0 + ((spot.u1 - spot.u0) * (k + 0.3)) / 40 }, scale(WOOD, 0.8)); ctx.globalAlpha = 1;
  // Nail heads, 8 mm: where each board crosses a stringer, two on a board up to 133 mm wide and three on a wider one.
  for (const { pc, z } of nails) {
    const f = pc.faces[pc.role === "top" ? "capHi" : "capLo"], [x0, x1] = pc.box0, w = x1 - x0, k = w * 1000 <= 133 ? 2 : 3;
    for (let i = 0; i < k; i++) {
      const [u, v] = uvOn(f, [x0 + (w * (i + 0.5)) / k, f.fixed[1], z]);
      const pxPerU = ((f.rect.u1 - f.rect.u0) * n) / ((f.rect.rot ? f.sr[1] - f.sr[0] : f.fr[1] - f.fr[0]) * 1000);
      const pxPerV = ((f.rect.v1 - f.rect.v0) * n) / ((f.rect.rot ? f.fr[1] - f.fr[0] : f.sr[1] - f.sr[0]) * 1000);
      ctx.fillStyle = "#26211c"; ctx.beginPath(); ctx.ellipse(u * n, v * n, Math.max(0.8, 4 * pxPerU), Math.max(0.8, 4 * pxPerV), 0, 0, 7); ctx.fill();
    }
  }
}

// ---------- Geometry ----------
function meshBuilder() {
  const pos = [], nor = [], uv = [];
  return {
    // corners: [[x, y, z], [u, v], [nx, ny, nz]]; turned to face the way of `want`
    tri(a, b, c, want) {
      const e = b[0].map((v, i) => v - a[0][i]), f = c[0].map((v, i) => v - a[0][i]);
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      for (const k of n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0 ? [a, c, b] : [a, b, c]) { pos.push(...k[0]); uv.push(...k[1]); nor.push(...k[2]); }
    },
    quad(a, b, c, d, want) { this.tri(a, b, c, want); this.tri(a, c, d, want); },
    mesh(name, material) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex([...Array(pos.length / 3).keys()]);
      return Object.assign(new THREE.Mesh(g, material), { name });
    },
  };
}

// A deck board: a plain box, 12 triangles, every face seen from somewhere.
function boardMesh(pc, material) {
  const m = meshBuilder(), [x0, x1, z0, z1] = pc.box0, [y0, y1] = pc.c;
  const face = (key, pts, n) => { const c = pts.map((p) => [p, uvOn(pc.faces[key], p), n]); m.quad(...c, n); };
  face("capLo", [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]);
  face("capHi", [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0]);
  face("a0", [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]);
  face("a1", [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0]);
  face("b0", [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1]);
  face("b1", [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
  return m.mesh(pc.name, material);
}

// How far along a corner-to-corner walk its k-th point is, from 0 to 1.
function along(points, k) {
  const length = (n) => points.slice(1, n + 1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0);
  return length(k) / length(points.length - 1);
}

// A stringer: its side outline with two notches, pushed out across its thickness. Its two faces may take different notch
// corners: `lo` for the face toward -Z, `hi` for the one toward +Z. The walls join whatever each has. The stringer's bottom
// under the lead boards is covered, so those two walls are left out.
function stringerMesh(pc, lo, hi, material) {
  const m = meshBuilder(), [z0, z1] = pc.c;
  const inner = lo === "slant" && hi === "slant" ? MID_EDGE : N1;   // a stringer with slants alone starts them at the boards' edges
  const sides = [lo, hi].map((kind) => notchCorners(kind, inner));
  const vertex = (key, p, z, n) => { const v = [...p, z]; return [v, uvOn(pc.faces[key], v), n]; };
  [["capLo", z0, -1], ["capHi", z1, 1]].forEach(([key, z, s], i) => {
    const outline = [[-L / 2, Y0], ...sides[i].flat().map(([x, y]) => [x, y]), [L / 2, Y0], [L / 2, Y1], [-L / 2, Y1]];
    for (const ids of THREE.ShapeUtils.triangulateShape(outline.map(([x, y]) => new THREE.Vector2(x, y)), []))
      m.tri(...ids.map((k) => vertex(key, outline[k], z, [0, 0, s])), [0, 0, s]);
  });
  const at = (key, [x, y, nx, ny], z) => vertex(key, [x, y], z, [nx, ny, 0]);
  const flat = (p, q, key, [nx, ny]) => m.quad(at(key, [...p, nx, ny], z0), at(key, [...q, nx, ny], z0), at(key, [...q, nx, ny], z1), at(key, [...p, nx, ny], z1), [nx, ny, 0]);
  flat([L / 2, Y0], [L / 2, Y1], "a1", [1, 0]);
  flat([L / 2, Y1], [-L / 2, Y1], "b1", [0, 1]);
  flat([-L / 2, Y1], [-L / 2, Y0], "a0", [-1, 0]);
  flat([sides[0][1].at(-1)[0], Y0], [sides[0][2][0][0], Y0], "b0", [0, -1]);   // between the notches, seen between the middle bottom boards
  const [bottomLo, bottomHi] = sides;
  // Each notch: the wall from one face to the other, along its left corner, across its flat top and down its right corner.
  for (const c of [0, 2]) {
    const a = [...bottomLo[c], ...bottomLo[c + 1]], b = [...bottomHi[c], ...bottomHi[c + 1]];
    let i = 0, j = 0;
    const want = (p, q) => [p[2] + q[2], p[3] + q[3], 0];
    while (i < a.length - 1 || j < b.length - 1) {
      if (i < a.length - 1 && j < b.length - 1 && a.length === b.length) {
        m.quad(at("b0", a[i], z0), at("b0", a[i + 1], z0), at("b0", b[j + 1], z1), at("b0", b[j], z1), want(a[i], a[i + 1]));
        i++; j++;
      } else if (j >= b.length - 1 || (i < a.length - 1 && along(a, i + 1) <= along(b, j + 1))) {
        m.tri(at("b0", a[i], z0), at("b0", a[i + 1], z0), at("b0", b[j], z1), want(a[i], a[i + 1])); i++;
      } else {
        m.tri(at("b0", a[i], z0), at("b0", b[j + 1], z1), at("b0", b[j], z1), want(b[j], b[j + 1])); j++;
      }
    }
  }
  return m.mesh(pc.name, material);
}

// ---------- The model ----------
export default function make(step) {
  const pieces = [];
  const piece = (name, role, order, A, B, C, len, c, box0) => pieces.push({ name, role, order, A, B, C, len, c, box0 });
  ZS.forEach((z, i) => piece(`stringer ${i}`, "stringer", i, 0, 1, 2, 0, [z - ST / 2, z + ST / 2], [-L / 2, L / 2, Y0, Y1]));
  TOP_X.forEach(([x0, x1], i) => piece(`top ${i}`, "top", i, 0, 2, 1, 2, [H - T, H], [x0, x1, -W / 2, W / 2]));
  BOTTOM_X.forEach(([x0, x1], i) => piece(`bottom ${i}`, "bottom", i, 0, 2, 1, 2, [0, T], [x0, x1, -W / 2, W / 2]));
  for (const pc of pieces) pc.faces = facesOf(pc);

  const faces = layoutOf(pieces, 1024);
  // Each board its own shade: neighbours alternate lighter and darker.
  const random = rng(SEED);
  for (const role of ["stringer", "top", "bottom"]) pieces.filter((p) => p.role === role).forEach((pc, i) => (pc.shade = 1 + (i % 2 ? 1 : -1) * (0.03 + random() * 0.07)));
  const bounds = [[-L / 2, L / 2], [0, H], [-W / 2, W / 2]];
  for (const f of faces) f.outer = bounds[f.fixed[0]].some((v) => Math.abs(v - f.fixed[1]) < 1e-6);
  const nails = pieces.filter((p) => p.role !== "stringer").flatMap((pc) => ZS.map((z) => ({ pc, z })));

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  ctx.translate(0, 1024); ctx.scale(1, -1);
  paint(ctx, 1024, faces, nails);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({ map, metalness: 0, roughness: 0.88, name: "wood" });

  // The outer faces of the two outer stringers make the outline: their notch corners stay round, in two pieces. Their inner
  // faces and the whole middle stringer are only seen past those, and take one slant. "under" gives every face the slant.
  const round = step === "under" ? "slant" : "round";
  const faceKinds = [["slant", round], ["slant", "slant"], [round, "slant"]];   // per stringer: the face toward -Z, toward +Z
  const group = new THREE.Group();
  group.name = "wood pallet";
  for (const pc of pieces) group.add(pc.role === "stringer" ? stringerMesh(pc, ...faceKinds[pc.order], material) : boardMesh(pc, material));
  // The detailed model's empty markers on each notch, so the name can still be found.
  [N0 + N1, -(N0 + N1)].forEach((x, side) => ZS.forEach((z, i) => {
    const mark = new THREE.Object3D();
    mark.name = `notch ${i * 2 + side}`;
    mark.position.set(x / 2, Y0 + ND / 2, z);
    group.add(mark);
  }));
  return group;
}
