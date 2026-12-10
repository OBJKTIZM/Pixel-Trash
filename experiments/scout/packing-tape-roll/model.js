import * as THREE from "three";

// Packing tape roll, nearly used up. 90 mm across, 48 mm tall, lying on one face.
// Core ring + thin amber band + a loose tab lifted off the band and folded back.
const MM = 0.001;

function makeTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S; c.height = S;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // --- band strip (0,0)-(512,90): amber tape with faint print
  let gr = g.createLinearGradient(0, 0, 0, 90);
  gr.addColorStop(0, "#b9791f"); gr.addColorStop(0.5, "#d49a3a"); gr.addColorStop(1, "#b0721c");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 90);
  g.fillStyle = "rgba(255,225,150,0.25)"; g.fillRect(0, 30, 512, 8);   // sheen
  g.font = "bold 24px Arial"; g.textBaseline = "middle";
  g.fillStyle = "rgba(110,50,15,0.45)";
  for (let x = -20; x < 512; x += 250) g.fillText("HANDLE WITH CARE", x, 45);
  g.fillStyle = "rgba(110,50,15,0.35)";
  for (let x = 215; x < 512; x += 250) { g.fillRect(x - 4, 36, 3, 18); g.fillRect(x + 108, 36, 3, 18); }
  for (let i = 0; i < 40; i++) { // scuffs and creases
    g.strokeStyle = `rgba(${rnd() > .5 ? "255,235,190" : "80,45,15"},${0.15 + rnd() * .2})`;
    g.lineWidth = 1; g.beginPath();
    const x = rnd() * 512, y = rnd() * 90;
    g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 60, y + (rnd() - .5) * 6); g.stroke();
  }
  for (let i = 0; i < 700; i++) { // dust and grime
    const y = rnd() < 0.6 ? (rnd() < .5 ? rnd() * 12 : 78 + rnd() * 12) : rnd() * 90;
    g.fillStyle = `rgba(${90 + rnd() * 60|0},${80 + rnd() * 50|0},${60 + rnd() * 40|0},${0.15 + rnd() * .4})`;
    g.fillRect(rnd() * 512, y, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  // grime streak band
  gr = g.createLinearGradient(0, 0, 0, 90);
  gr.addColorStop(0, "rgba(60,45,30,0.35)"); gr.addColorStop(0.2, "rgba(60,45,30,0)");
  gr.addColorStop(0.8, "rgba(60,45,30,0)"); gr.addColorStop(1, "rgba(60,45,30,0.35)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 90);

  // --- kraft strip (0,100)-(256,256)
  g.fillStyle = "#a57b4a"; g.fillRect(0, 100, 256, 156);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${rnd() > .5 ? "70,45,20" : "205,165,110"},${0.08 + rnd() * .15})`;
    g.fillRect(rnd() * 256, 100 + rnd() * 156, 4 + rnd() * 18, 1);
  }
  g.strokeStyle = "rgba(60,38,18,0.5)"; g.lineWidth = 2; // spiral seam
  g.beginPath(); g.moveTo(0, 256); g.lineTo(256, 100); g.stroke();
  for (let i = 0; i < 6; i++) { // water stains
    const x = rnd() * 256, y = 100 + rnd() * 156;
    const rg = g.createRadialGradient(x, y, 0, x, y, 30 + rnd() * 30);
    rg.addColorStop(0, "rgba(80,55,30,0.35)"); rg.addColorStop(1, "rgba(80,55,30,0)");
    g.fillStyle = rg; g.fillRect(x - 70, y - 70, 140, 140);
  }

  // --- tab (256,100)-(512,256): translucent amber, sticky side dusty
  g.fillStyle = "#cf9334"; g.fillRect(256, 100, 256, 156);
  g.fillStyle = "rgba(255,230,160,0.25)"; g.fillRect(256, 150, 256, 20);
  g.fillStyle = "rgba(110,50,15,0.4)"; g.font = "bold 28px Arial";
  g.fillText("HANDLE", 262, 180);
  for (let i = 0; i < 400; i++) {
    g.fillStyle = `rgba(${100 + rnd() * 60|0},${90 + rnd() * 50|0},${70 + rnd() * 40|0},${0.15 + rnd() * .4})`;
    g.fillRect(256 + rnd() * 256, 100 + rnd() * 156, 1 + rnd() * 3, 1 + rnd() * 2);
  }

  // --- tape top face (0,256)-(256,512): wound layers, planar, dust at the edge
  g.fillStyle = "#b07a2a"; g.fillRect(0, 256, 256, 256);
  const cx = 128, cy = 384;
  for (let r = 126; r > 85; r -= 1.2) { // layers
    g.strokeStyle = `rgba(${rnd() > .5 ? "250,215,140" : "90,55,15"},${0.12 + rnd() * .15})`;
    g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
  }
  g.strokeStyle = "rgba(70,60,45,0.55)"; g.lineWidth = 3;
  g.beginPath(); g.arc(cx, cy, 124, 0, 7); g.stroke();
  for (let i = 0; i < 900; i++) {
    const a = rnd() * 6.283, r = 112 + rnd() * 14;
    g.fillStyle = `rgba(${110 + rnd() * 60|0},${100 + rnd() * 50|0},${80 + rnd() * 40|0},${0.2 + rnd() * .5})`;
    g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1 + rnd() * 2, 1 + rnd() * 2);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function make() {
  const N = 20;
  const pos = [], uv = [], idx = [];
  const U = (px, py) => [px / 512, 1 - py / 512];
  const vert = (x, y, z, px, py) => { pos.push(x * MM, y * MM, z * MM); uv.push(...U(px, py)); return pos.length / 3 - 1; };

  // Lathe ring edge: from (r0,y0) to (r1,y1), uvfn(i/N, t) -> [px,py]
  function ring(r0, y0, r1, y1, uvfn, flip) {
    const a = [], b = [];
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th);
      const p0 = uvfn(i / N, 0, th), p1 = uvfn(i / N, 1, th);
      a.push(vert(r0 * cs, y0, r0 * sn, p0[0], p0[1]));
      b.push(vert(r1 * cs, y1, r1 * sn, p1[0], p1[1]));
    }
    for (let i = 0; i < N; i++) {
      if (flip) idx.push(a[i], a[i + 1], b[i], a[i + 1], b[i + 1], b[i]);
      else idx.push(a[i], b[i], a[i + 1], a[i + 1], b[i], b[i + 1]);
    }
  }
  const kraft = (f, t) => [f * 256, 100 + t * 150];
  // inner wall of core, faces inward
  ring(37, 0, 37, 48, kraft, true);
  // core top lip (annulus at y=48, up-facing), core step
  ring(37, 48, 39, 48, (f, t) => [f * 256, 100 + t * 12], true);
  ring(39, 48, 39, 47, (f, t) => [f * 256, 150 + t * 6], false);
  // tape top face, planar
  ring(39, 47, 45, 47, (f, t, th) => { const r = 39 + 6 * t; return [128 + Math.cos(th) * r * 2.8, 384 + Math.sin(th) * r * 2.8]; }, true);
  // tape outer wall
  ring(45, 47, 45, 0, (f, t) => [(1 - f) * 512, t * 86 + 2], true);

  // loose tab, a strip across the tape width, in the (tangent t, normal n) plane at angle TH
  const TH = Math.PI * 0.5, cs = Math.cos(TH), sn = Math.sin(TH);
  const pts = [[0, 0.0], [6, 1.2], [12, 4], [16, 7.5], [12, 9.8], [5, 9.2]]; // fold back on itself
  const y0 = 1.5, y1 = 45.5;
  let acc = 0; const col = [];
  for (let k = 0; k < pts.length; k++) {
    if (k) acc += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    const [t, n] = pts[k];
    const r = 45 + n - 0.2, tx = -sn * t, tz = cs * t; // tangent = (-sin, cos)
    const x = cs * r + tx, z = sn * r + tz;
    const px = 256 + (acc / 40) * 250;
    const narrow = k === pts.length - 1 ? 7 : 0; // torn, narrower tip
    col.push([vert(x, y0 + narrow, z, px, 250), vert(x, y1 - narrow * 0.4, z, px, 105)]);
  }
  for (let k = 0; k < pts.length - 1; k++) {
    const [a0, a1] = col[k], [b0, b1] = col[k + 1];
    idx.push(a0, b0, a1, a1, b0, b1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.55, metalness: 0.0, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "packing tape roll";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
