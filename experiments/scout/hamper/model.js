import * as THREE from "three";

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function weaveCanvas(size, opts) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d"); const r = rng(opts.seed || 7);
  g.fillStyle = opts.base; g.fillRect(0, 0, size, size);
  const rows = opts.rows, cols = opts.cols, rh = size / rows, cw = size / cols;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * cw, y = j * rh, horiz = (i + j) % 2 === 0;
    const l = 40 + r() * 8 + (horiz ? 4 : -2);
    g.fillStyle = `hsl(${34 + r() * 6},${6 + r() * 6}%,${l}%)`;
    g.fillRect(x + 1, y + 1, cw - 2, rh - 2);
    // strand grain
    for (let k = 0; k < 4; k++) {
      g.strokeStyle = `rgba(${r() < .5 ? "40,32,24" : "210,200,180"},${0.12 + r() * .12})`;
      g.lineWidth = 1; g.beginPath();
      if (horiz) { const yy = y + 3 + r() * (rh - 6); g.moveTo(x, yy); g.lineTo(x + cw, yy + (r() - .5) * 3); }
      else { const xx = x + 3 + r() * (cw - 6); g.moveTo(xx, y); g.lineTo(xx + (r() - .5) * 3, y + rh); }
      g.stroke();
    }
    // shade where strands dive under
    const gr = horiz ? g.createLinearGradient(x, 0, x + cw, 0) : g.createLinearGradient(0, y, 0, y + rh);
    gr.addColorStop(0, "rgba(20,15,10,.45)"); gr.addColorStop(.25, "rgba(20,15,10,0)");
    gr.addColorStop(.75, "rgba(20,15,10,0)"); gr.addColorStop(1, "rgba(20,15,10,.45)");
    g.fillStyle = gr; g.fillRect(x, y, cw, rh);
  }
  if (opts.grime) { // grime toward the bottom (v=1 is bottom of canvas)
    const gr = g.createLinearGradient(0, size * .6, 0, size);
    gr.addColorStop(0, "rgba(40,34,26,0)"); gr.addColorStop(1, "rgba(40,34,26,.5)");
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    for (let n = 0; n < 700; n++) { g.fillStyle = `rgba(${r() < .5 ? "30,25,18" : "200,200,190"},${r() * .1})`; g.fillRect(r() * size, r() * size, 2 + r() * 8, 2 + r() * 8); }
  }
  if (opts.hole) { // worn hole, ragged, transparent
    const [hx, hy, hr] = opts.hole;
    g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; g.beginPath();
    for (let a = 0; a < 24; a++) { const ang = a / 24 * 6.283, rr = hr * (.75 + r() * .45); const px = hx + Math.cos(ang) * rr * 1.2, py = hy + Math.sin(ang) * rr; a ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.fill(); g.globalCompositeOperation = "source-over";
    // frayed dark edge halo
    g.strokeStyle = "rgba(40,30,20,.5)"; g.lineWidth = 5;
    g.beginPath(); g.ellipse(hx, hy, hr * 1.5, hr * 1.25, 0, 0, 6.283); g.stroke();
  }
  return c;
}
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// quad helper pushing positions/uvs
function addQuad(P, U, I, a, b, c, d, u0, v0, u1, v1) {
  const n = P.length / 3; P.push(...a, ...b, ...c, ...d);
  U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(n, n + 1, n + 2, n, n + 2, n + 3);
}
function geo(P, U, I) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I); g.computeVertexNormals(); return g;
}
// tapered box with different bottom/top half-extents
function taperBox(x0, z0, x1, z1, y0, y1) { // half sizes bottom (x0,z0), top (x1,z1)
  const P = [], U = [], I = [];
  const B = [[-x0, y0, z0], [x0, y0, z0], [x0, y0, -z0], [-x0, y0, -z0]];
  const T = [[-x1, y1, z1], [x1, y1, z1], [x1, y1, -z1], [-x1, y1, -z1]];
  const sides = [[0, 1], [1, 2], [2, 3], [3, 0]];
  for (const [a, b] of sides) addQuad(P, U, I, B[a], B[b], T[b], T[a], 0, 0, 1, 1);
  addQuad(P, U, I, T[0], T[1], T[2], T[3], 0, 0, 1, 1);
  addQuad(P, U, I, B[3], B[2], B[1], B[0], 0, 0, 1, 1);
  return geo(P, U, I);
}
function box(w, h, d) { return taperBox(w / 2, d / 2, w / 2, d / 2, -h / 2, h / 2); }

