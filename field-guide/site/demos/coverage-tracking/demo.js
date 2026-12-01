/* Coverage tracking: the models and cards that really exist here, counted per category against targets. Model targets are sample data. */
import * as THREE from "three";
import { makeBooth, sun } from "../../app/booth.js";
import { toScreen } from "../../examples/lib/b06-kit.js";
import { MODELS, ROOMS, loadUpright, modelOf } from "../../examples/lib/b15-models.js";

// Made up. At × 6 the kitchen and yard match the numbers in this card's description.
const TARGETS = { Kitchen: 20, Garage: 10, "Living room": 12, Cleaning: 6, Yard: 15, Clothing: 6, Street: 10, "Post and packing": 4, Bathroom: 8, Office: 6 };
const SLOTS = 18;      // empty places shown at most

// Every card in the list, and whether its page answers.
async function countCards() {
  const list = await (await fetch(new URL("../../../data/strategies.json", import.meta.url))).json(), groups = new Map();
  const live = await Promise.all(list.map(async (s) => { if (s.kind === "note") return false; try { return (await fetch(new URL(`../${s.id}/`, import.meta.url), { method: "HEAD" })).ok; } catch { return false; } }));
  list.forEach((s, i) => { if (!groups.has(s.groupName)) groups.set(s.groupName, []); groups.get(s.groupName).push({ name: s.title, built: live[i] }); });
  return [...groups].map(([name, items]) => ({ name, items, have: items.filter((i) => i.built).length, target: items.length }));
}

