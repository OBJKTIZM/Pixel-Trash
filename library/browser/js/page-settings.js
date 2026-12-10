// The page's own settings, two small icons in the bottom left corner: day or night, and how big the gallery's
// pictures are. Both are kept for the next visit. Like the search, they give way when the list wakes
// (js/results.js fades them, js/group-list.js rests the list when you point at them).
import { el, state } from './state.js';
import { isDark } from './util.js';
import { reflowGallery, afterRelayout } from './gallery.js';

const THEME_KEY = 'pixel-trash-theme';
const TILES_KEY = 'pixel-trash-tiles';
const TILES = ['Small', 'Medium', 'Large'];   // the widths are in app.css (.tile-grid), and a phone's in phone.css

const icon = paths => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const squares = (count, size) => {
  const gap = (16 - count * size) / Math.max(1, count - 1);
  const at = [...Array(count)].map((_, i) => 4 + i * (size + gap));
  return at.flatMap(y => at.map(x => `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="1"/>`)).join('');
};
const ICONS = {
  Theme: icon('<circle cx="12" cy="12" r="7.5"/><path class="fill" d="M12 4.5A7.5 7.5 0 0 1 12 19.5Z"/>'),
  Small: icon(squares(3, 4)),
  Medium: icon(squares(2, 7)),
  Large: icon(squares(1, 16)),
};

const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const keep = (key, value) => { try { localStorage.setItem(key, value); } catch {} };

let tiles = TILES.includes(read(TILES_KEY)) ? read(TILES_KEY) : 'Small';   // Small until a choice is kept (the owner, 2026-12-07)
const nextTiles = () => TILES[(TILES.indexOf(tiles) + 1) % TILES.length];

const corner = el.pageSettings;
corner.innerHTML = `<button class="icon-tool" data-theme-step></button><button class="icon-tool" data-tiles-step></button>`;
const themeButton = corner.querySelector('[data-theme-step]');
const tilesButton = corner.querySelector('[data-tiles-step]');

function mark() {
  const night = isDark(), other = night ? 'day' : 'night';
  themeButton.innerHTML = ICONS.Theme;
  themeButton.title = `${night ? 'Night' : 'Day'} · click for ${other}`;
  themeButton.setAttribute('aria-label', `Switch to ${other}`);
  tilesButton.innerHTML = ICONS[tiles];
  tilesButton.title = `Pictures: ${tiles} · click for ${nextTiles()}`;
  tilesButton.setAttribute('aria-label', `Pictures: ${tiles}. Show ${nextTiles()}`);
}

function setTheme(name) {
  document.documentElement.dataset.theme = name;
  keep(THEME_KEY, name);
  mark();
  document.dispatchEvent(new Event('theme-changed'));
}

// The pictures grow or shrink in place: the tiles glide to their new places (as when the peek opens), and the
// gallery stays at the same category.
function setTiles(name) {
  tiles = name;
  keep(TILES_KEY, name);
  mark();
  reflowGallery(() => {
    document.documentElement.dataset.tiles = name.toLowerCase();
    document.dispatchEvent(new Event('tiles-changed'));   // the saved pictures' size (js/tile-pictures.js)
    afterRelayout();
  }, state.openTile);
}

const savedTheme = read(THEME_KEY);
if (savedTheme === 'dark' || savedTheme === 'light') document.documentElement.dataset.theme = savedTheme;
document.documentElement.dataset.tiles = tiles.toLowerCase();
document.addEventListener('theme-changed', mark);   // the system's changed too, while no choice is kept
mark();

// One size on, bigger (1) or smaller (-1), stopping at the ends: the pinch on a phone's gallery (js/phone.js).
// False at an end.
export function stepTiles(step) {
  const next = TILES[TILES.indexOf(tiles) + step];
  if (!next) return false;
  setTiles(next);
  return true;
}

themeButton.addEventListener('click', () => setTheme(isDark() ? 'light' : 'dark'));
tilesButton.addEventListener('click', () => setTiles(nextTiles()));
