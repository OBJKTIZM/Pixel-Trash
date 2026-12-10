import * as THREE from "three";

// Foil ball: a crumpled wad of kitchen foil, 65 mm across, squashed flat on its underside,
// with a torn flap sticking out. Flat shaded facets from a jittered lat-long lattice
// (8 columns x 4 rings + 2 poles = 64 triangles) plus a 2-triangle torn flap = 66.

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const N = 8; // columns
const R = 4; // rings between the poles
const UW = 0.84; // body uses u in [0, UW]; the flap uses the strip to the right

function buildGeometry() {
  const rand = rng(1187);
  const base = 0.0345;
  // lattice points
  const P = []; // P[ring][col]
  const top = new THREE.Vector3(0.002, base * 0.5, -0.001);
  const bot = new THREE.Vector3(0, -base * 0.95, 0);
  for (let r = 1; r <= R; r++) {
    const row = [];
    const phi = (Math.PI * r) / (R + 1) + (rand() - 0.5) * 0.36;
    for (let c = 0; c < N; c++) {
      const th = ((c + (rand() - 0.5) * 0.6) / N) * Math.PI * 2;
      const rad = base * (0.8 + rand() * 0.34);
      row.push(new THREE.Vector3(
        Math.sin(phi) * Math.cos(th) * rad * 1.04,
        Math.cos(phi) * rad * 0.92,
        Math.sin(phi) * Math.sin(th) * rad
      ));
    }
    P.push(row);
  }
  // push some facets in as dents
  P[1][2].multiplyScalar(0.8);
  P[2][5].multiplyScalar(0.8);
  P[0][4].multiplyScalar(0.86);
  P[1][6].multiplyScalar(0.84);
  P[2][1].multiplyScalar(1.1);
  // squash: flat underside
  const floor = -0.0235;
  bot.y = floor;
  for (const row of P) for (const p of row) if (p.y < floor) p.y = floor;
  // make the lowest ring sit exactly on the floor
  for (const p of P[R - 1]) p.y = floor;
  // shift so the origin is on the ground
  const lift = -floor;
  top.y += lift; bot.y += lift;
  for (const row of P) for (const p of row) p.y += lift;

  const pos = [];
  const uv = [];
  const wind = [];
  const tri = (a, ua, b, ub, c, uc) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    uv.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };
  const U = (i) => (i / N) * UW;
  const V = (r) => 1 - (r / (R + 1)); // r: 0 top pole .. R+1 bottom pole
  // top cap (counter-clockwise seen from outside: looking down on top)
  for (let c = 0; c < N; c++) {
    const c2 = c + 1;
    tri(top, [(U(c) + U(c2)) / 2, V(0)], P[0][(c2) % N], [U(c2), V(1)], P[0][c], [U(c), V(1)]);
  }
  for (let r = 0; r < R - 1; r++) {
    for (let c = 0; c < N; c++) {
      const c2 = c + 1;
      const a = P[r][c], b = P[r][c2 % N], d = P[r + 1][c], e = P[r + 1][c2 % N];
      // alternate the diagonal for a less regular crumple
      if ((r + c) % 2 === 0) {
        tri(a, [U(c), V(r + 1)], b, [U(c2), V(r + 1)], d, [U(c), V(r + 2)]);
        tri(b, [U(c2), V(r + 1)], e, [U(c2), V(r + 2)], d, [U(c), V(r + 2)]);
      } else {
        tri(a, [U(c), V(r + 1)], b, [U(c2), V(r + 1)], e, [U(c2), V(r + 2)]);
        tri(a, [U(c), V(r + 1)], e, [U(c2), V(r + 2)], d, [U(c), V(r + 2)]);
      }
    }
  }
  for (let c = 0; c < N; c++) {
    const c2 = c + 1;
    tri(bot, [(U(c) + U(c2)) / 2, V(R + 1)], P[R - 1][c], [U(c), V(R)], P[R - 1][c2 % N], [U(c2), V(R)]);
  }

  // torn flap: sticks out of the front-right facets
  const A = P[1][0].clone(), B = P[1][1].clone();
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const out = new THREE.Vector3(mid.x, mid.y - 0.006, mid.z).normalize();
  const fa = A.clone().add(out.clone().multiplyScalar(0.024)).add(new THREE.Vector3(0, 0.006, 0.0));
  const fb = B.clone().add(out.clone().multiplyScalar(0.030)).add(new THREE.Vector3(0, -0.002, 0));
  const fc = fa.clone().lerp(fb, 0.5).add(out.clone().multiplyScalar(0.016)).add(new THREE.Vector3(0, 0.008, 0.0));
  // flap outline: root edge A-B, then out to fa, fc, fb (a bent torn quad)
  const f0 = A, f1 = B;
  const uL = UW + 0.02, uR = 0.99, vT = 0.98, vB = 0.02;
  const q = (u, v) => [u, v];
  // two triangles: (A, B, fb) and (A, fb, fa) bent by tip fc pulled up
  tri(f0, q(uL, vB), f1, q(uR, vB), fb.clone().lerp(fc, 0.6), q(uR, vT));
  tri(f0, q(uL, vB), fb.clone().lerp(fc, 0.6), q(uR, vT), fa.clone().lerp(fc, 0.3), q(uL, vT));

  for (let i = 0; i < pos.length; i += 3) { pos[i] *= 0.7; pos[i + 2] *= 0.94; }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  g.computeBoundingBox();
  return g;
}

