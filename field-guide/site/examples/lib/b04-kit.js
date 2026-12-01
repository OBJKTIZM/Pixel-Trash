/* Shared by the b04 cards: shape builders, a painter for textures, and a small scene for one tile.
   Lengths given to the builders are in millimetres. Shapes come out in metres, base at y = 0. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { contactPatch, disposeScene, sun } from "./pilotb-booth.js";

export const MM = 0.001, TAU = Math.PI * 2;
export const FONT = "Arial, Helvetica, sans-serif";

/* ---------- Geometry ---------- */
// Faces that share a key at a corner are shaded as one surface. Others get a crisp edge.
export function finish(pos, uv, keys, index) {
  const sum = new Map(), at = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const clean = [];
  for (let t = 0; t < index.length; t += 3) {
    const ids = [index[t], index[t + 1], index[t + 2]], v = ids.map(at);
    const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));
    if (n.lengthSq() < 1e-20) continue;
    clean.push(...ids);
    n.normalize();
    for (let k = 0; k < 3; k++) {
      const a = v[(k + 1) % 3].clone().sub(v[k]).angleTo(v[(k + 2) % 3].clone().sub(v[k]));
      if (!sum.has(keys[ids[k]])) sum.set(keys[ids[k]], new THREE.Vector3());
      sum.get(keys[ids[k]]).addScaledVector(n, a);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(keys.flatMap((k) => (sum.get(k) ?? new THREE.Vector3(0, 1, 0)).clone().normalize().toArray()), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(clean);
  return g;
}

// How far along the outline each point is, 0 to 1.
export function along(points) {
  let s = 0;
  const list = points.map((p, i) => (s += i ? Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0));
  return list.map((v) => v / s);
}

/* Turns an outline [[radius, height, crisp], ...] around the vertical axis. Texture: u goes around with the
   middle (0.5) facing +z, v goes along the outline.
   start, sweep  in radians, to turn only part of the way. shape(a, y) scales the radius. stretch scales z. */
export function lathe(points, { sides = 16, start = -Math.PI, sweep = TAU, shape = () => 1, stretch = 1 } = {}) {
  const pos = [], uv = [], keys = [], index = [], v = along(points), full = sweep > TAU - 1e-6;
  const n = full ? sides : Math.max(1, Math.round((sides * sweep) / TAU));
  let run = 0, last = null;
  points.forEach(([r, y, crisp], j) => {
    const row = () => {
      const first = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const a = start + (i / n) * sweep, k = r * shape(a, y) * MM;
        pos.push(Math.sin(a) * k, y * MM, Math.cos(a) * k * stretch);
        uv.push((a + Math.PI) / TAU, v[j]);
        keys.push(r === 0 ? `tip${j}:${run}` : `${run}:${j}:${full ? i % n : i}`);
      }
      return first;
    };
    const join = (b) => { for (let i = 0; i < n; i++) index.push(last + i, last + i + 1, b + i + 1, last + i, b + i + 1, b + i); };
    const id = row();
    if (last !== null) join(id);
    last = id;
    if (crisp && j) { run++; last = row(); }
  });
  return finish(pos, uv, keys, index);
}

/* Pushes a closed outline [[x, y], ...] (counterclockwise) along z. side(i) and cap(front) give the texture
   rectangle [u0, v0, u1, v1] for a side or an end. Sides listed in `soft` blend with the next one. */
export function extrude(outline, depth, { side, cap, soft = [] } = {}) {
  const pos = [], uv = [], keys = [], index = [], n = outline.length, z = (depth / 2) * MM;
  const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const put = (p, zz, u, v, key) => { pos.push(p[0] * MM, p[1] * MM, zz); uv.push(u, v); keys.push(key); return pos.length / 3 - 1; };
  let run = 0;
  const names = outline.map((_, i) => (soft.includes(i) ? run : run++));
  for (let i = 0; i < n; i++) {
    const a = outline[i], b = outline[(i + 1) % n], [u0, v0, u1, v1] = side?.(i) ?? [0, 0, 1, 1];
    const ka = (zz) => `s${names[i]}:${i}:${zz > 0}`, kb = (zz) => `s${names[i]}:${(i + 1) % n}:${zz > 0}`;
    const q = [put(a, z, u0, v0, ka(z)), put(a, -z, u0, v1, ka(-z)), put(b, -z, u1, v1, kb(-z)), put(b, z, u1, v0, kb(z))];
    index.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  const tris = THREE.ShapeUtils.triangulateShape(outline.map((p) => new THREE.Vector2(p[0], p[1])), []);
  for (const front of [true, false]) {
    const [u0, v0, u1, v1] = cap?.(front) ?? [0, 0, 1, 1];
    const ids = outline.map((p) => {
      const s = (p[0] - x0) / (x1 - x0), t = (p[1] - y0) / (y1 - y0);
      return put(p, front ? z : -z, u0 + (u1 - u0) * (front ? s : 1 - s), v0 + (v1 - v0) * t, `cap${front}`);
    });
    for (const [a, b, c] of tris) index.push(...(front ? [ids[a], ids[b], ids[c]] : [ids[a], ids[c], ids[b]]));
  }
  return finish(pos, uv, keys, index);
}

// Cuts each corner of an outline off with a short straight piece, `size` mm long on each side.
export function softCorners(points, size) {
  return points.flatMap((p, i) => {
    const before = points.at(i - 1), after = points[(i + 1) % points.length];
    const toward = (q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * size) / d, p[1] + ((q[1] - p[1]) * size) / d]; };
    return [toward(before), toward(after)];
  });
}

