import * as THREE from "three";

// A TV remote lying on its back, buttons up, its tail toward +Z. Built in millimetres, returned in metres.
// x runs across, t runs along from the nose (0) to the tail (200), y is up.
// make(step, opts): opts.clean leaves the wear out. For the paint tests only: opts.texture (size in pixels),
// opts.paint (1 blocks of colour, 2 single keys without print, 3 everything), opts.blank (no picture).

export const steps = ["far", "lowest", "one up", "two up"];

const S = 512, Q = 2.5, LEN = 200;

// ---------- one description ----------
const topY = (t) => 19 + (5 * t) / LEN;                        // low at the nose, high at the tail
const halfW = (t) => 27 - (3.5 * t) / LEN;                     // wide at the nose, narrow at the tail
const BEND = 95, bellyY = (t) => (t < BEND ? (6 * (BEND - t)) / BEND : 0);
const R_NOSE = 9, R_TAIL = 12;

const PALE = "#c0c0b8", MID = "#6d727b", RING = "#8d929b", RED = "#d3261c";
const k = (x, t, w, h, color, label, more) => ({ x, t, w, h, color, label, ...more });
const CLUSTERS = {
  "Power button": { high: 2, keys: [k(-14, 17, 10, 10, RED, "power", { round: true, ink: "#fff" })] },
  "Small keys": { high: 1.4, keys: [
    k(14, 17, 10, 6, MID, "AV"), k(-14, 28.5, 9, 4.5, MID, "TV"), k(0, 28.5, 9, 4.5, MID, "VCR"), k(14, 28.5, 9, 4.5, MID, "SAT"),
    k(0, 80, 9.5, 6.5, MID, "MUTE"), k(0, 96, 9.5, 6.5, MID, "LAST")] },
  "Volume and channel": { high: 2.2, rocker: true, keys: [k(-14.5, 88, 12, 27, PALE, "VOL", { ends: ["+", "–"] }), k(14.5, 88, 12, 27, PALE, "CH", { ends: ["▲", "▼"] })] },
  "Number block": { high: 1.6, keys: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "-/--", "0", "i"].map((d, i) => k(((i % 3) - 1) * 14, 110.5 + Math.floor(i / 3) * 10.2, 11.5, 7.4, PALE, d, { gone: d === "6" })) },
  "Colour keys": { high: 1.3, keys: ["#d8291f", "#1f9a45", "#f0c21c", "#2559c4"].map((c, i) => k(-15 + i * 10, 151.5, 8, 4.2, c, "")) },
  "Play keys": { high: 1.3, keys: ["◀◀", "▶", "■", "▶▶", "●"].map((l, i) => k(-16.2 + i * 8.1, 161, 6.6, 5.6, MID, l)) },
};
const DPAD = { x: 0, t: 52.5, r: 17, ok: 6.6, high: 2.4 };
const WINDOW = { half: 13, d0: 4, d1: 10 };                    // d is the distance down from the top
const TAPE = [172, 187.5];

