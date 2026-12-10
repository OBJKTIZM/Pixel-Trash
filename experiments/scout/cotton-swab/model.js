import * as THREE from "three";

// Used cotton swab, lying on the ground along X. Real size in metres (about 75 mm long).
export default function make() {
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);

  // ---- texture: three panels side by side (tip A, tip B, shaft) ----
  const W = 512, H = 256;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const cotton = (x0, w, base, stains) => {
    g.fillStyle = base; g.fillRect(x0, 0, w, H);
    for (let i = 0; i < 1400; i++) {
      const x = x0 + rnd() * w, y = rnd() * H, l = 4 + rnd() * 14, a = rnd() * Math.PI;
      const v = 90 + rnd() * 100;
      g.strokeStyle = `rgba(${v},${v - 4},${v - 14},${0.12 + rnd() * 0.25})`;
      g.lineWidth = 0.6 + rnd();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    for (const [fx, fy, r, c] of stains) {
      const gr = g.createRadialGradient(x0 + fx * w, fy * H, 0, x0 + fx * w, fy * H, r);
      gr.addColorStop(0, c); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x0, 0, w, H);
    }
  };
  // tip A: grimy grey with brown-yellow stain (v runs from tip end, at top, toward the shaft)
  cotton(0, 180, "#8c8573", [[0.5, 0.15, 150, "rgba(85,52,22,0.9)"], [0.3, 0.1, 110, "rgba(95,60,25,0.85)"], [0.7, 0.5, 70, "rgba(55,48,40,0.7)"], [0.2, 0.85, 60, "rgba(80,58,35,0.6)"]]);
  // tip B: cleaner, but dirty from the ground, dark smear at the end
  cotton(180, 180, "#9a9486", [[0.5, 0.0, 130, "rgba(30,26,22,0.95)"], [0.3, 0.6, 70, "rgba(60,52,42,0.6)"], [0.8, 0.45, 65, "rgba(110,90,60,0.6)"], [0.1, 0.7, 55, "rgba(85,80,70,0.55)"]]);
  // shaft: rolled paper, spiral seam, yellowed, dirt
  g.fillStyle = "#9d9072"; g.fillRect(360, 0, 152, H);
  for (let i = 0; i < 600; i++) {
    g.fillStyle = `rgba(${90 + rnd() * 60},${80 + rnd() * 50},${60 + rnd() * 40},${0.08 + rnd() * 0.15})`;
    g.fillRect(360 + rnd() * 152, rnd() * H, 1 + rnd() * 2, 2 + rnd() * 8);
  }
  g.strokeStyle = "rgba(90,80,60,0.55)"; g.lineWidth = 1.5;
  for (let k = -3; k < 6; k++) { g.beginPath(); g.moveTo(360, k * 50); g.lineTo(512, k * 50 + 90); g.stroke(); }
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, "rgba(60,50,40,0.35)"); grd.addColorStop(0.5, "rgba(0,0,0,0)"); grd.addColorStop(1, "rgba(60,50,40,0.3)");
  g.fillStyle = grd; g.fillRect(360, 0, 152, H);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // ---- geometry ----
  const pos = [], uv = [], idx = [];
  // tube along a centreline: rings = [{x,y,z,r}], segs sides, panel = [u0,u1], v from 0..1 along rings
  function tube(rings, segs, u0, u1, lump, flip) {
    const base = pos.length / 3;
    const n = rings.length;
    for (let i = 0; i < n; i++) {
      const R = rings[i];
      const row = [];
      for (let j = 0; j <= segs; j++) {
        const a = (j % segs) / segs * Math.PI * 2;
        const k = lump && i > 0 && i < n - 1 ? 1 + (rnd() - 0.5) * lump : 1;
        row.push(k);
      }
      row[segs] = row[0];
      for (let j = 0; j <= segs; j++) {
        const a = (j % segs) / segs * Math.PI * 2;
        const r = R.r * row[j];
        pos.push(R.x, Math.max(0.0002, R.y + Math.cos(a) * r * (R.sy || 1)), R.z + Math.sin(a) * r);
        uv.push(u0 + (u1 - u0) * (j / segs), 1 - i / (n - 1));
      }
    }
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < segs; j++) {
        const a = base + i * (segs + 1) + j, b = a + 1, c = a + segs + 1, d = c + 1;
        const f = flip ? (x, y, z) => idx.push(x, z, y) : (x, y, z) => idx.push(x, y, z);
        if (i === 0 && rings[0].r === 0) f(a, c, d);
        else if (i === n - 2 && rings[n - 1].r === 0) f(a, c, b);
        else { f(a, c, b); f(b, c, d); }
      }
    }
  }

  const L = 0.075, half = L / 2;
  const rS = 0.00125;          // shaft radius
  const tipR = 0.0031, tipLen = 0.0145;
  // shaft centreline: slightly bent (kink) in the horizontal plane, rests on the ground by its tips
  const zAt = (x) => 0.0035 * Math.max(0, 1 - Math.abs(x + 0.004) / 0.03) * 0 + 0.0045 * Math.exp(-Math.pow((x - 0.006) / 0.018, 2));
  const yShaft = tipR - 0.0004;

  // shaft rings, with a crease kink around x=0.006
  const shaftX = [-half + 0.006, -0.012, 0.0, 0.006, 0.014, half - 0.006];
  const shaftRings = shaftX.map((x, i) => ({ x, y: yShaft + (i === 3 ? 0.0006 : 0), z: zAt(x), r: rS * (i === 3 ? 0.8 : 1), sy: i === 3 ? 1.15 : 1 }));
  tube(shaftRings, 6, 0.703, 1.0, 0.1);

  // cotton tips. dir = -1 at left end, +1 at right end. d = distance from end, rad factor
  const prof = [[0, 0], [0.0007, 0.62], [0.0032, 0.93], [0.0075, 1.0], [0.0112, 0.8], [0.0132, 0.52], [0.0148, 0.4]];
  function tip(dir, u0, u1, squash, lump) {
    const rings = prof.map(([d, f], i) => {
      const x = dir * (half - d);
      return { x, y: tipR, z: zAt(x), r: tipR * f, sy: i === 0 ? 1 : squash };
    });
    // tuft: pole slightly off axis
    rings[0].z += dir * 0.0003;
    tube(rings, 8, u0, u1, lump, dir < 0);
  }
  tip(-1, 0.0, 0.352, 1.0, 0.16);
  tip(1, 0.352, 0.703, 0.93, 0.22);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  // tips: v runs d=0..end; the tip at +X also starts at its end, so uv is already consistent.
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "cotton-swab";

  const grp = new THREE.Group();
  grp.add(mesh);
  // centre on the origin horizontally (z centre of mass roughly)
  mesh.position.z = -0.0015;
  return grp;
}
