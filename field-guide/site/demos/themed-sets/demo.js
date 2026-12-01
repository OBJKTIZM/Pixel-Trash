/* Themed sets: a cover picture for a set, made from a 3D scene of its own items, with the list of what is in it. */
import * as THREE from "three";
import { el, makeBooth } from "../../app/booth.js";
import { makeZoom, zoomGestures } from "../../app/zoom.js";
import { V, canvasOf, develop, num, oncePerFrame, sizeText, toPixel } from "../../examples/lib/b17-kit.js";
import { beachCleanup, gasStation, motelRoom } from "../../examples/lib/b17-scenes.js";

const W = 900, H = 1200;
const THEMES = {
  gas: { no: "01", title: ["Gas", "station"], build: gasStation, ink: "#fff3d6", mark: "#ffcf33", size: 212, shade: ["rgba(6,8,18,.74)", "rgba(6,8,18,0)"], finish: { vignette: 0.36, grain: 8, tint: [1.14, 1.12, 1.08] } },
  motel: { no: "02", title: ["Motel", "room"], build: motelRoom, ink: "#ffe9c4", mark: "#ff7d92", size: 212, shade: ["rgba(30,8,6,.72)", "rgba(30,8,6,0)"], finish: { vignette: 0.4, grain: 8, tint: [1.15, 1.12, 1.1] } },
  beach: { no: "03", title: ["Beach", "cleanup"], build: beachCleanup, ink: "#26303f", mark: "#b8402a", size: 212, shade: ["rgba(255,240,220,.42)", "rgba(255,240,220,0)"], finish: { vignette: 0.28, grain: 7, tint: [1.02, 1, 0.97] } },
};
const ready = () => Promise.all(['800 100px "Archivo"', '600 30px "IBM Plex Sans"'].map((f) => document.fonts.load(f).catch(() => {})));

