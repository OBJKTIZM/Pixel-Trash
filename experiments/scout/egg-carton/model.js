import * as THREE from "three";

// Egg carton for twelve: grey moulded pulp, tray of 2 x 6 cups, lid hinged at the back and
// left open and a little askew. 30 x 10 cm footprint, 3.5 cm tray. Metres, Y up, front +Z.

const W = 0.30, D = 0.10, H = 0.035; // tray
const LID_H = 0.032;
const CELL = 0.05, HEX_R = 0.0215, CUP_DEPTH = 0.027;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---- texture atlas: lid print on top (y 0..170), pulp below (y 176..512) ----
function makeTexture() {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const r = rng(7);

  // pulp
  g.fillStyle = "#9d988d";
  g.fillRect(0, 170, S, S - 170);
  for (let i = 0; i < 2600; i++) {
    const x = r() * S, y = 176 + r() * (S - 176), l = 3 + r() * 9, a = r() * Math.PI;
    const v = 120 + r() * 70;
    g.strokeStyle = `rgba(${v},${v - 3},${v - 12},${0.18 + r() * 0.25})`;
    g.lineWidth = 0.8 + r() * 1.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 500; i++) { // dark flecks of newsprint
    g.fillStyle = `rgba(50,48,44,${0.25 + r() * 0.3})`;
    g.fillRect(r() * S, 176 + r() * (S - 176), 1 + r() * 1.5, 1 + r() * 1.5);
  }
  // soft mottling
  for (let i = 0; i < 40; i++) {
    const x = r() * S, y = 176 + r() * (S - 176), rad = 20 + r() * 50;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const dark = r() < 0.5;
    gr.addColorStop(0, dark ? "rgba(60,55,45,0.14)" : "rgba(200,195,180,0.14)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // lid print: paper-ish label, faded
  g.fillStyle = "#b3ae9f"; g.fillRect(0, 0, S, 170);
  for (let i = 0; i < 700; i++) {
    const v = 130 + r() * 60;
    g.strokeStyle = `rgba(${v},${v - 3},${v - 12},0.25)`;
    g.lineWidth = 1;
    const x = r() * S, y = r() * 170, a = r() * Math.PI;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); g.stroke();
  }
  // band
  g.fillStyle = "#2f5d7a"; g.fillRect(24, 24, S - 48, 122);
  g.fillStyle = "#d9d2bd"; g.fillRect(24, 74, S - 48, 40);
  // egg icon
  g.fillStyle = "#e8e0c8";
  g.beginPath(); g.ellipse(76, 56, 20, 26, 0, 0, 7); g.fill();
  g.fillStyle = "#c9a14a"; g.beginPath(); g.ellipse(76, 62, 8, 9, 0, 0, 7); g.fill();
  g.fillStyle = "#d9d2bd";
  g.font = "bold 34px sans-serif"; g.textBaseline = "middle";
  g.fillText("HOLLOW BROOK", 120, 49);
  g.fillStyle = "#2f5d7a";
  g.font = "bold 28px sans-serif";
  g.fillText("FARM EGGS", 40, 94);
  g.font = "bold 20px sans-serif";
  g.fillText("GRADE A  LARGE", 270, 94);
  g.fillStyle = "#d9d2bd";
  g.font = "bold 18px sans-serif";
  g.fillText("12 EGGS  ·  KEEP COOL", 40, 130);
  g.fillStyle = "#b5483a"; g.fillRect(390, 120, 90, 18);

  // wear on the print: scuffs, stains, grime
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(175,170,155,${0.35 + r() * 0.4})`;
    const x = r() * S, y = r() * 170;
    g.fillRect(x, y, 2 + r() * 14, 1 + r() * 3);
  }
  function stain(x, y, rx, ry, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.7, `rgba(${col},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rx, 0, 7); g.fill(); g.restore();
  }
  stain(380, 80, 60, 40, "110,80,35", 0.55);   // dried yolk
  stain(60, 140, 55, 25, "70,55,35", 0.5);
  stain(250, 20, 80, 14, "80,70,50", 0.35);
  // water ring
  g.strokeStyle = "rgba(90,70,40,0.45)"; g.lineWidth = 3;
  g.beginPath(); g.ellipse(190, 100, 40, 30, 0.3, 0, 7); g.stroke();
  // stains on pulp
  stain(130, 260, 80, 50, "95,75,40", 0.45);
  stain(400, 400, 90, 60, "70,60,45", 0.4);
  stain(300, 220, 50, 25, "125,95,40", 0.5);
  stain(60, 470, 70, 30, "50,48,40", 0.45);
  stain(460, 250, 40, 30, "90,110,80", 0.3); // damp / mould
  // grime along top and bottom edge of the pulp band
  for (let i = 0; i < 12; i++) stain(r() * S, 176 + r() * 8, 40, 12, "60,52,40", 0.25);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---- geometry builder: flat-shaded triangles, wound to face a hint direction ----
function builder() {
  const pos = [], uv = [], col = [];
  function tri(a, b, c, hint) {
    // a,b,c: {p:[x,y,z], uv:[u,v], s: shade}
    const A = new THREE.Vector3(...a.p), B = new THREE.Vector3(...b.p), C = new THREE.Vector3(...c.p);
    const n = new THREE.Vector3().crossVectors(B.clone().sub(A), C.clone().sub(A));
    if (n.dot(new THREE.Vector3(...hint)) < 0) { const t = b; b = c; c = t; }
    for (const v of [a, b, c]) {
      pos.push(...v.p); uv.push(...v.uv); col.push(v.s, v.s, v.s);
    }
  }
  function build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }
  return { tri, build };
}

