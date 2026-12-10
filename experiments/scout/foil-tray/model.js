import * as THREE from "three";

// Foil tray: a takeout pan, 220 x 160 x 50 mm, one long side crushed in, one corner of
// the rim bent up, a bite torn out of the crushed rim. Flat shaded, 14 points per ring.

export default function make() {
  const S = 512;
  let seed = 90210;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rr = (a, b) => a + (b - a) * rnd();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (ix, iy, s) => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  const vnoise = (x, y, s) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, s, o = 4) => {
    let a = 0.5, f = 1, t = 0, n = 0;
    for (let i = 0; i < o; i++) { t += a * vnoise(x * f, y * f, s + i * 17); n += a; a *= 0.5; f *= 2.03; }
    return t / n;
  };

  // ------------------------------------------------------------------ outline rings
  const N = 14;
  const outline = (hx, hz, c) => {
    const p = [[hx, -hz + c], [hx, 0], [hx, hz - c]];            // 0..2   +X side
    const k = hx - c;
    for (const f of [1, 0.5, 0, -0.5, -1]) p.push([k * f, hz]);   // 3..7   +Z side (crushed one, 5 points)
    p.push([-hx, hz - c], [-hx, 0], [-hx, -hz + c]);              // 8..10  -X side
    for (const f of [-1, 0, 1]) p.push([k * f, -hz]);             // 11..13 -Z side
    return p;
  };
  const defs = {
    A: { hx: 0.0775, hz: 0.0475, c: 0.015, y: 0.0015 }, // inner floor edge
    B: { hx: 0.1035, hz: 0.0735, c: 0.0245, y: 0.05 },  // rim, inner edge
    C: { hx: 0.11, hz: 0.08, c: 0.0265, y: 0.05 },      // rim, outer edge
    D: { hx: 0.1085, hz: 0.0785, c: 0.0262, y: 0.045 }, // rim lip, lower edge
    E: { hx: 0.0795, hz: 0.0495, c: 0.016, y: 0 },       // outer foot on the ground
  };
  // normalised distance round the perimeter, shared by every ring so the strips line up
  const sRef = (() => {
    const p = outline(defs.C.hx, defs.C.hz, defs.C.c);
    const s = [0];
    for (let i = 1; i <= N; i++) {
      const a = p[i - 1], b = p[i % N];
      s.push(s[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    return s.map((v) => v / s[N]);
  })();

  // damage: crushed +Z side, bent-up corner (+X,-Z), a few small dents
  const jit = Array.from({ length: N }, () => rr(-0.0011, 0.0011));
  const CR = [0, 0, 0, 0.3, 0.8, 1, 0.62, 0.18, 0, 0, 0, 0, 0, 0];
  const BEND = { 12: 0.22, 13: 1, 0: 0.8, 1: 0.2 };
  const deform = (key, i) => {
    let dx = 0, dy = 0, dz = 0;
    const w = CR[i];
    if (w && (key === "B" || key === "C" || key === "D")) {
      dz = -(key === "B" ? 0.029 : key === "C" ? 0.032 : 0.031) * w;
      dy = -(key === "B" ? 0.014 : key === "C" ? 0.011 : 0.016) * w;
      dx = (i - 5) * 0.0025 * w;
    } else if (w && key === "A") { dz = -0.008 * w; dy = 0.0025 * w; dx = (i - 5) * 0.0015 * w; }
    else if (w && key === "E") dz = -0.003 * w;
    const b = BEND[i];
    if (b) {
      if (key === "C") { dy += 0.021 * b; dx += 0.006 * b; dz -= 0.006 * b; }
      if (key === "D") { dy += 0.0235 * b; dx += 0.006 * b; dz -= 0.006 * b; }
      if (key === "B") dy += 0.007 * b;
    }
    // small dents elsewhere
    if (i === 9 && (key === "B" || key === "C" || key === "D")) { dx += 0.005; dy -= 0.004; }
    if (i === 12 && (key === "B" || key === "C" || key === "D")) { dz += 0.0035; dy -= 0.003; }
    if (key === "B" || key === "C" || key === "D") dy += jit[i];
    if (key === "A") { dy += jit[i] * 0.5; }
    return [dx, dy, dz];
  };

  const rings = {};
  for (const key of Object.keys(defs)) {
    const R = defs[key];
    rings[key] = outline(R.hx, R.hz, R.c).map((q, i) => {
      const b = [q[0], R.y, q[1]];
      const d = deform(key, i);
      return { b, p: [b[0] + d[0], b[1] + d[1], b[2] + d[2]], i };
    });
  }

  // ------------------------------------------------------------------ texture layout (512 x 512)
  const PERIM = 740;
  const REG = {
    floor: { x: 0, y: 0, w: 384, h: 256, mw: 180, mh: 120, kind: "in" },
    under: { x: 384, y: 0, w: 128, h: 85, mw: 180, mh: 120, kind: "out" },
    spare: { x: 384, y: 85, w: 128, h: 171, mw: 60, mh: 80, kind: "out" },
    iwall: { x: 0, y: 256, w: 512, h: 96, mw: PERIM, mh: 52, kind: "in" },
    rim: { x: 0, y: 352, w: 512, h: 20, mw: PERIM, mh: 6.5, kind: "out" },
    owall: { x: 0, y: 372, w: 512, h: 96, mw: PERIM, mh: 49, kind: "out" },
    lip: { x: 0, y: 468, w: 512, h: 20, mw: PERIM, mh: 5.5, kind: "out" },
    pad: { x: 0, y: 488, w: 512, h: 24, mw: PERIM, mh: 12, kind: "out" },
  };
  const uvPx = (px, py) => [px / S, 1 - py / S];
  const stripX = (s) => 2 + s * 508;

  // ------------------------------------------------------------------ geometry
  const P = [], UV = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const tri = (a, b, c, ua, ub, uc, want) => {
    const n = crs(sub(b.b, a.b), sub(c.b, a.b));
    const cx = (a.b[0] + b.b[0] + c.b[0]) / 3, cz = (a.b[2] + b.b[2] + c.b[2]) / 3;
    let d;
    if (want === "up") d = n[1];
    else if (want === "down") d = -n[1];
    else if (want === "out") d = n[0] * cx + n[2] * cz;
    else d = -(n[0] * cx + n[2] * cz);
    if (d < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    for (const [v, u] of [[a, ua], [b, ub], [c, uc]]) { P.push(...v.p); UV.push(...uvPx(u[0], u[1])); }
  };
  const band = (tk, bk, y0, y1, want) => {
    const T = rings[tk], B = rings[bk];
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const x0 = stripX(sRef[i]), x1 = stripX(i === N - 1 ? 1 : sRef[j]);
      const Ti = T[i], Tj = T[j], Bi = B[i], Bj = B[j];
      const uTi = [x0, y0], uTj = [x1, y0], uBi = [x0, y1], uBj = [x1, y1];
      if (i % 2 === 0) { tri(Ti, Bi, Bj, uTi, uBi, uBj, want); tri(Ti, Bj, Tj, uTi, uBj, uTj, want); }
      else { tri(Ti, Bi, Tj, uTi, uBi, uTj, want); tri(Tj, Bi, Bj, uTj, uBi, uBj, want); }
    }
  };
  const fan = (key, want, uvf) => {
    const R = rings[key];
    for (let i = 1; i < N - 1; i++) tri(R[0], R[i], R[i + 1], uvf(R[0]), uvf(R[i]), uvf(R[i + 1]), want);
  };
  fan("A", "up", (v) => [(v.b[0] * 1000 + 90) * (384 / 180), (v.b[2] * 1000 + 60) * (256 / 120)]);
  band("B", "A", 256 + 1, 352 - 1, "in");      // inside wall
  band("B", "C", 352 + 1, 372 - 1, "up");      // flat rim top
  band("C", "D", 468 + 1, 488 - 1, "out");     // rim lip, shows the foil's thickness
  band("D", "E", 372 + 1, 468 - 1, "out");     // outside wall
  fan("E", "down", (v) => [384 + (90 - v.b[0] * 1000) * (128 / 180), (v.b[2] * 1000 + 60) * (85 / 120)]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
  geo.computeVertexNormals();

  // ------------------------------------------------------------------ painting
  const mk = () => { const c = document.createElement("canvas"); c.width = c.height = S; return c; };
  const cvC = mk(), cvH = mk(), cvN = mk();
  const g = cvC.getContext("2d"), hg = cvH.getContext("2d");
  const regionAt = (px, py) => {
    for (const k in REG) { const r = REG[k]; if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return k; }
    return "pad";
  };
  const pitch = (r) => Math.sqrt((r.mw / r.w) * (r.mh / r.h));
  const inReg = (ctx, r, fn) => {
    ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    ctx.translate(r.x, r.y); ctx.scale(r.w / r.mw, r.h / r.mh); fn(); ctx.restore();
  };

  // shared field: where burnt food sits on the floor
  const crustFloor = (mx, my) => {
    const wx = (fbm(mx / 22, my / 22, 81, 3) - 0.5) * 30, wy = (fbm(mx / 22 + 7, my / 22, 83, 3) - 0.5) * 30;
    const n = fbm((mx + wx) / 30, (my + wy) / 30, 71, 4);
    const ex = Math.max(Math.abs(mx - 90) / 86, Math.abs(my - 60) / 56);
    return n + 0.3 * Math.pow(ex, 3) + 0.1;
  };
  const crustWall = (mx, my, v) => fbm(mx / 20, my / 14, 91, 4) + (v - 0.52) * 1.15;

  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  const colOut = (k, mx, my, u, v) => {
    const strip = k !== "under" && k !== "spare" && k !== "pad";
    const big = fbm(mx / 60, my / (strip ? 22 : 60), 11, 4), mid = fbm(mx / 14, my / 14, 23, 3), warm = fbm(mx / 80, my / 80, 31, 3);
    let gr = 136 + (big - 0.5) * 66 + (mid - 0.5) * 26 + (fbm(mx / 70, my / 2.4, 29, 3) - 0.5) * 34;
    if (k === "owall") gr += (0.45 - v) * 40;
    if (k === "rim" || k === "lip") gr += 10;
    let c = [gr * (1 + (warm - 0.5) * 0.18) + 2, gr, gr * (1 - (warm - 0.5) * 0.22) + 5];
    const bl = fbm(mx / 7 + 9, my / 7, 47, 3);
    if (bl > 0.6) c = mix(c, [208, 208, 201], Math.min(1, (bl - 0.6) * 5) * 0.6);   // white bloom
    const pit = fbm(mx / 2.2, my / 2.2, 59, 2);
    if (pit > 0.7) { const t = Math.min(1, (pit - 0.7) * 8) * 0.6; c = mix(c, [48, 46, 44], t); } // pitting
    if (k === "owall") { const t = sstep(0.62, 1, v) * 0.5; c = mix(c, [78, 66, 54], t); }     // dirt along the foot
    if (k === "under") { c = mix(c, [86, 76, 64], 0.38 + (fbm(mx / 25, my / 25, 7, 3) - 0.4) * 0.5); }
    return c;
  };
  const colIn = (k, mx, my, u, v) => {
    let cr, edge = 0;
    if (k === "floor") cr = crustFloor(mx, my); else cr = crustWall(mx, my, v);
    const hi = fbm(mx / 5, my / 5, 101, 3), lo = fbm(mx / 40, my / 40, 103, 3);
    // bare foil inside: darker, greasy brown-grey
    let c = mix([100, 97, 93], [104, 80, 52], clamp((lo - 0.35) * 1.6, 0, 0.7));
    c = mix(c, [76, 72, 68], 0.35 * fbm(mx / 12, my / 12, 105, 3));
    if (cr > 0.46) {
      const t = sstep(0.46, 0.53, cr);
      let crust = mix([34, 24, 18], [96, 64, 34], clamp((hi - 0.3) * 2.0, 0, 1));
      const char = sstep(0.55, 0.7, fbm(mx / 9 + 3, my / 9, 107, 3) + (cr - 0.5) * 0.4);
      crust = mix(crust, [14, 11, 10], char * 0.85);
      const lipEdge = 1 - sstep(0.53, 0.6, cr);
      crust = mix(crust, [20, 14, 10], lipEdge * 0.7);
      c = mix(c, crust, t);
    } else if (cr > 0.38) {
      c = mix(c, [96, 70, 42], 0.5 * sstep(0.38, 0.46, cr));            // tan sauce stain round the crust
    }
    if (k === "iwall") { c = mix(c, [190, 190, 184], sstep(0.62, 0.78, fbm(mx / 7 + 2, my / 5, 109, 3)) * (1 - v) * 0.5); }
    return c;
  };
  const hOutF = (k, mx, my) => 128 + (fbm(mx / 1.6, my / 1.6, 5, 2) - 0.5) * 20 + (fbm(mx / 25, my / 25, 6, 3) - 0.5) * 34;
  const hInF = (k, mx, my, v) => {
    let h = hOutF(k, mx, my);
    const cr = k === "floor" ? crustFloor(mx, my) : crustWall(mx, my, v);
    if (cr > 0.5) h += 18 + sstep(0.5, 0.62, cr) * 34 + (fbm(mx / 3, my / 3, 113, 3) - 0.5) * 70;
    return h;
  };

  // pixel pass
  const imgC = g.createImageData(S, S), imgH = hg.createImageData(S, S);
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
    const k = regionAt(px, py), r = REG[k];
    const mx = ((px - r.x + 0.5) * r.mw) / r.w, my = ((py - r.y + 0.5) * r.mh) / r.h;
    const u = mx / r.mw, v = my / r.mh;
    const c = r.kind === "in" ? colIn(k, mx, my, u, v) : colOut(k, mx, my, u, v);
    const h = r.kind === "in" ? hInF(k, mx, my, v) : hOutF(k, mx, my);
    const grain = (rnd() - 0.5) * 13;
    const i = (py * S + px) * 4;
    imgC.data[i] = clamp(c[0] + grain, 0, 255); imgC.data[i + 1] = clamp(c[1] + grain, 0, 255);
    imgC.data[i + 2] = clamp(c[2] + grain, 0, 255); imgC.data[i + 3] = 255;
    const hh = clamp(h + (rnd() - 0.5) * 8, 0, 255);
    imgH.data[i] = imgH.data[i + 1] = imgH.data[i + 2] = hh; imgH.data[i + 3] = 255;
  }
  g.putImageData(imgC, 0, 0);
  hg.putImageData(imgH, 0, 0);

  // ---- helpers for overlays
  const blob = (ctx, x, y, rx, ry, irr = 0.3, n = 14) => {
    ctx.beginPath();
    const ph = rnd() * 6.28;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832, f = 1 + (vnoise(Math.cos(a) * 1.4 + ph, Math.sin(a) * 1.4 + ph, 3) - 0.5) * 2 * irr;
      const px = x + Math.cos(a) * rx * f, py = y + Math.sin(a) * ry * f;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
  };
  const specks = (ctx, r, density, light, dark) => {
    const p = pitch(r), n = Math.floor(r.w * r.h * density);
    for (let i = 0; i < n; i++) {
      const c = rnd() < 0.5 ? light : dark;
      ctx.fillStyle = `rgba(${c},${c},${c},${rr(0.08, 0.26)})`;
      const s = p * rr(0.5, 1.8);
      ctx.beginPath(); ctx.ellipse(rnd() * r.mw, rnd() * r.mh, s, s * rr(0.6, 1.2), 0, 0, 6.28); ctx.fill();
    }
  };
  const polyline = (ctx, pts) => { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); };
  const scratches = (ctx, r, n, col, a, lenMm) => {
    const p = pitch(r);
    ctx.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const x = rnd() * r.mw, y = rnd() * r.mh, ang = rr(-0.35, 0.35) + (rnd() < 0.3 ? 1.2 : 0), l = rr(0.2, 1) * lenMm;
      ctx.strokeStyle = `rgba(${col},${a * rr(0.5, 1)})`; ctx.lineWidth = p * rr(0.5, 1.1);
      polyline(ctx, [[x, y], [x + Math.cos(ang) * l, y + Math.sin(ang) * l * 0.6]]);
    }
  };

  // creases: long, sharp, at every angle, mostly on the crushed side
  const wrapX = (x) => ((x % PERIM) + PERIM) % PERIM;
  const creases = [];
  const addCreases = (u0, u1, n, lenA, lenB) => {
    for (let i = 0; i < n; i++) {
      let x = (u0 + (u1 - u0) * rnd()) * PERIM, y = rr(2, 46);
      const ang = rr(0, 6.28), len = rr(lenA, lenB);
      const pts = [[x, y]];
      for (let j = 0; j < 3; j++) {
        const a = ang + rr(-0.5, 0.5);
        x += (Math.cos(a) * len) / 3; y += (Math.sin(a) * len * 0.8) / 3;
        pts.push([x, clamp(y, 0.5, 48.5)]);
      }
      creases.push(pts);
    }
  };
  addCreases(sRef[3] - 0.01, sRef[7] + 0.01, 22, 8, 30);
  addCreases(sRef[13] - 0.025, 1.0, 5, 6, 16);
  addCreases(0.0, sRef[1] + 0.02, 5, 6, 16);
  const creaseOn = (ctx, r, mode) => {
    const sy = r.mh / 52;
    for (const pts of creases) {
      const q = pts.map((p) => [p[0], p[1] * sy]);
      const off = (dx, dy) => q.map((p) => [p[0] + dx, p[1] + dy]);
      const p = pitch(r);
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      if (mode === "h") {
        ctx.strokeStyle = "rgba(0,0,0,0.85)"; ctx.lineWidth = p * 1.1; polyline(ctx, q);
        ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = p * 1.0; polyline(ctx, off(p * 1.2, p * 0.9));
      } else {
        ctx.strokeStyle = r.kind === "in" ? "rgba(18,14,10,0.55)" : "rgba(52,44,36,0.5)"; ctx.lineWidth = p * 1.5; polyline(ctx, q);
        ctx.strokeStyle = "rgba(226,226,220,0.4)"; ctx.lineWidth = p * 0.9; polyline(ctx, off(p * 1.3, p * 1.0));
      }
    }
  };

  const sideSpans = [[sRef[0], sRef[2]], [sRef[3], sRef[7]], [sRef[8], sRef[10]], [sRef[11], sRef[13]]];
  const ribs = (ctx, r, inward) => {
    for (const [a, b] of sideSpans) {
      const n = Math.max(2, Math.round(((b - a) * PERIM) / 13));
      for (let i = 0; i < n; i++) {
        const x = (a + ((i + 0.5) / n) * (b - a)) * PERIM;
        const gr = ctx.createLinearGradient(x - 3.5, 0, x + 3.5, 0);
        const col = inward ? "255,255,255" : "255,255,255";
        gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.5, `rgba(${col},0.85)`); gr.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = gr; ctx.fillRect(x - 3.5, r.mh * 0.04, 7, r.mh * 0.92);
        // rib shadow in the colour map
      }
    }
  };

  // ---- height overlays
  const strips = ["iwall", "owall"];
  for (const k of strips) inReg(hg, REG[k], () => {
    ribs(hg, REG[k], k === "iwall");
    creaseOn(hg, REG[k], "h");
    scratches(hg, REG[k], 70, "0,0,0", 0.35, 18);
  });
  for (const k of ["rim", "lip"]) inReg(hg, REG[k], () => { scratches(hg, REG[k], 25, "0,0,0", 0.3, 14); });
  inReg(hg, REG.floor, () => {
    // long pressed ribs in the floor, a few cross ribs
    hg.lineCap = "round";
    for (let i = 0; i < 5; i++) {
      const y = 22 + i * 19;
      const gr = hg.createLinearGradient(0, y - 3, 0, y + 3);
      gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,0.28)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      hg.fillStyle = gr; hg.fillRect(10, y - 3, 160, 6);
    }
    // buckle where the crushed wall pushed the floor
    for (let i = 0; i < 6; i++) {
      const x = rr(40, 140), y0 = rr(86, 108);
      creaseOn_floor(hg, [[x, y0], [x + rr(-12, 12), y0 - rr(8, 22)], [x + rr(-20, 20), y0 - rr(20, 34)]]);
    }
    // dents and scratches
    for (let i = 0; i < 6; i++) {
      const x = rr(20, 160), y = rr(15, 100), rd = rr(6, 14);
      const gr = hg.createRadialGradient(x, y, 0, x, y, rd);
      gr.addColorStop(0, "rgba(0,0,0,0.35)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      hg.fillStyle = gr; hg.fillRect(x - rd, y - rd, rd * 2, rd * 2);
    }
    // cracks in the crust
    hg.strokeStyle = "rgba(0,0,0,0.7)"; hg.lineWidth = 0.5;
    for (let i = 0; i < 70; i++) {
      const x = rr(8, 172), y = rr(8, 112);
      if (crustFloor(x, y) < 0.54) continue;
      let cx = x, cy = y; const pts = [[cx, cy]];
      for (let j = 0; j < 4; j++) { cx += rr(-5, 5); cy += rr(-5, 5); pts.push([cx, cy]); }
      polyline(hg, pts);
    }
    scratches(hg, REG.floor, 50, "0,0,0", 0.3, 26);
  });
  function creaseOn_floor(ctx, pts) {
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(0,0,0,0.8)"; ctx.lineWidth = 0.9; polyline(ctx, pts);
    ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 0.8; polyline(ctx, pts.map((p) => [p[0] + 1.1, p[1] + 0.8]));
  }
  inReg(hg, REG.under, () => {
    // embossed oval stamp and code
    hg.strokeStyle = "rgba(255,255,255,0.55)"; hg.lineWidth = 1.4;
    hg.beginPath(); hg.ellipse(110, 62, 38, 22, 0, 0, 6.28); hg.stroke();
    hg.fillStyle = "rgba(255,255,255,0.5)"; hg.font = "bold 17px sans-serif"; hg.textAlign = "center"; hg.fillText("ALU 38", 110, 68);
    for (let i = 0; i < 4; i++) { const x = 25 + i * 24; hg.beginPath(); hg.arc(x, 100, 5, 0, 6.28); hg.stroke(); }
    // rolled foot ring
    hg.strokeStyle = "rgba(255,255,255,0.4)"; hg.lineWidth = 2.5;
    hg.strokeRect(6, 6, 168, 108);
    scratches(hg, REG.under, 40, "0,0,0", 0.3, 30);
    for (let i = 0; i < 5; i++) {
      const x = rr(15, 165), y = rr(10, 110), rd = rr(8, 18);
      const gr = hg.createRadialGradient(x, y, 0, x, y, rd);
      gr.addColorStop(0, "rgba(0,0,0,0.35)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      hg.fillStyle = gr; hg.fillRect(x - rd, y - rd, rd * 2, rd * 2);
    }
  });

  // ---- colour overlays
  // outside
  for (const k of ["owall", "lip", "rim"]) inReg(g, REG[k], () => {
    const r = REG[k];
    specks(g, r, 0.05, 215, 40);
    // soaked grease spots and burn marks
    const nSp = k === "owall" ? 15 : 4;
    for (let i = 0; i < nSp; i++) {
      const x = rnd() * r.mw, y = rnd() * r.mh, rd = rr(1.5, 5.5);
      blob(g, x, y, rd * 1.6, rd, 0.35);
      g.fillStyle = "rgba(92,62,36,0.45)"; g.fill();
      g.strokeStyle = "rgba(38,28,20,0.55)"; g.lineWidth = pitch(r) * 1.2; g.stroke();
      blob(g, x, y, rd * 0.8, rd * 0.55, 0.3); g.fillStyle = "rgba(24,20,18,0.6)"; g.fill();
    }
    if (k === "owall") {
      // soot smear near the top edge on two sides
      for (const sx of [0.18, 0.52, 0.8]) {
        const x = sx * PERIM + rr(-20, 20);
        const gr = g.createRadialGradient(x, 6, 0, x, 6, 22);
        gr.addColorStop(0, "rgba(22,20,18,0.62)"); gr.addColorStop(1, "rgba(22,20,18,0)");
        g.fillStyle = gr; g.fillRect(x - 22, 0, 44, 30);
      }
    }
    scratches(g, r, k === "owall" ? 90 : 30, "222,222,218", 0.4, 22);
    scratches(g, r, k === "owall" ? 40 : 10, "40,36,32", 0.35, 14);
    // paler, rubbed rim edge
    if (k === "rim") { g.fillStyle = "rgba(220,220,214,0.3)"; g.fillRect(0, r.mh * 0.8, r.mw, r.mh * 0.2); }
    if (k === "lip") { g.fillStyle = "rgba(30,26,22,0.35)"; g.fillRect(0, r.mh * 0.65, r.mw, r.mh * 0.35); }
  });
  inReg(g, REG.owall, () => {
    // pressed ribs: a pale crown with a dark valley beside it
    for (const [a, b] of sideSpans) {
      const n = Math.max(2, Math.round(((b - a) * PERIM) / 13));
      for (let i = 0; i < n; i++) {
        const x = (a + ((i + 0.5) / n) * (b - a)) * PERIM;
        const gr = g.createLinearGradient(x - 3.5, 0, x + 3.5, 0);
        gr.addColorStop(0, "rgba(40,36,32,0.16)"); gr.addColorStop(0.45, "rgba(235,235,230,0.2)"); gr.addColorStop(1, "rgba(40,36,32,0)");
        g.fillStyle = gr; g.fillRect(x - 3.5, 2, 7, 45);
      }
    }
    creaseOn(g, REG.owall, "c");
  });
  inReg(g, REG.rim, () => {
    // grease and burnt drips over the rim at the crushed side
    for (let i = 0; i < 10; i++) {
      const x = rr(sRef[3], sRef[7]) * PERIM, y = rnd() * 6;
      blob(g, x, y, rr(2, 5), rr(1, 2.4), 0.4); g.fillStyle = "rgba(30,22,16,0.55)"; g.fill();
    }
  });
  // inside walls
  inReg(g, REG.iwall, () => {
    const r = REG.iwall;
    specks(g, r, 0.05, 210, 22);
    // tide line of grease at the food's old level, with drips running up the walls
    g.strokeStyle = "rgba(150,100,48,0.5)"; g.lineWidth = 1.6;
    const pts = []; for (let x = 0; x <= PERIM; x += 6) pts.push([x, 52 * (0.46 + (fbm(x / 25, 1, 120, 3) - 0.5) * 0.4)]);
    polyline(g, pts);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * PERIM, y0 = 52 * rr(0.35, 0.75), l = rr(3, 18);
      g.strokeStyle = `rgba(${rnd() < 0.5 ? "88,56,30" : "30,22,16"},${rr(0.3, 0.6)})`; g.lineWidth = rr(0.6, 1.8);
      polyline(g, [[x, y0], [x + rr(-1, 1), y0 - l]]);
    }
    // splatter
    for (let i = 0; i < 90; i++) {
      const x = rnd() * PERIM, y = rr(1, 30), rd = rr(0.4, 1.6);
      g.fillStyle = `rgba(${rnd() < 0.6 ? "58,40,24" : "20,16,14"},${rr(0.4, 0.8)})`; blob(g, x, y, rd, rd * 0.8, 0.3, 8); g.fill();
    }
    scratches(g, r, 60, "205,205,198", 0.3, 16);
    // rib shading
    for (const [a, b] of sideSpans) {
      const n = Math.max(2, Math.round(((b - a) * PERIM) / 13));
      for (let i = 0; i < n; i++) {
        const x = (a + ((i + 0.5) / n) * (b - a)) * PERIM;
        const gr = g.createLinearGradient(x - 3, 0, x + 3, 0);
        gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,245,230,0.10)"); gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr; g.fillRect(x - 3, 2, 6, 48);
      }
    }
    creaseOn(g, r, "c");
  });
  inReg(g, REG.floor, () => {
    const r = REG.floor;
    specks(g, r, 0.05, 190, 14);
    // crumbs and flecks of burnt food
    for (let i = 0; i < 220; i++) {
      const x = rr(6, 174), y = rr(6, 114), rd = rr(0.4, 1.8);
      g.fillStyle = `rgba(${rnd() < 0.5 ? "20,15,12" : "140,98,52"},${rr(0.5, 0.9)})`; blob(g, x, y, rd, rd * 0.8, 0.4, 7); g.fill();
    }
    // old sauce ring marks
    for (let i = 0; i < 4; i++) {
      const x = rr(35, 145), y = rr(25, 95), rd = rr(10, 22);
      g.strokeStyle = "rgba(160,110,56,0.35)"; g.lineWidth = rr(1, 2.4);
      blob(g, x, y, rd, rd * 0.7, 0.3); g.stroke();
    }
    // cracks in the crust
    g.strokeStyle = "rgba(10,8,6,0.8)"; g.lineWidth = 0.5; g.lineCap = "round";
    for (let i = 0; i < 70; i++) {
      const x = rr(8, 172), y = rr(8, 112);
      if (crustFloor(x, y) < 0.54) continue;
      let cx = x, cy = y; const pts = [[cx, cy]];
      for (let j = 0; j < 4; j++) { cx += rr(-5, 5); cy += rr(-5, 5); pts.push([cx, cy]); }
      polyline(g, pts);
    }
    // bare foil scraped by a fork: pale streaks
    scratches(g, r, 70, "210,205,196", 0.4, 30);
    // dark soot near the far edges
    for (const [x, y] of [[8, 8], [172, 12], [10, 112], [168, 108]]) {
      const gr = g.createRadialGradient(x, y, 0, x, y, 30);
      gr.addColorStop(0, "rgba(14,12,10,0.6)"); gr.addColorStop(1, "rgba(14,12,10,0)");
      g.fillStyle = gr; g.fillRect(x - 30, y - 30, 60, 60);
    }
    // creases buckled into the floor next to the crushed wall
    // (painted lightly in colour: bare grey where the crust cracked off)
    g.strokeStyle = "rgba(190,188,180,0.5)"; g.lineWidth = 0.9;
    for (let i = 0; i < 6; i++) {
      const x = rr(40, 140), y0 = rr(86, 108);
      polyline(g, [[x, y0], [x + rr(-12, 12), y0 - rr(8, 22)], [x + rr(-20, 20), y0 - rr(20, 34)]]);
    }
  });
  // underside
  inReg(g, REG.under, () => {
    const r = REG.under;
    specks(g, r, 0.06, 215, 30);
    // dull stamp, mostly worn off
    g.strokeStyle = "rgba(235,235,228,0.4)"; g.lineWidth = 1.4;
    g.beginPath(); g.ellipse(110, 62, 38, 22, 0, 0, 6.28); g.stroke();
    g.fillStyle = "rgba(235,235,228,0.35)"; g.font = "bold 17px sans-serif"; g.textAlign = "center"; g.fillText("ALU 38", 110, 68);
    // torn price label remnant, faded
    g.save();
    g.beginPath(); g.moveTo(8, 12); g.lineTo(62, 10); g.lineTo(58, 22); g.lineTo(64, 30); g.lineTo(52, 44); g.lineTo(56, 54); g.lineTo(8, 52); g.closePath();
    g.fillStyle = "rgba(196,188,170,0.75)"; g.fill();
    g.strokeStyle = "rgba(60,50,40,0.5)"; g.lineWidth = 0.8; g.stroke();
    g.fillStyle = "rgba(120,60,50,0.42)"; g.fillRect(8, 14, 50, 9);
    g.fillStyle = "rgba(40,36,34,0.45)"; g.font = "bold 14px sans-serif"; g.textAlign = "left"; g.fillText("3.49", 12, 44);
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(80,66,50,${rr(0.15, 0.4)})`; g.fillRect(rr(8, 55), rr(10, 52), rr(1, 3), rr(1, 3)); }
    g.restore();
    for (let i = 0; i < 12; i++) {
      const x = rr(10, 170), y = rr(8, 112), rd = rr(2, 7);
      blob(g, x, y, rd * 1.4, rd, 0.35); g.fillStyle = "rgba(88,60,36,0.4)"; g.fill();
      g.strokeStyle = "rgba(30,24,18,0.5)"; g.lineWidth = 0.9; g.stroke();
    }
    // sooty ring where it sat on a grill
    g.strokeStyle = "rgba(22,18,16,0.5)"; g.lineWidth = 7; g.strokeRect(14, 14, 152, 92);
    scratches(g, r, 90, "225,225,220", 0.4, 30);
  });
  inReg(g, REG.spare, () => specks(g, REG.spare, 0.05, 210, 30));

  // ---- torn holes (alpha 0): a bite out of the crushed rim, running down the wall as a slit
  const uT = sRef[5] + (sRef[6] - sRef[5]) * 0.3;
  const tearHW = (v) => 0.0105 * Math.pow(Math.max(0, 1 - v / 0.62), 0.75);
  const holeFor = (k) => {
    const r = REG[k];
    const rrng = seed; // jag
    g.save();
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    inReg(g, r, () => {
      const L = [], R = [];
      const steps = k === "iwall" || k === "owall" ? 14 : 6;
      const vMax = k === "iwall" || k === "owall" ? 0.64 : 1;
      for (let i = 0; i <= steps; i++) {
        const v = (i / steps) * vMax;
        const hw = k === "iwall" || k === "owall" ? tearHW(v) : 0.0105;
        const j1 = 1 + (hash(i, 3, 5) - 0.5) * 0.7, j2 = 1 + (hash(i, 9, 6) - 0.5) * 0.7;
        const y = v * r.mh;
        L.push([(uT - hw * j1) * PERIM, y]); R.push([(uT + hw * j2) * PERIM, y]);
      }
      g.beginPath();
      L.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
      for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
      g.closePath(); g.fill();
    });
    g.restore();
  };
  for (const k of ["iwall", "rim", "lip", "owall"]) holeFor(k);

  // ------------------------------------------------------------------ normal map from the height canvas
  {
    const hd = hg.getImageData(0, 0, S, S).data;
    const H = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) H[i] = hd[i * 4] / 255;
    const at = (x, y) => H[clamp(y, 0, S - 1) * S + clamp(x, 0, S - 1)];
    const out = cvN.getContext("2d").createImageData(S, S);
    const HS = 2.6; // mm for the full grey range
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const r = REG[regionAt(x, y)], mmx = r.mw / r.w, mmy = r.mh / r.h;
      const dx = ((at(x + 1, y) - at(x - 1, y)) * HS) / (2 * mmx);
      const dy = ((at(x, y + 1) - at(x, y - 1)) * HS) / (2 * mmy);
      let nx = -dx, ny = dy, nz = 1;
      const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const i = (y * S + x) * 4;
      out.data[i] = (nx * 0.5 + 0.5) * 255; out.data[i + 1] = (ny * 0.5 + 0.5) * 255; out.data[i + 2] = (nz * 0.5 + 0.5) * 255; out.data[i + 3] = 255;
    }
    cvN.getContext("2d").putImageData(out, 0, 0);
  }

  const map = new THREE.CanvasTexture(cvC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const normalMap = new THREE.CanvasTexture(cvN);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({
    map, normalMap, normalScale: new THREE.Vector2(1.7, 1.7),
    metalness: 0.65, roughness: 0.55,
    flatShading: true, side: THREE.DoubleSide, alphaTest: 0.5,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "foil tray";
  const group = new THREE.Group();
  group.name = "foil tray";
  group.add(mesh);
  return group;
}
