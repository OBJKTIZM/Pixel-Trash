/* Blind ID test: a guessing game. The viewer plays the part Claude would have: name each render without seeing the spec. */
import * as THREE from "three";
import { el, makeBooth, rng } from "../../app/booth.js";
import { createWindows } from "../../app/windows.js";
import { makeShot } from "../../examples/lib/b04-kit.js";
import { ITEMS, copyOf, loadItem } from "../../examples/lib/b14-items.js";
import { TAU, canvasOf } from "../../examples/lib/b14-kit.js";

const ROUND = 8, SHADES = ["shape", "gray", "paint"], SHADE_NAMES = { shape: "silhouette", gray: "gray", paint: "painted" };
const PASS = "I don't know";

function deal(seed) {
  const r = rng(seed * 7919 + 5), pool = ITEMS.map((_, i) => i), take = () => pool.splice(Math.floor(r() * pool.length), 1)[0];
  return Array.from({ length: ROUND }, () => {
    const i = take(), others = ITEMS.map((_, k) => k).filter((k) => k !== i), options = [i];
    while (options.length < 6) options.push(others.splice(Math.floor(r() * others.length), 1)[0]);
    return { item: i, yaw: r() * TAU, options: options.sort((a, b) => ITEMS[a].name.localeCompare(ITEMS[b].name)), seen: null, answer: null };
  });
}

function makePhoto(booth) {
  const shots = new Map();
  return {
    draw(canvas, object, shade, yaw, ink) {
      const shot = shots.get(shade) ?? shots.set(shade, makeShot(booth, { floor: false, pitch: 0.36, light: shade === "shape" ? 0 : 1.7 })).get(shade);
      const key = object.uuid + (shade === "shape" ? ink : "");
      if (shot.key !== key) {
        shot.key = key;
        shot.show(copyOf(object, shade === "paint" ? null : () => (shade === "gray" ? new THREE.MeshStandardMaterial({ color: 0xa8a8a3, roughness: 0.75, side: THREE.DoubleSide }) : new THREE.MeshBasicMaterial({ color: ink, side: THREE.DoubleSide, toneMapped: false }))));
      }
      shot.draw(canvas, { yaw });
    },
  };
}

const real = canvasOf(8);
// The picture in `real`, as large as it goes with hard pixel edges, and at its true size in the corner.
function put(canvas) {
  const x = canvas.getContext("2d"), { width: w, height: h } = canvas, n = real.width, dpr = canvas.width / canvas.clientWidth || 1, t = Math.round(n * dpr), corner = n <= 64, edge = Math.round(8 * dpr);
  const s = n * Math.max(1, Math.floor(Math.min(w, h) / n)), px = Math.round((w - s) / 2), py = Math.round((h - s) / 2);
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, w, h);
  x.imageSmoothingEnabled = false;
  x.drawImage(real, px, py, s, s);
  if (corner) x.drawImage(real, w - t - edge, edge, t, t);
}

