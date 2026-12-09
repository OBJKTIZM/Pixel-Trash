import * as THREE from "three";

// Clothes iron, found junk. Metres. Y up, origin under the middle, nose to +Z.
// Atlas: upper half (v .5-1) body plastic, lower half (v 0-.5) soleplate, top-right patch = cord.

function loft(rings, uvOf, cap = true) {
  const n = rings[0].length, pos = [], uv = [], idx = [];
  rings.forEach((r, i) => r.forEach((p, j) => { pos.push(p.x, p.y, p.z); uv.push(...uvOf(i / (rings.length - 1), j / n, p)); }));
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n;
    idx.push(a, c, b, b, c, d);
  }
  if (cap) [0, rings.length - 1].forEach((k, e) => {
    const c = new THREE.Vector3(); rings[k].forEach(p => c.add(p)); c.divideScalar(n);
    const ci = pos.length / 3; pos.push(c.x, c.y, c.z); uv.push(...uvOf(k ? 1 : 0, 0.5, c));
    for (let j = 0; j < n; j++) { const a = k * n + j, b = k * n + (j + 1) % n; idx.push(...(e ? [a, b, ci] : [b, a, ci])); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export default function make() {
  const W = 512;
  const cv = document.createElement("canvas"); cv.width = cv.height = W;
  const x = cv.getContext("2d");
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // upper half: aged cream plastic
  x.fillStyle = "#cdbf9d"; x.fillRect(0, 0, W, 256);
  for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${90 + rnd() * 60},${80 + rnd() * 50},${50 + rnd() * 40},0.05)`; x.fillRect(rnd() * W, rnd() * 256, 4 + rnd() * 30, 3 + rnd() * 16); }
  // grime streaks toward the bottom of the strip (v side/low)
  for (let i = 0; i < 40; i++) { const gx = rnd() * W; const g = x.createLinearGradient(0, 120, 0, 256); g.addColorStop(0, "rgba(70,60,45,0)"); g.addColorStop(1, "rgba(70,60,45,0.18)"); x.fillStyle = g; x.fillRect(gx, 120, 4 + rnd() * 14, 136); }
  // cloudy water window and grey dial band (texture only), on one side of the body
  x.fillStyle = "#8f8a78"; x.fillRect(60, 150, 170, 40);
  x.fillStyle = "rgba(185,190,180,0.85)"; x.fillRect(250, 120, 90, 50);
  x.strokeStyle = "#5a5648"; x.lineWidth = 3; x.strokeRect(250, 120, 90, 50);
  // cord patch top right
  x.fillStyle = "#2c2a27"; x.fillRect(440, 0, 72, 60);
  // dull rust at the handle foot / heel seam
  for (let i = 0; i < 350; i++) { const a = rnd(); x.fillStyle = `rgba(${90 + rnd() * 30},${45 + rnd() * 25},20,0.12)`; x.beginPath(); x.arc(30 + rnd() * 60, 200 + rnd() * 50, 2 + rnd() * 6, 0, 7); x.fill(); }
  // lower half: scorched, rusted soleplate
  const g = x.createLinearGradient(0, 256, 0, 512); g.addColorStop(0, "#9a9a95"); g.addColorStop(1, "#8a8a86");
  x.fillStyle = g; x.fillRect(0, 256, W, 256);
  for (let i = 0; i < 1800; i++) { x.fillStyle = `rgba(${60 + rnd() * 40},${50 + rnd() * 30},${40},0.06)`; x.fillRect(rnd() * W, 256 + rnd() * 256, 3 + rnd() * 14, 3 + rnd() * 14); }
  // scorch near the middle, brown-black
  for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(40,28,18,0.07)`; x.beginPath(); x.arc(256 + (rnd() - .5) * 150, 384 + (rnd() - .5) * 220, 4 + rnd() * 14, 0, 7); x.fill(); }
  // rust: grows from the edges, dull browns
  for (let i = 0; i < 2600; i++) {
    const edge = rnd(), px = rnd() < .5 ? rnd() * 90 : 420 + rnd() * 90, py = 256 + rnd() * 256;
    const ex = rnd() < .6 ? px : rnd() * W, ey = rnd() < .6 ? py : (rnd() < .5 ? 256 + rnd() * 40 : 470 + rnd() * 40);
    const orange = rnd() < .1;
    x.fillStyle = orange ? "rgba(170,90,35,0.14)" : `rgba(${85 + rnd() * 30},${50 + rnd() * 20},${25},0.13)`;
    x.beginPath(); x.arc(ex, ey, 1.5 + rnd() * 5, 0, 7); x.fill();
  }
  // steam holes
  x.fillStyle = "#4a4640"; for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(256 + (i - 3) * 22, 340 + Math.abs(i - 3) * 8, 5, 0, 7); x.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.05, side: THREE.DoubleSide });

  const group = new THREE.Group();
  const V = (a, b, c) => new THREE.Vector3(a, b, c);
  const plasticUV = (t, r) => [0.02 + t * 0.9, 0.52 + r * 0.46];

  // soleplate: pointed plate, 8 mm thick
  const outline = [[-0.044,-0.13],[0.044,-0.13],[0.055,-0.06],[0.052,0.0],[0.036,0.08],[0,0.13],[-0.036,0.08],[-0.052,0.0],[-0.055,-0.06]];
  const sp = (y) => outline.map(([px, pz]) => V(px, y, pz));
  const soleUV = (t, r, p) => [0.02 + (p.x + 0.06) / 0.12 * 0.96, 0.02 + (p.z + 0.13) / 0.26 * 0.46];
  group.add(new THREE.Mesh(loft([sp(0), sp(0.01), sp(0.013)], soleUV), mat));

  // body shell lofted from heel to nose
  const st = [[-0.126,0.043,0.07],[-0.095,0.05,0.08],[-0.04,0.053,0.074],[0.03,0.047,0.064],[0.095,0.03,0.042],[0.128,0.01,0.026]];
  const ring = (z, hw, top) => { const y0 = 0.012, pts = [];
    const sec = [[1,0],[0.8,0.85],[0,1.0],[-0.8,0.85],[-1,0],[-0.85,-0.0],[0.85,-0.0]];
    return [[hw,y0+0.004],[hw*.92,y0+(top-y0)*.6],[hw*.55,top-0.002],[0,top],[-hw*.55,top-0.002],[-hw*.92,y0+(top-y0)*.6],[-hw,y0+0.004]].map(([a,b])=>V(a,b,z)); };
  group.add(new THREE.Mesh(loft(st.map(a => ring(...a)), plasticUV), mat));

  // handle: one arch from the heel to the body top, the hand's gap under it
  const path = [[-0.114,0.05],[-0.116,0.092],[-0.098,0.115],[-0.062,0.128],[-0.024,0.124],[0.008,0.11],[0.03,0.084],[0.045,0.06]];
  const rings = path.map(([z, y], i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    let tz = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tz, ty); tz /= l; ty /= l;
    const nz = -ty, ny = tz, hw = 0.022 - 0.002 * Math.abs(i - 3), ht = 0.015;
    return [[hw,0],[hw*.5,1],[-hw*.5,1],[-hw,0],[-hw*.5,-1],[hw*.5,-1]].map(([u, w]) => V(u, y + ny * ht * w, z + nz * ht * w));
  });
  group.add(new THREE.Mesh(loft(rings, plasticUV), mat));

  // spray cap on the nose top
  const cap = [0,1].map(k => Array.from({length: 6}, (_, j) => { const a = j / 6 * Math.PI * 2; return V(Math.cos(a) * 0.011, 0.045 + k * 0.014, 0.085 + Math.sin(a) * 0.011); }));
  group.add(new THREE.Mesh(loft(cap, () => [0.2, 0.7]), mat));

  // cord stub from the heel, bent to one side
  const cr = (cx, cy, cz) => Array.from({length: 6}, (_, j) => { const a = j / 6 * Math.PI * 2; return V(cx + Math.cos(a) * 0.006, cy + Math.sin(a) * 0.006, cz); });
  group.add(new THREE.Mesh(loft([cr(0, 0.05, -0.12), cr(0.012, 0.042, -0.19), cr(0.04, 0.036, -0.225)], () => [0.96, 0.96]), mat));

  return group;
}