/* ---------- Pictures ---------- */
const colorOf = (canvas, css) => { canvas.style.color = css; const c = getComputedStyle(canvas).color; canvas.style.color = ""; return c; };
const NO = "light-dark(#b3301a,#ff9c84)";
function open2d(canvas) {
  const x = canvas.getContext("2d"), W = canvas.clientWidth, H = canvas.clientHeight, font = getComputedStyle(canvas).fontFamily;
  const c = Object.fromEntries(["ink", "soft", "mute", "faint", "blue", "on", "bg"].map((n) => [n, colorOf(canvas, `var(--${n})`)]));
  x.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0);
  x.clearRect(0, 0, W, H);
  const text = (t, px, py, { size = 13, color = c.mute, align = "left", wide } = {}) => {
    x.font = `${size}px ${font}`; x.fillStyle = color; x.textAlign = align; x.textBaseline = "middle";
    if (wide && x.measureText(t).width > wide) { while (t.length > 2 && x.measureText(`${t}…`).width > wide) t = t.slice(0, -1); t += "…"; }
    x.fillText(t, px, py);
    return x.measureText(t).width;
  };
  return { x, W, H, c: { ...c, no: colorOf(canvas, NO) }, text };
}
// A dashed, striped box: what is missing
function gap(x, px, py, w, h, color) {
  x.save();
  x.beginPath(); x.roundRect(px, py, w, h, 4); x.clip();
  x.strokeStyle = color; x.globalAlpha = 0.28; x.lineWidth = 3;
  x.beginPath(); for (let i = -h; i < w + h; i += 9) { x.moveTo(px + i, py + h); x.lineTo(px + i + h, py); } x.stroke();
  x.restore();
  x.strokeStyle = color; x.lineWidth = 1.3; x.setLineDash([4, 3]);
  x.beginPath(); x.roundRect(px, py, w, h, 4); x.stroke(); x.setLineDash([]);
}
// The models of one room on shelves, each scaled to fill its place, with empty places for what is missing.
function makeShelves(booth) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60), lens = new THREE.Matrix4(), pitch = 0.2, front = 0.48, boards = [];
  scene.environment = booth.env; scene.environmentIntensity = 0.8; scene.background = new THREE.Color(0xc4c0b8);
  scene.onAfterRender = (r, s, c) => { if (c === cam) lens.copy(cam.projectionMatrix); };
  const light = sun(scene, { intensity: 2.1, span: 5, position: [-6, 7, 13], mapSize: 2048 });
  light.shadow.normalBias = 0.01;
  scene.add(light.target);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0xc4c0b8, roughness: 1 })), top = new THREE.MeshStandardMaterial({ color: 0xaeaaa1, roughness: 1 }), face = new THREE.MeshBasicMaterial({ color: 0x1d1f22, toneMapped: false });
  wall.position.z = -front; wall.receiveShadow = true; scene.add(wall);
  const board = (i) => (boards[i] ??= (() => { const b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, front * 2), [top, top, top, top, face, top]); b.receiveShadow = true; scene.add(b); return b; })());
  const kept = new Map();
  let list = [], extra = 0;
  return {
    async load(ids) {
      await Promise.all(ids.map(async (id) => {
        if (kept.has(id)) return;
        const turn = new THREE.Group(), size = new THREE.Group(), o = await loadUpright(id);
        if (kept.has(id)) return;
        const s = new THREE.Box3().setFromObject(o, true).getSize(new THREE.Vector3());
        size.scale.setScalar(Math.min(0.9 / Math.max(s.x, Math.hypot(s.x, s.z) * 0.92), 0.86 / s.y));
        turn.visible = false;
        size.add(o); turn.add(size); scene.add(turn);
        kept.set(id, turn);
      }));
    },
    show(ids, missing) { list = ids; extra = missing; },
    draw(canvas, look) {
      const W = canvas.clientWidth, H = canvas.clientHeight, k = canvas.width / W, shown = Math.min(extra, SLOTS), n = Math.max(1, list.length + shown);
      for (const [id, o] of kept) o.visible = list.includes(id);
      // As many columns as makes the places biggest
      let cols = 1, size = 0, label = 0;
      for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), t = Math.min(H / r - 1, 24), s = Math.min(W / c, (H / r - (H / r > 60 ? t : 0)) / 1.06); if (s > size) { size = s; cols = c; label = H / r > 60 ? t : 0; } }
      size = Math.min(size, 230);
      const rows = Math.ceil(n / cols), cw = Math.min(W / cols / size, 1.5), ch = 1.06 + label / size, f = label / size || 0.03, high = rows * ch;
      const place = (i) => [((i % cols) - (cols - 1) / 2) * cw, high / 2 - (Math.floor(i / cols) + 1) * ch + f];
      for (let r = 0; r < Math.max(rows, boards.length); r++) { const b = board(r); b.visible = r < rows; if (b.visible) { const more = r === rows - 1 ? 4 : 0; b.scale.set(40, f + more, 1); b.position.y = high / 2 - (r + 1) * ch + (f - more) / 2; } }
      list.forEach((id, i) => { const o = kept.get(id); if (o) { const [x, y] = place(i); o.position.set(x, y, 0); o.rotation.y = look.yaw; } });
      Object.assign(cam, { left: -W / 2 / size, right: W / 2 / size, top: H / 2 / size, bottom: -H / 2 / size });
      const down = -front * Math.sin(pitch) * 0.5;
      cam.position.set(0, Math.sin(pitch) * 20 + down, Math.cos(pitch) * 20); cam.lookAt(0, down, 0); cam.updateProjectionMatrix();
      booth.shoot(scene, cam, canvas);
      const zoom = lens.elements[0] * (cam.right - cam.left) / 2, x = canvas.getContext("2d"), u = k * zoom, font = getComputedStyle(canvas).fontFamily;
      cam.projectionMatrix.copy(lens);
      x.textAlign = "center"; x.textBaseline = "middle";
      const say = (t, px, py, color, pt, wide) => { x.font = `${pt * u}px ${font}`; x.fillStyle = color; while (t.length > 3 && x.measureText(t).width > wide * u) t = `${t.replace(/…$/, "").slice(0, -1)}…`; x.fillText(t, px, py); };
      for (let i = 0; i < list.length + shown; i++) {
        const [cx, y] = place(i), at = toScreen(cam, canvas, [cx, y, front]);
        if (!at) continue;
        if (i < list.length) { if (label) say(modelOf(list[i]).name, at[0], at[1] + label * u / 2, "#e2e2de", 12, cw * size - 6); continue; }
        const w = Math.min(cw, 1) * size * 0.84 * u, h = size * 0.84 * u, last = i === list.length + shown - 1 && extra > shown;
        x.strokeStyle = "#a32c15"; x.lineWidth = 1.5 * u; x.setLineDash([5 * u, 4 * u]);
        x.beginPath(); x.roundRect(at[0] - w / 2, at[1] - size * 0.97 * u, w, h, 6 * u); x.stroke(); x.setLineDash([]);
        if (size > 46) say(last ? `and ${extra - shown + 1} more` : "missing", at[0], at[1] - size * 0.97 * u + h / 2, "#8c2410", 12, cw * size - 6);
      }
    },
  };
}