// ---------- places in the picture, in pixels ----------
const onTop = (x, t) => [68 + x * Q, 6 + t * Q];
const onBelly = (x, t) => [206 - x * Q, 6 + t * Q];
const onSide = (sx, t, d) => [(sx > 0 ? 278 : 344) + d * Q, 6 + t * Q];
const onEnd = (tail, x, d) => [411 + d * Q, (tail ? 150 : 4) + (x + 27) * Q];

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- first pass: the clean colours ----------
function paintClean(c, tier) {
  const rect = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const pill = (col, x, t, w, h, r) => { const [px, py] = onTop(x - w / 2, t - h / 2); c.fillStyle = col; c.beginPath(); c.roundRect(px, py, w * Q, h * Q, r * Q); c.fill(); };
  const disc = (col, x, t, r) => { const [px, py] = onTop(x, t); c.fillStyle = col; c.beginPath(); c.arc(px, py, r * Q, 0, 7); c.fill(); };
  const text = (s, x, t, size, col, weight = "bold") => { const [px, py] = onTop(x, t); c.font = `${weight} ${size}px Arial, Helvetica, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(s, px, py + 0.5); };

  rect("#2b2c31", 0, 0, S, S);
  rect("#232429", 138, 0, 138, S);                             // the underside, a little darker
  if (tier === 1) {                                            // blocks of colour: one a cluster
    for (const { keys } of Object.values(CLUSTERS)) {
      const groups = keys.length > 6 || keys.length === 4 ? (keys[0].color === PALE ? [keys] : keys.map((q) => [q])) : keys[0].label === "◀◀" ? [keys] : keys.map((q) => [q]);
      for (const g of groups) {
        const x0 = Math.min(...g.map((q) => q.x - q.w / 2)), x1 = Math.max(...g.map((q) => q.x + q.w / 2)), t0 = Math.min(...g.map((q) => q.t - q.h / 2)), t1 = Math.max(...g.map((q) => q.t + q.h / 2));
        pill(g[0].color, (x0 + x1) / 2, (t0 + t1) / 2, x1 - x0, t1 - t0, 0);
      }
    }
    disc(RING, DPAD.x, DPAD.t, DPAD.r);
  } else {
    // a slightly raised-looking panel behind the keys
    { const [x0, y0] = onTop(-22.5, 9), [x1] = onTop(22.5, 0); c.fillStyle = "#35373d"; c.beginPath(); c.moveTo(x0, y0 + 8); c.quadraticCurveTo(x0, y0, x0 + 10, y0); c.lineTo(x1 - 10, y0); c.quadraticCurveTo(x1, y0, x1, y0 + 8); c.lineTo(onTop(21, 167)[0], onTop(0, 167)[1]); c.lineTo(onTop(-21, 167)[0], onTop(0, 167)[1]); c.fill(); }
    const cap = (q, r) => {                                    // the dark gap, the key, a light rim and a shaded foot
      pill("#0f1013", q.x, q.t + 0.25, q.w + 1.5, q.h + 1.7, r + 0.7);
      pill(q.color, q.x, q.t, q.w, q.h, r);
      const [px, py] = onTop(q.x - q.w / 2, q.t - q.h / 2), w = q.w * Q, h = q.h * Q;
      c.save(); c.beginPath(); c.roundRect(px, py, w, h, r * Q); c.clip();
      const g = c.createLinearGradient(0, py, 0, py + h); g.addColorStop(0, "rgba(255,255,255,0.28)"); g.addColorStop(Math.min(0.4, 5 / h), "rgba(255,255,255,0)"); g.addColorStop(1 - Math.min(0.4, 5 / h), "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.38)");
      c.fillStyle = g; c.fillRect(px, py, w, h); c.restore();
    };
    for (const { keys } of Object.values(CLUSTERS)) for (const q of keys) cap(q, q.round ? q.w / 2 : q.ends ? 3 : 1.5);
    disc("#0f1013", DPAD.x, DPAD.t + 0.3, DPAD.r + 1); disc(RING, DPAD.x, DPAD.t, DPAD.r);
    { const [px, py] = onTop(DPAD.x, DPAD.t), g = c.createRadialGradient(px, py, 22, px, py, DPAD.r * Q); g.addColorStop(0, "rgba(0,0,0,0.25)"); g.addColorStop(0.35, "rgba(0,0,0,0)"); g.addColorStop(0.85, "rgba(255,255,255,0.12)"); g.addColorStop(1, "rgba(0,0,0,0.3)"); c.fillStyle = g; c.beginPath(); c.arc(px, py, DPAD.r * Q, 0, 7); c.fill(); }
    disc("#0f1013", DPAD.x, DPAD.t, DPAD.ok + 0.9); disc(PALE, DPAD.x, DPAD.t, DPAD.ok);
  }
  if (tier === 3) {
    for (const { keys } of Object.values(CLUSTERS)) for (const q of keys) {
      const ink = q.ink || (q.color === PALE ? "#1d1e22" : "#eeeeea");
      if (q.ends) { text(q.ends[0], q.x, q.t - 8.5, 17, ink); text(q.ends[1], q.x, q.t + 9, 17, ink); text(q.label, q.x, q.t, 10, ink); }
      else if (q.label === "power") { const [px, py] = onTop(q.x, q.t); c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.arc(px, py + 0.5, 5.5, -0.95, Math.PI + 0.95); c.stroke(); c.beginPath(); c.moveTo(px, py - 7.5); c.lineTo(px, py); c.stroke(); }
      else if (q.label) text(q.label, q.x, q.t, q.color === PALE ? (q.label.length > 1 ? 11 : 16) : q.h < 5 ? 9 : q.label.length > 2 ? 8 : 10, ink);
    }
    c.fillStyle = "#f0f0ea";
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const [px, py] = onTop(DPAD.x, DPAD.t), a = 34, b = 25; c.beginPath(); c.moveTo(px + dx * a, py + dy * a); c.lineTo(px + dx * b - dy * 7, py + dy * b + dx * 7); c.lineTo(px + dx * b + dy * 7, py + dy * b - dx * 7); c.fill(); }
    text("OK", DPAD.x, DPAD.t, 13, "#1d1e22");
    text("DOZER", 0, 168, 11, "#c9cace", "italic bold");
    // the shell's seam round the walls, and the battery door and rating plate underneath
    for (const [x, y, w, h] of [[278, 0, 0, S], [344, 0, 0, S], [411, 0, 0, 290]]) { rect("#101114", x + 12 * Q, y, 2, h); rect("#4a4c53", x + 12 * Q - 1.5, y, 1.5, h); }
    c.strokeStyle = "#0c0d0f"; c.lineWidth = 2.5; { const [x0, y0] = onBelly(17, 104), [x1, y1] = onBelly(-17, 188); c.strokeRect(x0, y0, x1 - x0, y1 - y0); }
    for (let i = 0; i < 5; i++) { const [x, y] = onBelly(8, 110 + i * 2.6); rect("#0f1012", x, y, 40, 2.5); rect("#3c3e45", x, y + 2.5, 40, 1.5); }
    { const [x, y] = onBelly(15, 62); rect("#b9b9b0", x, y, 75, 46); c.font = "bold 10px Arial"; c.textAlign = "left"; c.fillStyle = "#222"; ["DOZER RC-9", "3V  2 x AA"].forEach((s, i) => c.fillText(s, x + 5, y + 13 + i * 14, 66)); }
    for (const [x, t] of [[-17, 22], [17, 22]]) { const [px, py] = onBelly(x, t); c.fillStyle = "#08090a"; c.beginPath(); c.arc(px, py, 6, 0, 7); c.fill(); }
  }
  // the signal window
  { const [x0, y0] = onEnd(false, -WINDOW.half, WINDOW.d0), [x1, y1] = onEnd(false, WINDOW.half, WINDOW.d1); rect("#0d0d10", x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4); const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, "#7a1a20"); g.addColorStop(0.4, "#4a0d12"); g.addColorStop(1, "#2c070b"); rect(g, x0, y0, x1 - x0, y1 - y0); }
}

// ---------- second pass: the wear, in a few places ----------
function paintWear(c) {
  const R = rng(9);
  const dab = (x, y, r, rgb, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.5, `rgba(${rgb},${a * 0.6})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  // grime packed in the gaps of the number block, creeping over the edges of the keys
  const block = CLUSTERS["Number block"].keys;
  for (const q of block) for (let i = 0; i < 60; i++) {
    const e = R() * 2 * (q.w + q.h), side = e < 2 * q.w, x = side ? (e % q.w) - q.w / 2 : (R() < 0.5 ? -1 : 1) * q.w / 2, t = side ? (e < q.w ? -1 : 1) * q.h / 2 : (e % q.h) - q.h / 2;
    const heavy = 0.35 + 0.65 * Math.max(0, 1 - Math.hypot((q.x + x - 8) / 22, (q.t + t - 132) / 20));
    dab(...onTop(q.x + x, q.t + t), 2.5 + R() * 4, R() < 0.6 ? "104,80,46" : "58,44,27", 0.5 * heavy);
  }
  // the lost key: a hole with its rubber contact at the bottom
  for (const q of block.filter((b) => b.gone)) {
    const [x, y] = onTop(q.x - q.w / 2, q.t - q.h / 2), w = q.w * Q, h = q.h * Q;
    c.fillStyle = "#0b0a09"; c.fillRect(x, y, w, h); c.fillStyle = "#5b4a33"; c.fillRect(x + 2, y + h - 5, w - 4, 3.5);
    c.fillStyle = "#2f2c28"; c.beginPath(); c.arc(x + w / 2, y + h / 2, 5, 0, 7); c.fill();
  }
  // print rubbed off by thumbs: the volume rocker, and a little of OK
  for (const [x, t, rx, rt, n] of [[-14.5, 79, 4.5, 4.5, 34], [-13.5, 88, 3.5, 4, 14], [3.5, 54.5, 2, 2, 5]]) for (let i = 0; i < n; i++) { const a = R() * 7, d = Math.sqrt(R()); dab(...onTop(x + Math.cos(a) * d * rx, t + Math.sin(a) * d * rt), 4 + R() * 3, "192,191,182", 0.42); }
  // the nose corner, dropped once too often: scuffed pale, down over the walls
  const scuff = (at, n) => { for (let i = 0; i < n; i++) dab(...at(), 3 + R() * 4, "150,149,143", 0.3);
    n = Math.round(n * 0.45); for (let i = 0; i < n; i++) { const [x, y] = at(), l = 2 + R() * 7, a = -0.6 + R() * 0.7; c.strokeStyle = `rgba(${R() < 0.75 ? "168,166,158" : "120,118,112"},${0.45 + R() * 0.5})`; c.lineWidth = 0.8 + R() * 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } };
  scuff(() => onTop(26 - R() ** 2 * 13, 5 + R() ** 2 * 14), 60); scuff(() => onSide(1, 4 + R() ** 2 * 22, R() ** 2 * 9), 45); scuff(() => onEnd(false, 26 - R() ** 2 * 12, R() ** 2 * 9), 40);
  // a scratch on the panel
  c.lineCap = "round";
  for (const [a, b, d, e, w] of [[-21, 60, -17, 71, 1.2]]) { c.strokeStyle = "rgba(178,176,168,0.75)"; c.lineWidth = w; c.beginPath(); c.moveTo(...onTop(a, b)); c.lineTo(...onTop(d, e)); c.stroke(); }
  // masking tape round the tail, holding the battery door
  const tape = (x0, x1, at, vertical) => {
    const [ax, ay] = at(TAPE[0]), y1 = at(TAPE[1])[1];
    c.save(); c.beginPath(); c.moveTo(x0, ay); for (let x = x0; x <= x1; x += 6) c.lineTo(x, ay + (R() - 0.5) * 1.6); c.lineTo(x1, y1); for (let x = x1; x >= x0; x -= 6) c.lineTo(x, y1 + (R() - 0.5) * 1.6); c.closePath();
    c.shadowColor = "rgba(0,0,0,0.8)"; c.shadowBlur = 5; c.fillStyle = "#c4b48c"; c.fill(); c.shadowBlur = 0; c.clip();
    for (let i = 0; i < 9; i++) dab(x0 + R() * (x1 - x0), ay + R() * (y1 - ay), 8 + R() * 14, i % 3 ? "226,214,184" : "150,130,96", 0.35);
    // creases running across the tape, and a second layer whose torn end shows
    for (let i = 0; i < (x1 - x0) / 11; i++) { const x = x0 + R() * (x1 - x0), l = (0.3 + R() * 0.6) * (y1 - ay), y = ay + R() * (y1 - ay - l), s = (R() - 0.5) * 9; for (const [o, col] of [[0, "rgba(112,95,66,0.5)"], [1.2, "rgba(240,231,206,0.55)"]]) { c.strokeStyle = col; c.lineWidth = 1; c.beginPath(); c.moveTo(x + o, y); c.lineTo(x + s + o, y + l); c.stroke(); } }
    if (x0 === 0) { c.beginPath(); c.moveTo(0, ay + 4); c.lineTo(92, ay + 4); for (let i = 0; i <= 7; i++) c.lineTo(92 + (i % 2 ? 5 : 0) + R() * 3, ay + 4 + (i / 7) * (y1 - ay)); c.lineTo(0, y1); c.closePath(); c.shadowColor = "rgba(60,45,25,0.9)"; c.shadowBlur = 4; c.fillStyle = "rgba(208,192,153,0.75)"; c.fill(); c.shadowBlur = 0; }
    for (const y of [ay, y1]) for (let x = x0; x < x1; x += 2.5) dab(x, y, 1.5 + R() * 3.5, "92,74,46", 0.42);
    c.restore();
  };
  tape(0, 136, (t) => onTop(0, t)); tape(138, 275, (t) => onBelly(0, t)); tape(277, 341, (t) => onSide(1, t, 0)); tape(343, 407, (t) => onSide(-1, t, 0));
}

function picture(opts) {
  const cv = document.createElement("canvas"); cv.width = cv.height = S;
  const c = cv.getContext("2d");
  if (opts.blank) { c.fillStyle = "#8a8a88"; c.fillRect(0, 0, S, S); }
  else { paintClean(c, opts.paint ?? 3); if (!opts.clean) paintWear(c); }
  // a fine even grain, so the plastic isn't dead flat
  if (!opts.blank) { const img = c.getImageData(0, 0, S, S), d = img.data, R = rng(4); for (let i = 0; i < d.length; i += 4) { const n = (R() - 0.5) * 7; d[i] += n; d[i + 1] += n; d[i + 2] += n; } c.putImageData(img, 0, 0); }
  let out = cv;
  if (opts.texture && opts.texture < S) for (let s = S / 2; s >= opts.texture; s /= 2) { const h = document.createElement("canvas"); h.width = h.height = s; const g = h.getContext("2d"); g.imageSmoothingEnabled = true; g.drawImage(out, 0, 0, s, s); out = h; }
  const tex = new THREE.CanvasTexture(out); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

// ---------- shape ----------
// A corner is { p: [x, y, t], n: [x, y, z], uv: [pixels] }. Triangles are turned to face the way "out" points.
function builder() {
  const pos = [], nor = [], uv = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const tri = (a, b, c, out) => {
    A.fromArray(a.p); B.fromArray(b.p).sub(A); C.fromArray(c.p).sub(A);
    const turned = B.cross(C).dot(new THREE.Vector3(...out)) < 0;
    for (const v of turned ? [a, c, b] : [a, b, c]) {
      pos.push(v.p[0] / 1000, v.p[1] / 1000, (v.p[2] - LEN / 2) / 1000);
      nor.push(...new THREE.Vector3(...v.n).normalize().toArray()); uv.push(v.uv[0] / S, 1 - v.uv[1] / S);
    }
  };
  const fan = (list, out) => { for (let i = 1; i < list.length - 1; i++) tri(list[0], list[i], list[i + 1], out); };
  const done = (name, material) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, material); m.name = name; return m;
  };
  return { tri, fan, done };
}