// Where an item is on the cover, and about how large it looks there
function spot(camera, p, size, w, h) {
  const [a, b] = toPixel(camera, p, w, h), [c, d] = toPixel(camera, V(p.x, p.y + 0.1, p.z), w, h);
  return [a, b, Math.hypot(c - a, d - b) * 5 * Math.max(size.x, size.y, size.z)];
}
/* Builds the scene, takes the picture, reads off where each item is, and frees the scene. */
async function shoot(booth, id, w = W, h = H) {
  const t = THEMES[id], s = await t.build(booth), camera = new THREE.PerspectiveCamera(30, w / h, 0.1, 100), picture = canvasOf(w, h), big = canvasOf(w * 1.5, h * 1.5);
  s.look(camera, w / h);
  booth.shoot(s.scene, camera, big);
  const x = picture.getContext("2d", { willReadFrequently: true });
  x.imageSmoothingQuality = "high"; x.drawImage(big, 0, 0, w, h);
  develop(picture, t.finish);
  const items = s.items.map((k) => ({ id: k.id, name: k.name, count: k.count, facts: k.facts, spots: k.at.map((p) => spot(camera, p, k.facts, w, h)).filter(([a, b]) => a > 0 && a < w && b > 0 && b < h) })).sort((a, b) => b.facts.y * b.facts.x * b.facts.z - a.facts.y * a.facts.x * a.facts.z);
  const out = { picture, items, scenery: s.scenery };
  s.free();
  return out;
}
function cover(canvas, set, t, { title = true } = {}) {
  const w = canvas.width, h = canvas.height, k = w / W, x = canvas.getContext("2d");
  x.imageSmoothingQuality = "high";
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.drawImage(set.picture, 0, 0, w, h);
  if (!title) return;
  x.setTransform(k, 0, 0, k, 0, 0);
  const g = x.createLinearGradient(0, 0, 0, 540); g.addColorStop(0, t.shade[0]); g.addColorStop(0.7, t.shade[0].replace(/[\d.]+\)$/, (a) => `${parseFloat(a) * 0.6})`)); g.addColorStop(1, t.shade[1]);
  x.fillStyle = g; x.fillRect(0, 0, W, 540);
  x.textBaseline = "alphabetic"; x.textAlign = "left";
  x.fillStyle = t.mark; x.fillRect(60, 66, 74, 10);
  x.font = '600 34px "IBM Plex Sans", Arial, sans-serif'; x.fillStyle = t.ink; x.fillText(`Pixel Trash, set ${t.no}`, 152, 82);
  x.letterSpacing = "-6px"; x.font = `800 ${t.size}px "Archivo", "Arial Black", sans-serif`;
  let size = t.size; for (const word of t.title) { const m = x.measureText(word).width; if (m > 790) size = Math.min(size, (t.size * 790) / m); }
  x.font = `800 ${size}px "Archivo", "Arial Black", sans-serif`;
  t.title.forEach((word, i) => x.fillText(word, 50, 92 + size * (0.86 + i * 0.84)));
  x.letterSpacing = "0px";
  x.setTransform(1, 0, 0, 1, 0, 0);
}
// k: the size of a number. place(px, py): where a point of the cover is.
function pins(x, set, only, k, place) {
  set.items.forEach((it, i) => {
    if (only !== "all" && only !== it.id) return;
    for (const [px, py] of it.spots) {
      const [a, b] = place(px, py), r = 25 * k + 3;
      x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = "#ffd400"; x.fill(); x.lineWidth = 3 * k; x.strokeStyle = "#141414"; x.stroke();
      x.fillStyle = "#141414"; x.font = `700 ${28 * k + 2}px "IBM Plex Sans", Arial, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(i + 1, a, b + 1);
    }
  });
}

const SMALL = [150, 90, 56];
const kept = new Map();          // finished pictures, so a theme is only built once
// The lines of a card: two columns, or one where the card is narrow.
const facts = (rows) => (innerWidth > 760 ? el("dl", {}, ...rows.flatMap(([a, b]) => [el("dt", {}, a), el("dd", {}, b)])) : el("div", {}, ...rows.map(([a, b]) => el("div", {}, a ? `${a}: ${b}` : b))));

export default {
  title: "Themed sets",
  intro: "Cover pictures for three themed sets. Each is one 3D scene, posed and lit with the set's own models, with the title set over it, and its list of items is read from that scene.",
  sample: "Sample set numbers",
  about: "A set such as a gas station or a motel room gives people a whole scene at once instead of single props. Its cover has to say which set it is, even very small. Items that belong to only one of the sets help most, and items that fit any of them help least.",
  notes: "Counts, sizes and triangles are read from the scene and its models. Click an item on the cover, or step through them with Next item, to find every one of its kind. The whole list is behind Numbers. What is not in the set was built in code to stage the cover. The small covers are the same picture, shrunk.",
  tools: [
    { key: "theme", label: "Set", type: "choice", value: "gas", options: [["gas", "Gas station"], ["motel", "Motel room"], ["beach", "Beach cleanup"]] },
    { key: "title", label: "Title", type: "switch", value: true },
    { key: "pins", label: "Numbers on the cover", type: "switch", value: false },
    { key: "next", label: "Next item", type: "action" },
  ],
  async start(state, kit) {
    const booth = makeBooth(), screen = canvasOf(10), zoom = makeZoom(), main = canvasOf(W, H), minis = SMALL.map((w) => canvasOf(w * 2, Math.round((w * 8) / 3)));
    let set = null, seen = "", only = null, card = null, building = false, at = { cover: [0, 0, 1, 1] };
    screen.setAttribute("role", "img");
    screen.style.cssText = "cursor:pointer;touch-action:pan-y";

    // The cover as large as it goes, with the small ones beside it, or under it where it is narrow
    function arrange(w, h) {
      const narrow = w < 560, pad = narrow ? 12 : 18, gap = narrow ? 8 : 14, cap = 20, row = SMALL.reduce((a, b) => a + b + gap, -gap), tall = (SMALL[0] * 4) / 3 + cap;
      if (narrow) {
        const ch = h - tall - pad * 2 - 12, cw = Math.min(w - pad * 2, ch * 0.75);
        let x = pad;
        return { cover: [pad, pad, cw, cw / 0.75], small: SMALL.map((s) => { const r = [x, h - pad - cap - (s * 4) / 3, s, (s * 4) / 3]; x += s + gap; return r; }) };
      }
      const cw = Math.min((h - pad * 2) * 0.75, w - pad * 2 - 40 - row), ch = cw / 0.75, left = Math.max(pad, (w - cw - 40 - row) / 2), top = (h - ch) / 2;
      let x = left + cw + 40;
      return { cover: [left, top, cw, ch], small: SMALL.map((s) => { const r = [x, top + ch - cap - (s * 4) / 3, s, (s * 4) / 3]; x += s + gap; return r; }) };
    }
    // The pictures at their own sizes, made again when something about them changes
    function compose() {
      if (!set) return;
      const t = THEMES[state.theme], half = canvasOf(W / 2, H / 2);
      cover(main, set, t, { title: state.title });
      const x = half.getContext("2d");
      x.imageSmoothingQuality = "high"; x.drawImage(main, 0, 0, W / 2, H / 2);      // shrunk in steps, so the small ones stay clean
      for (const c of minis) { const y = c.getContext("2d"); y.imageSmoothingQuality = "high"; y.drawImage(half, 0, 0, c.width, c.height); }
      screen.ariaLabel = `Cover of the set ${t.title.join(" ")}, showing ${set.items.length} kinds of item, and the same cover at ${SMALL.join(", ")} pixels.`;
    }
    function paint() {
      const dpr = Math.min(2, devicePixelRatio || 1), w = screen.clientWidth, h = screen.clientHeight;
      if (!w || !h) return;
      if (screen.width !== Math.round(w * dpr) || screen.height !== Math.round(h * dpr)) { screen.width = Math.round(w * dpr); screen.height = Math.round(h * dpr); }
      const x = screen.getContext("2d");
      at = arrange(w, h);
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, w, h);
      if (!set) return;
      x.imageSmoothingQuality = "high";
      x.globalAlpha = building ? 0.25 : 1;
      const [cx, cy, cw, ch] = at.cover;
      x.save();
      x.beginPath(); x.roundRect(cx, cy, cw, ch, 8); x.clip();
      x.drawImage(main, cx + (0.5 - zoom.x * zoom.z) * cw, cy + (0.5 - zoom.y * zoom.z) * ch, cw * zoom.z, ch * zoom.z);
      if (state.pins || only) pins(x, set, state.pins ? "all" : only, cw / W, (px, py) => [cx + ((px / W - zoom.x) * zoom.z + 0.5) * cw, cy + ((py / H - zoom.y) * zoom.z + 0.5) * ch]);
      x.textAlign = "left";
      x.restore();
      x.fillStyle = getComputedStyle(screen).color; x.font = '400 13px "IBM Plex Sans", sans-serif'; x.textBaseline = "top";
      at.small.forEach(([a, b, c, d], i) => { x.save(); x.beginPath(); x.roundRect(a, b, c, d, 4); x.clip(); x.drawImage(minis[i], a, b, c, d); x.restore(); x.fillText(`${SMALL[i]} px`, a, b + d + 6); });
    }
    const later = oncePerFrame(() => { compose(); paint(); }), again = oncePerFrame(paint);
    function choose(id) {
      only = id;
      const i = set.items.findIndex((it) => it.id === id), it = set.items[i];
      card = it ? el("div", {}, el("b", {}, `${i + 1}. ${it.name}`), facts([["In the set", `× ${it.count}`], ["Size of one", sizeText(it.facts)], ["Triangles", num(it.facts.tris)]])) : null;
      kit.refresh();
      later();
    }
    async function show() {
      const id = state.theme;
      if (seen === id) return later();
      seen = id; building = true; card = null;
      kit.say(kept.has(id) ? "" : "Building the scene…");
      again();
      try {
        if (!kept.has(id)) kept.set(id, ready().then(() => new Promise((r) => setTimeout(r, 30))).then(() => shoot(booth, id)).catch((e) => { kept.delete(id); throw e; }));
        const got = await kept.get(id);
        if (state.theme !== id) return;
        set = got; building = false;
        kit.say("");
        Object.assign(zoom, makeZoom());
        choose(null);
      } catch (err) { console.error(err); kit.say("The scene couldn't be built."); }
    }
    const boxOf = () => { const b = screen.getBoundingClientRect(), [x, y, w, h] = at.cover; return { left: b.left + x, top: b.top + y, width: w, height: h }; };
    const inside = (e) => { const b = boxOf(); return e.clientX >= b.left && e.clientX <= b.left + b.width && e.clientY >= b.top && e.clientY <= b.top + b.height ? b : null; };
    const clamp = (v) => Math.min(1 - 0.5 / zoom.z, Math.max(0.5 / zoom.z, v));
    zoomGestures(screen, zoom, {
      cellAt: inside, changed: again,
      turn(dx, dy) {
        if (zoom.z === 1) return;
        const b = boxOf(), k = 100 * Math.sqrt(zoom.z) / zoom.z;
        zoom.x = clamp(zoom.x - dx * k / b.width); zoom.y = clamp(zoom.y - dy * k / b.height);
        again();
      },
      // The nearest item, counted in its own size
      tap(e) {
        if (!set || building) return;
        const b = boxOf(), x = (zoom.x + ((e.clientX - b.left) / b.width - 0.5) / zoom.z) * W, y = (zoom.y + ((e.clientY - b.top) / b.height - 0.5) / zoom.z) * H;
        let best = null, near = 1;
        for (const it of set.items) for (const [px, py, r] of it.spots) { const q = Math.hypot(px - x, py - y) / Math.max(30, r * 0.8); if (q < near) { near = q; best = it.id; } }
        choose(best === only ? null : best);
      },
    });
    await show();
    return {
      mount(box) {
        box.append(screen);
        new ResizeObserver(again).observe(screen);
        new MutationObserver(again).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
        matchMedia("(prefers-color-scheme: light)").addEventListener("change", again);
        compose();
      },
      card: () => card,
      numbers() {
        if (!set) return [];
        return [["Set", THEMES[state.theme].title.join(" ")], ["Kinds", num(set.items.length)], ["Pieces", num(set.items.reduce((a, i) => a + i.count, 0))], ["Triangles", num(set.items.reduce((a, i) => a + i.count * i.facts.tris, 0))], ["Not in the set", set.scenery]];
      },
      table: () => ({ head: ["Item", "In it", "Size of one, cm", "Triangles"], rows: (set?.items ?? []).map((it, i) => [`${i + 1}. ${it.name}`, it.id === only ? { mark: `× ${it.count}` } : `× ${it.count}`, sizeText(it.facts).replace(" cm", ""), num(it.facts.tris)]) }),
      update(key) {
        if (key === "next" && set && !building) { const l = set.items; choose(l[(l.findIndex((it) => it.id === only) + 1) % l.length].id); return; }
        show();
      },
    };
  },
};