export default {
  title: "Coverage tracking",
  intro: "Two real counts: the model files in this project sorted into rooms, and the cards in this site by group. Click a bar to see what is there and what isn't.",
  sample: "Sample data: the model targets are made up. The card targets are real",
  about: "Coverage shows where a library is thin: how many items each category has against its target. The measure changes the picture, since the biggest gap in number isn't always the smallest share. Near-copies count as separate items, which can make a category look fuller than it is.",
  notes: "Models are counted when this opens: a listed file counts if it answers. A page can't list a folder, so a new file only counts once it is added to this card's list. Each model is put in one room by hand: the cigarettes are under Living room, the spray paints under Garage. A card counts if its page answers, and its target is all the cards in its group. Models on the shelves are not at one scale.",
  tools: [
    { key: "what", label: "Count", type: "choice", value: "models", options: [["models", "Models by room"], ["cards", "Cards by group"]] },
    { key: "order", label: "Order", type: "choice", value: "gap", options: [["gap", "Most missing"], ["share", "Least covered"], ["name", "A to Z"]] },
    { key: "bars", label: "Bar length", type: "choice", value: "count", options: [["count", "Number of items"], ["share", "Share of target"]] },
    { key: "grow", label: "Sample targets", type: "slider", min: 0.5, max: 6, step: 0.5, value: 1, format: (v) => `× ${v}` },
    { key: "room", label: "Room", type: "choice", value: "Kitchen", options: Object.keys(ROOMS), set: () => ({ what: "models" }) },
    { key: "goal", label: "Its sample target", type: "slider", min: 1, max: 120, value: TARGETS.Kitchen, set: () => ({ what: "models" }) },
  ],
  async start(state, kit) {
    const booth = makeBooth(), shelves = makeShelves(booth), targets = { ...TARGETS };
    const there = new Map(await Promise.all(MODELS.map(async (m) => { try { return [m.id, (await fetch(m.url, { method: "HEAD" })).ok]; } catch { return [m.id, false]; } })));
    let cards = null, group = null, asked = 0;
    const models = () => Object.entries(ROOMS).map(([name, all]) => { const ids = all.filter((i) => there.get(i)); return { name, ids, have: ids.length, target: Math.max(1, Math.round(targets[name] * state.grow)) }; });
    const missing = (r) => Math.max(0, r.target - r.have), share = (r) => r.have / r.target, inRooms = () => state.what === "models" || !cards;
    function list() {
      const out = inRooms() ? models() : [...cards];
      return out.sort((a, b) => (state.order === "gap" ? missing(b) - missing(a) : state.order === "share" ? share(a) - share(b) : 0) || a.name.localeCompare(b.name));
    }
    const picked = () => list().find((r) => r.name === (inRooms() ? state.room : group)) ?? list()[0];
    const sums = () => { const l = list(), add = (f) => l.reduce((n, r) => n + f(r), 0); return { have: add((r) => r.have), goal: add((r) => r.target), miss: add(missing), empty: l.filter((r) => !r.have).length }; };
    const things = () => (inRooms() ? "models" : "cards with a live example");
    async function fill() {
      if (!inRooms()) return;
      const r = picked(), mine = ++asked;
      await shelves.load(r.ids);
      if (mine === asked && inRooms()) { const now = picked(); shelves.show(now.ids, missing(now)); kit.draw(); }
    }

    /* ---------- The bars ---------- */
    let bands = [];
    function drawBars(canvas) {
      listen(canvas);
      const { x, W, H, c, text } = open2d(canvas), l = list(), P = Math.min(14, W * 0.04), key = H > 260 ? 30 : 0, h = Math.min(74, (H - key - 12) / l.length), long = Math.max(...l.map((r) => Math.max(r.target, r.have))), words = h >= 22, thin = h < 34, top = 6, now = picked().name;
      bands = [];
      l.forEach((r, i) => {
        const y = top + i * h, full = r.have >= r.target, wide = Math.max(3, (W - P * 2) * (state.bars === "count" ? Math.max(r.target, r.have) / long : 1)), bar = words ? Math.max(5, Math.min(20, h * (thin ? 0.27 : 0.34))) : Math.max(2, h - 3), by = words ? y + (thin ? h * 0.6 : Math.min(h * 0.5, 30)) : y + 1;
        bands.push({ y, h, name: r.name });
        if (r.name === now) { x.fillStyle = c.on; x.beginPath(); x.roundRect(4, y, W - 8, h - 2, 8); x.fill(); }
        if (words) {
          const size = thin ? 12 : 14, ty = thin ? y + h * 0.3 : y + Math.min(h * 0.27, 16), note = full ? `${r.have} of ${r.target}` : r.have ? `${r.have} of ${r.target}, ${missing(r)} missing` : `${r.have} of ${r.target}, empty`;
          const w = text(note, W - P, ty, { size: size - 1, color: r.have ? c.mute : c.no, align: "right" });
          text(r.name, P, ty, { size, color: c.ink, wide: W - P * 2 - w - 10 });
        }
        if (!full) gap(x, P, by, wide, bar, c.no);
        if (r.have) { x.fillStyle = c.blue; x.beginPath(); x.roundRect(P, by, Math.max(3, wide * Math.min(1, share(r))), bar, 3); x.fill(); }
      });
      if (key) {
        x.fillStyle = c.blue; x.beginPath(); x.roundRect(P, H - 21, 22, 12, 3); x.fill();
        text("Exists", P + 30, H - 14.5, { color: c.faint });
        gap(x, P + 90, H - 21, 22, 12, c.no);
        text("Missing, up to the target", P + 120, H - 14.5, { color: c.faint, wide: W - P - 130 });
      }
      x.setTransform(1, 0, 0, 1, 0, 0);
    }
    function pick(name) {
      if (inRooms()) { kit.set({ room: name }); follow(); } else group = name;
      fill();
      kit.refresh();
    }
    const ready = new WeakSet();
    function listen(c) {
      if (ready.has(c)) return;
      ready.add(c);
      const hit = (e) => { const y = e.clientY - c.getBoundingClientRect().top; return c.clientHeight < 200 ? null : bands.find((b) => y >= b.y && y < b.y + b.h); };
      let down = null;
      c.addEventListener("pointerdown", (e) => { down = e.button === 0 ? hit(e) : null; if (down) e.stopPropagation(); });
      c.addEventListener("click", () => { if (down) { const { name } = down; down = null; pick(name); } });
      c.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && !e.buttons) c.style.cursor = hit(e) ? "pointer" : ""; });
    }
    // The cards of one group, missing ones first
    function drawCards(canvas) {
      const { x, W, H, c, text } = open2d(canvas), items = [...picked().items].sort((a, b) => a.built - b.built), P = 16, h = Math.min(40, (H - 16) / items.length);
      items.forEach((it, i) => {
        const y = 8 + i * h, size = Math.min(14, h * 0.62);
        if (!it.built) gap(x, P - 6, y + 2, W - P * 2 + 12, h - 4, c.no);
        if (size < 6) return;
        text(it.name, P + 4, y + h / 2, { size, color: c.ink, wide: W - P * 2 - 80 });
        text(it.built ? "live" : "missing", W - P - 4, y + h / 2, { size: size - 1, color: it.built ? c.faint : c.no, align: "right" });
      });
      x.setTransform(1, 0, 0, 1, 0, 0);
    }

    const follow = () => kit.set({ goal: Math.round(targets[state.room] * state.grow) });
    async function update(key) {
      if (key === "goal") targets[state.room] = state.goal / state.grow;
      if (key === "grow" || key === "room") follow();
      if (state.what === "cards" && !cards) {
        kit.say("Counting");
        cards = await countCards();
        kit.say("");
        kit.refresh();
      }
      fill();
    }
    await fill();
    return {
      look: { yaw: 0, pitch: 0 }, lo: 0, hi: 0,
      windows: [
        { label: () => { const s = sums(); return `${s.have} of ${s.goal} ${things()}`; }, aspect: 0.8, lines: () => `${sums().miss} missing`, draw: drawBars },
        { label: () => picked().name, aspect: 0.8, lines: () => { const r = picked(); return inRooms() ? `${r.have} here, ${missing(r)} missing` : `${r.have} of ${r.target} have a live example`; }, draw: (c, l) => (inRooms() ? shelves.draw(c, l) : drawCards(c)) },
      ],
      numbers() { const s = sums(), r = picked(); return [["In all", `${s.have} of ${s.goal}`], ["Missing", s.miss], [inRooms() ? "Empty rooms" : "Empty groups", s.empty], [r.name, `${r.have} of ${r.target}`], ...(inRooms() ? [["Files that answered", `${[...there.values()].filter(Boolean).length} of ${there.size}`]] : [])]; },
      table: () => ({ head: [inRooms() ? "Room" : "Group", "Here", inRooms() ? "Sample target" : "Target", "Missing", "Share"], rows: list().map((r) => [r.name, r.have, r.target, missing(r), `${Math.round(Math.min(1, share(r)) * 100)}%`]) }),
      update,
    };
  },
};
