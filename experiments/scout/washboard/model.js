import * as THREE from "three";

// A wooden washboard with a ribbed zinc panel, lying on its back, the head
// rail's deeper back propping the top end. Built standing (x across, y up the
// board, z out of the face) in millimetres, then laid down.

const S = 512;
const RIP0 = 172, PITCH = 30, NRIP = 9, RIP1 = RIP0 + PITCH * NRIP; // ripples
const PAN0 = 150, PAN1 = 505;                       // zinc sheet, lower and upper edge
const PR = { x: 0, y: 176, w: 256, h: 336 };        // zinc in the atlas
const HR = { x: 0, y: 0, w: 512, h: 173 };          // head face, true proportion
const STRIP = (k) => ({ x: 260 + k * 42, y: 176, w: 42, h: 336 }); // wood, grain upright
const RAW = { x: 472, y: 176, w: 40, h: 168 };      // split wood
const END = { x: 472, y: 352, w: 40, h: 40 };       // end grain

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  return c;
}

function dab(g, x, y, r, rgb, a) {
  const grd = g.createRadialGradient(x, y, 0, x, y, r);
  grd.addColorStop(0, `rgba(${rgb},${a})`);
  grd.addColorStop(0.55, `rgba(${rgb},${a * 0.7})`);
  grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function clipped(g, R, fn) {
  g.save();
  g.beginPath();
  g.rect(R.x, R.y, R.w, R.h);
  g.clip();
  fn();
  g.restore();
}

// slow unevenness, then a fine 1-3 px grain
function age(g, R, rnd, amount) {
  clipped(g, R, () => {
    const n = Math.round((R.w * R.h) / 900) + 4;
    for (let i = 0; i < n; i++) {
      dab(g, R.x + rnd() * R.w, R.y + rnd() * R.h, 12 + rnd() * 34,
        rnd() < 0.5 ? "40,32,26" : "205,196,180", amount * (0.5 + rnd()));
    }
    for (let i = 0; i < (R.w * R.h) / 9; i++) {
      g.fillStyle = rnd() < 0.5 ? "rgba(30,24,20,0.09)" : "rgba(225,218,205,0.08)";
      const s = 1 + rnd() * 1.6;
      g.fillRect(R.x + rnd() * R.w, R.y + rnd() * R.h, s, s);
    }
  });
}

// pine grain: long soft streaks of uneven strength, along the board
function grain(g, R, rnd, upright) {
  clipped(g, R, () => {
    const across = upright ? R.w : R.h;
    const along = upright ? R.h : R.w;
    for (let a = 2 + rnd() * 4; a < across; a += 3.5 + rnd() * 9) {
      const dark = rnd() < 0.72;
      const alpha = dark ? 0.1 + rnd() * 0.2 : 0.07 + rnd() * 0.1;
      const w = 0.8 + rnd() * (dark ? 2.2 : 3);
      const phase = rnd() * 7, amp = 0.5 + rnd() * 2, freq = 0.008 + rnd() * 0.012;
      const from = rnd() < 0.6 ? 0 : rnd() * along * 0.5;
      const to = rnd() < 0.6 ? along : along * (0.5 + rnd() * 0.5);
      for (let t = from; t < to; t += 2) {
        const fade = Math.min(1, (t - from) / 40 + (from === 0 ? 1 : 0), (to - t) / 40 + (to === along ? 1 : 0));
        const p = a + Math.sin(t * freq + phase) * amp;
        g.fillStyle = dark ? `rgba(62,42,28,${alpha * fade})` : `rgba(196,176,148,${alpha * fade})`;
        if (upright) g.fillRect(R.x + p, R.y + t, w, 2);
        else g.fillRect(R.x + t, R.y + p, 2, w);
      }
    }
  });
}

// a nail head with a soft lit edge and a little rust shadow below it
function nail(g, x, y, r) {
  dab(g, x, y + r * 1.4, r * 2.2, "70,46,32", 0.3);
  dab(g, x - 0.6, y - 0.9, r * 1.5, "205,196,180", 0.45);
  dab(g, x + 0.3, y + 0.4, r * 1.35, "42,34,30", 0.95);
}

const panelPy = (y) => PR.y + PR.h * (1 - (y - PAN0) / (PAN1 - PAN0));

function paint() {
  const rnd = rng(7041);
  const c = canvas();
  const g = c.getContext("2d");

  // wood everywhere first
  g.fillStyle = "rgb(128,108,87)";
  g.fillRect(0, 0, S, S);

  // head rail face
  grain(g, HR, rnd, false);
  age(g, HR, rnd, 0.07);

  // the printed name, laid on a layer of its own and then worn through
  const p = canvas();
  const q = p.getContext("2d");
  q.textAlign = "center";
  q.textBaseline = "alphabetic";
  q.fillStyle = q.strokeStyle = "rgb(66,30,24)";
  const fit = (text, font, y, width) => {
    q.font = font;
    const w = q.measureText(text).width;
    q.save();
    q.translate(256, y);
    const k = Math.min(1, width / w);
    q.scale(k, k);
    q.fillText(text, 0, 0);
    q.restore();
  };
  fit("KESTLEWAY", "bold 72px Georgia, 'Times New Roman', serif", 98, 410);
  fit("FAMILY WASHBOARD  No 2", "bold 25px Georgia, 'Times New Roman', serif", 139, 360);
  q.fillRect(96, 110, 320, 3);
  // fading: soft rubbed patches and a fine speckle taken out of the ink
  q.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 90; i++) dab(q, 60 + rnd() * 392, 40 + rnd() * 108, 4 + rnd() * 14, "0,0,0", 0.12 + rnd() * 0.3);
  dab(q, 372, 70, 55, "0,0,0", 0.5);
  dab(q, 160, 138, 40, "0,0,0", 0.4);
  for (let i = 0; i < 3600; i++) {
    q.fillStyle = `rgba(0,0,0,${0.25 + rnd() * 0.5})`;
    q.fillRect(50 + rnd() * 412, 34 + rnd() * 116, 1 + rnd() * 1.5, 1 + rnd() * 1.2);
  }
  g.globalAlpha = 0.82;
  g.drawImage(p, 0, 0);
  g.globalAlpha = 1;
  // nails into the side rails
  for (const x of [29, 483]) nail(g, x, 150, 4);
  // soft worn light on the arris, shade where it meets the soap well
  clipped(g, HR, () => {
    const s = g.createLinearGradient(0, 160, 0, 173);
    s.addColorStop(0, "rgba(40,28,20,0)");
    s.addColorStop(1, "rgba(40,28,20,0.3)");
    g.fillStyle = s;
    g.fillRect(0, 160, 512, 13);
  });

  // wood strips
  for (let k = 0; k < 5; k++) {
    const R = STRIP(k);
    grain(g, R, rnd, true);
    age(g, R, rnd, 0.07);
  }
  // nail heads on the two legs, where the cross pieces join
  for (let k = 0; k < 2; k++) {
    const R = STRIP(k);
    for (const y of [142, 461]) nail(g, R.x + 21, R.y + R.h * (1 - y / 610), 2.6);
  }

  // the tray: lit lip, shaded inner wall, a dim floor with two drain slots
  {
    const R = STRIP(2);
    const band = (a0, a1, rgb, from, to) => {
      const s = g.createLinearGradient(R.x + R.w * a0, 0, R.x + R.w * a1, 0);
      s.addColorStop(0, `rgba(${rgb},${from})`);
      s.addColorStop(1, `rgba(${rgb},${to})`);
      g.fillStyle = s;
      g.fillRect(R.x + R.w * a0, R.y, R.w * (a1 - a0), R.h);
    };
    band(0.19, 0.38, "214,198,170", 0.2, 0.2);
    band(0.42, 0.58, "34,24,16", 0.2, 0.5);
    band(0.58, 0.72, "34,24,16", 0.42, 0.14);
    band(0.72, 1, "34,24,16", 0.14, 0.36);
    for (const t of [0.17, 0.57]) {
      const x = R.x + R.w * 0.76, y = R.y + R.h * t, h = R.h * 0.26;
      g.lineCap = "round";
      for (const [dx, w, style] of [[1.6, 4, "rgba(208,190,160,0.5)"], [0, 3.6, "rgba(34,24,17,0.85)"]]) {
        g.strokeStyle = style;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(x + dx, y);
        g.lineTo(x + dx, y + h);
        g.stroke();
      }
    }
  }
  // torn fibres running up from the break
  clipped(g, STRIP(1), () => {
    const R = STRIP(1);
    for (let i = 0; i < 60; i++) {
      const a = rnd(), x = R.x + a * R.w;
      const foot = R.y + R.h * (1 - 62 / 610);
      const len = R.h * ((20 + rnd() * rnd() * 85) / 610);
      g.fillStyle = rnd() < 0.6 ? `rgba(192,164,126,${0.25 + rnd() * 0.35})` : `rgba(58,40,27,${0.25 + rnd() * 0.3})`;
      g.fillRect(x, foot - len, 0.8 + rnd() * 1.4, len);
    }
  });

  // split wood: paler, stringy
  g.fillStyle = "rgb(168,142,108)";
  g.fillRect(RAW.x, RAW.y, RAW.w, RAW.h);
  clipped(g, RAW, () => {
    for (let i = 0; i < 90; i++) {
      g.fillStyle = rnd() < 0.55 ? `rgba(68,46,30,${0.2 + rnd() * 0.35})` : `rgba(212,190,156,${0.2 + rnd() * 0.3})`;
      g.fillRect(RAW.x + rnd() * RAW.w, RAW.y + rnd() * RAW.h - 10, 1 + rnd() * 1.6, 8 + rnd() * 30);
    }
    for (let i = 0; i < 25; i++) dab(g, RAW.x + rnd() * RAW.w, RAW.y + rnd() * RAW.h, 5 + rnd() * 10, "70,54,42", 0.2);
  });

  // end grain
  g.fillStyle = "rgb(104,85,66)";
  g.fillRect(END.x, END.y, END.w, END.h);
  clipped(g, END, () => {
    g.strokeStyle = "rgba(55,38,26,0.35)";
    g.lineWidth = 1.6;
    for (let r = 8; r < 56; r += 6) {
      g.beginPath();
      g.arc(END.x - 6, END.y + END.h + 4, r, -Math.PI / 2, 0);
      g.stroke();
    }
  });
  age(g, END, rnd, 0.1);

  // ---- dull zinc ----
  g.fillStyle = "rgb(134,138,137)";
  g.fillRect(PR.x, PR.y, PR.w, PR.h);
  clipped(g, PR, () => {
    for (let i = 0; i < 70; i++) {
      dab(g, rnd() * PR.w, PR.y + rnd() * PR.h, 14 + rnd() * 40,
        rnd() < 0.5 ? "82,86,88" : "172,176,172", 0.08 + rnd() * 0.1);
    }
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = rnd() < 0.5 ? "rgba(62,66,68,0.12)" : "rgba(196,200,196,0.11)";
      const s = 1 + rnd() * 1.8;
      g.fillRect(rnd() * PR.w, PR.y + rnd() * PR.h, s, s);
    }
    // each rib: a soft lit crest and a shaded trough
    for (let py = Math.floor(panelPy(RIP1 + 6)); py <= panelPy(RIP0 - 6); py++) {
      const y = PAN0 + (1 - (py + 0.5 - PR.y) / PR.h) * (PAN1 - PAN0);
      const t = ((y - RIP0) / PITCH) * Math.PI * 2;
      const v = -Math.cos(t - 0.45);
      g.fillStyle = v > 0 ? `rgba(214,218,212,${0.2 * v * v})` : `rgba(38,42,46,${0.27 * v * v})`;
      g.fillRect(PR.x, py, PR.w, 1);
    }

    // white bloom: chalky clouds rising from the lower edge
    const clumps = [[30, 196, 1], [78, 186, 0.7], [118, 208, 0.9], [168, 190, 0.6], [214, 214, 1], [238, 190, 0.8], [140, 178, 0.6]];
    for (const [cx, by, k] of clumps) {
      const cy = panelPy(by + 14);
      for (let i = 0; i < 150 * k; i++) {
        const a = rnd() * Math.PI * 2, d = Math.pow(rnd(), 0.7);
        dab(g, cx + Math.cos(a) * d * 30 * k, cy + Math.sin(a) * d * 24 * k,
          2 + rnd() * 6, "200,202,192", 0.06 + rnd() * 0.14);
      }
    }
    for (let i = 0; i < 700; i++) {
      const x = rnd() * PR.w;
      dab(g, x, panelPy(174 + Math.pow(rnd(), 1.8) * 56), 1.5 + rnd() * 5, "196,198,188", 0.06 + rnd() * 0.12);
    }

    // rust: one ragged band along the seam with the bottom rail, wicking up at the corners
    const knots = [52, 30, 24, 33, 18, 15, 27, 42, 26, 19, 22, 37, 62];
    const top = (x) => {
      const f = (x / PR.w) * (knots.length - 1);
      const i = Math.min(knots.length - 2, Math.floor(f));
      const t = f - i, s = t * t * (3 - 2 * t);
      return 163 + (knots[i] * (1 - s) + knots[i + 1] * s) * 1.3;
    };
    for (let x = 0; x < PR.w; x += 2) {
      const h = top(x) + (rnd() - 0.5) * 9;
      for (let y = 156; y < h; y += 2.6) {
        const f = (y - 162) / (h - 162);
        const tone = rnd();
        dab(g, x + (rnd() - 0.5) * 5, panelPy(y) + (rnd() - 0.5) * 4, 2.2 + rnd() * 4,
          tone < 0.5 ? "98,71,51" : tone < 0.82 ? "78,58,44" : "116,84,58",
          f < 0.6 ? 0.55 : 0.55 - (f - 0.6) * 1.0);
      }
      // ragged fringe above the band
      for (let i = 0; i < 3; i++) {
        dab(g, x + (rnd() - 0.5) * 9, panelPy(h + rnd() * rnd() * 24), 1 + rnd() * 3, "108,83,63", 0.12 + rnd() * 0.25);
      }
    }
    for (let i = 0; i < 420; i++) {
      const x = rnd() * PR.w;
      g.fillStyle = `rgba(66,44,32,${0.25 + rnd() * 0.3})`;
      g.fillRect(x, panelPy(160 + rnd() * (top(x) - 165)), 1.4, 1.4);
    }

    // shade where the sheet goes into the frame
    for (const [x0, x1] of [[4, 20], [252, 236]]) {
      const s = g.createLinearGradient(x0, 0, x1, 0);
      s.addColorStop(0, "rgba(28,26,24,0.45)");
      s.addColorStop(1, "rgba(28,26,24,0)");
      g.fillStyle = s;
      g.fillRect(Math.min(x0, x1), PR.y, 16, PR.h);
    }
    const s = g.createLinearGradient(0, panelPy(505), 0, panelPy(474));
    s.addColorStop(0, "rgba(28,26,24,0.45)");
    s.addColorStop(1, "rgba(28,26,24,0)");
    g.fillStyle = s;
    g.fillRect(PR.x, panelPy(505), PR.w, panelPy(474) - panelPy(505));
  });

  return c;
}