// uv helpers: a, b in 0..1 -> pulp band (y 180..508)
const pulpUV = (a, b) => [0.01 + a * 0.98, 1 - (180 + b * 328) / 512];
// lid print: a across, b from back (0) to front (1)
const printUV = (a, b) => [0.01 + a * 0.98, 1 - (2 + b * 166) / 512];

const V = (p, uvv, s = 1) => ({ p, uv: uvv, s });

function buildTray() {
  const B = builder();
  const hw = W / 2, hd = D / 2, ins = 0.012;
  const wall = (p) => V(p, pulpUV((p[0] + hw) / W + p[2] * 0.7, p[1] / H * 0.6 + 0.3), 0.78 + 0.22 * (p[1] / H));
  // flared outer walls (bottom inset), outward
  const bl = [-hw + ins, 0, -hd + ins], br = [hw - ins, 0, -hd + ins], fr = [hw - ins, 0, hd - ins], fl = [-hw + ins, 0, hd - ins];
  const tl = [-hw, H, -hd], tr = [hw, H, -hd], tfr = [hw, H, hd], tfl = [-hw, H, hd];
  const mid = [0, H * 0.5, 0];
  function quad(a, b, c, d) {
    const cx = (a[0] + b[0] + c[0] + d[0]) / 4 - mid[0], cy = (a[1] + b[1] + c[1] + d[1]) / 4 - mid[1], cz = (a[2] + b[2] + c[2] + d[2]) / 4 - mid[2];
    B.tri(wall(a), wall(b), wall(c), [cx, cy, cz]);
    B.tri(wall(a), wall(c), wall(d), [cx, cy, cz]);
  }
  quad(bl, br, tr, tl); // back
  quad(br, fr, tfr, tr); // right
  quad(fr, fl, tfl, tfr); // front
  quad(fl, bl, tl, tfl); // left
  // underside
  B.tri(wall(bl), wall(br), wall(fr), [0, -1, 0]);
  B.tri(wall(bl), wall(fr), wall(fl), [0, -1, 0]);

  // deck: 12 square cells, each with a hex hole and a cone cup
  const rnd = rng(11);
  const hexOffset = Math.PI / 6 * 0;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
    const cx = -0.125 + i * CELL, cz = -0.025 + j * CELL;
    const h = CELL / 2;
    const contour = [[cx - h, cz - h], [cx + h, cz - h], [cx + h, cz + h], [cx - h, cz + h]];
    // the flared walls make the deck outline the tray's top rectangle: cells span it exactly
    // (cells cover x -0.15..0.15, z -0.05..0.05)
    const hex = [];
    for (let k = 0; k < 6; k++) {
      const a = hexOffset + k * Math.PI / 3;
      hex.push([cx + Math.cos(a) * HEX_R, cz + Math.sin(a) * HEX_R]);
    }
    const idx = THREE.ShapeUtils.triangulateShape(
      contour.map(p => new THREE.Vector2(p[0], p[1])),
      [hex.map(p => new THREE.Vector2(p[0], p[1]))]
    );
    const all = contour.concat(hex);
    const dv = (p) => V([p[0], H, p[1]], pulpUV((p[0] + hw) / W, (p[1] + hd) / D), 1);
    for (const f of idx) B.tri(dv(all[f[0]]), dv(all[f[1]]), dv(all[f[2]]), [0, 1, 0]);

    // cup cone: rim at deck height, tip below; the crushed cup (cell 4,0) is shallow and leaning
    let depth = CUP_DEPTH + (rnd() - 0.5) * 0.002;
    let tx = cx + (rnd() - 0.5) * 0.002, tz = cz + (rnd() - 0.5) * 0.002;
    if (i === 4 && j === 0) { depth = 0.014; tx += 0.006; tz -= 0.004; }
    const tip = V([tx, H - depth, tz], pulpUV((tx + hw) / W, (tz + hd) / D), 0.5);
    for (let k = 0; k < 6; k++) {
      const p = hex[k], q = hex[(k + 1) % 6];
      const ra = V([p[0], H, p[1]], pulpUV((p[0] + hw) / W, (p[1] + hd) / D), 0.9);
      const rb = V([q[0], H, q[1]], pulpUV((q[0] + hw) / W, (q[1] + hd) / D), 0.9);
      const mx = (p[0] + q[0]) / 2, mz = (q[1] + p[1]) / 2;
      B.tri(ra, rb, tip, [cx - mx, 0.8, cz - mz]); // inside face: up and toward the axis
    }
  }

  // cone posts between the cups: 3-sided peaks where four cells meet, the lid's stops
  for (let i = 1; i < 6; i++) {
    const px = -0.15 + i * CELL, pz = 0, r = 0.0065, ph = 0.017;
    const apex = V([px, H + ph, pz], pulpUV((px + hw) / W, 0.15), 1);
    const ring = [];
    for (let k = 0; k < 3; k++) {
      const a = Math.PI / 2 + k * Math.PI * 2 / 3;
      ring.push([px + Math.cos(a) * r, pz + Math.sin(a) * r]);
    }
    for (let k = 0; k < 3; k++) {
      const p = ring[k], q = ring[(k + 1) % 3];
      const mk = (pp) => V([pp[0], H, pp[1]], pulpUV((pp[0] + hw) / W, 0.15), 0.95);
      const mx = (p[0] + q[0]) / 2 - px, mz = (p[1] + q[1]) / 2 - pz;
      B.tri(mk(p), mk(q), apex, [mx, 0.6, mz]);
    }
  }
  return B.build();
}

