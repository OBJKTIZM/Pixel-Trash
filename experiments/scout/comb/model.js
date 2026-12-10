import * as THREE from "three";

// A black plastic dressing comb: coarse teeth at one end, fine at the other,
// lying flat. Spine at the back (-Z), teeth toward the front (+Z).
// Worn grey, grimy, with teeth snapped off, a broken end and bent tips.

const L = 0.2, W = 0.04;           // texture area in metres (x, z)
const T = 0.0024;                  // tooth plate thickness
const Z_BACK = -0.0165, Z_BASE = -0.0045, Z_TIP = 0.0165;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const r = rng(7);
  g.fillStyle = "#34312b";
  g.fillRect(0, 0, S, S);
  // metres -> pixels. u = (x + L/2)/L, canvas row = (z + W/2)/W (back at top)
  const px = (x) => (x + L / 2) / L * S;
  const pz = (z) => (z + W / 2) / W * S;

  // faded, chalky wash that weathers black plastic grey-brown
  for (let i = 0; i < 70; i++) {
    const x = r() * S, y = r() * S, rad = 25 + r() * 90;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const warm = r() < 0.5;
    gr.addColorStop(0, warm ? "rgba(135,115,85,0.3)" : "rgba(120,122,118,0.3)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // darker grime ground into the base of the teeth and along the spine
  let gr = g.createLinearGradient(0, pz(Z_BASE - 0.002), 0, pz(Z_BASE + 0.007));
  gr.addColorStop(0, "rgba(10,7,4,0)");
  gr.addColorStop(0.35, "rgba(14,10,6,0.6)");
  gr.addColorStop(1, "rgba(14,10,6,0)");
  g.fillStyle = gr;
  g.fillRect(0, pz(Z_BASE - 0.002), S, pz(Z_BASE + 0.007) - pz(Z_BASE - 0.002));
  // worn, paler tips (where it was rubbed over hair and ground)
  gr = g.createLinearGradient(0, pz(0.006), 0, pz(Z_TIP));
  gr.addColorStop(0, "rgba(150,135,110,0)");
  gr.addColorStop(1, "rgba(175,160,135,0.5)");
  g.fillStyle = gr;
  g.fillRect(0, pz(0.006), S, pz(Z_TIP) - pz(0.006));

  // raised spine ridge, rubbed lighter along its crest
  g.fillStyle = "rgba(125,115,98,0.45)";
  g.fillRect(0, pz(-0.0125), S, pz(-0.0075) - pz(-0.0125));
  g.fillStyle = "rgba(10,8,5,0.35)";
  g.fillRect(0, pz(-0.0075), S, pz(-0.0045) - pz(-0.0075));

  // printed name on the spine, mostly rubbed away
  g.save();
  g.translate(px(-0.058), pz(-0.0100));
  g.scale(S / L, S / W);
  g.scale(0.001, 0.001);
  g.font = "bold 3.6px Arial, Helvetica, sans-serif";
  g.textBaseline = "middle";
  g.fillStyle = "rgba(218,200,150,0.85)";
  g.fillText("STYLEX", 0, 0);
  g.font = "bold 2.6px Arial, Helvetica, sans-serif";
  g.fillText("PROFESSIONAL  ·  7\"", 25, 0);
  g.restore();
  // wear over the print
  for (let i = 0; i < 260; i++) {
    const x = px(-0.06 + r() * 0.1), y = pz(-0.0125 + r() * 0.005);
    g.fillStyle = r() < 0.6 ? "rgba(35,30,24,0.8)" : "rgba(60,52,40,0.8)";
    g.fillRect(x, y, 1 + r() * 4, 1 + r() * 2);
  }
  // moulded size mark near the other end
  g.save();
  g.translate(px(0.052), pz(-0.0100));
  g.scale(S / L, S / W);
  g.scale(0.001, 0.001);
  g.font = "bold 2.6px Arial, Helvetica, sans-serif";
  g.textBaseline = "middle";
  g.fillStyle = "rgba(200,185,140,0.55)";
  g.fillText("MADE IN 04", 0, 0);
  g.restore();

  // speckle
  for (let i = 0; i < 9000; i++) {
    const v = r();
    g.fillStyle = v < 0.45 ? "rgba(0,0,0,0.35)" : v < 0.8 ? "rgba(150,140,120,0.22)" : "rgba(110,80,50,0.28)";
    g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2);
  }
  // scratches, mostly along the length
  for (let i = 0; i < 90; i++) {
    const x = r() * S, y = r() * S, len = 20 + r() * 110;
    const a = (r() - 0.5) * 0.35;
    g.strokeStyle = `rgba(175,165,145,${0.1 + r() * 0.2})`;
    g.lineWidth = 0.6 + r() * 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len * 0.15);
    g.stroke();
  }
  // a hair-oil / glue smear and a rust-coloured stain from lying on metal
  gr = g.createRadialGradient(px(-0.02), pz(0.002), 0, px(-0.02), pz(0.002), 70);
  gr.addColorStop(0, "rgba(120,60,25,0.45)");
  gr.addColorStop(1, "rgba(120,60,25,0)");
  g.fillStyle = gr;
  g.fillRect(px(-0.02) - 70, pz(0.002) - 70, 140, 140);
  gr = g.createRadialGradient(px(0.075), pz(-0.012), 0, px(0.075), pz(-0.012), 50);
  gr.addColorStop(0, "rgba(80,90,50,0.4)");
  gr.addColorStop(1, "rgba(80,90,50,0)");
  g.fillStyle = gr;
  g.fillRect(px(0.075) - 50, pz(-0.012) - 50, 100, 100);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const pos = [];
  const uv = [];
  const vtx = (x, y, z) => { pos.push(x, y, z); uv.push((x + L / 2) / L, 1 - (z + W / 2) / W); };
  const tri = (a, b, c, want) => {
    // orient so the face normal points along `want`
    const ab = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const ac = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    if (ab.cross(ac).dot(want) < 0) [b, c] = [c, b];
    vtx(...a); vtx(...b); vtx(...c);
  };

  // ---- teeth plate outline, walked right to left along the front ----
  // x from the right end; each tooth: [centreX, baseWidth, length(0 = gone), bend, breakSlant]
  const teeth = [];
  // fine teeth on the right (x +)
  const fineN = 11, finePitch = 0.0062, fineX0 = 0.083;
  for (let i = 0; i < fineN; i++) teeth.push({ x: fineX0 - i * finePitch, w: 0.0049, len: 0.0165 });
  // coarse teeth on the left
  const coarseN = 7, coarsePitch = 0.0105, coarseX0 = fineX0 - fineN * finePitch - 0.0016;
  for (let i = 0; i < coarseN; i++) teeth.push({ x: coarseX0 - i * coarsePitch, w: 0.0079, len: 0.0165 });
  // damage
  teeth[2].len = 0.0095; teeth[2].slant = 0.5;       // snapped
  teeth[4].len = 0;                                  // gone
  teeth[8].len = 0.0058; teeth[8].slant = -0.6;      // stub
  teeth[9].len = 0; teeth[10].len = 0.0035;          // two missing near the change
  teeth[11].bend = 0.0013;                           // tip bent up
  teeth[13].len = 0; // a gap among the coarse teeth
  teeth[15].len = 0.0105; teeth[15].slant = 0.45;
  teeth[16].bend = 0.0016; teeth[16].len = 0.0145;
  const xR = fineX0 + 0.0075 + 0.0045; // right end of plate
  const xL = coarseX0 - (coarseN - 1) * coarsePitch - 0.0079 / 2 - 0.0085;

  // outline points: {x, z, lift}
  const pts = [];
  // back edge, right to left would run; build counter-clockwise from back-left
  pts.push({ x: xL + 0.006, z: Z_BACK, lift: 0 });                 // back-left (chamfered tail)
  pts.push({ x: xR - 0.010, z: Z_BACK, lift: 0 });                 // back-right, before the break
  pts.push({ x: xR - 0.004, z: Z_BACK + 0.003, lift: 0 });         // jagged broken end
  pts.push({ x: xR - 0.0085, z: Z_BACK + 0.0075, lift: 0 });
  pts.push({ x: xR, z: Z_BASE + 0.0005, lift: 0 });
  for (const t of teeth) {
    if (t.len <= 0) continue;
    const s = t.slant || 0, taper = 0.72;
    const tipHalf = (t.w / 2) * taper;
    const lenR = t.len * (1 + Math.max(0, -s) * 0.0 + (s > 0 ? 0 : 0));
    const lr = s > 0 ? t.len : t.len * (1 + s);     // right side length
    const ll = s > 0 ? t.len * (1 - s) : t.len;     // left side length
    const b = t.bend || 0;
    pts.push({ x: t.x + t.w / 2, z: Z_BASE, lift: 0 });
    pts.push({ x: t.x + tipHalf, z: Z_BASE + lr, lift: b });
    pts.push({ x: t.x - tipHalf, z: Z_BASE + ll, lift: b });
    pts.push({ x: t.x - t.w / 2, z: Z_BASE, lift: 0 });
  }
  pts.push({ x: xL, z: Z_BASE + 0.0005, lift: 0 });
  pts.push({ x: xL + 0.001, z: Z_BACK + 0.004, lift: 0 });

  // signed area to decide outward side
  let A = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    A += p.x * q.z - q.x * p.z;
  }
  const UP = new THREE.Vector3(0, 1, 0);
  const top = (p) => [p.x, T + p.lift, p.z];
  const bot = (p) => [p.x, 0 + p.lift, p.z];

  // top cap
  const contour = pts.map((p) => new THREE.Vector2(p.x, p.z));
  const faces = THREE.ShapeUtils.triangulateShape(contour, []);
  for (const f of faces) tri(top(pts[f[0]]), top(pts[f[1]]), top(pts[f[2]]), UP);
  // side walls
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const dx = q.x - p.x, dz = q.z - p.z;
    const out = A > 0 ? new THREE.Vector3(dz, 0, -dx) : new THREE.Vector3(-dz, 0, dx);
    tri(bot(p), bot(q), top(q), out);
    tri(bot(p), top(q), top(p), out);
  }

  // ---- raised spine ridge (trapezoid prism) ----
  const y0 = T - 0.0003, y1 = T + 0.0021;
  const rx0 = xL + 0.014, rx1 = xR - 0.014;       // bottom x extent
  const cut = 0.002;                               // top is smaller than bottom
  const zb0 = -0.0148, zb1 = -0.0065, zt0 = -0.0128, zt1 = -0.0085;
  const B = (x, z) => [x, y0, z], H = (x, z) => [x, y1, z];
  const bl0 = B(rx0, zb0), bl1 = B(rx0, zb1), br0 = B(rx1, zb0), br1 = B(rx1, zb1);
  const tl0 = H(rx0 + cut, zt0), tl1 = H(rx0 + cut, zt1), tr0 = H(rx1 - cut, zt0), tr1 = H(rx1 - cut, zt1);
  const N = (x, y, z) => new THREE.Vector3(x, y, z);
  tri(tl0, tl1, tr1, UP); tri(tl0, tr1, tr0, UP);                       // crest
  tri(bl1, br1, tr1, N(0, 1, 1)); tri(bl1, tr1, tl1, N(0, 1, 1));       // front slope
  tri(bl0, br0, tr0, N(0, 1, -1)); tri(bl0, tr0, tl0, N(0, 1, -1));     // back slope
  tri(bl0, bl1, tl1, N(-1, 0.5, 0)); tri(bl0, tl1, tl0, N(-1, 0.5, 0)); // left end
  tri(br0, br1, tr1, N(1, 0.5, 0)); tri(br0, tr1, tr0, N(1, 0.5, 0));   // right end

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.55,
    metalness: 0.0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "comb";
  const group = new THREE.Group();
  group.name = "comb";
  group.add(mesh);
  // centre on the origin in x/z, resting on the ground
  const box = new THREE.Box3().setFromObject(group);
  mesh.position.x = -(box.min.x + box.max.x) / 2;
  mesh.position.z = -(box.min.z + box.max.z) / 2;
  return group;
}
