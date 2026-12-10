import * as THREE from "three";

// Sun-worn green water tank: corrugated wall, domed top, chewed screw lid,
// a snapped outlet at the foot, a snapped overflow stub, a slumped dent.

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export default function make() {
  const rand = rng(11);
  const R = (a, b) => a + (b - a) * rand();
  const SIDES = 20;
  const RV = 0.512, RO = 0.54;

  // ---- profile (radius, height) from the base up through ribs, dome, lid
  const P = [[0, 0], [0.47, 0], [0.50, 0.025], [RV, 0.07]];
  for (let k = 0; k < 5; k++) {
    const y0 = 0.07 + k * 0.11;
    P.push([RO, y0 + 0.028], [RO, y0 + 0.074], [RV, y0 + 0.11]);
  }
  P.push([0.525, 0.67], [0.505, 0.735], [0.45, 0.80], [0.37, 0.855], [0.27, 0.885], [0.19, 0.898]);
  const lidStart = P.length;
  P.push([0.16, 0.9], [0.16, 0.942], [0.135, 0.95], [0, 0.95]);

  // arclength -> v (body band occupies canvas rows 0..780)
  const s = [0, 0];
  for (let i = 2; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const S = s[s.length - 1];
  const V0 = 1 - 780 / 1024;
  const vOf = (i) => V0 + (1 - V0) * (s[i] / S);
  const rowOf = (i) => (1 - vOf(i)) * 1024;
  const rowAtY = (y) => {
    for (let i = 2; i < P.length; i++) {
      if (y <= P[i][1] || i === P.length - 1) {
        const a = P[i - 1][1], b = P[i][1];
        const t = b === a ? 0 : Math.min(1, Math.max(0, (y - a) / (b - a)));
        return rowOf(i - 1) + (rowOf(i) - rowOf(i - 1)) * t;
      }
    }
    return 0;
  };

  // ---- body lathe
  const NR = P.length, NC = SIDES + 1;
  const pos = new Float32Array(NR * NC * 3), uv = new Float32Array(NR * NC * 2);
  for (let i = 0; i < NR; i++) for (let j = 0; j < NC; j++) {
    const th = (j / SIDES) * Math.PI * 2;
    let r = P[i][0], y = P[i][1];
    const jj = j % SIDES;
    // chewed screw lid edge + knurl
    if (i >= lidStart && i < lidStart + 3) {
      r += (jj % 2 ? 0.008 : 0);
      if (jj >= 3 && jj <= 6) r -= 0.012 * (jj === 4 || jj === 5 ? 1.2 : 0.6);
      if (jj === 13) r -= 0.008;
    }
    // slump: the dome sags in on one side
    const dth = Math.atan2(Math.sin(th - 4.0), Math.cos(th - 4.0));
    const w = Math.exp(-Math.pow(dth / 0.7, 2));
    const hh = smooth(0.58, 0.8, y) * (1 - smooth(0.88, 0.9, y));
    if (r > 0.17) { r *= 1 - 0.27 * w * hh; y -= 0.10 * w * hh; }
    // crushed lower ribs on the side it was dragged
    const dt2 = Math.atan2(Math.sin(th - 1.6), Math.cos(th - 1.6));
    const w2 = Math.exp(-Math.pow(dt2 / 0.4, 2));
    if (y < 0.5 && y > 0.04 && r > 0.3) { r -= 0.02 * w2 * smooth(0.04, 0.12, y); }
    // slight unevenness
    if (r > 0.3) r *= 1 + 0.004 * Math.sin(th * 3 + y * 5);
    const k = i * NC + j;
    pos[k * 3] = r * Math.sin(th); pos[k * 3 + 1] = y; pos[k * 3 + 2] = r * Math.cos(th);
    uv[k * 2] = (2 * j) / SIDES; uv[k * 2 + 1] = vOf(i);
  }
  const idx = [];
  for (let i = 0; i < NR - 1; i++) for (let j = 0; j < SIDES; j++) {
    const p0 = i * NC + j, p1 = p0 + 1, p2 = p0 + NC, p3 = p2 + 1;
    idx.push(p0, p1, p2, p1, p3, p2);
  }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  bg.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  bg.setIndex(idx);
  bg.computeVertexNormals();
  {
    const n = bg.attributes.normal;
    for (let i = 0; i < NR; i++) {
      const a = i * NC, b = i * NC + SIDES;
      const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b);
      const l = Math.hypot(x, y, z) || 1;
      n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
    }
  }

  // ---- small snapped fittings (lathed along +Y then turned)
  function stub(prof, sides, jag, vA, vB, seed) {
    const rr = rng(seed);
    const nr = prof.length, nc = sides + 1;
    const p = new Float32Array(nr * nc * 3), u = new Float32Array(nr * nc * 2);
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) {
      const th = (j / sides) * Math.PI * 2;
      let r = prof[i][0], t = prof[i][1];
      if (jag.includes(i)) t += (rr() - 0.5) * 0.02 + (j % sides === 2 ? -0.012 : 0);
      const k = i * nc + j;
      p[k * 3] = r * Math.sin(th); p[k * 3 + 1] = t; p[k * 3 + 2] = r * Math.cos(th);
      u[k * 2] = j / sides; u[k * 2 + 1] = vA + (vB - vA) * (i / (nr - 1));
    }
    const ix = [];
    for (let i = 0; i < nr - 1; i++) for (let j = 0; j < sides; j++) {
      const a = i * nc + j, b = a + 1, c = a + nc, d = c + 1;
      ix.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(u, 2));
    g.setIndex(ix); g.computeVertexNormals();
    return g;
  }
  // outlet at the foot, front: boss, flange, pipe, snapped end
  const outlet = stub(
    [[0.05, -0.03], [0.05, 0.035], [0.066, 0.04], [0.066, 0.065], [0.036, 0.07], [0.036, 0.105], [0.036, 0.118], [0.022, 0.118], [0.022, 0.09], [0, 0.09]],
    8, [6, 7], 0.08, 0.2, 5);
  outlet.rotateX(Math.PI / 2); outlet.translate(0.02, 0.115, 0.485);
  // overflow stub on the shoulder at the back, snapped
  const over = stub(
    [[0.04, -0.03], [0.04, 0.03], [0.03, 0.035], [0.03, 0.065], [0.03, 0.078], [0.018, 0.078], [0.018, 0.05], [0, 0.05]],
    8, [4, 5], 0.2, 0.3, 9);
  over.rotateX(-Math.PI / 2 - 0.35); over.translate(-0.08, 0.72, -0.46);

  // ---- texture: the wall band is repeated twice round the tank, so texels are fine
  const c = document.createElement("canvas"); c.width = c.height = 1024;
  const g = c.getContext("2d");
  const W = 1024, BODY = 780;
  const wrap = (fn) => { fn(0); fn(W); fn(-W); };
  const rib = [];
  for (let k = 0; k < 5; k++) rib.push({ a: rowOf(3 + 3 * k), b: rowOf(4 + 3 * k), c: rowOf(5 + 3 * k), d: rowOf(6 + 3 * k) });
  const rowTop = rowAtY(0.62), rowLid = rowAtY(0.9), rowFoot = rowAtY(0.0);

  // soft value noise: random small canvas scaled up with smoothing
  function noise(size, rows, alpha, lightMix) {
    const n = document.createElement("canvas"); n.width = size; n.height = Math.max(2, Math.round(size * rows / W));
    const nc = n.getContext("2d"), im = nc.createImageData(n.width, n.height);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = rand() < lightMix ? R(200, 255) : R(0, 60);
      im.data[i] = v; im.data[i + 1] = v * 1.03; im.data[i + 2] = v * 0.9; im.data[i + 3] = 255 * Math.abs(v - 128) / 128;
    }
    nc.putImageData(im, 0, 0);
    g.save(); g.imageSmoothingEnabled = true; g.globalAlpha = alpha; g.drawImage(n, 0, 0, W, rows); g.restore();
  }

  // 1 base: deep dull green, chalky only up on the dome and upper ribs
  const gr = g.createLinearGradient(0, 0, 0, BODY);
  gr.addColorStop(0, "#7b8c6b"); gr.addColorStop(0.2, "#667c57"); gr.addColorStop(0.5, "#4a6039");
  gr.addColorStop(0.85, "#33452a"); gr.addColorStop(1, "#242f1d");
  g.fillStyle = gr; g.fillRect(0, 0, W, 1024);
  g.fillStyle = "#222b1c"; g.fillRect(0, BODY, W, 1024 - BODY);
  const ch = g.createLinearGradient(0, 0, 0, rowTop + 60);
  ch.addColorStop(0, "rgba(205,212,185,0.22)"); ch.addColorStop(0.7, "rgba(190,200,170,0.1)"); ch.addColorStop(1, "rgba(190,200,170,0)");
  g.fillStyle = ch; g.fillRect(0, 0, W, rowTop + 60);
  // broad fade/dirt blotches
  for (let n = 0; n < 70; n++) {
    const x = R(0, W), y = R(0, BODY), rad = R(40, 130), light = rand() < 0.4 && y < 400;
    const col = light ? "190,200,165" : (rand() < 0.5 ? "20,28,14" : "62,48,30");
    wrap((o) => {
      g.save(); g.translate(x + o, y); g.scale(1.3, 1);
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, rad);
      rg.addColorStop(0, `rgba(${col},${R(0.07, 0.16)})`); rg.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = rg; g.fillRect(-rad, -rad, rad * 2, rad * 2); g.restore();
    });
  }
  // rib shading
  for (const r of rib) {
    const sh = g.createLinearGradient(0, r.b, 0, r.a);
    sh.addColorStop(0, "rgba(0,0,0,0.08)"); sh.addColorStop(1, "rgba(6,12,4,0.5)");
    g.fillStyle = sh; g.fillRect(0, r.b, W, r.a - r.b);
    g.fillStyle = "rgba(200,215,180,0.11)"; g.fillRect(0, r.c, W, (r.d - r.c) * 0.6);
    g.fillStyle = "rgba(200,215,180,0.1)"; g.fillRect(0, r.b - 2, W, 4);
  }

  // label: a torn, peeling, bleached sticker on the wall (front; repeats on the far side)
  {
    const LW = 190, LH = 120;
    const lc = document.createElement("canvas"); lc.width = LW; lc.height = LH;
    const l = lc.getContext("2d");
    l.fillStyle = "#b4b293"; l.fillRect(0, 0, LW, LH);
    l.fillStyle = "rgba(70,92,120,0.8)"; l.fillRect(0, 0, LW, 22);
    l.fillStyle = "rgba(225,225,205,0.6)"; l.font = "bold 17px sans-serif"; l.fillText("AQUAVAT 1000 L", 8, 17);
    l.fillStyle = "rgba(40,52,66,0.75)"; l.font = "bold 34px sans-serif"; l.fillText("WATER", 12, 62);
    l.font = "bold 14px sans-serif"; l.fillText("NOT FOR DRINKING", 12, 86);
    l.font = "10px sans-serif"; l.fillText("MAX 40 C  KEEP SEALED", 12, 106);
    for (let n = 0; n < 900; n++) { l.fillStyle = rand() < 0.5 ? "rgba(70,60,35,0.35)" : "rgba(200,200,175,0.3)"; l.fillRect(R(0, LW), R(0, LH), R(1, 3), R(1, 2)); }
    for (let n = 0; n < 40; n++) { l.fillStyle = "rgba(40,45,25,0.4)"; l.fillRect(R(0, LW), R(40, LH), R(1, 3), R(15, 60)); }
    l.globalCompositeOperation = "destination-out";
    // peeled-away patches grown from the edges
    for (let n = 0; n < 900; n++) {
      const x = R(0, LW), y = R(0, LH);
      const edge = Math.min(x, LW - x, y, LH - y);
      const k = Math.sin(x * 0.09 + 1) * Math.cos(y * 0.13) + R(-0.3, 0.3);
      if (k > 0.55 - Math.min(0.5, 14 / (edge + 6))) l.fillRect(x, y, R(2, 9), R(2, 6));
    }
    for (let x = 0; x < LW; x += 3) { l.fillRect(x, 0, 3, R(0, 7)); l.fillRect(x, LH - R(0, 12), 3, 14); }
    for (let y = 0; y < LH; y += 3) { l.fillRect(LW - R(0, 25), y, 40, 3); l.fillRect(0, y, R(0, 6), 3); }
    l.fillRect(R(60, 120), R(20, 50), R(30, 50), 3); // peeled slit
    l.globalCompositeOperation = "source-over";
    wrap((o) => { g.save(); g.globalAlpha = 1; g.drawImage(lc, o - LW / 2 + 10, rowAtY(0.5) - LH / 2, LW, LH); g.restore(); });
    // the sticker's shadowy lifted lower edge
    g.fillStyle = "rgba(10,16,8,0.25)"; wrap((o) => g.fillRect(o - LW / 2 + 20, rowAtY(0.5) + LH / 2 - 4, LW - 40, 3));
  }

  // 2 soft grain: noise at several scales, then very fine specks
  noise(96, BODY, 0.18, 0.5); noise(256, BODY, 0.16, 0.5); noise(512, BODY, 0.13, 0.5); noise(1024, BODY, 0.1, 0.5);
  for (let n = 0; n < 60000; n++) {
    g.fillStyle = rand() < 0.5 ? `rgba(215,225,195,${R(0.03, 0.1)})` : `rgba(8,14,5,${R(0.04, 0.12)})`;
    g.fillRect(R(0, W), R(0, BODY), 1, 1);
  }

  // 3 grime: lower third, undersides of every rib, mud in the lowest rib
  const gm = g.createLinearGradient(0, BODY * 0.55, 0, BODY);
  gm.addColorStop(0, "rgba(40,32,18,0)"); gm.addColorStop(1, "rgba(30,24,12,0.5)");
  g.fillStyle = gm; g.fillRect(0, BODY * 0.55, W, BODY * 0.45);
  for (const r of rib) {
    // black-green on the underside, thickest at the valley, ragged edge above it
    for (let x = 0; x < W; x += 2) {
      const dens = 0.55 + 0.35 * Math.sin(x * 0.021 + r.a) * Math.sin(x * 0.007 + 2);
      const h = (r.a - r.b) * R(0.3, 0.95) * dens;
      g.fillStyle = `rgba(${R(6, 20) | 0},${R(14, 28) | 0},${R(6, 14) | 0},${R(0.3, 0.7)})`;
      g.fillRect(x, r.a - h, 3, h + 3);
    }
    for (let x = 0; x < W; x += 3) { g.fillStyle = `rgba(5,10,4,${R(0.3, 0.7)})`; g.fillRect(x, r.a - 2, 3, 5); }
  }
  for (let n = 0; n < 5000; n++) { // mud splash, thick in the lowest rib
    const y = rowFoot - Math.pow(rand(), 2.4) * 260;
    g.fillStyle = `rgba(${R(60, 95) | 0},${R(46, 68) | 0},${R(26, 42) | 0},${R(0.15, 0.5)})`;
    g.fillRect(R(0, W), y, R(1, 5), R(1, 3));
  }

  // 4 worn rib tops: chalky broken bands
  for (const r of rib) for (let n = 0; n < 30; n++) {
    const x = R(0, W), wd = R(12, 70), y = R(r.b, r.c);
    g.fillStyle = `rgba(${R(170, 205) | 0},${R(180, 210) | 0},${R(155, 185) | 0},${R(0.08, 0.22)})`;
    wrap((o) => g.fillRect(x + o, y - 2, wd, R(2, 5)));
  }
  g.fillStyle = "rgba(190,200,170,0.28)"; g.fillRect(0, rowLid - 9, W, 11);
  for (let n = 0; n < 160; n++) {
    g.fillStyle = `rgba(${R(180, 215) | 0},${R(190, 215) | 0},${R(165, 195) | 0},${R(0.15, 0.4)})`;
    g.fillRect(R(0, W), R(rowLid - 13, rowLid + 6), R(2, 10), R(1, 3));
  }

  // 5 algae runs: down the dome from the lid, and from every rib
  for (let n = 0; n < 70; n++) {
    const x = R(0, W), len = R(60, rowTop - rowLid + 100), wd = R(1.5, 4);
    for (let t = 0; t < len; t += 3) {
      g.fillStyle = `rgba(12,22,8,${0.5 * Math.pow(1 - t / len, 1.3)})`;
      g.fillRect(x + Math.sin(t * 0.07 + x) * 2.5, rowLid + 6 + t, wd, 3.5);
    }
  }
  for (let n = 0; n < 220; n++) {
    const r = rib[(rand() * 5) | 0], x = R(0, W), y0 = rand() < 0.6 ? r.a : r.d, len = R(18, 140), wd = R(1, 3.5);
    for (let t = 0; t < len; t += 3) {
      g.fillStyle = `rgba(10,20,7,${0.6 * (1 - t / len)})`;
      g.fillRect(x + Math.sin(t * 0.11 + x) * 1.5, y0 + t, wd, 3.5);
    }
  }
  // thick black round the outlet (front, and its twin) and running down from it
  wrap((o) => {
    const oy = rowAtY(0.115);
    for (let n = 0; n < 2; n++) {
      const rg = g.createRadialGradient(o + 4, oy, 0, o + 4, oy, 95);
      rg.addColorStop(0, "rgba(4,9,3,0.85)"); rg.addColorStop(0.5, "rgba(4,9,3,0.45)"); rg.addColorStop(1, "rgba(4,9,3,0)");
      g.save(); g.translate(0, 0); g.fillStyle = rg; g.fillRect(o - 100, oy - 100, 210, 200); g.restore();
    }
    for (let n = 0; n < 60; n++) {
      const x = R(-40, 50), y0 = oy + R(-30, 20), len = R(40, 190);
      for (let t = 0; t < len; t += 3) {
        g.fillStyle = `rgba(4,9,3,${0.7 * (1 - t / len)})`;
        g.fillRect(o + x + Math.sin(t * 0.1 + x) * 2, y0 + t, R(1.5, 4), 3.5);
      }
    }
  });

  // dome cracks: fine, with dirt in them
  for (let n = 0; n < 11; n++) {
    let x = R(0, W), y = rowLid + 8;
    const reach = R(40, rowTop - rowLid - 10), pts = [[x, y]];
    for (let t = 0; t < reach; t += R(4, 10)) { x += R(-4, 4); y += R(4, 10); pts.push([x, y]); }
    const stroke = (style, wd, dx) => {
      g.strokeStyle = style; g.lineWidth = wd; g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p[0] + dx, p[1]) : g.moveTo(p[0] + dx, p[1]))); g.stroke();
    };
    stroke("rgba(30,25,12,0.28)", 3.2, 0); // dirt stain
    stroke("rgba(10,12,6,0.85)", 0.8, 0);
    stroke("rgba(200,210,180,0.2)", 0.6, 1.2);
    if (rand() < 0.6 && pts.length > 3) {
      let [bx, by] = pts[2]; g.lineWidth = 0.7; g.strokeStyle = "rgba(10,12,6,0.7)"; g.beginPath(); g.moveTo(bx, by);
      const dir = rand() < 0.5 ? -1 : 1;
      for (let t = 0; t < 8; t++) { bx += dir * R(3, 8); by += R(2, 7); g.lineTo(bx, by); }
      g.stroke();
    }
  }

  // 6 scratches: pale, low, on the dragged side
  for (let n = 0; n < 190; n++) {
    const x = rand() < 0.75 ? R(150, 520) : R(0, W), y = BODY - Math.pow(rand(), 1.6) * 520, a = R(-0.5, 0.5), len = R(8, 55);
    g.strokeStyle = rand() < 0.75 ? `rgba(200,212,180,${R(0.15, 0.4)})` : `rgba(15,20,10,${R(0.25, 0.5)})`;
    g.lineWidth = R(0.5, 1.2); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  // bottom strip: fittings, dark crusted
  for (let n = 0; n < 9000; n++) {
    g.fillStyle = rand() < 0.5 ? `rgba(120,130,100,${R(0.05, 0.2)})` : `rgba(5,8,4,${R(0.2, 0.5)})`;
    g.fillRect(R(0, W), R(BODY, 1024), R(1, 3), 1 + rand() * 2);
  }
  for (let n = 0; n < 40; n++) { g.fillStyle = `rgba(130,140,105,${R(0.08, 0.18)})`; g.fillRect(R(0, W), R(BODY, 1024), R(20, 80), R(2, 6)); }
  g.fillStyle = "rgba(5,10,4,0.35)"; g.fillRect(0, BODY + 100, W, 60);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.wrapS = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0.0, color: 0xdcdcd2 });

  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(bg, mat), new THREE.Mesh(outlet, mat), new THREE.Mesh(over, mat));
  grp.name = "water tank";
  return grp;
}
