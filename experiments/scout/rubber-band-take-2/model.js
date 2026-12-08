import * as THREE from "three";

// A rubber band dropped on the ground: one loose, lopsided loop (not a figure-eight),
// pinched and creased at one end where a strand lies over the other, with a half-twist
// on the near strand that flips a short stretch of it. Real size: 178 mm of strap
// (an 89 mm band laid flat), 3 mm wide, flat on the ground, about 82 x 33 mm overall.
export default function make() {
  const N = 46;       // rings round the loop
  const W = 0.003;    // strap width
  const mm = 0.001;

  // texture ---------------------------------------------------------------
  const S = 128;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = "#b24a2a";
  g.fillRect(0, 0, S, S);
  // fine lengthwise streaks of the moulded tube
  for (let i = 0; i < 40; i++) {
    const y = 14 + rnd() * 100;
    g.fillStyle = rnd() < 0.5 ? "rgba(255,170,120,0.10)" : "rgba(70,20,10,0.12)";
    g.fillRect(0, y, S, 1 + rnd() * 2);
  }
  // dust and grime in long patches along the strap
  for (let i = 0; i < 9; i++) {
    g.fillStyle = "rgba(150,90,60,0.16)";
    g.beginPath();
    g.ellipse(rnd() * S, 20 + rnd() * 88, 14 + rnd() * 26, 8 + rnd() * 18, 0, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 6; i++) {
    g.fillStyle = "rgba(30,15,10,0.3)";
    g.beginPath();
    g.ellipse(rnd() * S, rnd() * S, 3 + rnd() * 6, 10 + rnd() * 30, 0, 0, 7);
    g.fill();
  }
  // darker rolled edges, a paler ridge down the middle
  const grad = g.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, "rgba(50,12,6,0.85)");
  grad.addColorStop(0.2, "rgba(50,12,6,0.15)");
  grad.addColorStop(0.5, "rgba(255,170,130,0.16)");
  grad.addColorStop(0.8, "rgba(50,12,6,0.15)");
  grad.addColorStop(1, "rgba(50,12,6,0.85)");
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  // tired, cracked spots across the strap
  for (let i = 0; i < 22; i++) {
    const x = rnd() * S, y = 22 + rnd() * 84, l = 14 + rnd() * 40;
    g.strokeStyle = i % 3 ? "rgba(200,110,80,0.3)" : "rgba(40,12,6,0.55)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 6, y + l * 0.5);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;

  // path: control points in mm, x right, z toward the viewer ----------------
  const C = [
    [-35, 4], [-33.5, -5], [-26, -12.5], [-14, -16.5], [0, -15.5], [11, -11.5], [21, -7],
    [28, 0],                                     // strand A crosses over strand B
    [34, 5.5], [41, 7.5], [45.5, 1.5], [41.5, -5], [34, -6.5],   // the small kinked loop
    [28, 0.5],
    [21, 7], [12, 9.5], [4, 13], [-6, 17.5], [-17, 16.5], [-28, 12],
  ].map(([x, z]) => new THREE.Vector3(x * mm, 0, z * mm));
  const curve = new THREE.CatmullRomCurve3(C, true, "centripetal");

  const D = 900;
  const dense = [], arc = [0];
  for (let i = 0; i < D; i++) dense.push(curve.getPoint(i / D));
  for (let i = 1; i <= D; i++) arc.push(arc[i - 1] + dense[i % D].distanceTo(dense[i - 1]));
  const total = arc[D];

  // where the strands cross: the first pass is strand A, which rides over strand B
  const X = new THREE.Vector3(28 * mm, 0, 0);
  let fA = -1, fB = -1;
  for (let i = 1; i < D; i++) {
    const d = dense[i].distanceTo(X);
    if (d < 0.0008) { if (fA < 0) fA = i / D; else if (i / D - fA > 0.1 && fB < 0) fB = i / D; }
  }

  // roll of the strap about its length, by arc fraction: one half-twist on the near strand
  const sm = (a, b, f) => { const t = Math.min(1, Math.max(0, (f - a) / (b - a))); return t * t * (3 - 2 * t); };
  const TW = [0.72, 0.795];
  const rollAt = (f) => Math.PI * sm(TW[0], TW[1], f) + 0.5 * Math.exp(-Math.pow((f - 0.27) / 0.05, 2));

  // height: lies flat, A rides up and over B, the far bulb curls up a little
  const gauss = (f, c, w) => Math.exp(-Math.pow((f - c) / w, 2));
  const heightAt = (f) => 0.0007 + 0.0009 * gauss(f, fA, 0.03) + 0.0010 * gauss(f, 0.03, 0.05) + 0.0004 * gauss(f, 0.9, 0.05);

  // density: shorter rings at corners and twists, longer on straight runs
  const dens = [];
  for (let i = 0; i < D; i++) {
    const a = dense[(i + D - 12) % D], b = dense[i], c = dense[(i + 12) % D];
    const v1 = b.clone().sub(a).normalize(), v2 = c.clone().sub(b).normalize();
    const turn = Math.acos(Math.min(1, v1.dot(v2)));
    const f = i / D;
    const dr = Math.abs(rollAt(f + 0.004) - rollAt(f - 0.004));
    dens.push(1 + Math.min(turn * 5, 3.5) + dr * 6);
  }
  const cum = [0];
  for (let i = 0; i < D; i++) cum.push(cum[i] + dens[i] * (arc[i + 1] - arc[i]));
  const stations = [];
  for (let k = 0; k < N; k++) {
    const target = (k / N) * cum[D];
    let i = 0;
    while (cum[i + 1] < target) i++;
    const t = (target - cum[i]) / (cum[i + 1] - cum[i]);
    stations.push((i + t) / D);
  }

  const P = stations.map((f) => {
    const p = curve.getPoint(f);
    p.y = heightAt(f);
    return p;
  });
  const R = stations.map((f) => rollAt(f));
  // keep the strap clear of the ground when it rolls onto its edge
  P.forEach((p, k) => { p.y += (W / 2) * Math.abs(Math.sin(R[k])); });

  const up = new THREE.Vector3(0, 1, 0);
  const pos = [], uv = [], idx = [], nor = [];
  for (let k = 0; k <= N; k++) {
    const kk = k % N;
    const p = P[kk];
    const t = curve.getTangent(stations[kk]).setY(0).normalize();
    const s0 = new THREE.Vector3().crossVectors(up, t).normalize();
    const n0 = new THREE.Vector3().crossVectors(t, s0).normalize();
    const r = k === N ? Math.PI : R[kk];
    const s = s0.clone().multiplyScalar(Math.cos(r)).addScaledVector(n0, Math.sin(r));
    const u = k === N ? 1 : stations[kk];
    const L = p.clone().addScaledVector(s, -W / 2);
    const Rr = p.clone().addScaledVector(s, W / 2);
    pos.push(L.x, L.y, L.z, Rr.x, Rr.y, Rr.z);
    uv.push(u, 0, u, 1);
    const nv = n0.clone().multiplyScalar(Math.cos(r)).addScaledVector(s0, -Math.sin(r)).normalize();
    nor.push(nv.x, nv.y, nv.z, nv.x, nv.y, nv.z);
  }
  for (let k = 0; k < N; k++) {
    const a = k * 2, b = (k + 1) * 2;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  // centre over the origin; the strap floats 0.7 mm up, so its thin shadow gap hides the ground contact
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, 0, -(bb.min.z + bb.max.z) / 2);

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0, side: THREE.DoubleSide,
    // a 0.8 mm strap on the ground z-fights with it at a distance; pull it forward in depth
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "rubber band";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
