/* One item a day, picked from the date alone, and the picture that goes with it.

   dayOf(date) / dateOf(day)   days are numbered from START, in the calendar, without time zones
   pickOf(day, how)            "rounds": every item once before any comes back. "dice": a fresh roll each day
   check(how)                  counts repeats over 12 rounds
   drawPoster(booth, canvas, { item, facts, day, object }) */
import * as THREE from "three";
import { random } from "./pilota-can.js";
import { contactPatch, sun } from "./pilotb-booth.js";
import { TEXT, TYPE, kb, num, sizeText } from "./b18-kit.js";
import { ITEMS } from "./b18-library.js";

export const START = "2026-01-01", GAP = 28, N = ITEMS.length;
const DAY = 86400000, zero = Date.UTC(2026, 0, 1);
export const dayOf = (y, m, d) => Math.round((Date.UTC(y, m, d) - zero) / DAY);
export const dateOf = (day) => new Date(zero + day * DAY);
export const today = () => { const t = new Date(); return Math.max(0, dayOf(t.getFullYear(), t.getMonth(), t.getDate())); };
export const isoOf = (day) => dateOf(day).toISOString().slice(0, 10);
export const wordsOf = (day, opts = { weekday: "long", month: "long", day: "numeric", year: "numeric" }) => dateOf(day).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });

// Every round holds all items once. Each place is drawn from the items that were shown at least GAP days before it.
const rounds = [];
function orderOf(round) {
  while (rounds.length <= round) {
    const k = rounds.length, last = rounds[k - 1];
    const r = random(k, "trash of the day"), left = ITEMS.map((_, i) => i), list = [];
    for (let i = 0; i < N; i++) {
      const open = last ? left.filter((id) => i + N - last.indexOf(id) >= GAP) : left, id = open[Math.floor(r() * open.length)];
      list.push(id);
      left.splice(left.indexOf(id), 1);
    }
    rounds.push(list);
  }
  return rounds[round];
}
export const pickOf = (day, how = "rounds") => ITEMS[how === "dice" ? Math.floor(random(day, "dice")() * N) : orderOf(Math.floor(day / N))[day % N]];
export function check(how, total = 12) {
  const days = total * N, seen = new Map();
  let closest = Infinity, firstRepeat = null, full = 0, unused = 0, longest = 0;
  for (let d = 0; d < days; d++) {
    const id = pickOf(d, how).id;
    if (seen.has(id)) { closest = Math.min(closest, d - seen.get(id)); longest = Math.max(longest, d - seen.get(id)); firstRepeat ??= d; }
    seen.set(id, d);
  }
  for (let k = 0; k < total; k++) { const used = new Set(Array.from({ length: N }, (_, i) => pickOf(k * N + i, how).id)); if (used.size === N) full++; if (!k) unused = N - used.size; }
  return { days, total, full, closest, longest, firstRepeat, unused };
}
export function captionOf(item, f) { return `${item.name}. ${item.text} ${num(f.tris)} triangles, ${sizeText(f.size)} (width, height, depth).`; }

/* ---------- The picture ---------- */
export const FORMATS = { square: [1080, 1080], tall: [1080, 1350], wide: [1200, 675] };
// Ground, big letters, text
const PALETTES = [["#f2b705", "#dba400", "#1b1608"], ["#1f3fb8", "#2c4fd0", "#ffffff"], ["#d9482b", "#c83c20", "#fff6ee"], ["#e9e4d8", "#d9d2c2", "#17181a"], ["#1d6b52", "#257a5f", "#f4fbf2"], ["#f0a9b8", "#e596a7", "#2a0d15"], ["#2b2d31", "#383b40", "#f5f3ec"], ["#7fb7d6", "#6ca9cb", "#08202c"]];
const hue = { can: 0, crushed: 1, parcel: 1, packet: 0, bear: 7, aerosol: 5, jar: 0, tin: 2, cig: 7, cereal: 2, milk: 1, egg: 4, pizza: 4, cup: 2, glass: 5, plastic: 4, spray: 5, paint: 2, mug: 0, shoe: 2, paper: 2, bag: 0, tyre: 0, chair: 1, trolley: 0, tv: 7, drum: 2, packet2: 5, aerosol2: 2, aerosol3: 6, aerosol4: 7, aerosol5: 3 };
export const paletteOf = (item) => PALETTES[hue[item.id] ?? 3];

