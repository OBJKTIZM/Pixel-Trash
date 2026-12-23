// Starts the browser, and holds what belongs to the whole page: the one animation loop, the keys, and
// what happens when the window changes size.
//
// The parts, each in its own file:
//   catalog.js         the groups, categories and objects (from catalog-data.js, which build.py writes)
//   search.js          which objects match a query
//   specs.js           reading a spec (the index in specs-index.js; each spec from specs/, when its object opens)
//   state.js           what the page is showing, shared by all the parts
//   group-list.js      the looping list of groups on the left
//   category-links.js  the chosen group's categories, as links under its word
//   gallery.js         the gallery on the right
//   results.js         the search box, and the results
//   object.js          one object open, as a peek beside the gallery
//   full-page.js       the open object's tools, beside its picture in the peek
//   route.js           the address and the browser's back and forward
//   page-settings.js   day or night, and the size of the gallery's pictures, in the bottom left corner
//   filters.js         the filters, opened from the word Filter in the bottom left corner
//   phone.js           on a phone: the rows at the top that say where you are (the layout is phone.css)
import { state, list, el, searching } from './state.js';
import { tickList, relayoutList, stepList, startAwake } from './group-list.js';
import { tickLinks } from './category-links.js';
import { onWindowResize, afterRelayout } from './gallery.js';
import { runSearch, tickNames, tickSearchBox, fitQuery } from './results.js';
import { stepObject, fitNames } from './object.js';
import { openFull } from './full-page.js';
import { back, readAddress, showAddress } from './route.js';
import './page-settings.js';
import { blanksKnown } from './filters.js';
import { tickPlace, phone } from './phone.js';

const input = el.searchInput;


// ---- One animation loop for the whole page

let lastTime = 0;

function frame(time) {
  requestAnimationFrame(frame);   // first, so a mistake further down can never stop the list
  const dt = Math.min(.05, (time - (lastTime || time)) / 1000);
  lastTime = time;

  tickList(dt);
  tickNames(dt);
  tickSearchBox();
  tickLinks(dt);
  tickPlace();
  if (list.following && list.position === list.target) list.following = false;   // the list has caught up with the gallery
}


// ---- Keys

document.addEventListener('keydown', e => {
  if (document.activeElement === input || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.closest?.('input,select,textarea')) return;   // a slider keeps its own keys
  const key = e.key;

  if (key === '/') {
    e.preventDefault();
    input.focus();
    input.select();
    return;
  }

  // With an object open: ← → step through the objects, Enter opens its tools, Esc goes back.
  if (state.object) {
    if (key === 'ArrowRight' || key === 'ArrowLeft') {
      e.preventDefault();
      stepObject(key === 'ArrowRight' ? 1 : -1);
    } else if (key === 'Escape' || key === 'Backspace') {
      e.preventDefault();
      back();
    } else if (key === 'Enter' && !state.fullOpen) {
      e.preventDefault();
      openFull();
    }
    return;
  }

  if (searching() && /^(Arrow|Page)/.test(key)) return;   // searching: the keys scroll the results; the list waits

  // Browsing: ↑ ↓ turn the list one group, Page Up and Page Down five. Any letter starts a search.
  const rows = { ArrowDown: 1, ArrowUp: -1, PageDown: 5, PageUp: -5 }[key];
  if (rows) {
    e.preventDefault();
    stepList(rows);
  } else if (key.length === 1 && /\S/.test(key)) {
    input.focus();
  }
});


// ---- The window changes size

addEventListener('resize', () => {
  onWindowResize();
  fitNames();
});

// The words grow with the window, so any change to it re-measures the list.
new ResizeObserver(() => {
  relayoutList();
  afterRelayout();
  fitQuery();
}).observe(el.app);


// ---- Start from the link, if any: ?q=words#group/category/object

const start = readAddress();   // read now: the address is rewritten as soon as the gallery is drawn
input.value = start.query;

Promise.all([document.fonts.ready, blanksKnown]).then(() => {
  runSearch();
  showAddress(start);
  if (!searching() && !state.object) startAwake();   // every group first, unless the link asked for a search or an object
  if (!phone.matches) input.focus({ preventScroll: true });   // on a phone, focus would raise the keyboard over the page
  requestAnimationFrame(frame);
});
