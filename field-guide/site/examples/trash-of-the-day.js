/* Trash of the day: one model per date, picked from the date alone, with a picture and a caption ready to use. */
import { mountCard } from "../lesson.js";
import { disposeScene, makeBooth } from "./lib/pilotb-booth.js";
import { STYLE, TYPE, canvasOf, copyText, el, kb, mark, num, pngOf, sample, save, table } from "./lib/b18-kit.js";
import { allFacts, factsOf, loadItem, makeStudio } from "./lib/b18-library.js";
import { FORMATS, N, START, captionOf, check, dateOf, dayOf, drawPoster, isoOf, paletteOf, pickOf, today, wordsOf } from "./lib/b18-daily.js";

const DAYS = 28;
const CSS = `.b18-day{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.02fr);gap:16px 32px;align-items:start}.b18-day>*{display:grid;gap:12px;align-content:start}
.b18-post{display:grid;gap:12px}.b18-post>canvas{width:100%;border-radius:10px;background:var(--g2)}.b18-post .wide{max-width:none}
.b18-nav{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.b18-nav b{font:400 17px/1.25 "IBM Plex Sans",sans-serif;flex:1 1 100%}.b18 .b18-nav input{width:auto;flex:none}
.b18-cap{border-left:4px solid var(--blue);padding-left:12px;display:grid;gap:8px}
.b18-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}.b18-cal>i{font-style:normal;font-size:12px;color:var(--mute);text-align:center}
.pt-lesson .b18-cal button{position:relative;padding:0;min-height:0;border-radius:8px;border:2px solid transparent;overflow:hidden;display:block;background:var(--g2);text-align:left;color:var(--ink)}
.pt-lesson .b18-cal button[aria-pressed=true]{border-color:var(--blue);background:var(--g2);color:var(--ink)}
.b18-cal canvas{width:100%;aspect-ratio:1;object-fit:cover}.b18-day p:empty{display:none}
.b18-cal button span{position:absolute;left:5px;top:3px;font:400 14px/1.25 "IBM Plex Sans",sans-serif;color:#17181a}.b18-cal button em{position:absolute;right:3px;bottom:3px;font:400 11px/1.2 "IBM Plex Sans",sans-serif;background:#b3301a;color:#fff;border-radius:4px;padding:2px 6px}
@media(max-width:860px){.b18-day{grid-template-columns:minmax(0,1fr)}}
@media(max-width:700px){.b18-cal{grid-template-columns:repeat(4,minmax(0,1fr))}.b18-cal>i{display:none}}`;