function buildLid() {
  // local space: hinge at origin, closed lid occupies z 0..D, y 0..LID_H, open side down
  const B = builder();
  const hw = W / 2, ins = 0.007;
  const base = [[-hw, 0, 0], [hw, 0, 0], [hw, 0, D], [-hw, 0, D]];
  const top = [[-hw + ins, LID_H, ins], [hw - ins, LID_H, ins], [hw - ins, LID_H, D - ins], [-hw + ins, LID_H, D - ins]];
  const cen = [0, LID_H / 2, D / 2];

  const tp = (p) => V(p, printUV((p[0] + hw - ins) / (W - 2 * ins), (p[2] - ins) / (D - 2 * ins)), 1);
  const side = (p) => V(p, pulpUV((p[0] + hw) / W + p[2], p[1] / LID_H * 0.5 + 0.5), p[1] > 0 ? 1 : 0.8);
  // top panel (outer face points up in lid space; double sided so the inside shows once opened)
  B.tri(tp(top[0]), tp(top[1]), tp(top[2]), [0, 1, 0]);
  B.tri(tp(top[0]), tp(top[2]), tp(top[3]), [0, 1, 0]);
  // four chamfered sides
  for (let k = 0; k < 4; k++) {
    const a = base[k], b = base[(k + 1) % 4], c = top[(k + 1) % 4], d = top[k];
    const hint = [(a[0] + b[0] + c[0] + d[0]) / 4 - cen[0], 0.2 * 0, (a[2] + b[2] + c[2] + d[2]) / 4 - cen[2]];
    B.tri(side(a), side(b), side(c), hint);
    B.tri(side(a), side(c), side(d), hint);
  }
  // inside of the lid: plain pulp, a hair below the printed outside
  const ip = (p) => V(p, pulpUV((p[0] + hw) / W, p[2] / D), 0.92);
  const k = 0.985;
  const sh = (p) => [cen[0] + (p[0] - cen[0]) * k, Math.max(p[1] - 0.0008, 0), cen[2] + (p[2] - cen[2]) * k];
  B.tri(ip(sh(top[0])), ip(sh(top[1])), ip(sh(top[2])), [0, -1, 0]);
  B.tri(ip(sh(top[0])), ip(sh(top[2])), ip(sh(top[3])), [0, -1, 0]);
  for (let k2 = 0; k2 < 4; k2++) {
    const a = sh(base[k2]), b = sh(base[(k2 + 1) % 4]), c = sh(top[(k2 + 1) % 4]), d = sh(top[k2]);
    const hint = [cen[0] - (a[0] + b[0] + c[0] + d[0]) / 4, 0, cen[2] - (a[2] + b[2] + c[2] + d[2]) / 4];
    B.tri(ip(a), ip(b), ip(c), hint);
    B.tri(ip(a), ip(c), ip(d), hint);
  }
  // lock tab: hangs from the front edge to tuck into the tray's front (small, slightly torn off)
  const tab = [[-0.024, 0.002, D], [0.024, 0.002, D], [0.019, -0.016, D - 0.003], [-0.014, -0.012, D - 0.002]];
  const tt = (p) => V(p, pulpUV((p[0] + 0.03) / 0.06, 0.2 + (p[1] + 0.02) * 5), 0.9);
  B.tri(tt(tab[0]), tt(tab[1]), tt(tab[2]), [0, 0, 1]);
  B.tri(tt(tab[0]), tt(tab[2]), tt(tab[3]), [0, 0, 1]);
  B.tri(tt(tab[0]), tt(tab[1]), tt(tab[2]), [0, 0, -1]);
  B.tri(tt(tab[0]), tt(tab[2]), tt(tab[3]), [0, 0, -1]);
  return B.build();
}

export default function make() {
  const root = new THREE.Group();
  root.name = "egg-carton";
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.FrontSide,
  });

  const tray = new THREE.Mesh(buildTray(), mat);
  tray.name = "tray";
  root.add(tray);

  const lid = new THREE.Mesh(buildLid(), mat);
  lid.name = "lid";
  lid.rotation.order = "YXZ";
  lid.rotation.set(-1.84, 0.04, 0.025);
  lid.position.set(0, H, -D / 2);
  root.add(lid);

  root.position.z = 0.02;
  const wrap = new THREE.Group();
  wrap.add(root);
  wrap.name = "egg-carton";
  return wrap;
}