// The body is a stack of loops round the outline. Each: how far in from the widest line, where the nose and tail lie, its height.
const LOOPS = {
  foot: { in: 3, nose: 1, tail: 197.5, y: "under" },
  footSoft: { in: 4.5, nose: 3, tail: 196, y: "under" },
  low: { in: 0.8, nose: 0.6, tail: 199.4, y: (t) => bellyY(t) + 4 },
  edge: { in: 0.8, nose: 4, tail: 199.5, y: topY },             // the lowest step's top edge, where the bevel's middle would be
  wide: { in: 0, nose: 1, tail: 200, y: (t) => topY(t) - 4 },
  soft: { in: 0.9, nose: 3, tail: 199.2, y: (t) => topY(t) - 1.3 },
  face: { in: 2.8, nose: 6, tail: 197.4, y: topY },
};
const BODY = {
  far: { loops: ["foot", "edge"], cuts: 0, belly: false },      // the lowest step without its clipped corners: a tapered box
  lowest: { loops: ["foot", "edge"], cuts: 1, belly: false },
  "one up": { loops: ["foot", "wide", "face"], cuts: 1, belly: true },
  "two up": { loops: ["footSoft", "low", "wide", "soft", "face"], cuts: 2, belly: true },
};

function loop(name, cuts, belly) {
  const L = LOOPS[name], out = [];
  const corner = (sx, tail, flip) => {
    const r = Math.max(cuts ? ((tail ? R_TAIL : R_NOSE) - L.in) * (cuts === 1 ? 0.75 : 1) : 0, 0), t0 = tail ? L.tail : L.nose, d = tail ? -1 : 1, list = [];
    for (let i = 0; i <= Math.max(cuts, 1); i++) {
      if (!cuts && i) break;
      const a = cuts ? ((i / cuts) * Math.PI) / 2 : 0, t = t0 + d * r * (1 - Math.sin(a)), x = halfW(t) - L.in - r * (1 - Math.cos(a));
      list.push({ x: sx * x, t, flat: cuts ? [sx * Math.cos(a), (tail ? 1 : -1) * Math.sin(a)] : null, side: i === 0, sx, tail });
    }
    return flip ? list.reverse() : list;
  };
  // round from the nose's right corner, down the right side, across the tail, up the left side
  out.push(...corner(1, false, true), ...corner(1, true, false), ...corner(-1, true, true), ...corner(-1, false, false));
  for (const v of out) v.y = L.y === "under" ? (belly ? bellyY(v.t) : 0) : L.y(v.t);
  return out;
}