async function body(root, { state }) {
  const facts = await allFacts(), booth = makeBooth(), studio = makeStudio(booth, { floor: 0xe9e6df });
  const now = today();
  let day = now, dead = false, turn = 0, job = 0;
  const title = el("b"), date = el("input", { type: "date", min: START, ariaLabel: "Date" }), back = el("button", { type: "button", textContent: "Day before" }), next = el("button", { type: "button", textContent: "Day after" });
  const poster = canvasOf(...FORMATS.square), caption = el("p", { className: "text" }), alt = el("p", { className: "fine" }), said = el("p", { className: "fine", role: "status" }), scale = el("p", { className: "fine" });
  poster.setAttribute("role", "img");
  const get = el("button", { type: "button", className: "go", textContent: "Download image" }), copy = el("button", { type: "button", textContent: "Copy caption" });
  const cal = el("div", { className: "b18-cal" }), calSay = el("p", { className: "fine" }), proof = el("div");

  async function compose() {
    const item = pickOf(day, state.how), f = facts[item.id], mine = ++turn, object = await loadItem(item.id);
    if (dead || mine !== turn) return disposeScene(object);
    const c = canvasOf(...FORMATS[state.format]), info = await drawPoster(booth, c, { item, facts: f, day, object });
    disposeScene(object);
    if (dead || mine !== turn) return;
    poster.width = c.width; poster.height = c.height;
    poster.getContext("2d").drawImage(c, 0, 0);
    poster.setAttribute("aria-label", item.alt);
    scale.textContent = `${c.width} × ${c.height} pixels. Drawn without perspective, so the ${Math.round(info.bar * 100)} cm bar is true: ${num(info.perM / 100, 1)} pixels are one centimeter.`;
  }
  function tell() {
    const item = pickOf(day, state.how), f = facts[item.id];
    title.textContent = wordsOf(day);
    date.value = isoOf(day);
    back.disabled = day === 0;
    caption.textContent = captionOf(item, f);
    alt.replaceChildren(el("b", { textContent: "Alt text: ", style: "color:var(--ink);font-weight:400" }), item.alt);
    said.textContent = "";
    for (const b of cal.querySelectorAll("button")) b.setAttribute("aria-pressed", Number(b.dataset.day) === day);
    compose().catch((e) => { if (!dead) console.error(e); });
  }
  function calendar() {
    const mine = ++job, first = now - ((dateOf(now).getUTCDay() + 6) % 7), from = Math.max(0, now), cells = [], lead = from - first;
    cal.replaceChildren(...["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => el("i", { textContent: d })));
    const gap = lead > 0 ? el("i", { style: `grid-column:span ${lead}` }) : null;
    if (gap) cal.append(gap);
    const seen = new Set();
    let again = 0;
    for (let d = from; d < from + DAYS; d++) {
      const item = pickOf(d, state.how), c = canvasOf(120), repeat = seen.has(item.id), b = el("button", { type: "button", ariaLabel: `${wordsOf(d, { month: "short", day: "numeric" })}: ${item.name}${repeat ? ", again" : ""}`, title: item.name }, c, el("span", { textContent: wordsOf(d, dateOf(d).getUTCDate() === 1 || d === from ? { month: "short", day: "numeric" } : { day: "numeric" }) }), repeat ? el("em", { textContent: "again" }) : "");
      seen.add(item.id);
      again += repeat;
      b.dataset.day = d;
      b.addEventListener("click", () => { day = d; tell(); });
      cells.push([item, c]);
      cal.append(b);
    }
    calSay.textContent = `${DAYS} days from today: ${seen.size} different items${again ? `, ${again} of the days repeat one` : ", no repeats"}.`;
    (async () => {
      for (const [item, c] of cells) {
        const p = await studio.picture(item.id, 150, 150);
        if (dead || mine !== job) return;
        if (p) c.getContext("2d").drawImage(p, 0, 0, c.width, c.height);
      }
    })().catch((e) => { if (!dead) console.error(e); });
  }
  function prove() {
    const a = check("rounds"), b = check("dice");
    proof.replaceChildren(table([`Counted over ${num(a.days)} days from ${START}`, "Shuffled rounds", "Dice roll"], [
      [`Rounds of ${N} days with all ${N} items`, `${a.full} of ${a.total}`, `${b.full} of ${b.total}`],
      ["Items not used in the first round", num(a.unused), num(b.unused)],
      ["First repeat on day", num(a.firstRepeat + 1), num(b.firstRepeat + 1)],
      ["Days until the same item again", `${a.closest} to ${a.longest}`, `${b.closest} to ${b.longest}`],
    ]));
  }
  const goTo = (d) => { day = Math.max(0, d); tell(); };
  back.addEventListener("click", () => goTo(day - 1));
  next.addEventListener("click", () => goTo(day + 1));
  date.addEventListener("change", () => { const [y, m, d] = date.value.split("-").map(Number); if (d) goTo(dayOf(y, m - 1, d)); });
  get.addEventListener("click", async () => {
    const item = pickOf(day, state.how), b = await pngOf(poster), name = `trash-of-the-day-${isoOf(day)}-${item.slug}.png`;
    if (dead) return;
    save(name, b);
    const bmp = await createImageBitmap(b);
    said.textContent = `${name}, ${kb(b.size)}. Read back: ${bmp.width} × ${bmp.height} pixels.`;
    bmp.close();
  });
  copy.addEventListener("click", () => copyText(`${caption.textContent}`, (t) => { said.textContent = t; }));

  root.append(el("style", { textContent: STYLE + CSS }), el("div", { className: "b18" },
    el("div", { className: "b18-day" },
      el("div", { className: "b18-site" }, el("div", { className: "b18-bar" }, el("b", { textContent: "Trash of the day" }), mark("", "Mock of a daily post")),
        el("div", { className: "b18-in" }, el("div", { className: "b18-nav" }, title, date, back, next),
          el("article", { className: "b18-post" }, poster, el("div", { className: "b18-cap" }, caption, alt, el("div", { className: "line" }, sample("Sample caption and alt text"))), el("div", { className: "line" }, get, copy), said, scale))),
      el("div", {}, el("div", { className: "pt-card" }, el("h3", { textContent: "The next four weeks" }), calSay, el("div", { style: "height:8px" }), cal),
        el("div", { className: "pt-card" }, el("h3", { textContent: "Does it repeat?" }), proof, el("p", { className: "fine", style: "margin-top:8px!important", textContent: `The date alone decides: day ${num(now + 1)} since ${START} gives the same item in any browser. Each round draws all ${N} with the round's number as the seed, each place from the items not shown for 28 days. Adding a model would change every pick, unless the rounds already used are kept.` })))),
    el("p", { className: "fine", textContent: "Nothing is posted, scheduled or sent. The picture is composed in this page from the model file, its measured counts and the date." })));
  prove(); calendar(); tell();
  return {
    update(s, key) { state = s; if (key === "how") { calendar(); tell(); } if (key === "format") tell(); },
    dispose() { dead = true; studio.free(); booth.free(); },
  };
}

const lesson = {
  id: "trash-of-the-day",
  title: "Trash of the day",
  intro: "A mock of a daily post: the date picks one model, the page composes a picture from the real file, and the caption is ready to copy. The calendar shows what comes next.",
  look: "Walk through a week with the buttons. Which days would you stop for, and which are near-copies of another? Switch to a dice roll and look at the calendar: how soon does something come back? Which facts in the picture come from the file, and which would someone have to write every day?",
  controls: [
    { key: "how", label: "Pick by", type: "choice", value: "rounds", options: [["rounds", "Shuffled rounds"], ["dice", "Dice roll each day"]] },
    { key: "format", label: "Picture", type: "choice", value: "square", options: [["square", "Square"], ["tall", "Tall"], ["wide", "Wide"]] },
  ],
  body,
};

let still = null;
async function picture() {
  if (!still) {
    const booth = makeBooth(), day = today(), item = pickOf(day), facts = await factsOf(item.id), object = await loadItem(item.id), c = canvasOf(540, 540);
    await drawPoster(booth, c, { item, facts, day, object });
    disposeScene(object); booth.free();
    const s = canvasOf(360); s.getContext("2d").drawImage(c, 0, 0, 360, 360);
    still = { day, url: s.toDataURL("image/png") };
  }
  const days = el("div", { style: "display:grid;grid-template-columns:repeat(4,1fr);gap:4px;width:100%" }, ...Array.from({ length: 12 }, (_, i) => { const it = pickOf(still.day + i), p = paletteOf(it); return el("div", { style: `background:${p[0]};color:${p[2]};aspect-ratio:1;border-radius:4px;font:400 14px/1.25 "IBM Plex Sans",sans-serif;display:grid;place-items:center`, textContent: dateOf(still.day + i).getUTCDate() }); }));
  return el("div", { style: "display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:10px;width:100%;height:100%;align-items:center;padding:10px 44px 10px 10px" }, el("img", { src: still.url, alt: "", style: "height:100%;max-width:100%;aspect-ratio:1;object-fit:contain;border-radius:6px;min-height:0" }), days);
}
export async function mount(stage) { mountCard(stage, await picture(), lesson); }
