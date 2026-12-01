/* Blind ID test: a guessing game. The viewer plays the part Claude would have: name each render without seeing the spec. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { el, makeBooth, rng } from "./lib/pilotb-booth.js";
import { makeShot } from "./lib/b04-kit.js";
import { ITEMS, copyOf, loadItem } from "./lib/b14-items.js";
import { STYLE, TAU, canvasOf } from "./lib/b14-kit.js";

const ROUND = 8, SHADES = ["shape", "gray", "paint"], SHADE_NAMES = { shape: "silhouette", gray: "gray", paint: "painted" };
const POINTS = { right: 1, near: 0.5, wrong: 0 };

// Exact names only, ignoring case, punctuation, "a" and "the", and a plural s.
const plain = (t) => t.toLowerCase().replace(/[^a-z ]+/g, " ").replace(/\b(a|an|the|some)\b/g, " ").replace(/\s+/g, " ").trim().replace(/([^s])s$/, "$1");
export function judge(item, guess) {
  const g = plain(guess), has = (list) => list.some((n) => plain(n) === g);
  return !g ? "wrong" : has([item.name, ...item.accept]) ? "right" : has(item.near) ? "near" : "wrong";
}

function deal(seed) {
  const r = rng(seed * 7919 + 5), pool = ITEMS.map((_, i) => i), take = () => pool.splice(Math.floor(r() * pool.length), 1)[0];
  return Array.from({ length: ROUND }, () => {
    const i = take(), others = ITEMS.map((_, k) => k).filter((k) => k !== i), options = [i];
    while (options.length < 6) options.push(others.splice(Math.floor(r() * others.length), 1)[0]);
    return { item: i, yaw: r() * TAU, options: options.sort((a, b) => ITEMS[a].name.localeCompare(ITEMS[b].name)), answer: null };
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
    free() { for (const s of shots.values()) s.free(); },
  };
}

let game = null;           // kept while the page is open, so closing the card doesn't lose the round
async function body(root, { state }) {
  const models = new Map(), booth = makeBooth(), photo = makePhoto(booth), ink = new THREE.Color(getComputedStyle(root).color).getHex();
  let dead = false, options = { ...state };
  const fresh = (seed) => ({ seed, deck: deal(seed), at: 0, seen: null });
  game ??= fresh(1);
  await Promise.all(game.deck.map(async (d) => models.set(d.item, await loadItem(ITEMS[d.item].id))));

  root.append(el("style", { textContent: STYLE + `
.bid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr) minmax(0,1fr);gap:10px}
.bid .pt-card{display:flex;flex-direction:column;gap:8px}
.bid .pt-card h3{margin:0}
.bid .view{position:relative;background:var(--card);border-radius:8px;display:grid;place-items:center;height:clamp(230px,52vh,530px);overflow:hidden}
.bid .view .real{position:absolute;right:6px;bottom:6px;text-align:center;font-size:12px;color:var(--mute);background:var(--g1);border-radius:6px;padding:4px 6px}
.bid .real canvas{margin:0 auto}
.bid input{width:100%;box-sizing:border-box;font:16px "IBM Plex Sans",sans-serif;color:var(--ink);background:var(--card);border:1px solid var(--mute);border-radius:10px;padding:8px 10px;min-height:40px}
.bid .row{display:flex;flex-wrap:wrap;gap:6px}
.bid .pick{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.bid .pick button{border-radius:10px;padding:6px 8px;line-height:1.2}
.bid .big{font:400 26px/1.25 "IBM Plex Sans",sans-serif;color:var(--ink)}
.bid-strip{display:grid;grid-template-columns:repeat(${ROUND},minmax(0,1fr));gap:6px}
.bid-strip .s{border-radius:10px;padding:6px;font-size:13px;line-height:1.3;color:var(--mute);border:2px solid transparent;min-width:0}
.bid-strip .s.on{border-color:var(--blue)}
.bid-strip .pic{display:grid;place-items:center;height:88px;background:var(--card);border-radius:6px;overflow:hidden}
.bid-strip b{display:block;color:var(--ink);font-size:14px;margin-top:4px}
@media(max-width:820px){.bid{grid-template-columns:minmax(0,1fr)}.bid-strip{grid-template-columns:repeat(2,minmax(0,1fr))}}` }));

  const view = canvasOf(8), real = canvasOf(8), realName = el("div"), facts = el("p", { className: "note" });
  view.className = "pix";
  const more = el("button", { type: "button", textContent: "Show another angle" });
  const where = el("h3"), form = el("form", { style: "display:grid;gap:8px" }), input = el("input", { type: "text", autocomplete: "off", ariaLabel: "What is it?", placeholder: "What is it?" });
  const go = el("button", { type: "submit", textContent: "Guess" }), pass = el("button", { type: "button", textContent: "I don't know" }), picks = el("div", { className: "pick" }), said = el("div", { className: "note", role: "status" });
  const scoreBox = el("div", { style: "display:grid;gap:8px" }), strip = el("div", { className: "bid-strip" });
  form.append(input, el("div", { className: "row" }, go, pass));
  root.append(el("div", { className: "b14" },
    el("div", { className: "bid" },
      el("div", { className: "pt-card" }, el("h3", { textContent: "1. Render" }), el("div", { className: "view" }, view, el("div", { className: "real" }, real, realName)), facts),
      el("div", { className: "pt-card" }, where, form, picks, el("div", { className: "row" }, more), said),
      el("div", { className: "pt-card" }, el("h3", { textContent: "3. Score" }), scoreBox)),
    strip));

  const current = () => game.deck[game.at];
  // What has been shown of each item so far: the most detailed view counts.
  const look = () => {
    for (const d of game.deck) {
      if (d.answer) continue;
      d.seen ??= { size: 0, shade: 0, angles: 1 };
      d.seen.size = Math.max(d.seen.size, options.size);
      d.seen.shade = Math.max(d.seen.shade, SHADES.indexOf(options.shade));
    }
  };
  // A small picture of an item that hasn't been guessed yet, kept until the settings change.
  const waiting = new Map();
  const preview = (d) => {
    const k = `${game.seed}|${d.item}|${options.size}|${options.shade}`;
    if (!waiting.has(k)) { const c = canvasOf(Math.min(options.size, 160)); photo.draw(c, models.get(d.item), options.shade, d.yaw, ink); waiting.set(k, c); }
    return waiting.get(k);
  };
  const turned = (d) => d.yaw + (d.seen?.angles - 1 || 0) * 1.35;
  function drawView() {
    if (dead) return;
    const d = current() ?? game.deck.at(-1), n = options.size;
    for (const c of [view, real]) { c.width = c.height = n; }
    photo.draw(real, models.get(d.item), options.shade, turned(d), ink);
    view.getContext("2d").drawImage(real, 0, 0);
    const room = view.parentElement, k = Math.max(1, Math.floor(Math.min(room.clientWidth - 12, room.clientHeight - 12) / n)), css = n * k;
    view.style.width = view.style.height = `${css}px`;
    real.style.width = real.style.height = `${n}px`;
    realName.textContent = "true size";
    real.parentElement.style.display = n > 64 ? "none" : "";
    view.setAttribute("role", "img"); view.ariaLabel = `Item ${Math.min(game.at + 1, ROUND)}, name hidden`;
    facts.textContent = `${n} × ${n} pixels, ${SHADE_NAMES[options.shade]}, angle ${d.seen?.angles ?? 1} of 3. ${n > 64 ? "" : "Enlarged with no smoothing."}`;
  }
  function drawSide() {
    const d = current(), over = !d;
    where.textContent = over ? "2. Round finished" : `2. Blind guess: item ${game.at + 1} of ${ROUND}`;
    form.style.display = !over && options.by === "type" ? "grid" : "none";
    picks.style.display = !over && options.by === "pick" ? "grid" : "none";
    more.style.display = over ? "none" : "";
    more.disabled = !over && d.seen?.angles >= 3;
    if (!over) picks.replaceChildren(...[...d.options.map((i) => [ITEMS[i].name, ITEMS[i].name]), ["I don't know", ""]].map(([t, g]) => { const b = el("button", { type: "button", textContent: t }); b.addEventListener("click", () => answer(g, "pick")); return b; }));
    const last = game.deck[(over ? ROUND : game.at) - 1];
    said.replaceChildren();
    if (last?.answer) {
      const a = last.answer, text = { right: "Right", near: "Close", wrong: "Wrong" }[a.result], cls = { right: "pass", near: "half", wrong: "fail" }[a.result];
      said.append(el("span", { className: cls, textContent: text }), ` Item ${game.deck.indexOf(last) + 1} was ${ITEMS[last.item].name.toLowerCase()}. You said ${a.guess ? `"${a.guess}"` : "nothing"}. `);
      if (a.result !== "right" && a.by === "type" && a.guess) {
        const fix = el("button", { type: "button", textContent: "Count mine as right", style: "margin-top:6px" });
        fix.addEventListener("click", () => { a.result = "right"; a.changed = true; drawSide(); drawStrip(); });
        said.append(el("br"), fix);
      }
    } else said.append(options.by === "type" ? "Any usual name counts. A looser name from the right family, such as \"bottle\" for a wine bottle, counts half." : "Six choices, one right. A blind pick is right about 17% of the time.");
    drawScore();
  }
  function drawScore() {
    const done = game.deck.filter((d) => d.answer), got = done.reduce((s, d) => s + POINTS[d.answer.result], 0), rows = new Map();
    for (const { answer: a } of done) { const k = `${a.seen.size} px, ${SHADE_NAMES[SHADES[a.seen.shade]]}`; const r = rows.get(k) ?? rows.set(k, { n: 0, got: 0 }).get(k); r.n++; r.got += POINTS[a.result]; }
    const changed = done.filter((d) => d.answer.changed).length, row = (cells, tag) => el("tr", {}, ...cells.map((c, i) => el(tag, { className: i ? "num" : "", textContent: c })));
    scoreBox.replaceChildren(
      el("div", {}, el("span", { className: "big", textContent: `${got} of ${done.length}` }), el("div", { className: "note", textContent: done.length ? `points from ${done.length} of ${ROUND} items${changed ? `, ${changed} changed by you` : ""}` : "Nothing guessed yet" })),
      el("table", { className: "pt-table" }, el("thead", {}, row(["Shown as", "Items", "Points"], "th")), el("tbody", {}, ...(rows.size ? [...rows].map(([k, r]) => row([k, r.n, r.got], "td")) : [row(["Your guesses go here", "", ""], "td")]))),
      el("p", { className: "note", textContent: "Counted at the most detailed view you saw of each item." }),
      el("p", { className: "note" }, el("strong", { textContent: "No AI runs here. " }), "You are the guesser. The real pipeline would send Claude these renders, without the spec, and score its answer against the spec's name."));
  }
  function drawStrip() {
    strip.replaceChildren(...game.deck.map((d, i) => {
      const a = d.answer, pic = el("div", { className: "pic" }), box = el("div", { className: `s${i === game.at ? " on" : ""}` }, pic);
      if (a) { a.picture.style.cssText = "width:80px;height:80px"; a.picture.className = "pix"; pic.append(a.picture); } else { const c = preview(d); c.style.cssText = "width:80px;height:80px"; c.className = "pix"; pic.append(c); }
      const cls = a && { right: "pass", near: "half", wrong: "fail" }[a.result];
      box.append(el("b", { textContent: a ? ITEMS[d.item].name : `Item ${i + 1}` }), a ? el("span", { className: cls, textContent: { right: "Right", near: "Close", wrong: "Wrong" }[a.result] }) : i === game.at ? "Guess this one" : "Name hidden");
      return box;
    }));
  }
  function answer(guess, by) {
    const d = current();
    if (!d) return;
    const picture = canvasOf(real.width);
    picture.getContext("2d").drawImage(real, 0, 0);
    d.answer = { guess: guess.trim().slice(0, 40), by, result: by === "pick" ? (guess === ITEMS[d.item].name ? "right" : "wrong") : judge(ITEMS[d.item], guess), seen: { ...d.seen }, picture };
    game.at++;
    input.value = "";
    everything();
  }
  function everything() { look(); drawView(); drawSide(); drawStrip(); }
  async function restart() {
    const next = fresh(game.seed + 1);
    game = next;
    await Promise.all(next.deck.map(async (d) => models.set(d.item, await loadItem(ITEMS[d.item].id))));
    if (!dead && game === next) everything();
  }
  form.addEventListener("submit", (e) => { e.preventDefault(); if (input.value.trim()) answer(input.value, "type"); });
  pass.addEventListener("click", () => answer("", "type"));
  more.addEventListener("click", () => { const d = current(); if (d && d.seen.angles < 3) { d.seen.angles++; drawView(); drawSide(); } });
  everything();
  const watch = new ResizeObserver(drawView);
  watch.observe(view.parentElement);
  return {
    update(s, k) { options = { ...s }; if (k === "again") restart(); else everything(); },
    dispose() { dead = true; watch.disconnect(); photo.free(); booth.free(); },
  };
}

const lesson = {
  id: "blind-id-test",
  title: "Blind ID test",
  intro: "Eight renders with their names hidden. Choose how much you get to see, name each one, and get a real score. You play the part Claude would have in the pipeline.",
  look: "Play one round at 32 pixels in silhouette, then one painted. What changed your score most: size, shading or a second angle? When you were wrong, was it the model, the angle, or the list of names that counts as right? What score should block a build?",
  controls: [
    { key: "size", label: "Size in pixels", type: "choice", value: 32, options: [16, 32, 64, 128, 256] },
    { key: "shade", label: "Shading", type: "choice", value: "gray", options: [["shape", "Silhouette"], ["gray", "Gray"], ["paint", "Painted"]] },
    { key: "by", label: "Answer by", type: "choice", value: "type", options: [["type", "Typing"], ["pick", "Picking one of six"]] },
    { key: "again", label: "New round", type: "action" },
  ],
  body,
};

async function picture() {
  const ids = ["tv", "jar", "shoe"], list = await Promise.all(ids.map(loadItem)), booth = makeBooth(), photo = makePhoto(booth), out = canvasOf(640, 400), x = out.getContext("2d"), c = canvasOf(48);
  x.fillStyle = "#efefea"; x.fillRect(0, 0, 640, 400); x.imageSmoothingEnabled = false; x.textAlign = "center";
  list.forEach((o, i) => {
    const left = 18 + i * 206;
    x.fillStyle = "#ffffff"; x.beginPath(); x.roundRect(left, 30, 192, 236, 12); x.fill();
    photo.draw(c, o, "gray", [0.7, 0.6, 2.4][i], 0);
    x.drawImage(c, left, 34, 192, 192);
    x.fillStyle = "#141414"; x.font = "800 30px Arial"; x.fillText("?", left + 96, 254);
  });
  const url = out.toDataURL();
  photo.free(); booth.free();
  return url;
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, await still, lesson);
}