// A tube along points in mm: wires and moulded handles. Closed at both ends.
export function tube(points, radius, { segments = 16, sides = 6, flat = 1 } = {}) {
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p).multiplyScalar(MM)), false, "centripetal");
  const g = new THREE.TubeGeometry(path, segments, radius * MM, sides, false);
  if (flat !== 1) {
    const pos = g.attributes.position, c = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      c.copy(path.getPointAt(Math.min(1, Math.floor(i / (sides + 1)) / segments)));
      q.fromBufferAttribute(pos, i).sub(c);
      q.z *= flat;
      pos.setXYZ(i, ...q.add(c).toArray());
    }
    g.computeVertexNormals();
  }
  // Close both ends with a fan
  const pos = [...g.attributes.position.array], nrm = [...g.attributes.normal.array], uv = [...g.attributes.uv.array], index = [...g.index.array];
  for (const [at, t] of [[0, 0], [segments * (sides + 1), 1]]) {
    const n = path.getTangentAt(t).multiplyScalar(t ? 1 : -1), first = pos.length / 3;
    for (let i = 0; i < sides; i++) { const k = (at + i) * 3; pos.push(pos[k], pos[k + 1], pos[k + 2]); nrm.push(n.x, n.y, n.z); uv.push(0.5, 0.5); }
    const p = (i) => new THREE.Vector3(...pos.slice((first + i) * 3, (first + i) * 3 + 3));
    const faces = p(1).sub(p(0)).cross(p(2).sub(p(0))).dot(n) > 0;
    for (let i = 2; i < sides; i++) index.push(...(faces ? [first, first + i - 1, first + i] : [first, first + i, first + i - 1]));
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(index);
  return out;
}
export const merge = (...list) => mergeGeometries(list);
export const moved = (g, x = 0, y = 0, z = 0) => g.translate(x * MM, y * MM, z * MM);