// normal map: the rounded ribs, matched to the real ripples
function paintNormals() {
  const c = canvas();
  const g = c.getContext("2d");
  g.fillStyle = "rgb(128,128,255)";
  g.fillRect(0, 0, S, S);
  for (let py = PR.y; py < PR.y + PR.h; py++) {
    const y = PAN0 + (1 - (py + 0.5 - PR.y) / PR.h) * (PAN1 - PAN0);
    if (y < RIP0 - 4 || y > RIP1 + 4) continue;
    const slope = 0.72 * Math.sin(((y - RIP0) / PITCH) * Math.PI * 2); // dh/dy
    const l = Math.hypot(slope, 1);
    g.fillStyle = `rgb(128,${Math.round((-slope / l) * 127.5 + 127.5)},${Math.round((1 / l) * 127.5 + 127.5)})`;
    g.fillRect(PR.x, py, PR.w, 1);
  }
  return c;
}

const uvIn = (R, a, b) => {
  // a across 0..1, b up 0..1, a pixel inside the region
  const x = R.x + 1 + THREE.MathUtils.clamp(a, 0, 1) * (R.w - 2);
  const y = R.y + 1 + (1 - THREE.MathUtils.clamp(b, 0, 1)) * (R.h - 2);
  return [x / S, 1 - y / S];
};