function body(step, material) {
  const { loops, belly, cuts } = BODY[step], b = builder(), rings = loops.map((l) => loop(l, cuts, belly)), n = rings[0].length, last = rings.length - 1;
  // which way the wall faces at a corner: level from the outline, tilted by the lean of the bands above and below it
  const facing = (j, i, h) => {
    if (last > 1 && j === last) return [0, 1, 0];
    if (loops[0] === "footSoft" && j === 0) return [0, -1, 0];
    const p = rings[j][i], q = [];
    for (const [lo, hi] of [[j - 1, j], [j, j + 1]]) if (lo >= 0 && hi <= last && !(hi === last && last > 1)) { const l = rings[lo][i], u = rings[hi][i], dy = u.y - l.y, away = (l.x - u.x) * h[0] + (l.t - u.t) * h[1]; q.push(away / dy); }
    const lean = q.reduce((a, v) => a + v, 0) / (q.length || 1);
    return [h[0], lean, h[1]];
  };
  for (let j = 0; j < last; j++) for (let i = 0; i < n; i++) {
    const m = (i + 1) % n, P = rings[j][i], N = rings[j][m], isSide = P.sx === N.sx && P.tail !== N.tail;
    const isEnd = P.tail === N.tail, h = isSide ? [P.sx, 0] : [0, P.tail ? 1 : -1];
    const at = (jj, ii) => { const v = rings[jj][ii], d = topY(v.t) - v.y; return { p: [v.x, v.y, v.t], n: facing(jj, ii, v.flat || h), uv: isEnd ? onEnd(v.tail, v.x, d) : onSide(v.sx, v.t, d) }; };
    const out = [(P.x + N.x) / 2, 0, (P.t + N.t) / 2 - LEN / 2];
    if (isEnd && P.sx === N.sx) out[0] = P.sx * 40, out[2] = (P.tail ? 1 : -1) * 40; else if (isSide) out[2] = 0; else out[0] = 0;
    const quad = [at(j, i), at(j, m), at(j + 1, m), at(j + 1, i)];
    if (j === 0 && belly && isSide) { const x = P.sx * (halfW(BEND) - LOOPS[loops[0]].in), mid = { p: [x, 0, BEND], n: facing(0, i, [P.sx, 0]), uv: onSide(P.sx, BEND, topY(BEND)) }; b.tri(quad[0], mid, quad[3], out); b.tri(mid, quad[2], quad[3], out); b.tri(mid, quad[1], quad[2], out); }
    else b.fan(quad, out);
  }
  b.fan(rings[last].map((v) => ({ p: [v.x, v.y, v.t], n: [0, 1, -0.025], uv: onTop(v.x, v.t) })), [0, 1, 0]);
  const under = (v, ny) => ({ p: [v.x, v.y, v.t], n: ny, uv: onBelly(v.x, v.t) });
  if (!belly) b.fan(rings[0].map((v) => under(v, [0, -1, 0])), [0, -1, 0]);
  else {
    const x = halfW(BEND) - LOOPS[loops[0]].in, R = { x, y: 0, t: BEND }, L = { x: -x, y: 0, t: BEND }, nose = rings[0].filter((v) => !v.tail), half = nose.length / 2, tail = rings[0].filter((v) => v.tail);
    b.fan([L, ...nose.slice(half), ...nose.slice(0, half), R].map((v) => under(v, [0, -1, -0.063])), [0, -1, 0]);
    b.fan([R, ...tail, L].map((v) => under(v, [0, -1, 0])), [0, -1, 0]);
  }
  return b.done("Long slab", material);
}

