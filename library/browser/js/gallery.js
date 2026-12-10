// The gallery. Browsing, it holds every group, one block after another, a section per category, and loops:
// a copy of the last group sits before the first, and a copy of the first after the last. When you stop in
// a copy, the gallery moves to the real one, which looks the same. Nothing is added or taken away while you
// scroll. The gallery decides the group as it scrolls; the list only shows it.
import { groups, objectById, escapeHtml } from './catalog.js';
import { state, list, el, searching } from './state.js';
import { clamp, glide, reducedMotion, SLIDE } from './util.js';
import { markMatches } from './search.js';
import { goToGroup } from './group-list.js';
import { markLink, showProgress } from './category-links.js';
import { renderResults, followNames, matchedObjects } from './results.js';
import { openObject, closeObject } from './object.js';
import { back, writeAddress } from './route.js';
import { pictureTiles } from './tile-pictures.js';
import { shownCategories, shownObjects } from './filters.js';

const view = el.gallery;

// Where the gallery is while browsing.
export const browse = {
  block: null,     // the block of the chosen group that is in view (it may be a copy)
  sections: [],    // that block's categories
  marked: null,    // the id of the category marked in the links
};

export const isBrowsing = () => view.classList.contains('browsing');

let renderTimer = 0;              // the short wait before the gallery follows the list
let lock = null, lockTimer = 0;   // gliding to a clicked category: its link is already marked, so don't mark the ones passed

// Keeping your place when the width changes (see the end of this file)
let anchor = null;                // the category at the top, and how far through it: {section, fraction}
let holdUntil = 0;                // until then, a jump in the scroll is the page reflowing, not a scroll
let seenWidth = 0;


// ---- Building it

// One object's picture. Its name sits inside and shows on hover, alone, in the results too.
export function tileHtml(object) {
  const name = state.search ? markMatches(object.name, state.search.terms) : escapeHtml(object.name);
  const dot = object.started ? '<span class="spec-dot" title="Spec started"></span>' : '';
  return `<button class="tile" data-object="${object.id}" aria-label="${escapeHtml(object.name)}"><span class="tile-picture">${dot}<span class="tile-caption"><span>${name}</span></span></span></button>`;
}

function blockHtml(group, copy) {
  // Only what the filters leave (js/filters.js): a category with nothing left goes, and a group with nothing is an empty block
  const sections = shownCategories(group).map(category => {
    const shown = shownObjects(category);
    return `<section class="category" data-category="${category.id}"><h2>${escapeHtml(category.name)}<small>${shown.length}</small></h2><div class="tile-grid">${shown.map(object => tileHtml(object)).join('')}</div></section>`;
  });
  return `<div class="group-block" data-group="${group.id}"${copy ? ' data-copy' : ''}>${sections.join('')}</div>`;
}

const realBlock = group => view.querySelector(`.group-block[data-group="${group.id}"]:not([data-copy])`);
const sectionsOf = block => [...block.querySelectorAll('.category')];
const sectionTop = categoryId => browse.sections.find(section => section.dataset.category === categoryId)?.offsetTop ?? 0;

// Show what the page's state asks for: the search results, or the chosen group in the browsing gallery.
export function renderGallery() {
  if (searching()) {
    renderResults();
    return;
  }
  if (!state.group) {
    view.innerHTML = '';
    return;
  }
  // Every group, built once; choosing a group scrolls to it.
  if (!view.querySelector('.group-block')) {
    view.innerHTML = blockHtml(groups[groups.length - 1], true) + groups.map(group => blockHtml(group)).join('') + blockHtml(groups[0], true);
    pictureTiles(view);
    view.classList.add('browsing');
  }
  lock = null;
  browse.block = realBlock(state.group);
  sizeSections(browse.block);
  browse.sections = sectionsOf(browse.block);
  const keep = state.category && shownCategories(state.group).includes(state.category) ? state.category.id : null;
  view.scrollTo({ top: keep ? sectionTop(keep) : browse.block.offsetTop, behavior: 'instant' });   // also stops a glide still running from before
  anchor = null;
  seenWidth = view.clientWidth;
  watchGallery();
}

// The search results are taking the gallery over.
export function leaveBrowsing() {
  browse.sections = [];
  browse.marked = null;
  lock = null;
  view.classList.remove('browsing');
}