function bucket() {
  return { pos: [], nor: [], uv: [] };
}

function tri(B, p, uv, n) {
  let normal = n;
  if (!normal) {
    const a = new THREE.Vector3(...p[0]);
    normal = new THREE.Vector3(...p[1]).sub(a).cross(new THREE.Vector3(...p[2]).sub(a)).normalize().toArray();
  }
  for (let i = 0; i < 3; i++) {
    B.pos.push(p[i][0] / 1000, p[i][1] / 1000, p[i][2] / 1000);
    B.nor.push(...normal);
    B.uv.push(...uv[i]);
  }
}

// a polygon (a,b), anticlockwise, pulled from c0 to c1; map() places it in space
function prism(B, poly, c0, c1, map, { caps = [true, true], skip = [], capUV, sideUV, flip = false }) {
  const put = (pts, uvs) => {
    if (flip) { pts = [pts[0], pts[2], pts[1]]; uvs = [uvs[0], uvs[2], uvs[1]]; }
    tri(B, pts, uvs);
  };
  const v = poly.map(([a, b]) => new THREE.Vector2(a, b));
  for (let [i, j, k] of THREE.ShapeUtils.triangulateShape(v, [])) {
    const area = (v[j].x - v[i].x) * (v[k].y - v[i].y) - (v[k].x - v[i].x) * (v[j].y - v[i].y);
    if (area < 0) [j, k] = [k, j];
    for (const [side, c] of [[0, c0], [1, c1]]) {
      if (!caps[side]) continue;
      const ids = side ? [i, j, k] : [i, k, j];
      put(ids.map((n) => map(poly[n][0], poly[n][1], c)), ids.map((n) => capUV(poly[n][0], poly[n][1], side)));
    }
  }
  poly.forEach((p, i) => {
    if (skip.includes(i)) return;
    const q = poly[(i + 1) % poly.length];
    const corners = [[p, c1], [p, c0], [q, c0], [q, c1]];
    const P = corners.map(([s, c]) => map(s[0], s[1], c));
    const U = corners.map(([s, c]) => sideUV(s[0], s[1], c, i));
    put([P[0], P[1], P[2]], [U[0], U[1], U[2]]);
    put([P[0], P[2], P[3]], [U[0], U[2], U[3]]);
  });
}

