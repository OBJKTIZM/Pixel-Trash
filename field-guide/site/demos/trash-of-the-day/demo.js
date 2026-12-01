/* Trash of the day: one model per date, picked from the date alone, with a picture and a caption ready to use. */
import { disposeScene, makeBooth } from "../../app/booth.js";
import { canvasOf, copyText, el, kb, mark, num, pngOf, save } from "../../examples/lib/b18-kit.js";
import { allFacts, loadItem, makeStudio } from "../../examples/lib/b18-library.js";
import { FORMATS, N, START, captionOf, check, dateOf, drawPoster, isoOf, pickOf, today, wordsOf } from "../../examples/lib/b18-daily.js";

const DAYS = 28, NOW = today(), SHORT = { month: "short", day: "numeric" };
const CSS = `.totd{display:grid;grid-template-columns:minmax(0,1.26fr) minmax(0,1fr);gap:14px 28px;height:calc(100dvh - 118px);min-height:600px}
.totd>*{display:grid;gap:10px;min-height:0}
.totd-post{grid-template-rows:auto minmax(220px,1fr) auto}.totd-next{align-content:start}
.totd-bar{display:flex;justify-content:space-between;gap:14px;padding-bottom:8px;border-bottom:1px solid var(--line);font-size:15px;color:var(--soft)}.totd .mark{font-size:13px;color:var(--faint)}
.totd-post>canvas{width:100%;height:100%;object-fit:contain;object-position:0 0;min-height:0}
.totd-cap{border-left:4px solid var(--blue);padding-left:12px;display:grid;gap:6px;align-content:start;min-height:108px;font-size:15px;line-height:1.45;color:var(--ink)}.totd-cap small{font-size:13px;color:var(--faint)}
.totd-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;align-content:start}.totd-cal i{font-style:normal;font-size:12px;color:var(--faint);text-align:center}
.totd-cal button{position:relative;overflow:hidden;display:block;border-radius:8px;background:var(--g2);outline-offset:2px}.totd-cal button[aria-pressed=true]{outline:2px solid var(--ink)}
.totd-cal canvas{display:block;width:100%;aspect-ratio:.64;object-fit:cover}
.totd-cal span{position:absolute;left:5px;top:3px;font-size:13px;line-height:1.25;color:#17181a}.totd-cal em{position:absolute;right:3px;bottom:3px;font-style:normal;font-size:11px;line-height:1.2;background:#b3301a;color:#fff;border-radius:4px;padding:2px 6px}
.totd-say{font-size:13px;color:var(--mute)}
@media(max-width:760px){.totd{display:block;height:auto}.totd>*{display:block;margin-bottom:24px}.totd>*>*{margin-bottom:12px}.totd-post>canvas{height:auto}.totd-cal{display:grid}.totd-cal i{display:none}.totd-cal{grid-template-columns:repeat(4,minmax(0,1fr))}}`;