// The list chose a group: the gallery follows once the list has nearly settled.
export function chooseGroup(group) {
  if (searching()) return;       // the list waits underneath
  if (list.following) return;    // the gallery leads: the list is only catching up, so leave the gallery where it is
  if (group !== state.group) {
    if (state.object && state.object.group !== group) closeObject(true);
    state.group = group;
    state.category = null;
  }
  clearTimeout(renderTimer);
  renderTimer = setTimeout(renderGallery, 70);
}
export const cancelRender = () => clearTimeout(renderTimer);

// The objects you can step through: the search's matches, or the chosen group's.
export const objectsInView = () => (searching() ? matchedObjects() : shownCategories(state.group).flatMap(shownObjects));

// The tile for an object: in the block in view if it is there, else anywhere but a copy.
export function tileFor(object) {
  if (!object) return null;
  const tile = `.tile[data-object="${object.id}"]`;
  return browse.block?.querySelector(tile) || view.querySelector(`.group-block:not([data-copy]) ${tile}`) || view.querySelector(`.results ${tile}`);
}


// ---- Following the scroll

// Runs as the gallery scrolls (and after anything else that moves it): keeps the links, the line beside
// them and the address in step with the category at the top.
export function watchGallery(fromScroll) {
  if (searching()) {
    followNames();
    return;
  }
  if (!isBrowsing()) return;
  if (view.clientWidth !== seenWidth) holdPlace();   // the window changed size, maybe before its resize signal arrives
  if (fromScroll && !lock) followGroups();           // only a scroll of the gallery itself moves the list on

  const y = view.scrollTop + 24;
  let section = browse.sections[0];
  for (const each of browse.sections) if (each.offsetTop <= y) section = each;
  if (section && performance.now() >= holdUntil) {
    // Where we are, to keep through a resize
    anchor = { section, fraction: clamp((view.scrollTop - section.offsetTop) / Math.max(1, section.offsetHeight)) };
  }
  showProgress(section, y);
  if (lock) return;
  const categoryId = section?.dataset.category;
  if (categoryId !== browse.marked) markCategory(categoryId);
}

function markCategory(categoryId) {
  browse.marked = categoryId;
  if (!searching()) {
    state.category = state.group.categories.find(category => category.id === categoryId) || null;
    markLink(categoryId);
  }
  writeAddress();
}

// Glide to a category, with its link marked straight away.
export function glideToCategory(categoryId) {
  markCategory(categoryId);
  lock = categoryId;
  clearTimeout(lockTimer);
  lockTimer = setTimeout(() => { lock = null; watchGallery(); }, 1200);
  view.scrollTo({ top: sectionTop(categoryId), behavior: glide() });
}

// The gallery has scrolled on to another group (or into the copy of one): the list follows.
function followGroups() {
  const blocks = [...view.querySelectorAll('.group-block')];
  if (blocks.length < 2) return;
  if (performance.now() < holdUntil) return;   // the page is reflowing after a resize: nothing has really been scrolled
  if (list.dragging || (!list.following && Math.abs(list.target - list.position) > .5)) return;   // the list is being moved: it leads, and the gallery will follow it

  // The group whose first heading has taken the top of the gallery: once it has pushed the last group's
  // heading half out (its words then nearly gone), it counts, so the list and the gallery change together.
  // A pixel's grace: the scroll is rounded, and a gallery resting half a pixel above a group's start (as it can
  // after going to the group) must still count as in it.
  const y = view.scrollTop + (blocks[0].querySelector('h2')?.offsetHeight || 0) / 2 + 1;
  let block = blocks[0];
  for (const each of blocks) if (each.offsetTop <= y) block = each;
  const group = groups.find(g => g.id === block.dataset.group);

  const changedGroup = group !== state.group;
  if (changedGroup) {
    list.following = true;
    goToGroup(group);
  }
  if (changedGroup || block !== browse.block) {
    state.group = group;
    state.category = null;
    browse.block = block;
    browse.sections = sectionsOf(block);
  }
}

// When the scrolling stops in a copy at either end, the gallery moves to the real group, so the loop goes on.
function settle() {
  if (searching() || lock || !isBrowsing()) return;
  if (browse.block?.hasAttribute('data-copy')) {
    const real = realBlock(state.group);
    view.scrollTop += real.offsetTop - browse.block.offsetTop;
    browse.block = real;
    browse.sections = sectionsOf(real);
    watchGallery();
  }
}