// A solid line through 3D points (mm), thick enough to see in a small tile.
export function strokeLine(points, width, color = 0x3f6bff) {
  const list = [];
  for (let i = 1; i < points.length; i++) {
    const a = new THREE.Vector3(...points[i - 1]).multiplyScalar(MM), b = new THREE.Vector3(...points[i]).multiplyScalar(MM), d = b.clone().sub(a);
    if (d.length() < 1e-7) continue;
    const g = new THREE.CylinderGeometry(width * MM, width * MM, d.length() + width * MM, 6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    g.translate(...a.add(b).multiplyScalar(0.5).toArray());
    list.push(g);
  }
  return new THREE.Mesh(mergeGeometries(list), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
}

/* ---------- Paint ---------- */
// Color on one canvas, roughness and metalness on another, half the size.
export class Paint {
  constructor(w = 1024, h = w) {
    const make = (a, b) => Object.assign(document.createElement("canvas"), { width: a, height: b });
    this.w = w; this.h = h;
    this.canvas = make(w, h); this.surface = make(w / 2, h / 2);
    this.c = this.canvas.getContext("2d"); this.o = this.surface.getContext("2d");
    this.c.lineJoin = this.o.lineJoin = "round";
    this.o.scale(0.5, 0.5);
  }
  path(fn, color, rough, metal = 0) {
    this.c.fillStyle = color; this.c.beginPath(); fn(this.c); this.c.fill();
    if (rough === undefined) return this;
    this.o.fillStyle = `rgb(255,${Math.round(rough * 255)},${Math.round(metal * 255)})`;
    this.o.beginPath(); fn(this.o); this.o.fill();
    return this;
  }
  rect(x, y, w, h, color, rough, metal) { return this.path((c) => c.rect(x, y, w, h), color, rough, metal); }
  text(s, x, y, size, max, color, { weight = 800, align = "center", outline, turn = 0, font = FONT } = {}) {
    const { c } = this;
    c.save();
    c.translate(x, y); c.rotate(turn);
    c.font = `${weight} ${size}px ${font}`;
    const w = c.measureText(s).width;
    if (w > max) c.font = `${weight} ${(size * max) / w}px ${font}`;
    c.textAlign = align; c.textBaseline = "middle";
    if (outline) { c.lineWidth = size * 0.18; c.strokeStyle = outline; c.strokeText(s, 0, 0); }
    c.fillStyle = color; c.fillText(s, 0, 0);
    c.restore();
    return this;
  }
  lines(x, y, w, n, gap, color, rnd) { for (let i = 0; i < n; i++) this.rect(x, y + i * gap, w * (0.65 + rnd() * 0.35), gap * 0.36, color); return this; }
  barcode(x, y, w, h, rnd) {
    this.rect(x, y, w, h, "#f4f2ea");
    for (let i = w * 0.08; i < w * 0.9;) { const b = w * (0.012 + rnd() * 0.03); this.rect(x + i, y + h * 0.1, b, h * 0.74, "#1a1a1a"); i += b + w * (0.015 + rnd() * 0.03); }
    return this;
  }
  // Smudges, scuffs and grit over everything.
  wear(rnd, amount = 1) {
    const { c, o, w, h } = this;
    for (let i = 0; i < 70 * amount; i++) {
      const x = rnd() * w, y = rnd() * h, r = w * (0.02 + rnd() * 0.09), dark = rnd() > 0.4;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, dark ? `rgba(54,42,26,${0.1 * rnd()})` : `rgba(255,250,240,${0.07 * rnd()})`); g.addColorStop(1, "rgba(54,42,26,0)");
      c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
      const q = o.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, `rgba(255,${dark ? 190 : 70},0,${0.16 * rnd()})`); q.addColorStop(1, "rgba(255,128,0,0)");
      o.globalCompositeOperation = "lighten";
      if (dark) { o.fillStyle = q; o.fillRect(x - r, y - r, 2 * r, 2 * r); }
      o.globalCompositeOperation = "source-over";
    }
    for (let i = 0; i < 90 * amount; i++) {
      const x = rnd() * w, y = rnd() * h, l = w * (0.004 + rnd() * 0.03), a = rnd() * 3.2;
      c.strokeStyle = rnd() > 0.45 ? `rgba(245,242,235,${0.06 + rnd() * 0.22})` : `rgba(30,24,16,${0.06 + rnd() * 0.22})`;
      c.lineWidth = 0.6 + rnd() * 1.5;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
    for (let i = 0; i < 240 * amount; i++) this.path((k) => k.arc(rnd() * w, rnd() * h, 0.5 + rnd() * 1.5, 0, 7), `rgba(40,32,20,${0.08 + rnd() * 0.25})`);
    return this;
  }
  // A dark band where a wall meets the ground or another part, since there is no ambient occlusion map.
  shade(x, y0, w, y1, strength = 0.35) {
    const g = this.c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, `rgba(16,11,6,${strength})`); g.addColorStop(1, "rgba(16,11,6,0)");
    this.c.fillStyle = g; this.c.fillRect(x, Math.min(y0, y1), w, Math.abs(y1 - y0));
    return this;
  }
  material(extra = {}) {
    const map = new THREE.CanvasTexture(this.canvas), orm = new THREE.CanvasTexture(this.surface);
    map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [map, orm]) { t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; }
    return new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, ...extra });
  }
}
// Plain moulded plastic, painted metal and so on, with faint wear so it isn't one flat value.
export function plain(color, rough, metal, rnd, extra) {
  const P = new Paint(256);
  P.rect(0, 0, 256, 256, color, rough, metal).wear(rnd, 0.6);
  return P.material(extra);
}

/* ---------- One tile ---------- */
/* A small scene with a soft shadow, drawn when asked. show(object, { reach, rise, y }) swaps the model.
   Give reach (half width), rise (half height) and y (middle height) in metres to keep several tiles at one scale. */