export default {
  title: "Trash of the day",
  intro: "A mock of a daily post: the date picks one model, the page composes a picture from the real file, and the caption is ready to copy. The calendar shows what comes next.",
  sample: "Sample captions and alt texts. Nothing is posted, scheduled or sent",
  about: "One post a day keeps a library visible. Picking by date means nobody has to choose, and any day can be worked out in advance. Shuffled rounds show every item before one comes back, while a dice roll repeats sooner and leaves some out.",
  notes: `The date alone decides: day ${num(NOW + 1)} since ${START} gives the same item in any browser. Each round draws all ${N} with the round's number as the seed, each place from the items not shown for 28 days. Adding a model would change every pick, unless the rounds already used are kept. The picture is composed in this page from the model file, its measured counts and the date.`,
  tools: [
    { key: "how", label: "Pick by", type: "choice", value: "rounds", options: [["rounds", "Shuffled rounds"], ["dice", "Dice roll each day"]] },
    { key: "date", label: "Date", type: "slider", min: 0, max: NOW + DAYS - 1, step: 1, value: NOW, format: (v) => wordsOf(v, { ...SHORT, year: "numeric" }) },
    { key: "back", label: "Day before", type: "action" },
    { key: "next", label: "Day after", type: "action" },
    { key: "format", label: "Picture", type: "choice", value: "square", options: [["square", "Square"], ["tall", "Tall"], ["wide", "Wide"]] },
    { key: "get", label: "Download image", type: "action" },
    { key: "copy", label: "Copy caption", type: "action" },
  ],
  async start(state, kit) {
    const facts = await allFacts(), booth = makeBooth(), studio = makeStudio(booth, { floor: 0xe9e6df }), CHECKED = { rounds: check("rounds"), dice: check("dice") };
    let job = 0, info = null, busy = false, again = false, seen = null, repeats = 0;
    const title = el("span"), poster = canvasOf(...FORMATS.square), caption = el("div"), alt = el("small"), cal = el("div", { className: "totd-cal", role: "group", ariaLabel: "The next four weeks" }), calSay = el("div", { className: "totd-say", role: "status" }), daySay = el("div", { className: "totd-say" });
    poster.setAttribute("role", "img");
    const item = () => pickOf(state.date, state.how), loud = (e) => console.error(e);

    // One picture at a time. If the date moves on meanwhile, the newest is drawn next.
    async function compose() {
      if (busy) { again = true; return; }
      busy = true;
      try {
        do {
          again = false;
          const i = item(), day = state.date, object = await loadItem(i.id), c = canvasOf(...FORMATS[state.format]), made = await drawPoster(booth, c, { item: i, facts: facts[i.id], day, object });
          disposeScene(object);
          poster.width = c.width; poster.height = c.height;
          poster.getContext("2d").drawImage(c, 0, 0);
          poster.setAttribute("aria-label", i.alt);
          info = made;
        } while (again);
      } finally { busy = false; }
      kit.refresh();
    }
    function tell() {
      const i = item();
      title.textContent = wordsOf(state.date);
      caption.textContent = captionOf(i, facts[i.id]);
      alt.textContent = `Alt text: ${i.alt}`;
      daySay.textContent = `Day ${num(state.date + 1)} since ${START}: ${i.name}.`;
      kit.say("");
      for (const b of cal.querySelectorAll("button")) b.setAttribute("aria-pressed", Number(b.dataset.day) === state.date);
      compose().catch(loud);
    }
    function calendar() {
      const mine = ++job, lead = (dateOf(NOW).getUTCDay() + 6) % 7, cells = [];
      cal.replaceChildren(...["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => el("i", { textContent: d })));
      if (lead > 0) cal.append(el("i", { style: `grid-column:span ${lead}` }));
      seen = new Set(); repeats = 0;
      for (let d = NOW; d < NOW + DAYS; d++) {
        const i = pickOf(d, state.how), c = canvasOf(172, 268), repeat = seen.has(i.id), b = el("button", { type: "button", ariaLabel: `${wordsOf(d, SHORT)}: ${i.name}${repeat ? ", again" : ""}`, title: i.name }, c, el("span", { textContent: wordsOf(d, dateOf(d).getUTCDate() === 1 || d === NOW ? SHORT : { day: "numeric" }) }), repeat ? el("em", { textContent: "again" }) : "");
        seen.add(i.id);
        repeats += repeat;
        b.dataset.day = d;
        b.addEventListener("click", () => { kit.set({ date: d }); tell(); kit.refresh(); });
        cells.push([i, c]);
        cal.append(b);
      }
      calSay.textContent = `${DAYS} days from today: ${seen.size} different items${repeats ? `, ${repeats} of the days repeat one` : ", no repeats"}.`;
      (async () => {
        for (const [i, c] of cells) {
          const p = await studio.picture(i.id, 172, 268);
          if (mine !== job) return;
          if (p) c.getContext("2d").drawImage(p, 0, 0, c.width, c.height);
        }
      })().catch(loud);
    }
    return {
      css: CSS,
      mount(box) {
        box.append(el("div", { className: "totd" },
          el("article", { className: "totd-post" }, el("div", { className: "totd-bar" }, title, mark("", "Mock of a daily post")), poster, el("div", { className: "totd-cap" }, caption, alt, el("small", {}, "Sample caption and alt text"))),
          el("section", { className: "totd-next" }, el("div", { className: "totd-bar" }, "The next four weeks"), cal, el("div", {}, calSay, daySay))));
        calendar(); tell();
      },
      numbers() {
        const c = CHECKED[state.how];
        return [["Picture", FORMATS[state.format].join(" × ")], ...(info ? [["Scale bar", `${Math.round(info.bar * 100)} cm`], ["One centimeter", `${num(info.perM / 100, 1)} pixels`]] : []), ["First repeat", `day ${num(c.firstRepeat + 1)}`], ["Until it's back", `${c.closest} to ${c.longest} days`]];
      },
      table() {
        const { rounds: a, dice: b } = CHECKED;
        return { head: [`Counted over ${num(a.days)} days from ${START}`, "Shuffled rounds", "Dice roll"], rows: [
          [`Rounds of ${N} days with all ${N} items`, `${a.full} of ${a.total}`, `${b.full} of ${b.total}`],
          ["Items not used in the first round", num(a.unused), num(b.unused)],
          ["First repeat on day", num(a.firstRepeat + 1), num(b.firstRepeat + 1)],
          ["Days until the same item again", `${a.closest} to ${a.longest}`, `${b.closest} to ${b.longest}`],
        ] };
      },
      async update(key) {
        if (key === "back" || key === "next") { kit.set({ date: Math.min(NOW + DAYS - 1, Math.max(0, state.date + (key === "next" ? 1 : -1))) }); tell(); }
        if (key === "date" || key === "format") tell();
        if (key === "how") { calendar(); tell(); }
        if (key === "copy") copyText(caption.textContent, kit.say);
        if (key === "get") {
          const i = item(), day = state.date, b = await pngOf(poster), name = `trash-of-the-day-${isoOf(day)}-${i.slug}.png`;
          save(name, b);
          const bmp = await createImageBitmap(b);
          kit.say(`${name}, ${kb(b.size)}. Read back: ${bmp.width} × ${bmp.height} pixels.`);
          bmp.close();
        }
      },
    };
  },
};