let watchFrame = 0, settleTimer = 0;
view.addEventListener('scroll', () => {
  if (!watchFrame) watchFrame = requestAnimationFrame(() => { watchFrame = 0; watchGallery(true); });
  clearTimeout(settleTimer);
  settleTimer = setTimeout(settle, 220);
}, { passive: true });

view.addEventListener('scrollend', () => {
  if (!lock) return;
  lock = null;
  clearTimeout(lockTimer);
  watchGallery();
});


// ---- Keeping your place when the width changes
// The tiles reflow with the width, so the same scroll position shows another place. Go back to the same
// place in the same category, and for a moment don't count the jump as a scroll.

export function holdPlace() {
  if (view.clientWidth !== seenWidth) sizeSections();
  seenWidth = view.clientWidth;
  holdUntil = performance.now() + 300;
  if (anchor?.section.isConnected) view.scrollTop = anchor.section.offsetTop + anchor.fraction * anchor.section.offsetHeight;
}

// The gallery's width changed with nothing moving in it (the room for the peek went from padding to a margin).
export function noteWidth() {
  seenWidth = view.clientWidth;
}

// The window started changing size: hold the place from the first moment.
export function onWindowResize() {
  holdUntil = performance.now() + 400;
  if (browse.marked) markCategory(browse.marked);
}

// The list has been measured again after a change of size.
export function afterRelayout() {
  if (searching() || !isBrowsing()) return;
  holdPlace();
  if (browse.marked) markCategory(browse.marked);
}


// ---- Drawing only the part in view
// Each category is laid out and drawn only while it is near the screen (app.css, content-visibility). One out of
// sight stands as an empty box of the height it would have, worked out here from its number of tiles and the
// columns and tile size of one category that is drawn, so the gallery's length and every category's place are
// what they would be with all drawn: the group list, the category links and the loop's copies measure them. Done
// again whenever the columns may change (a new width, the pictures' size, the fonts arriving). Until 2026-12-09
// every tile, about 2,000, was laid out again at each change of width: when the peek opened or closed, a frame
// of 67 to 100 ms at the click (review-2026-12-09.md, piece 8).
export function sizeSections(near = browse.block) {
  if (!isBrowsing()) return;
  const sample = [...(near || view).querySelectorAll('.category')].find(section => section.querySelector('.tile'));
  if (!sample) return;
  const was = sample.style.contentVisibility;
  sample.style.contentVisibility = 'visible';   // laid out, to be measured, if it was out of sight
  // The columns and a row's height to a part of a pixel, as the grid has them (a tile's offsetHeight is rounded,
  // which over 60 rows put a category 10 px out); the heading, as what the category holds besides its grid. The
  // height given stands for what is inside the padding: the browser adds the padding to it.
  const grid = sample.querySelector('.tile-grid'), style = getComputedStyle(grid), outer = getComputedStyle(sample);
  const across = style.gridTemplateColumns.split(' ').length;
  const tile = parseFloat(style.gridTemplateRows), gap = parseFloat(style.rowGap) || 0;
  const rest = sample.getBoundingClientRect().height - parseFloat(outer.paddingTop) - parseFloat(outer.paddingBottom) - grid.getBoundingClientRect().height;
  sample.style.contentVisibility = was;
  if (!across || !tile) return;
  for (const section of view.querySelectorAll('.group-block .category')) {
    const rows = Math.ceil(section.lastElementChild.childElementCount / across);
    const height = `${(rest + rows * tile + Math.max(0, rows - 1) * gap).toFixed(2)}px`;
    if (section.style.containIntrinsicBlockSize !== height) section.style.containIntrinsicBlockSize = height;
  }
}
document.fonts?.ready.then(() => { if (isBrowsing()) sizeSections(); });   // the headings' height, in the real font


// ---- Changing width with the peek
// The peek opens or closes beside the gallery, and the tiles fall into other columns. Nothing jumps and no
// two tiles cross: each part is measured before and after the change, and those in view move from where
// they were.
//   - A tile that stays in its column glides straight up or down, as the rows part or close up.
//   - A tile bound for another column fades out where it was and in where it belongs.
//   - "keep", the open object's tile, stays at its height and glides sideways if it has to, over the others.
// If "keep" was out of view it is brought to the middle instead, and nothing moves: that is a jump to
// another place.

