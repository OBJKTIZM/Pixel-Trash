import * as THREE from "three";

const R = 0.12, FOOT = 0.078, SQUASH = 0.965, SEG = 16, RAD = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const dir = (el, yaw) => V(Math.cos(el*RAD)*Math.sin(yaw*RAD), Math.sin(el*RAD), Math.cos(el*RAD)*Math.cos(yaw*RAD));

// the dish: axis, angular radius, how hollow, lip softness
const D = dir(36, 16), A = 34*RAD, K = 0.72, W = 0.0055;
const CAP = 29*RAD, EXT = 0.6, TH = 384, BCAP = 130*RAD, BEXT = 0.8;   // the dish's middle has its own flat patch of texture
const E1 = V(1,0,0).addScaledVector(D, -D.x).normalize(), E2 = D.clone().cross(E1);
const H0 = R*Math.cos(A);

function place(n) {
  const h = R*n.dot(D), d = h - H0;
  const sp = d < -W ? 0 : d > W ? d : (d+W)*(d+W)/(4*W);
  return n.clone().multiplyScalar(R).addScaledVector(D, H0 + d - (1+K)*sp - h);
}
function normalAt(n) {
  const t = V(0,1,0).cross(n); if (t.lengthSq() < 1e-4) t.set(1,0,0); t.normalize();
  const s = n.clone().cross(t), e = 0.004;
  const f = (v, k) => place(n.clone().addScaledVector(v, k).normalize());
  return f(t,e).sub(f(t,-e)).cross(f(s,e).sub(f(s,-e))).normalize();
}
const around = (a, phi) => D.clone().multiplyScalar(Math.cos(a))
  .addScaledVector(E1, Math.sin(a)*Math.cos(phi)).addScaledVector(E2, Math.sin(a)*Math.sin(phi));

// seam frame: the level seam runs along the dish's front lip
const SQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-4*RAD, 15*RAD, -4*RAD, "YXZ"));
const SX = V(1,0,0).applyQuaternion(SQ), SY = V(0,1,0).applyQuaternion(SQ), SZ = V(0,0,1).applyQuaternion(SQ);

// ---------- paint ----------
const hash = (x, y, z) => { let h = Math.imul(x,374761393) ^ Math.imul(y,668265263) ^ Math.imul(z,1442695041); h = Math.imul(h ^ (h>>>13), 1274126177); return ((h ^ (h>>>16)) >>> 0) / 4294967295; };
function noise(p, f) {
  const x = p.x*f, y = p.y*f, z = p.z*f, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const s = t => t*t*(3-2*t), a = s(x-i), b = s(y-j), c = s(z-k), L = (u,v,t) => u+(v-u)*t;
  return L(L(L(hash(i,j,k),hash(i+1,j,k),a), L(hash(i,j+1,k),hash(i+1,j+1,k),a), b),
           L(L(hash(i,j,k+1),hash(i+1,j,k+1),a), L(hash(i,j+1,k+1),hash(i+1,j+1,k+1),a), b), c);
}
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
const mix = (c, d, t) => { for (let i = 0; i < 3; i++) c[i] += (d[i]-c[i])*t; };

// metres along the surface from n to the nearest seam
function seamDist(n) {
  const x = n.dot(SX), y = n.dot(SY), z = n.dot(SZ);
  const th = Math.acos(Math.min(1, Math.abs(x))), phi = Math.atan2(y, z);
  const slope = 22*RAD*Math.sin(2*phi) / Math.max(0.3, Math.sin(th));
  const side = Math.abs(th - (48 - 11*Math.cos(2*phi))*RAD) / Math.sqrt(1 + slope*slope);
  return R * Math.min(Math.abs(Math.asin(x)), Math.abs(Math.asin(y)), side);
}

// pebbles: an even spiral lattice of round bumps, 5.6 mm apart
const PITCH = 0.0062, bins = new Map(), BIN = 0.008;
const key = (x, y, z) => (x+40)*6400 + (y+40)*80 + (z+40);
{
  const N = Math.round(4*Math.PI*R*R / (0.866*PITCH*PITCH));
  for (let i = 0; i < N; i++) {
    const y = 1 - 2*(i+0.5)/N, q = Math.sqrt(1-y*y), t = i*2.39996323;
    const j = s => (hash(i, s, 11) - 0.5)*0.0022;
    const c = [R*q*Math.cos(t) + j(1), R*y + j(2), R*q*Math.sin(t) + j(3)], k = key(...c.map(v => Math.floor(v/BIN)));
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k).push(c);
  }
}
function bump(n) {
  const x = n.x*R, y = n.y*R, z = n.z*R, i = Math.floor(x/BIN), j = Math.floor(y/BIN), k = Math.floor(z/BIN);
  let best = 1;
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++)
    for (const q of bins.get(key(i+a, j+b, k+c)) || []) best = Math.min(best, (q[0]-x)**2 + (q[1]-y)**2 + (q[2]-z)**2);
  return Math.max(0, 1 - best/(0.36*PITCH*PITCH));
}