export default function make() {
  const grp = new THREE.Group();
  const outerTex = tex(weaveCanvas(1024, { base: "#2a2218", rows: 20, cols: 20, seed: 11, grime: true, hole: [330, 760, 70] }));
  const innerTex = tex(weaveCanvas(512, { base: "#1a150f", rows: 18, cols: 18, seed: 5, hole: [165, 380, 36] }));
  const rimTex = tex(weaveCanvas(256, { base: "#2a2218", rows: 6, cols: 24, seed: 3 }));
  const wood = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); g.fillStyle = "#6b6358"; g.fillRect(0, 0, 128, 128); const r = rng(9);
    for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${r() < .5 ? "30,26,20" : "170,165,150"},.25)`; g.beginPath(); const x = r() * 128; g.moveTo(x, 0); g.lineTo(x + (r() - .5) * 6, 128); g.stroke(); } return tex(c); })();

  const mOut = new THREE.MeshStandardMaterial({ map: outerTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95 });
  const outerPlain = tex(weaveCanvas(1024, { base: "#2a2218", rows: 20, cols: 20, seed: 12, grime: true }));
  const mSide = new THREE.MeshStandardMaterial({ map: outerPlain, side: THREE.DoubleSide, roughness: 0.95 });
  const mIn = new THREE.MeshStandardMaterial({ map: innerTex, alphaTest: 0.5, side: THREE.BackSide, roughness: 1 });
  const mRim = new THREE.MeshStandardMaterial({ map: rimTex, roughness: 0.95 });
  const mWood = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.9 });

  const bw0 = 0.19, bd0 = 0.145, bw1 = 0.212, bd1 = 0.165, H = 0.51, y0 = 0.02;
  // body walls outside; inner liner is the same shell slightly inset, rendered from inside
  const body = new THREE.Mesh(taperBox(bw0, bd0, bw1, bd1, y0, y0 + H), [mOut, mSide]);
  // Only side faces carry the weave+hole: the bottom is a separate floor below
  const bodyG = body.geometry; bodyG.setIndex(Array.from(bodyG.index.array).slice(0, 24)); bodyG.clearGroups(); bodyG.addGroup(0, 6, 0); bodyG.addGroup(6, 18, 1);
  grp.add(body);
  const inset = 0.012;
  const liner = new THREE.Mesh(taperBox(bw0 - inset, bd0 - inset, bw1 - inset, bd1 - inset, y0 + 0.01, y0 + H), mIn);
  const lg = liner.geometry; lg.setIndex(Array.from(lg.index.array).slice(0, 24));
  // flip winding so BackSide faces inward-visible; with BackSide, outward faces show their back i.e. viewed from inside
  grp.add(liner);
  // floor (inside and out)
  const floor = new THREE.Mesh(box(2 * bw0 - 0.004, 0.012, 2 * bd0 - 0.004), new THREE.MeshStandardMaterial({ color: 0x2a231a, roughness: 1 }));
  floor.position.y = y0 + 0.012; grp.add(floor);

  // corner posts (stakes), slightly proud of the wall, flaring with the taper and running down into feet
  const postMat = mRim;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = new THREE.Mesh(taperBox(0.016, 0.016, 0.018, 0.018, 0, H + 0.02), postMat);
    const lean = (bw1 - bw0) / 2;
    const ph = H;
    // position post centre between bottom and top corners, tilt to follow taper
    p.position.set(sx * (bw0 + bw1) / 2 - sx * 0.002, 0, sz * (bd0 + bd1) / 2 - sz * 0.002);
    p.geometry.dispose();
    const gp = new THREE.BufferGeometry();
    gp.copy(taperBox(0.010, 0.010, 0.012, 0.012, 0, 1));
    // shear: bottom at wall bottom corner, top at wall top corner
    const pos = gp.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getY(i); // 0 bottom,1 top
      const cx = (bw0 + (bw1 - bw0) * t), cz = (bd0 + (bd1 - bd0) * t);
      pos.setXYZ(i, pos.getX(i) + sx * cx, y0 - 0.02 + t * (H + 0.045), pos.getZ(i) + sz * cz);
    }
    gp.computeVertexNormals(); p.geometry = gp; p.position.set(0, 0, 0); grp.add(p);
  }
  // horizontal bands (two woven bands round the body), outline-changing
  for (const t of [0.07, 0.5]) {
    const y = y0 + H * t, hw = bw0 + (bw1 - bw0) * t + 0.006, hd = bd0 + (bd1 - bd0) * t + 0.006;
    for (const s of [-1, 1]) {
      const a = new THREE.Mesh(box(2 * hw, 0.016, 0.01), mWood); a.position.set(0, y, s * hd); grp.add(a);
      const b = new THREE.Mesh(box(0.01, 0.016, 2 * hd), mWood); b.position.set(s * hw, y, 0); grp.add(b);
    }
  }
  // thick rim: four rounded bars on top
  const ry = y0 + H, rw = bw1 + 0.008, rd = bd1 + 0.008;
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(box(2 * rw, 0.03, 0.03), mRim); a.position.set(0, ry, s * (rd - 0.01)); grp.add(a);
    const b = new THREE.Mesh(box(0.03, 0.03, 2 * rd - 0.04), mRim); b.position.set(s * (rw - 0.01), ry, 0); grp.add(b);
  }

  // lid, askew: lifted at the back-left, resting on the front rim, rotated a bit
  const lid = new THREE.Group();
  const lw = 0.218, ld = 0.166;
  const slab = new THREE.Mesh(box(2 * lw, 0.022, 2 * ld), mRim); lid.add(slab);
  slab.material = new THREE.MeshStandardMaterial({ map: (() => { const t = tex(weaveCanvas(512, { base: "#2a2218", rows: 14, cols: 14, seed: 21, grime: false })); return t; })(), roughness: 0.95 });
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(box(2 * lw + 0.016, 0.03, 0.026), mRim); a.position.set(0, 0.002, s * (ld - 0.004)); lid.add(a);
    const b = new THREE.Mesh(box(0.026, 0.03, 2 * ld - 0.03), mRim); b.position.set(s * (lw - 0.004), 0.002, 0); lid.add(b);
  }
  // rope-like loop handle
  const curve = new THREE.CatmullRomCurve3([[-0.05, 0.01, 0], [-0.045, 0.038, 0], [0, 0.05, 0], [0.045, 0.038, 0], [0.05, 0.01, 0]].map(v => new THREE.Vector3(...v)));
  const loop = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.009, 6, false), mWood); lid.add(loop);
  lid.position.set(0.02, ry + 0.022, -0.01);
  lid.rotation.set(0.03, 0.05, -0.06); // yawed, tilted: left side rides high
  grp.add(lid);

  // broken strands sticking out of the outline near the hole and rim
  const strand = (x, y, z, rx, ry2, rz, len) => {
    const m = new THREE.Mesh(box(0.006, len, 0.004), mRim); m.position.set(x, y, z); m.rotation.set(rx, ry2, rz); grp.add(m);
  };
  strand(0.07, 0.135, bd0 + 0.012, 0.6, 0, 0.2, 0.05);
  strand(0.11, 0.115, bd0 + 0.012, 0.8, 0, -0.3, 0.04);
  strand(0.0, 0.5, bd1 + 0.02, 0.9, 0, 0.1, 0.045);
  strand(bw1 + 0.01, 0.4, 0.05, 0, 0, -0.9, 0.04);
  strand(-0.08, 0.5, bd1 + 0.015, 0.5, 0, 0.5, 0.04);

  return grp;
}