let glides = [];   // the moves still running
let drawn = [];    // the categories kept drawn while their tiles glide: one drawn only near the screen cuts off what glides outside it
let drawnTimer = 0;

export function reflowGallery(change, keep) {
  const frame = view.getBoundingClientRect();
  const inFrame = box => box.bottom > frame.top && box.top < frame.bottom;
  const keepBox = keep?.isConnected ? keep.getBoundingClientRect() : null;
  const stays = keepBox && inFrame(keepBox);

  // Where each part is now. Mid-move, that is where it has got to and how faded it is, so one move can take
  // over from another. Only the categories within a few screens are measured: nothing further off can end up in view.
  const near = box => box.bottom > frame.top - 3 * frame.height && box.top < frame.bottom + 3 * frame.height;
  const sections = (stays || !keep) && !reducedMotion.matches ? [...view.querySelectorAll('.category')].filter(section => near(section.getBoundingClientRect())) : [];
  drawn.forEach(section => section.classList.remove('drawn'));
  drawn = sections.filter(section => section.closest('.group-block'));
  drawn.forEach(section => section.classList.add('drawn'));
  clearTimeout(drawnTimer);
  const parts = sections.flatMap(section => [...section.querySelectorAll('.tile, h2, h2 small')]).map(part => [part, part.getBoundingClientRect()]);
  const faded = new Map(glides.map(each => [each.effect.target, +getComputedStyle(each.effect.target).opacity]));
  glides.forEach(each => each.cancel());
  glides = [];

  change();
  sizeSections();

  if (stays) view.scrollTop += keep.getBoundingClientRect().top - keepBox.top;
  else if (keepBox) keep.scrollIntoView({ block: 'center', behavior: 'instant' });
  else if (isBrowsing()) holdPlace();

  // This is the place to keep from now on, and the jump in the scroll was not a scroll.
  seenWidth = view.clientWidth;
  holdUntil = 0;
  watchGallery();
  holdUntil = performance.now() + 300;

  const moves = new Map();
  for (const [part, was] of parts) {
    const now = part.getBoundingClientRect();
    if (inFrame(was) || inFrame(now)) moves.set(part, { x: was.left - now.left, y: was.top - now.top, wide: was.width / now.width, tall: was.height / now.height, width: now.width });
  }
  for (const [part, move] of moves) {
    const heading = moves.get(part.parentElement);   // a count rides in its heading, which is moving too
    const x = move.x - (heading?.x ?? 0), y = move.y - (heading?.y ?? 0);
    const isTile = part.matches('.tile');
    const resized = isTile && (Math.abs(move.wide - 1) > .001 || Math.abs(move.tall - 1) > .001);
    const opacity = faded.get(part) ?? 1;
    if (Math.abs(x) < .5 && Math.abs(y) < .5 && !resized && opacity === 1) continue;
    const there = { transform: `translate(${x}px, ${y}px)` + (resized ? ` scale(${move.wide}, ${move.tall})` : ''), transformOrigin: '0 0' };
    const here = { transform: 'none', transformOrigin: '0 0' };

    if (isTile && part !== keep && Math.abs(x) > move.width / 2) {
      // Another column: out where it was, quickly, then in where it belongs
      glides.push(part.animate([
        { ...there, opacity, offset: 0 },
        { ...there, opacity: 0, offset: .26 },
        { ...here, opacity: 0, offset: .3, easing: 'ease-out' },
        { ...here, opacity: 1, offset: 1 },
      ], { duration: SLIDE.duration }));
    } else {
      const onTop = part === keep ? { zIndex: 1 } : {};
      glides.push(part.animate([{ ...there, ...onTop, opacity }, { ...here, ...onTop, opacity: 1 }], SLIDE));
    }
  }
  drawnTimer = setTimeout(() => { drawn.forEach(section => section.classList.remove('drawn')); drawn = []; }, SLIDE.duration + 50);
}


// ---- Clicks

view.addEventListener('click', e => {
  const tile = e.target.closest('.tile');
  if (!tile) return;
  const object = objectById(tile.dataset.object);
  tile.focus({ preventScroll: true });   // some browsers leave the focus in the search after a click, where Esc and the arrows would not reach the object
  if (object === state.object) back();   // the open tile again closes it
  else openObject(object, tile);
});
