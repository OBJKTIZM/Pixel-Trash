/* Two pages of an invented newspaper, drawn on canvases. */
import { canvas, rng, texture } from "./b09-kit.js";

const W = 768, H = 1024, M = 44, INK = "#23211e";
const serif = (px, weight = 400, style = "") => `${style} ${weight} ${px}px Georgia, "Times New Roman", serif`;
const STORY = [
  "The footbridge over Cutler Brook will stay shut until spring, after inspectors found rot in nine of its twelve oak beams. The parish says the timber is on order but the mill is flooded.",
  "Walkers face a two mile detour by the quarry road. Some have already laid planks across the shallows, which the warden asks them to stop doing.",
  "A public meeting will be held in the reading room on Thursday evening. Bring a chair, because the ones in the hall were lent to the choir in June and have not come back.",
  "Meanwhile the ferry rope has been replaced and the boat is taking on water only at the stern. Its owner calls this a clear improvement on last year.",
  "Three lambs were found asleep in the bus shelter on Monday. The driver waited until they had finished.",
  "Harvest takings were up by a third, though the pumpkin scales are still being looked at by a man from the county.",
];

function paper(seed) {
  const [el, c] = canvas(W, H), rnd = rng(seed);
  c.fillStyle = "#d9d2bf"; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W, y = rnd() * H, r = 60 + rnd() * 200, g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() > 0.5 ? `rgba(255,250,235,${0.16 * rnd()})` : `rgba(150,120,70,${0.13 * rnd()})`); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 6000; i++) { c.fillStyle = `rgba(70,55,30,${rnd() * 0.1})`; c.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, 1); }
  return { el, c, rnd };
}
function finish(c, rnd) {                                     // a center fold, water stains and a dirty edge
  for (const [x0, y0, x1, y1] of [[0, H / 2, W, H / 2 + 2], [W / 2, 0, W / 2 + 2, H]]) {
    c.strokeStyle = "rgba(70,55,35,.3)"; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = "rgba(255,250,235,.5)"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0 + 2, y0 + 3); c.lineTo(x1 + 2, y1 + 3); c.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const x = rnd() * W, y = H * (0.5 + rnd() * 0.5), r = 60 + rnd() * 90, g = c.createRadialGradient(x, y, r * 0.5, x, y, r);
    g.addColorStop(0, "rgba(150,110,60,.10)"); g.addColorStop(0.92, "rgba(120,85,40,.26)"); g.addColorStop(1, "rgba(120,85,40,0)");
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  const mud = c.createLinearGradient(0, H - 120, 0, H);
  mud.addColorStop(0, "rgba(80,64,44,0)"); mud.addColorStop(1, "rgba(80,64,44,.5)");
  c.fillStyle = mud; c.fillRect(0, H - 120, W, 120);
}
function rule(c, y, w = 2, x0 = M, x1 = W - M) { c.fillStyle = INK; c.fillRect(x0, y, x1 - x0, w); }
// Columns of set type, starting part way through the stories so no two columns match.
function columns(c, x, y, w, h, n, size, start = 0) {
  const gap = 16, cw = (w - gap * (n - 1)) / n, lead = size * 1.24, words = STORY.slice(start).concat(STORY.slice(0, start)).join(" \n ").split(" ");
  c.font = serif(size); c.fillStyle = INK; c.textAlign = "left";
  let k = 0;
  for (let i = 0; i < n; i++) {
    const cx = x + i * (cw + gap);
    if (i) { c.fillStyle = "rgba(35,33,30,.35)"; c.fillRect(cx - gap / 2, y - size, 1, h); c.fillStyle = INK; }
    for (let ly = y; ly < y + h - lead; ly += lead) {
      let line = "";
      while (true) {
        const word = words[k % words.length];
        if (word === "\n") { k++; if (line) break; line = "  "; continue; }
        if (c.measureText(line + word).width > cw) break;
        line += word + " "; k++;
      }
      c.fillText(line, cx, ly);
    }
  }
}
function halftone(c, x, y, w, h, tone) {
  c.fillStyle = "#c4bca8"; c.fillRect(x, y, w, h);
  c.fillStyle = INK;
  for (let j = 0; j < h; j += 4) for (let i = (j / 4) % 2 ? 2 : 0; i < w; i += 4) {
    const r = Math.sqrt(Math.max(0, tone(i / w, j / h))) * 2.7;
    if (r > 0.25) { c.beginPath(); c.arc(x + i, y + j, Math.min(2.7, r), 0, 7); c.fill(); }
  }
}
const center = (c, text, y, font, x = W / 2) => { c.font = font; c.textAlign = "center"; c.fillStyle = INK; c.fillText(text, x, y); };