function paint() {
  const S = 512, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const g = cv.getContext("2d"), img = g.createImageData(S, S);
  const wornDir = dir(12, 62);
  // the split: on the level seam at the dent's lower lip, just right of the upright seam
  let best = 9, mid = 0;
  for (let t = 9; t <= 17; t += 0.5) {
    const n = SZ.clone().multiplyScalar(Math.cos(t*RAD)).addScaledVector(SX, Math.sin(t*RAD));
    const e = Math.abs(Math.acos(n.dot(D)) - A - 1*RAD);
    if (e < best) { best = e; mid = t*RAD; }
  }
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
    let n;
    if (py < TH) n = around((py+0.5)/TH*Math.PI, (px+0.5)/S*Math.PI*2);
    else if (px < 128) {
      const u = ((px+0.5)/128*2-1)*EXT, v = ((py-TH+0.5)/128*2-1)*EXT;
      n = D.clone().multiplyScalar(Math.sqrt(Math.max(0, 1-u*u-v*v))).addScaledVector(E1, u).addScaledVector(E2, v);
    } else if (px < 256) {
      const u = ((px-128+0.5)/128*2-1)*BEXT, v = ((py-TH+0.5)/128*2-1)*BEXT;
      n = D.clone().multiplyScalar(-Math.sqrt(Math.max(0, 1-u*u-v*v))).addScaledVector(E1, u).addScaledVector(E2, v);
    } else {
      const o = (py*S + px)*4, m = (noise(V(px/9, py/9, 0), 1)-0.5)*14 + (hash(px,py,3)-0.5)*8;
      img.data[o] = 70+m; img.data[o+1] = 54+m; img.data[o+2] = 43+m; img.data[o+3] = 255;
      continue;
    }
    const p = place(n), y = (p.y + FOOT)*SQUASH;
    const big = noise(n, 3.2), med = noise(n, 9), fine = noise(n, 26);
    const c = [95, 55, 41];
    mix(c, [103, 71, 54], sm(0.4, 0.8, big)*0.6);          // slow fading
    mix(c, [78, 45, 36], sm(0.55, 0.85, noise(V(n.z,n.x,n.y), 4.5))*0.45);
    const worn = sm(0.45, 0.95, n.dot(wornDir) + (med-0.5)*0.5 + (fine-0.5)*0.2);
    mix(c, [117, 84, 64], worn*0.75);
    // pebbles: lit on top, dim underneath; smoothed away on the worn side
    const up2 = n.clone().addScaledVector(SY, 0.012).normalize(), dn = n.clone().addScaledVector(SY, -0.012).normalize();
    const peb = ((bump(dn) - bump(up2))*15 + (bump(n) - 0.35)*16) * (1 - worn*0.85);
    const gr = peb + (hash(px,py,7)-0.5)*3 + (med-0.5)*6;
    for (let i = 0; i < 3; i++) c[i] += gr;
    // dirt film, low down
    const low = 1 - sm(0.03, 0.11, y + (med-0.5)*0.04 + (fine-0.5)*0.016);
    mix(c, [86, 76, 62], low*(0.75 + 0.25*noise(n, 15)));
    // seams: a little grime, then 6 mm of black rubber
    const s = seamDist(n);
    mix(c, [58, 44, 35], (1 - sm(0.003, 0.008, s + (fine-0.5)*0.004)) * (0.15 + 0.3*med));
    mix(c, [40, 33, 30], 1 - sm(0.0023, 0.0037, s));
    // the split: 45 long, 5 wide
    const along = Math.atan2(n.dot(SX), n.dot(SZ)) - mid, u = along*R/0.0225;
    if (Math.abs(u) < 1 && n.dot(SZ) > 0) {
      const off = Math.asin(n.dot(SY))*R - (noise(n, 70)-0.5)*0.0022 + 0.001*u;
      const e = Math.abs(off) - 0.0036*Math.sqrt(1 - u*u);
      mix(c, [126, 88, 71], (1 - sm(0.001, 0.0024, e))*sm(1, 0.85, Math.abs(u)));
      mix(c, off > 0 ? [18, 12, 11] : [44, 30, 25], 1 - sm(-0.0006, 0.0006, e));
    }
    // baked shade of the hollow: dim under its overhanging side, a soft lit lip
    const q2a = Math.acos(Math.min(1, n.dot(D))), rel = q2a/A;
    if (rel < 1.3) {
      const upward = n.clone().addScaledVector(D, -n.dot(D)).y / Math.max(0.05, Math.sin(q2a));
      const wall = sm(0.25, 0.95, rel)*(1 - sm(0.93, 1.04, rel));
      const lip = Math.exp(-(((rel-1.07)/0.07)**2));
      const k = 1 - 0.07*(1 - sm(0.8, 1.02, rel)) - wall*(0.1 + 0.2*upward) + lip*0.065;
      for (let i = 0; i < 3; i++) c[i] *= k;
    }
    const o = (py*S + px)*4;
    img.data[o] = c[0]; img.data[o+1] = c[1]; img.data[o+2] = c[2]; img.data[o+3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// ---------- mesh ----------
export default function make() {
  const rings = [0, 17, 29, 36, 46, 64, 84, 106, 130, 180].map(a => a*RAD);
  const vert = (a, j, u = j/SEG) => {
    const n = around(a, j/SEG*Math.PI*2);
    return { p: place(n), n: normalAt(n), u, v: 1 - a/Math.PI*TH/512 };
  };
  const flat = (a, j) => {
    const q = vert(a, j), x = Math.sin(a)*Math.cos(j/SEG*Math.PI*2), y = Math.sin(a)*Math.sin(j/SEG*Math.PI*2);
    const back = a > 1.6, e = back ? BEXT : EXT;
    q.u = (x/e+1)/2*128/512 + (back ? 0.25 : 0); q.v = 1 - (TH + (y/e+1)/2*128)/512; return q;
  };
  const tris = [];
  for (let i = 0; i < rings.length-1; i++) for (let j = 0; j < SEG; j++) {
    const a = rings[i], b = rings[i+1];
    if (i === 0) tris.push([flat(a,j), flat(b,j), flat(b,j+1)]);
    else if (b <= CAP+1e-6) tris.push([flat(a,j), flat(b,j), flat(b,j+1)], [flat(a,j), flat(b,j+1), flat(a,j+1)]);
    else if (i === rings.length-2) tris.push([flat(a,j), flat(b,j), flat(a,j+1)]);
    else if (a >= BCAP-1e-6) tris.push([flat(a,j), flat(b,j), flat(b,j+1)], [flat(a,j), flat(b,j+1), flat(a,j+1)]);
    else tris.push([vert(a,j), vert(b,j), vert(b,j+1)], [vert(a,j), vert(b,j+1), vert(a,j+1)]);
  }
  // cut the flat foot
  const out = [], rim = [];
  const cut = (s, t) => {
    const k = (-FOOT - s.p.y)/(t.p.y - s.p.y);
    const q = { p: s.p.clone().lerp(t.p, k), n: s.n.clone().lerp(t.n, k).normalize(), u: s.u+(t.u-s.u)*k, v: s.v+(t.v-s.v)*k };
    rim.push(q.p); return q;
  };
  for (const tri of tris) {
    const poly = [];
    for (let i = 0; i < 3; i++) {
      const s = tri[i], t = tri[(i+1)%3], si = s.p.y >= -FOOT, ti = t.p.y >= -FOOT;
      if (si) poly.push(s);
      if (si !== ti) poly.push(si ? cut(s,t) : cut(t,s));
    }
    for (let i = 1; i+1 < poly.length; i++) {
      const [a,b,c] = [poly[0], poly[i], poly[i+1]];
      if (b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).length() > 1e-8) out.push(a,b,c);
    }
  }
  const pts = [];
  for (const p of rim) if (!pts.some(q => q.distanceTo(p) < 1e-5)) pts.push(p);
  pts.sort((a, b) => Math.atan2(a.x, a.z) - Math.atan2(b.x, b.z));
  const down = V(0,-1,0);
  const fv = p => ({ p, n: down, u: 0.75 + p.x/0.45, v: (64 - p.z/0.09*56)/512 });
  // zigzag, so no long slivers and no centre point
  let lo = 0, hi = pts.length-1, flip = false;
  while (hi - lo > 1) {
    const t = flip ? [pts[lo], pts[hi-1], pts[hi]] : [pts[lo], pts[lo+1], pts[hi]];
    if (t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).y > 0) t.reverse();
    out.push(...t.map(fv)); flip ? hi-- : lo++; flip = !flip;
  }
  const geo = new THREE.BufferGeometry();
  const pos = [], nor = [], uv = [];
  for (const q of out) {
    const m = V(q.n.x, q.n.y/SQUASH, q.n.z).normalize();
    pos.push(q.p.x, (q.p.y + FOOT)*SQUASH, q.p.z); nor.push(m.x, m.y, m.z); uv.push(q.u, q.v); }
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const tex = paint(); tex.wrapS = THREE.RepeatWrapping;
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0 }));
  mesh.name = "ball";
  const group = new THREE.Group(); group.name = "basketball"; group.add(mesh);
  return group;
}