// A cap standing on the top face: outline points [x, t], sunk nowhere, narrowing by "pull" to its top.
function cap(b, pts, cx, ct, base, high, pull) {
  const inner = pts.map(([x, t]) => { const l = Math.hypot(x - cx, t - ct); return pts.length > 4 ? [cx + (x - cx) * (1 - pull / l), ct + (t - ct) * (1 - pull / l)] : [x - Math.sign(x - cx) * pull, t - Math.sign(t - ct) * pull]; });
  const round = pts.length > 4, up = inner.map(([x, t]) => ({ p: [x, topY(t) + base + high, t], n: [0, 1, 0], uv: onTop(x, t) }));
  b.fan(up, [0, 1, 0]);
  pts.forEach((a, i) => {
    const m = (i + 1) % pts.length, c = pts[m], ex = c[1] - a[1], et = a[0] - c[0], s = Math.sign(ex * ((a[0] + c[0]) / 2 - cx) + et * ((a[1] + c[1]) / 2 - ct)) || 1, flat = [ex * s, et * s];
    const nm = (q) => (round ? [(q[0] - cx) / Math.hypot(q[0] - cx, q[1] - ct), 0.5, (q[1] - ct) / Math.hypot(q[0] - cx, q[1] - ct)] : [flat[0] / Math.hypot(...flat), 0.4, flat[1] / Math.hypot(...flat)]);
    const foot = (q, r) => ({ p: [q[0], topY(q[1]) + base, q[1]], n: nm(q), uv: onTop(q[0] + (r[0] - q[0]) * 0.5, q[1] + (r[1] - q[1]) * 0.5) }), lip = (q, r) => ({ p: [r[0], topY(r[1]) + base + high, r[1]], n: nm(q), uv: onTop(...r) });
    b.fan([foot(a, inner[i]), foot(c, inner[m]), lip(c, inner[m]), lip(a, inner[i])], [flat[0], 0, flat[1]]);
  });
}
const box = (x, t, w, h) => [[x - w / 2, t - h / 2], [x + w / 2, t - h / 2], [x + w / 2, t + h / 2], [x - w / 2, t + h / 2]];
const circle = (x, t, r, n) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2; return [x + Math.cos(a) * r, t + Math.sin(a) * r]; });