function front() {
  const { el, c, rnd } = paper(17);
  rule(c, 36, 2); center(c, "The Larkfen Dispatch", 104, serif(66, 700)); rule(c, 122, 4); rule(c, 148, 1);
  c.font = serif(15); c.textAlign = "left"; c.fillText("Wet, then wetter", M, 142); c.textAlign = "right"; c.fillText("One page, both sides", W - M, 142);
  center(c, "Brook bridge shut", 226, serif(84, 700)); center(c, "until spring", 306, serif(84, 700));
  // A bridge over a brook, with hills behind.
  halftone(c, M, 334, 430, 290, (u, v) => {
    const hill = 0.36 + 0.07 * Math.sin(u * 5 + 1) + 0.03 * Math.sin(u * 13), arch = 0.62 + 1.1 * (u - 0.5) ** 2;
    if (v > arch - 0.07 && v < arch) return 0.8;
    if (v > arch - 0.2 && v < arch - 0.07 && (Math.abs(((u * 14) % 1) - 0.5) > 0.42 || Math.abs(v - arch + 0.19) < 0.012)) return 0.75;
    if (v > 0.8 + 0.02 * Math.sin(u * 30)) return 0.2 + 0.25 * Math.abs(Math.sin(v * 90 + u * 8));
    if (v > hill + 0.22) return 0.42 + 0.12 * Math.sin(u * 40 + v * 60);
    if (v > hill) return 0.28;
    return 0.04 + 0.1 * v;
  });
  c.font = serif(14, 400, "italic"); c.textAlign = "left"; c.fillStyle = INK; c.fillText("The bridge last week, before the second beam went.", M, 644);
  columns(c, M + 446, 350, W - 2 * M - 446, 300, 1, 15, 0);
  rule(c, 664, 2); center(c, "Ferry rope replaced", 706, serif(34, 700));
  columns(c, M, 738, W - 2 * M, 250, 4, 14, 2);
  finish(c, rnd);
  return el;
}
function back() {
  const { el, c, rnd } = paper(29);
  rule(c, 36, 4); c.font = serif(34, 700); c.textAlign = "left"; c.fillStyle = INK; c.fillText("Notices and sport", M, 76); rule(c, 90, 2);
  center(c, "Larkfen lose by a goat", 152, serif(54, 700));
  columns(c, M, 190, W - 2 * M, 200, 4, 14, 3);
  rule(c, 402, 2);
  // An advert, reversed out of black
  c.fillStyle = INK; c.fillRect(M, 422, 396, 262);
  c.fillStyle = "#d9d2bf"; c.textAlign = "center";
  c.font = serif(58, 700); c.fillText("KETTLES", M + 198, 496); c.font = serif(30, 400, "italic"); c.fillText("mended while you wait", M + 198, 540);
  c.font = serif(22); c.fillText("Obb & Daughter, Mill Steps", M + 198, 640);
  c.strokeStyle = "#d9d2bf"; c.lineWidth = 3; c.strokeRect(M + 10, 432, 376, 242); c.beginPath(); c.moveTo(M + 60, 586); c.lineTo(M + 336, 586); c.stroke();
  // A crossword
  const n = 11, s = 24, x = M + 416, y = 422;
  c.fillStyle = "#e4decd"; c.fillRect(x, y, n * s, n * s);
  c.lineWidth = 1; c.strokeStyle = INK;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if ((i % 2 && j % 2) || ((i * 7 + j * 5) % 11 === 0 && (i + j) % 2 === 0)) { c.fillStyle = INK; c.fillRect(x + i * s, y + j * s, s, s); }
    c.strokeRect(x + i * s + 0.5, y + j * s + 0.5, s, s);
  }
  rule(c, 706, 2); center(c, "Lost, found and for sale", 746, serif(32, 700));
  columns(c, M, 778, W - 2 * M, 210, 3, 15, 4);
  finish(c, rnd);
  return el;
}

// Each page shows a little of the other one through it.
export function pages() {
  const a = front(), b = back(), out = [];
  for (const [own, other] of [[a, b], [b, a]]) {
    const [el, c] = canvas(W, H);
    c.drawImage(own, 0, 0);
    c.globalAlpha = 0.09; c.globalCompositeOperation = "multiply";
    c.translate(W, 0); c.scale(-1, 1); c.drawImage(other, 0, 0);
    out.push(texture(el));
  }
  return { front: out[0], back: out[1] };
}