export function makeShot(booth, { pitch = 0.3, yaw = 0.5, shadow = 0.5, light = 1.7, floor = true } = {}) {
  const scene = new THREE.Scene(), table = new THREE.Group(), camera = new THREE.PerspectiveCamera(26, 1, 0.01, 10);
  scene.environment = booth.env;
  scene.environmentIntensity = 0.85;
  let frame = { reach: 0.1, rise: 0.1, y: 0.1 }, lamp = null, patch = null, object = null;
  scene.add(table);
  const freeObject = () => { if (object) { table.remove(object); disposeScene(object); } };
  return {
    scene, camera, table,
    get object() { return object; },
    show(next, f = {}) {
      freeObject();
      object = next;
      table.add(next);
      table.rotation.y = 0;
      table.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(next, true), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
      frame = { reach: f.reach ?? Math.hypot(size.x, size.z) / 2, rise: f.rise ?? size.y / 2, y: f.y ?? mid.y, pad: f.pad ?? 1.06 };
      next.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = o.receiveShadow = true; });
      if (!lamp && light) { const span = Math.max(frame.reach, frame.rise) * 1.6; lamp = sun(scene, { intensity: light, span, position: [-span * 1.1, span * 2 + frame.y, span * 1.5] }); }
      if (patch) { table.remove(patch); disposeScene(patch); patch = null; }
      if (floor) {
        const base = new THREE.Box3(), v = new THREE.Vector3();
        next.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).y < size.y * 0.3) base.expandByPoint(v); });
        if (!base.isEmpty()) {
          patch = contactPatch((base.max.x - base.min.x) * 1.4, (base.max.z - base.min.z) * 1.4, shadow);
          patch.position.set((base.max.x + base.min.x) / 2, -0.0004, (base.max.z + base.min.z) / 2);
          table.add(patch);
        }
      }
    },
    draw(canvas, turn = {}) {
      const p = turn.pitch ?? pitch, aspect = canvas.width / canvas.height;
      table.rotation.y = turn.yaw ?? yaw;
      const tall = frame.rise * Math.cos(p) + frame.reach * Math.abs(Math.sin(p));
      const half = Math.tan((camera.fov * Math.PI) / 360);
      const d = Math.max((tall * frame.pad) / half, (frame.reach * frame.pad) / (half * aspect)) + frame.reach * 0.35;
      camera.position.set(0, frame.y + Math.sin(p) * d, Math.cos(p) * d);
      camera.near = d / 40; camera.far = d * 20; camera.aspect = aspect;
      camera.lookAt(0, frame.y, 0);
      if (turn.shift) camera.setViewOffset(canvas.width, canvas.height, turn.shift * canvas.width, 0, canvas.width, canvas.height); else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      booth.shoot(scene, camera, canvas);
    },
    // Where a point on the model (metres) lands on the canvas, 0 to 1 from the top left. Call after draw().
    where(point) {
      const v = new THREE.Vector3(...point);
      table.updateMatrixWorld(true); camera.updateMatrixWorld(true);
      v.applyMatrix4(table.matrixWorld).project(camera);
      return [(v.x + 1) / 2, (1 - v.y) / 2];
    },
    free() { freeObject(); object = null; disposeScene(scene); },
  };
}

// Shows or hides wires over every textured mesh. Returns the plain materials when switched off.
export function setWires(object, on) {
  object.traverse((o) => {
    if (!o.isMesh || o.material.isMeshBasicMaterial) return;
    const old = o.children.find((c) => c.userData.wire);
    if (old) { o.remove(old); old.geometry.dispose(); old.material.dispose(); }
    if (on) {
      const lines = new THREE.LineSegments(new THREE.WireframeGeometry(o.geometry), new THREE.LineBasicMaterial({ color: 0x3f6bff }));
      lines.userData.wire = true;
      o.add(lines);
    }
    o.material.polygonOffset = on; o.material.polygonOffsetFactor = 1; o.material.polygonOffsetUnits = 1;
  });
}

export const svg = (w, h, inner, label) => {
  const box = document.createElement("div");
  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" style="display:block;width:100%;height:100%">${inner}</svg>`;
  return box.firstChild;
};

// Draws several models in a grid and returns the picture, for card thumbnails.
export function contactSheet(booth, list, columns, width, height) {
  const out = Object.assign(document.createElement("canvas"), { width, height }), rows = Math.ceil(list.length / columns);
  const cell = Object.assign(document.createElement("canvas"), { width: Math.floor(width / columns), height: Math.floor(height / rows) });
  list.forEach(({ object, frame, turn }, i) => {
    const shot = makeShot(booth);
    shot.show(object, frame);
    shot.draw(cell, turn);
    out.getContext("2d").drawImage(cell, (i % columns) * cell.width, Math.floor(i / columns) * cell.height);
    shot.free();
  });
  return out.toDataURL("image/png");
}

export const points = (list, f) => list.map((p) => f(p).map((n) => n.toFixed(1)).join(",")).join(" ");