export default function make(step = "lowest", opts = {}) {
  const material = new THREE.MeshStandardMaterial({ map: picture(opts), roughness: 0.62, metalness: 0 });
  material.name = "Remote";
  const g = new THREE.Group(); g.name = "Remote control";
  g.add(body(step, material));
  if (step === "far" || step === "lowest") return g;               // every key is paint
  const two = step === "two up", add = (name, fill) => { const b = builder(); fill(b); g.add(b.done(name, material)); };

  add("Direction ring", (b) => {
    cap(b, circle(DPAD.x, DPAD.t, DPAD.r, two ? 16 : 12), DPAD.x, DPAD.t, 0, DPAD.high, 1.6);
    if (two) cap(b, circle(DPAD.x, DPAD.t, DPAD.ok, 10), DPAD.x, DPAD.t, DPAD.high, 1.1, 0.6);
  });
  for (const [name, { keys, high, rocker }] of Object.entries(CLUSTERS)) {
    if (name === "Power button") add(name, (b) => cap(b, circle(keys[0].x, keys[0].t, keys[0].w / 2, two ? 8 : 6), keys[0].x, keys[0].t, 0, high, 0.7));
    else if (rocker && two) add(name, (b) => {
      for (const { x, t, w, h } of keys) {                     // dipped in the middle, where the thumb rests
        const e = 0.8, X = w / 2, H = h / 2, P = (px, pt, y, n, u = 1) => ({ p: [px, topY(pt) + y, pt], n, uv: onTop(x + (px - x) * u, t + (pt - t) * u) });
        for (const s of [-1, 1]) {
          b.fan([P(x - X + e, t, 1, [0, 1, 0]), P(x + X - e, t, 1, [0, 1, 0]), P(x + X - e, t + s * (H - e), high + 0.4, [0, 1, -s * 0.13]), P(x - X + e, t + s * (H - e), high + 0.4, [0, 1, -s * 0.13])], [0, 1, 0]);
          const side = [s, 0.4, 0], end = [0, 0.4, s], sx = x + s * X, si = x + s * (X - e), st = t + s * H, ti = t + s * (H - e);
          b.fan([P(si, t, 1, side), P(si, t - H + e, high + 0.4, side), P(sx, t - H, 0, side, 0.95), P(sx, t + H, 0, side, 0.95), P(si, t + H - e, high + 0.4, side)], side);
          b.fan([P(x - X, st, 0, end, 0.95), P(x + X, st, 0, end, 0.95), P(x + X - e, ti, high + 0.4, end), P(x - X + e, ti, high + 0.4, end)], end);
        }
      }
    });
    else if (rocker) add(name, (b) => { for (const q of keys) cap(b, box(q.x, q.t, q.w, q.h), q.x, q.t, 0, high, 0.8); });
    else if (two) add(name, (b) => { for (const q of keys) if (!q.gone || opts.clean) cap(b, box(q.x, q.t, q.w, q.h), q.x, q.t, 0, high, 0.6); });
    else if (name === "Number block") add(name, (b) => {       // the whole cluster as one plate, its gaps painted
      const x1 = keys[2].x + keys[2].w / 2, t0 = keys[0].t - keys[0].h / 2, t1 = keys[11].t + keys[11].h / 2;
      cap(b, box(0, (t0 + t1) / 2, x1 * 2, t1 - t0), 0, (t0 + t1) / 2, 0, high, 0.6);
    });
  }
  if (two) add("Signal window", (b) => {
    const { half, d0, d1 } = WINDOW, y0 = topY(0) - d1, y1 = topY(0) - d0, P = (x, y, t, n) => ({ p: [x, y, t], n, uv: onEnd(false, x, topY(0) - y) });
    const q = [[-half, y0], [half, y0], [half, y1], [-half, y1]], inn = q.map(([x, y]) => [x * 0.95, y + (y === y0 ? 0.7 : -0.7)]);
    b.fan(inn.map(([x, y]) => P(x, y, -0.8, [0, 0.1, -1])), [0, 0, -1]);
    q.forEach((a, i) => { const m = (i + 1) % 4, n = [[0, -1, -0.5], [1, 0, -0.5], [0, 1, -0.5], [-1, 0, -0.5]][i]; b.fan([P(...a, 1.2, n), P(...q[m], 1.2, n), P(...inn[m], -0.8, n), P(...inn[i], -0.8, n)], n); });
  });
  return g;
}