export default {
  title: "Blind ID test",
  intro: "Eight renders with their names hidden. Choose how much you get to see, name each one, and get a real score. You play the part Claude would have in the pipeline.",
  sample: "No AI runs here",
  about: "A blind test asks someone who hasn't seen the spec to name an item from a render alone. A wrong answer points to the model, the angle or the texture. Seeing fewer pixels and less shading makes it harder, which shows what recognizing the item depends on.",
  notes: "You are the guesser. The real pipeline would send Claude these renders, without the spec, and score its answer against the spec's name. Six choices, one right, so a blind pick is right about 17% of the time. Each item is counted at the most detailed view you saw of it. Sizes up to 64 pixels are also drawn at true size in the corner.",
  tools: [
    { key: "size", label: "Size in pixels", type: "choice", value: 32, options: [16, 32, 64, 128, 256] },
    { key: "shade", label: "Shading", type: "choice", value: "gray", options: [["shape", "Silhouette"], ["gray", "Gray"], ["paint", "Painted"]] },
    { key: "more", label: "Show another angle", type: "action" },
    { key: "again", label: "New round", type: "action" },
  ],
  async start(state, kit) {
    const models = new Map(), booth = makeBooth(), photo = makePhoto(booth), load = (deck) => Promise.all(deck.map(async (d) => models.set(d.item, await loadItem(ITEMS[d.item].id))));
    let game = { seed: 1, deck: deal(1) }, at = 0, last = null, asked = 0, windows = null, side = null;
    await load(game.deck);
    const now = () => game.deck[at], done = () => game.deck.filter((d) => d.answer), nameOf = (d) => ITEMS[d.item].name;
    // What has been shown of the item so far: the most detailed view counts.
    function seen() {
      const d = now();
      if (d.answer) return;
      d.seen ??= { size: 0, shade: 0, angles: 1 };
      d.seen.size = Math.max(d.seen.size, state.size);
      d.seen.shade = Math.max(d.seen.shade, SHADES.indexOf(state.shade));
    }
    // A finished item stays as it was when it was guessed.
    const view = (d) => ({ size: d.answer?.size ?? state.size, shade: d.answer?.shade ?? state.shade, yaw: d.yaw + (d.seen.angles - 1) * 1.35 });
    function draw(canvas) {
      const d = now(), v = view(d), ink = new THREE.Color(getComputedStyle(canvas).color).getHex();
      if (real.width !== v.size) real.width = real.height = v.size;
      photo.draw(real, models.get(d.item), v.shade, v.yaw, ink);
      put(canvas);
    }
    const label = () => `Item ${at + 1}: ${now().answer ? nameOf(now()).toLowerCase() : "name hidden"}`;
    const facts = () => { const v = view(now()); return `${v.size} × ${v.size} pixels, ${SHADE_NAMES[v.shade]}, angle ${now().seen.angles} of 3.${v.size > 64 ? "" : " Enlarged with no smoothing."}`; };
    function answer(guess) {
      const d = now();
      d.answer = { guess, right: guess === nameOf(d), size: state.size, shade: state.shade };
      last = d;
      const next = [...game.deck.keys()].map((k) => (at + 1 + k) % ROUND).find((k) => !game.deck[k].answer);
      if (next !== undefined) at = next;
      kit.say(""); seen(); kit.refresh();
    }
    const verdict = (d) => [el("span", { className: `state ${d.answer.right ? "ok" : "no"}`, textContent: d.answer.right ? "Right." : "Wrong." }), ` Item ${game.deck.indexOf(d) + 1} was ${nameOf(d).toLowerCase()}. You said ${d.answer.guess ? `"${d.answer.guess.toLowerCase()}"` : "nothing"}.`];
    function drawSide() {
      const d = now(), focus = side.contains(document.activeElement), over = done().length === ROUND, got = done().filter((q) => q.answer.right).length;
      const list = el("div", { className: "pick-items", role: "group", ariaLabel: "What is it?" });
      if (!d.answer) for (const t of [...d.options.map((i) => ITEMS[i].name), PASS]) { const b = el("button", { type: "button", textContent: t }); b.addEventListener("click", () => answer(t === PASS ? "" : t)); list.append(b); }
      const about = d.answer ? d : last;      // an item you went back to, or else the last guess
      side.replaceChildren(el("h2", {}, d.answer ? (over ? `Round finished: ${got} of ${ROUND}` : `Item ${at + 1}, guessed`) : `What is item ${at + 1}?`), list, el("p", { role: "status" }, ...(about ? verdict(about) : ["Six choices, one right."])));
      if (focus) list.querySelector("button")?.focus({ preventScroll: true });
    }
    async function restart() {
      const mine = ++asked, deck = deal(game.seed + 1);
      await load(deck);
      if (mine !== asked) return;
      game = { seed: game.seed + 1, deck }; at = 0; last = null;
      seen(); kit.refresh();
    }
    seen();
    return {
      steps: game.deck.map((_, i) => ({ name: `Item ${i + 1}`, word: { wait: "name hidden", run: "guess this one" } })),
      status: (i) => { const d = game.deck[i]; return d.answer ? (d.answer.right ? "ok" : "no") : i === at ? "run" : "wait"; },
      line: (i) => { const d = game.deck[i]; return d.answer && nameOf(d); },
      shown: () => at, show(i) { at = i; kit.say(""); seen(); kit.refresh(); },
      mount(box) { windows = createWindows(box, [{ windows: [{ label, lines: facts, draw }] }]); },
      aside(box) { side = box; },
      refresh() { drawSide(); windows.refresh(); },
      draw: () => windows.draw(),
      numbers() {
        const list = done(), rows = new Map(), as = (d) => `${d.seen.size} px, ${SHADE_NAMES[SHADES[d.seen.shade]]}`;
        for (const d of list) { const r = rows.get(as(d)) ?? rows.set(as(d), { n: 0, got: 0 }).get(as(d)); r.n++; r.got += d.answer.right ? 1 : 0; }
        return [["Score", `${list.filter((d) => d.answer.right).length} of ${list.length}`], ["Guessed", `${list.length} of ${ROUND} items`], ...[...rows].map(([k, r]) => [k, `${r.got} of ${r.n}`])];
      },
      table: () => ({ head: ["Item", "It was", "You said", "Result", "Most detailed view", "Angles seen"], rows: game.deck.map((d, i) => (d.answer ? [`Item ${i + 1}`, nameOf(d), d.answer.guess || "Nothing", d.answer.right ? "Right" : { mark: "Wrong" }, `${d.seen.size} px, ${SHADE_NAMES[SHADES[d.seen.shade]]}`, d.seen.angles] : [`Item ${i + 1}`, "hidden", "", "", "", ""])) }),
      update(key) {
        kit.say("");
        if (key === "again") restart();
        else if (key === "more") { const d = now(); if (d.answer) kit.say("This one is already guessed."); else if (d.seen.angles >= 3) kit.say("All three angles have been shown."); else d.seen.angles++; }
        else seen();
      },
    };
  },
};
