import * as THREE from "three";

// Chinese takeout oyster pail: tapered folded paperboard, wire handle.
export default function make() {
  const g = new THREE.Group();

  // ---------- texture atlas (512): A front print, B side, C flap, D dark inside ----------
  const S = 512, H = 256;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d");
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const paper = (x, y, w, h, base) => {
    c.fillStyle = base; c.fillRect(x, y, w, h);
    for (let i = 0; i < 700; i++) {
      c.fillStyle = `rgba(${rnd() < 0.5 ? "0,0,0" : "255,255,255"},${0.02 + rnd() * 0.04})`;
      c.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3);
    }
  };
  const stains = (x, y, w, h, n) => {
    for (let i = 0; i < n; i++) {
      const px = x + rnd() * w, py = y + rnd() * h, r = 8 + rnd() * 26;
      const gr = c.createRadialGradient(px, py, 1, px, py, r);
      gr.addColorStop(0, "rgba(90,60,25,0.22)"); gr.addColorStop(1, "rgba(90,60,25,0)");
      c.fillStyle = gr; c.fillRect(x, y, w, h);
    }
  };
  // A: front, cream paper with red band and invented pagoda mark
  paper(0, 0, H, H, "#e6dcc4");
  c.fillStyle = "#b3261e"; c.fillRect(0, 70, H, 100);
  c.fillStyle = "#e6dcc4";
  c.font = "bold 23px serif"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText("MOON GARDEN", 128, 104);
  c.font = "italic 17px serif"; c.fillText("noodles & rice", 128, 140);
  // little pagoda
  c.fillStyle = "#b3261e";
  for (let i = 0; i < 3; i++) {
    const y = 22 + i * 15, w = 52 - i * 12;
    c.fillRect(128 - w / 2, y, w, 4);
    c.fillRect(128 - w / 2 + 6, y + 4, w - 12, 8);
  }
  c.font = "14px serif"; c.fillStyle = "#6b3b1c"; c.fillText("THANK YOU", 128, 205);
  c.fillText("ENJOY HOT", 128, 225);
  stains(0, 0, H, H, 6);
  // B: side, cream with red stripe and crease line
  paper(H, 0, H, H, "#e1d6bb");
  c.fillStyle = "#b3261e"; c.fillRect(H, 10, H, 14);
  c.fillRect(H, 232, H, 10);
  c.fillStyle = "rgba(0,0,0,0.12)"; c.fillRect(H + 126, 0, 4, H);
  c.fillStyle = "#6b3b1c"; c.font = "bold 20px serif"; c.fillText("HOT", H + 190, 90);
  c.fillStyle = "rgba(60,40,20,0.35)"; c.beginPath(); c.arc(H + 60, 160, 10, 0, 7); c.fill(); // wire hole stain
  stains(H, 0, H, H, 7);
  // C: flaps, plain with folds
  paper(0, H, H, H, "#ddd0b0");
  c.strokeStyle = "rgba(0,0,0,0.15)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, H + 60); c.lineTo(H, H + 60); c.stroke();
  c.fillStyle = "#b3261e"; c.fillRect(0, H + 190, H, 10);
  stains(0, H, H, H, 6);
  // D: dark interior
  c.fillStyle = "#2a2118"; c.fillRect(H, H, H, H);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const paperMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x9a9892, roughness: 0.4, metalness: 0.85 });

  // ---------- geometry helper ----------
  const pos = [], uv = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // region origins in uv (u0,v0 bottom-left in uv space; canvas y flips)
  const R = { A: [0, 0.5], B: [0.5, 0.5], C: [0, 0], D: [0.5, 0] };
  const U = (r, u, v) => [R[r][0] + u * 0.5, R[r][1] + v * 0.5];
  const tri = (a, b, c3, ua, ub, uc) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c3.x, c3.y, c3.z);
    uv.push(...ua, ...ub, ...uc);
  };
  const quad = (a, b, c3, d, r, ua, ub, uc, ud) => { // a,b,c,d counter-clockwise
    tri(a, b, c3, U(r, ...ua), U(r, ...ub), U(r, ...uc));
    tri(a, c3, d, U(r, ...ua), U(r, ...uc), U(r, ...ud));
  };

  const hb = 0.03, ht = 0.045, Hh = 0.09;
  // corners: bottom (b) and top (t); F=front(+z) B=back L=left(-x) R=right(+x)
  const bFL = V(-hb, 0, hb), bFR = V(hb, 0, hb), bBR = V(hb, 0, -hb), bBL = V(-hb, 0, -hb);
  // a crushed top corner on back-left for character
  const tFL = V(-ht, Hh, ht), tFR = V(ht, Hh, ht), tBR = V(ht, Hh, -ht), tBL = V(-ht + 0.002, Hh - 0.004, -ht + 0.003);
  const ins = 0.167; // trapezoid uv inset

  // front, back
  quad(bFL, bFR, tFR, tFL, "A", [ins, 0], [1 - ins, 0], [1, 1], [0, 1]);
  quad(bBR, bBL, tBL, tBR, "B", [ins, 0], [1 - ins, 0], [1, 1], [0, 1]);
  // left, right with an inward crease at mid (folded pail side)
  const dent = 0.006;
  const mLb = V(-hb + dent, 0, 0), mLt = V(-ht + dent, Hh, 0);
  const mRb = V(hb - dent, 0, 0), mRt = V(ht - dent, Hh, 0);
  quad(bBL, mLb, mLt, tBL, "B", [ins, 0], [0.5, 0], [0.5, 1], [0, 1]);
  quad(mLb, bFL, tFL, mLt, "B", [0.5, 0], [1 - ins, 0], [1, 1], [0.5, 1]);
  quad(mRb, bBR, tBR, mRt, "B", [ins, 0], [0.5, 0], [0.5, 1], [0, 1]);
  quad(bFR, mRb, mRt, tFR, "B", [0.5, 0], [1 - ins, 0], [1, 1], [0.5, 1]);
  // bottom
  quad(bBL, bBR, bFR, bFL, "C", [0, 0], [1, 0], [1, 1], [0, 1]);

  // top flaps: pyramid to apex, front flap hinged open
  const apex = V(0.002, Hh + 0.011, -0.002);
  const low = V(0, Hh - 0.012, 0);
  tri(tBL, tBR, apex, U("C", 0, 0.4), U("C", 1, 0.4), U("C", 0.5, 1)); // back flap
  tri(tBR, tFR, apex, U("C", 0, 0.4), U("C", 1, 0.4), U("C", 0.5, 1)); // right flap
  tri(tFL, tBL, apex, U("C", 0, 0.4), U("C", 1, 0.4), U("C", 0.5, 1)); // left flap
  tri(tFL, low, tFR, U("D", 0.1, 0.1), U("D", 0.5, 0.9), U("D", 0.9, 0.1)); // dark opening
  // open front flap (trapezoid), leaning forward and up
  const dir = V(0, 0.82, 0.57).multiplyScalar(0.034);
  const fa = tFL.clone().add(dir).add(V(0.009, 0, 0)), fb = tFR.clone().add(dir).add(V(-0.009, 0, 0));
  quad(tFL, tFR, fb, fa, "C", [0, 0.1], [1, 0.1], [0.85, 0.85], [0.15, 0.85]);

  // wire-end paper tab lips on left/right faces
  const lip = (sx) => {
    const x = sx * (ht - dent * 0.2), y = Hh - 0.014;
    tri(V(sx * (ht - 0.001), y - 0.005, -0.006), V(sx * (ht + 0.003), y, 0), V(sx * (ht - 0.001), y + 0.005, 0.006),
      U("B", 0.45, 0.3), U("B", 0.5, 0.4), U("B", 0.55, 0.3));
  };
  lip(-1); lip(1);

  const bodyGeo = new THREE.BufferGeometry();
  bodyGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  bodyGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  bodyGeo.computeVertexNormals();
  g.add(new THREE.Mesh(bodyGeo, paperMat));

  // ---------- wire handle: arch, 4-sided tube ----------
  const hp = [];
  const segs = 16, rr = 0.0013;
  const earY = Hh - 0.014, earX = ht + 0.003;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, a = Math.PI * t;
    // arch in XY plane, tilted back about 25 degrees
    const x = -Math.cos(a) * earX;
    const rise = Math.sin(a) * 0.07;
    pts.push(V(x, earY + rise * Math.cos(0.45), -rise * Math.sin(0.45)));
  }
  const ring = (p, tan) => {
    const n = V(0, 1, 0); if (Math.abs(tan.y) > 0.9) n.set(0, 0, 1);
    const sd = new THREE.Vector3().crossVectors(tan, n).normalize();
    const up = new THREE.Vector3().crossVectors(sd, tan).normalize();
    return [0, 1, 2, 3].map(k => {
      const a = k * Math.PI / 2 + Math.PI / 4;
      return p.clone().addScaledVector(sd, Math.cos(a) * rr).addScaledVector(up, Math.sin(a) * rr);
    });
  };
  const rings = pts.map((p, i) => {
    const t = (pts[Math.min(i + 1, segs)].clone().sub(pts[Math.max(i - 1, 0)])).normalize();
    return ring(p, t);
  });
  for (let i = 0; i < segs; i++) for (let k = 0; k < 4; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % 4], c2 = rings[i + 1][(k + 1) % 4], d = rings[i + 1][k];
    hp.push(a, b, c2, a, c2, d);
  }
  const wp = []; hp.forEach(v => wp.push(v.x, v.y, v.z));
  const wgeo = new THREE.BufferGeometry();
  wgeo.setAttribute("position", new THREE.Float32BufferAttribute(wp, 3));
  wgeo.computeVertexNormals();
  g.add(new THREE.Mesh(wgeo, wireMat));

  return g;
}