function mesh(B, material, name) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(B.pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(B.nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(B.uv, 2));
  const m = new THREE.Mesh(geo, material);
  m.name = name;
  m.castShadow = m.receiveShadow = true;
  return m;
}

export default function make() {
  const map = new THREE.CanvasTexture(paint());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(paintNormals());
  normalMap.anisotropy = 8;

  const wood = new THREE.MeshStandardMaterial({ map, roughness: 0.86, metalness: 0 });
  const zinc = new THREE.MeshStandardMaterial({
    map, normalMap, roughness: 0.58, metalness: 0.32, side: THREE.DoubleSide,
  });

  const W = bucket(), Z = bucket();
  const flat = (a, b, c) => [a, b, c];

  // ---- legs (side rails), running up into the head rail ----
  const HEAD = 505;
  const leg = (poly, k, x0, broken) => {
    const R = STRIP(k);
    const topEdge = poly.findIndex(([, y], i) => y === HEAD && poly[(i + 1) % poly.length][1] === HEAD);
    prism(W, poly, -11, 11, flat, {
      skip: [topEdge],
      capUV: (x, y) => uvIn(R, (x - x0) / 35, y / 610),
      sideUV: (x, y, z, i) => {
        const q = poly[(i + 1) % poly.length], p = poly[i];
        const long = x0 === p[0] && x0 === q[0] ? true : p[0] === x0 + 35 && q[0] === x0 + 35;
        if (long) return uvIn(R, (z + 11) / 22, y / 610);
        if (broken) return uvIn(RAW, (z + 11) / 22, (y - 50) / 70);
        return uvIn(END, (x - x0) / 35, (z + 11) / 22);
      },
    });
  };
  // the whole leg, its foot eased at both corners
  leg([[-155, 9], [-147, 0], [-128, 0], [-120, 9], [-120, HEAD], [-155, HEAD]], 0, -155, false);
  // the other split off short along the grain
  leg([[120, 118], [127, 96], [133, 113], [148, 56], [149, 102], [155, 114], [155, HEAD], [120, HEAD]], 1, 120, true);

  // ---- head rail: arched top, deeper at the back, which props the board ----
  prism(W, [[-155, HEAD], [155, HEAD], [155, 586], [100, 603], [0, 610], [-100, 603], [-155, 586]], -27, 13, flat, {
    capUV: (x, y, side) => side
      ? uvIn(HR, (x + 155) / 310, (y - HEAD) / 105)
      : uvIn(STRIP(4), (y - HEAD) / 105, (x + 155) / 310),
    sideUV: (x, y, z, i) => (i === 1 || i === 6)
      ? uvIn(END, (z + 27) / 40, (y - HEAD) / 81)
      : uvIn(STRIP(4), (z + 27) / 40, (x + 155) / 310),
  });

  // ---- soap shelf: a shallow tray with a raised lip, profile in (z, y) ----
  const tray = [[-5, 454], [17, 451], [17, 465], [11, 467], [1, 473], [1, HEAD], [-5, HEAD]];
  const trayAcross = [0.02, 0.17, 0.4, 0.47, 0.58, 0.99];
  prism(W, tray, -120, 120, (z, y, x) => [x, y, z], {
    flip: true,
    skip: [5], // the face against the head rail
    capUV: (z, y) => uvIn(END, (z + 5) / 22, (y - 451) / 54),
    sideUV: (z, y, x, i) => {
      const at = tray.findIndex(([a, b]) => a === z && b === y);
      if (i === 6) return uvIn(STRIP(4), at === i ? 0 : 1, (x + 120) / 240); // the back
      return uvIn(STRIP(2), trayAcross[at === i ? i : i + 1], (x + 120) / 240);
    },
  });

  // ---- bottom rail ----
  prism(W, [[-120, 122], [120, 122], [120, 163], [-120, 163]], -9, 9, flat, {
    skip: [1, 3],
    capUV: (x, y) => uvIn(STRIP(3), (y - 122) / 41, (x + 120) / 240),
    sideUV: (x, y, z) => uvIn(STRIP(3), (z + 9) / 18, (x + 120) / 240),
  });

  // ---- zinc: nine real ripples, then the flat back of the soap well ----
  const line = [[PAN0, 0], [166, 0]];
  for (let k = 0; k <= NRIP * 2; k++) line.push([RIP0 + (k * PITCH) / 2, k % 2 ? 4 : -4]);
  line.push([451, 0], [457, -1]);
  const zuv = (x, y) => uvIn(PR, (x + 125) / 250, (y - PAN0) / (PAN1 - PAN0));
  const up = [0, 0, 1]; // the rib shading is all the normal map's
  for (let i = 0; i < line.length - 1; i++) {
    const [y0, z0] = line[i], [y1, z1] = line[i + 1];
    const a = [-125, y0, z0], b = [125, y0, z0], c = [125, y1, z1], d = [-125, y1, z1];
    tri(Z, [a, b, c], [zuv(-125, y0), zuv(125, y0), zuv(125, y1)], up);
    tri(Z, [a, c, d], [zuv(-125, y0), zuv(125, y1), zuv(-125, y1)], up);
  }

  const board = new THREE.Group();
  board.add(mesh(W, wood, "frame"), mesh(Z, zinc, "zinc_panel"));

  // lay it on its back: it rests on the head rail's back edge and the whole leg
  const tilt = Math.atan2(27 - 11, HEAD);
  board.rotation.x = -Math.PI / 2 + tilt;
  board.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(board, true);
  const mid = box.getCenter(new THREE.Vector3());
  board.position.set(-mid.x, -box.min.y, -mid.z);

  const group = new THREE.Group();
  group.name = "washboard";
  group.add(board);
  return group;
}
