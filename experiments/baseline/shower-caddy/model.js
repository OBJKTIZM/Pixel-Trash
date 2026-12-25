import * as THREE from "three";

// Shower caddy, baseline: the same rack, paint and pose as experiments/scout/shower-caddy, in far fewer triangles.
// Wires are bent from 3-sided profiles with mitred corners. The thinner ones leave out the side that faces inward.
export default function make(step) {
  if (step === "under") return null;
  // ---------- seeded random ----------
  let seed = 11;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

  // ---------- one 1024 texture atlas ----------
  // top-left 512: rusty chrome wire (rust grows toward the bottom of the tile)
  // top-right: yellowed plastic (left half) and worn soap (right half)
  // bottom half: wire mesh grid with see-through holes (cutout)
  const S = 1024;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const ctx = cv.getContext("2d");

  const blob = (x, y, r, rgb, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const rustCols = ["150,70,28", "110,50,22", "178,88,34", "90,40,20", "130,62,26"];
  const pick = (a) => a[Math.floor(rnd() * a.length)];

  // A: rusty chrome
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, 512, 512); ctx.clip();
  let g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#9ea2a2"); g.addColorStop(0.3, "#7f817e"); g.addColorStop(1, "#6a4129");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 600; i++) { // brushed streaks
    const x = rnd() * 512, y = rnd() * 512, l = 20 + rnd() * 120;
    ctx.strokeStyle = rnd() < 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)";
    ctx.lineWidth = 1 + rnd() * 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 3, y + l); ctx.stroke();
  }
  for (let i = 0; i < 520; i++) { // rust, heavier lower down
    const y = 512 * Math.pow(rnd(), 0.55);
    blob(rnd() * 512, y, 5 + rnd() * 26, pick(rustCols), 0.25 + rnd() * 0.5);
  }
  for (let i = 0; i < 900; i++) { // pits
    ctx.fillStyle = `rgba(30,18,10,${0.2 + rnd() * 0.4})`;
    const y = 512 * Math.pow(rnd(), 0.6);
    ctx.fillRect(rnd() * 512, y, 1 + rnd() * 3, 1 + rnd() * 4);
  }
  for (let i = 0; i < 70; i++) { // soap scum streaks near the top
    const x = rnd() * 512, y = rnd() * 300, l = 40 + rnd() * 140;
    ctx.strokeStyle = `rgba(235,235,225,${0.08 + rnd() * 0.15})`;
    ctx.lineWidth = 2 + rnd() * 5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 6, y + l); ctx.stroke();
  }
  ctx.restore();

  // B: yellowed plastic
  ctx.save();
  ctx.beginPath(); ctx.rect(512, 0, 256, 512); ctx.clip();
  ctx.fillStyle = "#a89d7c"; ctx.fillRect(512, 0, 256, 512);
  for (let i = 0; i < 160; i++) blob(512 + rnd() * 256, rnd() * 512, 10 + rnd() * 40, rnd() < 0.6 ? "110,92,60" : "205,195,160", 0.25 + rnd() * 0.35);
  for (let i = 0; i < 160; i++) blob(512 + rnd() * 256, 512 * Math.pow(rnd(), 0.5), 4 + rnd() * 22, "80,58,34", 0.25 + rnd() * 0.4);
  for (let i = 0; i < 260; i++) { // mildew speckle, thicker at the bottom
    const x = 512 + rnd() * 256, y = 512 * Math.pow(rnd(), 0.4);
    blob(x, y, 2 + rnd() * 7, rnd() < 0.6 ? "30,40,28" : "18,18,16", 0.5 + rnd() * 0.4);
  }
  for (let i = 0; i < 40; i++) {
    const x = 512 + rnd() * 256, y = rnd() * 400, l = 30 + rnd() * 100;
    ctx.strokeStyle = `rgba(245,242,230,${0.15 + rnd() * 0.2})`; ctx.lineWidth = 2 + rnd() * 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + l); ctx.stroke();
  }
  ctx.restore();

  // soap sliver
  ctx.save();
  ctx.beginPath(); ctx.rect(768, 0, 256, 512); ctx.clip();
  ctx.fillStyle = "#b6bda4"; ctx.fillRect(768, 0, 256, 512);
  for (let i = 0; i < 120; i++) blob(768 + rnd() * 256, rnd() * 512, 8 + rnd() * 30, rnd() < 0.5 ? "140,150,120" : "215,220,200", 0.3);
  for (let i = 0; i < 100; i++) blob(768 + rnd() * 256, 512 * Math.pow(rnd(), 0.5), 3 + rnd() * 12, "70,55,40", 0.4);
  ctx.strokeStyle = "rgba(60,55,40,0.55)"; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) { // cracks
    let x = 768 + rnd() * 256, y = rnd() * 512;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 40; y += (rnd() - 0.2) * 40; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  ctx.restore();

  // mesh: holes keep a faint grey so mip filtering doesn't dark-fringe the wires
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 512, 1024, 512); ctx.clip();
  ctx.fillStyle = "rgba(120,108,96,0.15)"; ctx.fillRect(0, 512, 1024, 512);
  const CELL = 32, WW = 8;
  const wire = (x0, y0, x1, y1) => {
    ctx.strokeStyle = "#868a8a"; ctx.lineWidth = WW;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = "#b4b7b6"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x0 - 1.5, y0 - 1.5); ctx.lineTo(x1 - 1.5, y1 - 1.5); ctx.stroke();
  };
  for (let k = 0; k <= 32; k++) wire(CELL * k + CELL / 2, 512, CELL * k + CELL / 2, 1024);
  for (let k = 0; k <= 16; k++) wire(0, 512 + CELL * k + CELL / 2, 1024, 512 + CELL * k + CELL / 2);
  ctx.globalCompositeOperation = "source-atop";
  for (let i = 0; i < 1300; i++) blob(rnd() * 1024, 512 + rnd() * 512, 5 + rnd() * 30, pick(rustCols), 0.3 + rnd() * 0.5);
  for (let i = 0; i < 260; i++) blob(rnd() * 1024, 512 + rnd() * 512, 2 + rnd() * 6, "28,38,26", 0.5 + rnd() * 0.4);
  for (let i = 0; i < 60; i++) blob(rnd() * 1024, 512 + rnd() * 512, 6 + rnd() * 14, "232,232,222", 0.25);
  ctx.globalCompositeOperation = "destination-out"; // broken wires
  for (let i = 0; i < 26; i++) {
    const hz = rnd() < 0.5;
    const x = Math.floor(rnd() * 32) * CELL + CELL / 2, y = 512 + Math.floor(rnd() * 16) * CELL + CELL / 2;
    ctx.fillStyle = "#000";
    if (hz) ctx.fillRect(x - 5, y - 6, CELL + 10, 12); else ctx.fillRect(x - 6, y - 5, 12, CELL + 10);
  }
  ctx.restore();

  // the dark mouth of a snapped wire, in a corner no wire uses
  ctx.fillStyle = "#80604c"; ctx.fillRect(494, 292, 16, 32);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // ---------- materials ----------
  const wireMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.35, roughness: 0.6, side: THREE.DoubleSide });
  const plasticMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0, roughness: 0.55, side: THREE.DoubleSide });
  const meshMat = new THREE.MeshStandardMaterial({
    map: tex, metalness: 0.35, roughness: 0.6, alphaTest: 0.5, side: THREE.DoubleSide,
  });

  // ---------- geometry helpers ----------
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  let M = new THREE.Matrix4();
  const part = () => ({ pos: [], nor: [], uv: [], idx: [], seen: new Map() });
  const parts = { wire: part(), plastic: part(), mesh: part(), "soap-dish": part(), soap: part() };
  // one corner; exact doubles are shared
  const corner = (P, p, n, u, v) => {
    const q = p.clone().applyMatrix4(M), m = n.clone().transformDirection(M);
    const row = [q.x, q.y, q.z, m.x, m.y, m.z, u, v], key = row.map((a) => a.toFixed(5)).join();
    if (!P.seen.has(key)) {
      P.seen.set(key, P.pos.length / 3);
      P.pos.push(q.x, q.y, q.z); P.nor.push(m.x, m.y, m.z); P.uv.push(u, v);
    }
    return P.seen.get(key);
  };
  // a flat polygon of [point, normal, u, v], turned so that its front agrees with the normals
  const poly = (name, c) => {
    const P = parts[name];
    const f = c[1][0].clone().sub(c[0][0]).cross(c[2][0].clone().sub(c[0][0]));
    if (f.dot(c[0][1].clone().add(c[1][1]).add(c[2][1])) < 0) c = c.slice().reverse();
    const i = c.map((k) => corner(P, ...k));
    for (let k = 1; k < i.length - 1; k++) P.idx.push(i[0], i[k], i[k + 1]);
  };

  // A 3-sided wire. Each corner is [across, up, angle], in units of the wire's radius. This turn looks equally wide
  // along both axes. The first two sides face outward, the third inward: thin wires leave it out.
  const TRI = [165, 45, -75].map((d) => {
    const a = (d * Math.PI) / 180;
    return [1.143 * (Math.cos(a) + 0.1295), 1.143 * (Math.sin(a) + 0.1295), a];
  });
  // The same with its point outward, for wires bent in one plane: both flanks look alike.
  const TIP = [120, 0, -120].map((d) => {
    const a = (d * Math.PI) / 180;
    return [1.3 * (Math.cos(a) - 0.25), 1.12 * Math.sin(a), a];
  });

  // One straight piece. A and B are its ends: { p, o (where "across" goes, longer at a mitre), n (unit "across") }.
  const piece = (A, B, U, r, prof, sides, uv, lift) => {
    for (let s = 0; s < sides; s++) {
      const pair = [prof[s], prof[(s + 1) % 3]];
      const mid = (e) => pair.reduce((m, k) => m.addScaledVector(e.n, Math.cos(k[2])).addScaledVector(U, Math.sin(k[2])), V(0, 0, 0)).normalize();
      const at = (e, t, k, first) => {
        const p = e.p.clone().addScaledVector(e.o, k[0] * r).addScaledVector(U, k[1] * r);
        if (lift && t) p.y += lift[prof.indexOf(k)];
        const n = V(0, 0, 0).addScaledVector(e.n, Math.cos(k[2])).addScaledVector(U, Math.sin(k[2])).lerp(mid(e), prof === TIP ? 0.1 : 0.35).normalize(); // round shading, leaning back to the flat side
        const turn = k[2] / (Math.PI * 2) - (s === 2 && !first ? 1 : 0);
        const half = (pair[0][2] + pair[1][2]) / (Math.PI * 4) - (s === 2 ? 0.5 : 0);
        return [p, n, ...uv(t, turn, half)];
      };
      poly("wire", [at(A, 0, pair[0], 1), at(B, 1, pair[0], 1), at(B, 1, pair[1], 0), at(A, 0, pair[1], 0)]);
    }
  };
  const cap = (E, U, r, prof, dir, lift) => poly("wire", prof.map((k, i) => {
    const p = E.p.clone().addScaledVector(E.o, k[0] * r).addScaledVector(U, k[1] * r);
    if (lift) p.y += lift[i];
    return [p, dir, 0.4875 + i * 0.004, 0.69 + (i % 2) * 0.01];
  }));

  const rustV = (y) => 0.505 + 0.49 * Math.min(1, Math.max(0, y / 0.72)); // low = rusty
  // where a straight wire takes its paint, as in the detailed model
  // (from: the turn its paint starts at; way: which way round it runs)
  const paint = (ya, yb, from = 0, way = 1) => {
    const u0 = rnd() * 0.38, v0 = Math.max(0.5, rustV(ya) - 0.03), v1 = Math.min(1, rustV(yb) + 0.03);
    return (t, turn, half = 0) => [Math.max(0.002, u0 + (from + way * turn - Math.floor(from + way * half)) * 0.1), v0 + t * (v1 - v0)];
  };
  const XX = V(1, 0, 0), YY = V(0, 1, 0), ZZ = V(0, 0, 1);

  // a plain box; skip names the faces nobody sees
  const box = (w, h, d, x, y, z, skip = "") => {
    const F = { r: [XX, YY, ZZ, w, h, d], l: [XX.clone().negate(), YY, ZZ, w, h, d], t: [YY, ZZ, XX, h, d, w], b: [YY.clone().negate(), ZZ, XX, h, d, w], f: [ZZ, YY, XX, d, h, w], k: [ZZ.clone().negate(), YY, XX, d, h, w] };
    for (const key in F) {
      if (skip.includes(key)) continue;
      const [n, up, side, a, b, c] = F[key];
      poly("plastic", [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [
        V(x, y, z).addScaledVector(n, a / 2).addScaledVector(side, (i * c) / 2).addScaledVector(up, (j * b) / 2),
        n, i < 0 ? 0.505 : 0.745, j < 0 ? 0.505 : 0.99]));
    }
  };

  // see-through grid, 0.5 mm per texel: middle, two half axes, the way it faces
  const grid = (w, h, c, a, b, n) => {
    const su = w / 0.0005 / S, sv = h / 0.0005 / S;
    const u0 = 0.003 + rnd() * (1 - su - 0.006), v0 = 0.003 + rnd() * (0.5 - sv - 0.006);
    poly("mesh", [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => [
      c.clone().addScaledVector(a, (i - 0.5) * w).addScaledVector(b, (j - 0.5) * h), n, u0 + i * su, v0 + j * sv]));
  };

  // ---------- the frame: two rails and the top bar, one bent wire ----------
  const X = 0.13, ZB = -0.064, ZF = 0.074;
  const TOP = 0.662;
  for (const sx of [-1, 1]) {
    const o = V(sx, 0, 0);
    piece({ p: V(sx * X, 0.004, ZB), o, n: o }, { p: V(sx * X, TOP, ZB), o: V(sx, 1, 0), n: o }, ZZ, 0.0055, TRI, 3, paint(0.004, TOP, 0.5 - sx * 0.25, -sx));
  }
  piece({ p: V(-X, TOP, ZB), o: V(-1, 1, 0), n: YY }, { p: V(X, TOP, ZB), o: V(1, 1, 0), n: YY }, ZZ, 0.0055, TRI, 3, paint(TOP, TOP, 0.75));
  box(0.036, 0.022, 0.02, 0, TOP, ZB);

  // a wire bent round an arc in the plane that runs front to back
  const arc = (cx, cy, cz, R, r, a0, a1, n, uv, tip = 1, sides = 2) => {
    const at = (i) => {
      const a = a0 + ((a1 - a0) * i) / n, o = V(0, Math.sin(a), Math.cos(a));
      const p = V(cx, cy, cz).addScaledVector(o, R);
      o.multiplyScalar(tip); // -1 points the wire inward
      return { p, o, n: o };
    };
    for (let i = 0; i < n; i++) piece(at(i), at(i + 1), XX, r, TIP, sides, (t, turn) => uv((i + t) / n, turn));
    return at(n);
  };
  // the hook over the shower pipe: all three sides, a flat one outward, so its top is blunt from the front
  {
    const uv = paint(TOP + 0.004, 0.685, 0.5), n = V(0, 0, -1);
    piece({ p: V(0, TOP + 0.004, ZB), o: n, n }, { p: V(0, 0.685, ZB), o: n, n }, XX, 0.0055, TIP, 3, uv);
    const a1 = Math.PI + 0.75;
    const end = arc(0, 0.685, ZB - 0.025, 0.025, 0.0055, 0, a1, 9, (t, turn) => [0.1 + 0.4 * t, 0.96 + 0.09 * turn], -1, 3);
    cap(end, XX, 0.0055, TIP, V(0, Math.cos(a1), -Math.sin(a1)));
  }

  for (const sx of [-1, 1]) for (const z of [ZB, ZF]) box(0.017, 0.022, 0.017, sx * X, 0.011, z);

  // ---------- the baskets ----------
  // a rim: front, back, left and right wires, mitred where they meet
  const rim = (y, right) => {
    const f = V(0, 0, 1), k = V(0, 0, -1), l = V(-1, 0, 0), r = V(1, 0, 0);
    const join = (a, b) => a.clone().add(b);
    const run = (n, pa, oa, pb, ob, from, way) => piece({ p: pa, o: oa, n }, { p: pb, o: ob, n }, YY, 0.0045, TRI, 2, paint(y, y, from, way));
    const FL = V(-X, y, ZF), FR = V(X, y, ZF), BL = V(-X, y, ZB), BR = V(X, y, ZB);
    run(f, FL, join(f, l), FR, right ? join(f, r) : f, 0, -1);
    run(k, BL, join(k, l), BR, right ? join(k, r) : k, 0.5, 1);
    run(l, BL, join(k, l), FL, join(f, l), 0.75, -1);
    if (right) run(r, BR, join(k, r), FR, join(f, r), 0.25, 1);
    else cap({ p: FR, o: f }, YY, 0.0045, TRI, r);
  };
  const basket = (y, h, o = {}) => {
    const w = 2 * X, d = ZF - ZB, cz = (ZB + ZF) / 2, yt = y + h;
    const UPBACK = V(0, 0, -1);
    grid(w, d, V(0, y, cz), XX, UPBACK, YY);
    rim(y, true);
    { // the wire under the floor's middle, as a flat strip
      const uv = paint(y - 0.004, y - 0.004);
      poly("wire", [[-1, ZB, 0, 0], [1, ZB, 0, 0.4], [1, ZF, 1, 0.4], [-1, ZF, 1, 0]].map(([s, z, t, turn]) => [V(s * 0.0038, y - 0.004, z), YY, ...uv(t, turn)]));
    }
    grid(w, h, V(0, y + h / 2, ZF), XX, YY, ZZ);
    grid(w, h, V(0, y + h / 2, ZB), XX, YY, ZZ);
    grid(d, h, V(-X, y + h / 2, cz), UPBACK, YY, XX);
    if (!o.broken) grid(d, h, V(X, y + h / 2, cz), UPBACK, YY, XX);
    rim(yt, !o.broken);
    for (const sx of [-1, 1]) { // front posts
      const n = V(sx, 0, 0), snapped = o.broken && sx > 0;
      const y0 = o.legs ? 0.004 : y, y1 = snapped ? y + h * 0.55 : yt;
      const lift = snapped ? [-0.001, 0.003, -0.005] : null;
      const end = { p: V(sx * X, y1, ZF), o: n, n };
      piece({ p: V(sx * X, o.legs ? y0 : y + 0.002, ZF), o: n, n }, end, ZZ, 0.004, TRI, snapped ? 3 : 2, paint(y0, y1, 0.5 - sx * 0.25, -sx), lift);
      if (snapped) cap(end, ZZ, 0.004, TRI, YY, lift);
    }
    // collars on the rails, open underneath
    box(0.02, 0.034, 0.02, -X, y, ZB, "b");
    if (!o.broken) box(0.02, 0.034, 0.02, X, y, ZB, "b");
  };

  basket(0.05, 0.09, { legs: true });
  basket(0.3, 0.056);

  // ---------- soap dish and soap ----------
  {
    const y0 = 0.304, ry = 0.12;
    M = new THREE.Matrix4().makeRotationY(ry).setPosition(-0.062, y0, 0.012);
    const ring = (hx, hz, y) => [V(-hx, y, hz), V(hx, y, hz), V(hx, y, -hz), V(-hx, y, -hz)];
    const foot = ring(0.05, 0.035, -0.002), lip = ring(0.05, 0.035, 0.016), well = ring(0.043, 0.028, 0.002);
    const out = [ZZ, XX, ZZ.clone().negate(), XX.clone().negate()];
    const face = (pts, n) => poly("soap-dish", pts.map((p, i) => [p, n, i === 0 || i === 3 ? 0.505 : 0.745, i < 2 ? 0.505 : 0.99]));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      face([foot[i], foot[j], lip[j], lip[i]], out[i]);
      face([well[i], well[j], lip[j], lip[i]], out[i].clone().multiplyScalar(-1).addScaledVector(YY, 0.45).normalize());
    }
    face(well, YY);
    face(foot, YY.clone().negate());

    M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ry + 0.3, 0.05)).setPosition(-0.058, y0 + 0.0085, 0.012);
    const N = 8, dir = (i) => { const a = (i / N) * Math.PI * 2; return [Math.sin(a), Math.cos(a)]; };
    const top = [];
    for (let i = 0; i < N; i++) {
      const c = [i, i + 1].map((k) => {
        const [s, q] = dir(k), n = V(s / 1.7, 0.35, q).normalize(), u = 0.755 + (0.235 * k) / N;
        return [[V(s * 0.0374, -0.0075, q * 0.022), n, u, 0.55], [V(s * 0.0323, 0.0055, q * 0.019), n, u, 0.95]];
      });
      poly("soap", [c[0][0], c[1][0], c[1][1], c[0][1]]);
      const [s, q] = dir(i);
      top.push([V(s * 0.0323, 0.0055, q * 0.019), V(s * 0.25, 1, q * 0.25).normalize(), 0.755 + 0.235 * (q * 0.5 + 0.5), 0.55 + 0.4 * (s * 0.5 + 0.5)]);
    }
    poly("soap", top);
  }

  // ---------- top basket: sagging toward the right front, its right wall broken off ----------
  M = new THREE.Matrix4().makeTranslation(-X, 0.53, ZB)
    .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.06, 0, -0.075)))
    .multiply(new THREE.Matrix4().makeTranslation(X, -0.53, -ZB));
  basket(0.53, 0.052, { broken: true });
  for (const hx of [-0.055, 0.04]) { // S-hooks, let down 2.5 mm so that they rest on the rim
    const yr = 0.53 + 0.052 - 0.0025, R = 0.0095, r = 0.0025, zs = ZF + R;
    arc(hx, yr, ZF, R, r, 0, Math.PI * 1.15, 5, (t, turn) => [0.1 + 0.3 * t, 0.88 + 0.19 * turn]);
    piece({ p: V(hx, yr - 0.045, zs), o: ZZ, n: ZZ }, { p: V(hx, yr, zs), o: ZZ, n: ZZ }, XX, r, TIP, 2, paint(yr - 0.045, yr));
    arc(hx, yr - 0.045, zs + 0.008, 0.008, r, Math.PI, Math.PI * 2.2, 5, (t, turn) => [0.1 + 0.3 * t, 0.6 + 0.2 * turn], -1);
  }

  // ---------- assemble ----------
  const group = new THREE.Group();
  group.name = "shower-caddy";
  for (const [name, P] of Object.entries(parts)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(P.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(P.uv, 2));
    g.setIndex(P.idx);
    const m = new THREE.Mesh(g, name === "wire" ? wireMat : name === "mesh" ? meshMat : plasticMat);
    m.name = name;
    group.add(m);
  }
  return group;
}