function makeCanvas(n) {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  return c;
}

function paintTextures() {
  const S = 512;
  const rand = rng(77);
  const col = makeCanvas(S);
  const ctx = col.getContext("2d");
  const hc = makeCanvas(S);
  const hx = hc.getContext("2d");
  const bw = Math.floor(S * UW);

  // 1 base: dull grey foil, broad blotches of fade and dirt
  ctx.fillStyle = "#74767a";
  ctx.fillRect(0, 0, S, S);
  hx.fillStyle = "#808080";
  hx.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) {
    const x = rand() * S, y = rand() * S, r = 20 + rand() * 70;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = rand() < 0.55;
    const tone = dark ? "50,48,45" : "175,177,180";
    g.addColorStop(0, `rgba(${tone},${0.10 + rand() * 0.16})`);
    g.addColorStop(1, `rgba(${tone},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // lower part darker (the underside lies on the ground)
  const lg = ctx.createLinearGradient(0, S * 0.55, 0, S);
  lg.addColorStop(0, "rgba(40,36,30,0)");
  lg.addColorStop(1, "rgba(40,36,30,0.38)");
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, bw, S);

  // height: broad crumple relief + many short sharp creases at every angle
  for (let i = 0; i < 260; i++) {
    const x = rand() * S, y = rand() * S, a = rand() * Math.PI * 2, l = 8 + rand() * 38;
    const light = rand() < 0.5;
    hx.strokeStyle = light ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.38)";
    hx.lineWidth = 1 + rand() * 1.6;
    hx.beginPath();
    hx.moveTo(x, y);
    hx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    hx.stroke();
    // streak along crease: slightly smoother/lighter metal
    if (rand() < 0.35) {
      ctx.strokeStyle = "rgba(190,192,194,0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    }
  }

  // 2 fine grain, 1-4 px
  for (let i = 0; i < 9000; i++) {
    const x = rand() * S, y = rand() * S, s = 1 + rand() * 2.2;
    const l = rand() < 0.5;
    ctx.fillStyle = l ? `rgba(215,215,212,${0.06 + rand() * 0.12})` : `rgba(45,43,40,${0.05 + rand() * 0.12})`;
    ctx.beginPath(); ctx.ellipse(x, y, s, s * (0.4 + rand() * 0.6), rand() * 3, 0, 6.28); ctx.fill();
  }
  // grain in the height too
  for (let i = 0; i < 6000; i++) {
    const x = rand() * S, y = rand() * S, s = 1 + rand() * 2;
    hx.fillStyle = rand() < 0.5 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.14)";
    hx.fillRect(x, y, s, s);
  }

  // 3 dirt packed in the creases: the lattice lines in UV are the facet edges
  const edgeDirt = (x0, y0, x1, y1) => {
    const steps = 12;
    for (let k = 0; k < steps; k++) {
      const t0 = k / steps, t1 = (k + 1) / steps;
      const a = rand() < 0.25 ? 0.05 : 0.12 + rand() * 0.3;
      ctx.strokeStyle = `rgba(38,34,30,${a})`;
      ctx.lineWidth = 2 + rand() * 4;
      ctx.beginPath();
      ctx.moveTo(x0 + (x1 - x0) * t0 + (rand() - 0.5) * 2, y0 + (y1 - y0) * t0 + (rand() - 0.5) * 2);
      ctx.lineTo(x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1);
      ctx.stroke();
    }
    hx.strokeStyle = "rgba(0,0,0,0.55)";
    hx.lineWidth = 2;
    hx.beginPath(); hx.moveTo(x0, y0); hx.lineTo(x1, y1); hx.stroke();
  };
  for (let c = 0; c <= N; c++) {
    const x = (c / N) * bw;
    if (rand() < 0.9) edgeDirt(x + (rand() - 0.5) * 3, 0, x + (rand() - 0.5) * 3, S);
  }
  for (let r = 1; r <= R; r++) {
    const y = S * (1 - r / (R + 1));
    ctx.save();
    edgeDirt(0, y, bw, y + (rand() - 0.5) * 6);
    ctx.restore();
  }
  // diagonals
  for (let r = 0; r < R - 1; r++) {
    for (let c = 0; c < N; c++) {
      const x0 = (c / N) * bw, x1 = ((c + 1) / N) * bw;
      const y0 = S * (1 - (r + 1) / (R + 1)), y1 = S * (1 - (r + 2) / (R + 1));
      if ((r + c) % 2 === 0) edgeDirt(x1, y0, x0, y1); else edgeDirt(x0, y0, x1, y1);
    }
  }

  // 5 stains: dark grease spots, burn marks, white bloom
  const blob = (x, y, rad, rgb, a, soft) => {
    const g = ctx.createRadialGradient(x, y, rad * 0.1, x, y, rad);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(soft, `rgba(${rgb},${a * 0.7})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  for (let i = 0; i < 14; i++) blob(rand() * bw, rand() * S, 16 + rand() * 36, "30,22,14", 0.85, 0.6); // grease
  for (let i = 0; i < 7; i++) { // burn marks: dark with brown-black rim
    const x = rand() * bw, y = S * (0.15 + rand() * 0.6), r = 18 + rand() * 24;
    blob(x, y, r * 1.3, "70,45,20", 0.45, 0.5);
    blob(x, y, r * 0.8, "14,10,8", 0.9, 0.7);
  }
  for (let i = 0; i < 14; i++) blob(rand() * bw, rand() * S, 6 + rand() * 16, "235,235,228", 0.5, 0.4); // white bloom / oxide
  // flecks of burnt crust
  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = `rgba(20,15,12,${0.35 + rand() * 0.4})`;
    const s = 1 + rand() * 3;
    ctx.fillRect(rand() * bw, rand() * S, s, s);
  }

  // 6 scratches
  for (let i = 0; i < 90; i++) {
    const x = rand() * bw, y = rand() * S, a = rand() * Math.PI, l = 10 + rand() * 40;
    ctx.strokeStyle = rand() < 0.7 ? "rgba(225,225,222,0.35)" : "rgba(30,28,26,0.35)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.4);
    ctx.stroke();
  }

  // flap strip: its own foil patch, scorched edge, ragged alpha cutout
  const fx0 = Math.floor(S * (UW + 0.005)), fw = S - fx0;
  ctx.fillStyle = "#80838a";
  ctx.fillRect(fx0, 0, fw, S);
  hx.fillStyle = "#808080";
  hx.fillRect(fx0, 0, fw, S);
  for (let i = 0; i < 700; i++) {
    const x = fx0 + rand() * fw, y = rand() * S, s = 1 + rand() * 3;
    ctx.fillStyle = rand() < 0.5 ? `rgba(220,220,216,${0.15 + rand() * 0.2})` : `rgba(45,42,38,${0.15 + rand() * 0.25})`;
    ctx.fillRect(x, y, s, s);
  }
  for (let i = 0; i < 24; i++) {
    const x = fx0 + rand() * fw, y = rand() * S, a = rand() * 6.28, l = 6 + rand() * 20;
    hx.strokeStyle = rand() < 0.5 ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.45)";
    hx.lineWidth = 1.5;
    hx.beginPath(); hx.moveTo(x, y); hx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); hx.stroke();
  }
  // burnt tip
  const bg = ctx.createLinearGradient(0, S, 0, S * 0.45);
  bg.addColorStop(0, "rgba(10,8,6,0)");
  bg.addColorStop(1, "rgba(30,20,12,0.0)");
  const tg = ctx.createLinearGradient(0, S * 0.0, 0, S * 0.55);
  tg.addColorStop(0, "rgba(18,12,8,0.85)");
  tg.addColorStop(1, "rgba(18,12,8,0)");
  ctx.fillStyle = tg;
  ctx.fillRect(fx0, 0, fw, S * 0.55);
  blob(fx0 + fw * 0.5, S * 0.12, 40, "10,8,6", 0.9, 0.6);
  blob(fx0 + fw * 0.7, S * 0.55, 18, "30,22,14", 0.7, 0.6);

  // alpha: body opaque, flap ragged. Uses destination-out to cut the torn edge.
  // flap uv: v = 0 is the root (bottom of the canvas, since flipY), v = 1 is the tip (top).
  // The torn edge: draw a mask (white = cut away) on its own canvas, then write it into the alpha.
  const mc = makeCanvas(S);
  const mx = mc.getContext("2d");
  mx.fillStyle = "#000";
  mx.fillRect(0, 0, S, S);
  mx.fillStyle = "#fff";
  mx.beginPath();
  mx.moveTo(fx0 - 2, 0);
  mx.lineTo(S, 0);
  mx.lineTo(S, 110);
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    mx.lineTo(S - t * fw, 110 + (i % 2 ? 45 : -25) + (rand() - 0.5) * 30 + Math.sin(t * 4) * 40);
  }
  mx.lineTo(fx0 - 2, 110);
  mx.closePath();
  mx.fill();
  // nibbled sides of the flap
  for (let i = 0; i < 26; i++) {
    const y = 180 + rand() * (S - 240);
    mx.beginPath();
    mx.arc(rand() < 0.5 ? fx0 : S, y, 5 + rand() * 11, 0, 6.28);
    mx.fill();
  }
  const cimg = ctx.getImageData(0, 0, S, S);
  const mimg = mx.getImageData(0, 0, S, S);
  for (let i = 0; i < S * S; i++) cimg.data[i * 4 + 3] = mimg.data[i * 4] > 127 ? 0 : 255;
  ctx.putImageData(cimg, 0, 0);

  return { col, hc };
}

function heightToNormal(hc, strength) {
  const S = hc.width;
  const src = hc.getContext("2d").getImageData(0, 0, S, S).data;
  const out = makeCanvas(S);
  const octx = out.getContext("2d");
  const img = octx.createImageData(S, S);
  const h = (x, y) => src[(((y + S) % S) * S + ((x + S) % S)) * 4] / 255;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = (h(x + 1, y) - h(x - 1, y)) * strength;
      const dy = (h(x, y + 1) - h(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * S + x) * 4;
      img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255; // canvas y runs down
      img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  return out;
}

export default function make() {
  const geo = buildGeometry();
  const { col, hc } = paintTextures();
  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const nrm = new THREE.CanvasTexture(heightToNormal(hc, 2.2));
  nrm.colorSpace = THREE.NoColorSpace;

  const mat = new THREE.MeshStandardMaterial({
    map,
    normalMap: nrm,
    normalScale: new THREE.Vector2(0.8, 0.8),
    metalness: 0.62,
    roughness: 0.6,
    flatShading: true,
    side: THREE.DoubleSide,
    alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "foil-ball";
  const g = new THREE.Group();
  g.name = "foil-ball";
  g.add(mesh);
  return g;
}