// Shoots one model flat on (no perspective) with nothing behind it. Answers how many pixels a metre is.
function shootFlat(booth, object, w, h, yaw = 0.5) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 50), box = new THREE.Box3().setFromObject(object, true), s = box.getSize(new THREE.Vector3()), span = Math.hypot(s.x, s.y, s.z), pitch = s.y < Math.max(s.x, s.z) * 0.45 ? 0.72 : 0.24, v = new THREE.Vector3();
  scene.environment = booth.env; scene.environmentIntensity = 0.85;
  const light = sun(scene, { span: span * 1.1, intensity: 2.3, position: [-1.1 * span, 2.2 * span, 1.5 * span], mapSize: 2048 });
  light.shadow.camera.far = span * 8; light.shadow.camera.updateProjectionMatrix(); light.shadow.normalBias = span * 0.004; light.shadow.radius = 6;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(span * 8, span * 8).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.34 })), patch = contactPatch(s.x * 1.2 + span * 0.04, s.z * 1.2 + span * 0.04, 0.42);
  floor.receiveShadow = true; floor.position.y = -span * 0.002; patch.position.y = -span * 0.001;
  scene.add(object, floor, patch);
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  camera.position.copy(dir).multiplyScalar(span * 6); camera.lookAt(0, 0, 0); camera.far = span * 14; camera.updateMatrixWorld();
  const lo = [1e9, 1e9], hi = [-1e9, -1e9];
  object.updateMatrixWorld(true);
  object.traverse((o) => { if (o.isMesh) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse); lo[0] = Math.min(lo[0], v.x); hi[0] = Math.max(hi[0], v.x); lo[1] = Math.min(lo[1], v.y); hi[1] = Math.max(hi[1], v.y); } } });
  // Room on the right for the shadow
  const perM = Math.min((w * 0.8) / (hi[0] - lo[0]), (h * 0.9) / (hi[1] - lo[1])), cx = (lo[0] + hi[0]) / 2 + (w * 0.02) / perM, cy = (lo[1] + hi[1]) / 2;
  Object.assign(camera, { left: cx - w / 2 / perM, right: cx + w / 2 / perM, top: cy + h / 2 / perM, bottom: cy - h / 2 / perM });
  camera.updateProjectionMatrix();
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  booth.renderer.setClearColor(0x000000, 0);
  // booth.shoot would set a perspective camera's aspect; an orthographic one has none, so it is drawn as framed.
  camera.aspect = w / h;
  booth.shoot(scene, camera, c, w, h);
  scene.remove(object);
  for (const o of [floor, patch]) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); }
  light.dispose();
  return { canvas: c, perM };
}
export async function drawPoster(booth, canvas, { item, facts, day, object }) {
  await Promise.all([document.fonts.load(`800 80px Archivo`), document.fonts.load(`600 30px "IBM Plex Sans"`)]).catch(() => {});
  const { width: W, height: H } = canvas, x = canvas.getContext("2d"), [ground, big, ink] = paletteOf(item), u = Math.min(W, H) / 1080 * (W > H ? 1.5 : 1), M = 64 * u, wide = W > H;
  x.fillStyle = ground; x.fillRect(0, 0, W, H);
  // The day's number, as large as it goes
  const n = String(day + 1), area = wide ? [W * 0.4, 0, W * 0.6, H] : [0, H * 0.1, W, H * 0.66];
  x.fillStyle = big; x.textAlign = "center"; x.textBaseline = "alphabetic";
  let size = 1000 * u;
  x.font = `800 ${size}px ${TYPE}`;
  const m = x.measureText(n), fit = Math.min((area[2] * 0.96) / m.width, (area[3] * 0.82) / m.actualBoundingBoxAscent);
  x.font = `800 ${(size *= fit)}px ${TYPE}`;
  x.fillText(n, area[0] + area[2] / 2, area[1] + area[3] / 2 + (m.actualBoundingBoxAscent * fit) / 2);
  // The item
  const pic = shootFlat(booth, object, Math.round(area[2]), Math.round(area[3] * (wide ? 0.94 : 0.98)));
  x.drawImage(pic.canvas, area[0], area[1] + (wide ? H * 0.03 : H * 0.01));
  // Words
  const text = (t, px, py, font, align = "left", color = ink) => { x.font = font; x.textAlign = align; x.fillStyle = color; x.fillText(t, px, py); };
  x.textBaseline = "top";
  text("Trash of the day", M, M * 0.86, `800 ${38 * u}px ${TYPE}`);
  if (wide) text(wordsOf(day, { month: "long", day: "numeric", year: "numeric" }), M, M * 0.86 + 50 * u, `500 ${27 * u}px ${TEXT}`);
  else text(wordsOf(day, { month: "long", day: "numeric", year: "numeric" }), W - M, M * 0.98, `500 ${28 * u}px ${TEXT}`, "right");
  x.textBaseline = "alphabetic";
  // A bar at the picture's own scale. The name keeps clear of it.
  const bar = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1].filter((b) => b * pic.perM <= W * (wide ? 0.16 : 0.24)).at(-1) ?? 0.01, len = bar * pic.perM;
  const room = wide ? W * 0.44 - M : W - 2 * M - Math.max(len, 80 * u) - 30 * u, lines = [], name = item.name;
  let px = (wide ? 66 : 92) * u;
  // The name on one line if it fits, otherwise on two
  const measure = (t) => { x.font = `800 ${px}px ${TYPE}`; return x.measureText(t).width; };
  const words = name.split(" ");
  if (measure(name) <= room) lines.push(name);
  else {
    const cut = words.map((_, i) => i).slice(1).sort((a, b) => Math.abs(words.slice(0, a).join(" ").length - words.slice(a).join(" ").length) - Math.abs(words.slice(0, b).join(" ").length - words.slice(b).join(" ").length))[0] ?? words.length;
    lines.push(words.slice(0, cut).join(" "), words.slice(cut).join(" "));
    while (lines.some((l) => measure(l) > room)) px -= 2;
  }
  const foot = H - M, small = 28 * u;
  text(`${kb(facts.bytes)} GLB`, M, foot, `500 ${small}px ${TEXT}`);
  text(`${num(facts.tris)} triangles`, M + (x.font = `500 ${small}px ${TEXT}`, x.measureText(`${kb(facts.bytes)} GLB`).width) + 36 * u, foot, `500 ${small}px ${TEXT}`);
  lines.reverse().forEach((l, i) => text(l, M - px * 0.03, foot - small * 1.75 - i * px * 1.02, `800 ${px}px ${TYPE}`));
  x.fillStyle = ink;
  x.fillRect(W - M - len, foot - 10 * u, len, 4 * u);
  for (const e of [W - M - len, W - M - 4 * u]) x.fillRect(e, foot - 20 * u, 4 * u, 24 * u);
  text(`${Math.round(bar * 100)} cm`, W - M, foot - 32 * u, `600 ${small}px ${TEXT}`, "right");
  return { bar, len, perM: pic.perM };
}
