// The gallery. Browsing, it holds every group, one block after another, a section per category, and loops:
// a copy of the last group sits before the first, and a copy of the first after the last. When you stop in
// a copy, the gallery moves to the real one, which looks the same. Nothing is added or taken away while you
// scroll. The gallery decides the group as it scrolls; the list only shows it.
import { groups, objectById, escapeHtml } from './catalog.js';
import { state, list, el, searching } from './state.js';
import { clamp, glide } from './util.js';
import { markMatches } from './search.js';
import { goToGroup } from './group-list.js';
import { markLink, showProgress } from './category-links.js';
import { renderResults, followNames, matchedObjects } from './results.js';
import { openObject, closeObject } from './object.js';
import { back, writeAddress } from './route.js';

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

// One object's picture. Its name sits inside and shows on hover; "detail" is a second, quieter line.
export function tileHtml(object, detail) {
  const name = state.search ? markMatches(object.name, state.search.terms) : escapeHtml(object.name);
  const dot = object.started ? '<span class="spec-dot" title="Spec started"></span>' : '';
  const detailLine = detail ? `<span class="tile-detail">${escapeHtml(detail)}</span>` : '';
  return `<button class="tile" data-object="${object.id}" aria-label="${escapeHtml(object.name)}"><span class="tile-picture">${dot}<span class="tile-caption"><span>${name}</span>${detailLine}</span></span></button>`;
}

function blockHtml(group, copy) {
  const sections = group.categories.map(category => `<section class="category" data-category="${category.id}"><h2>${escapeHtml(category.name)}<small>${category.objects.length}</small></h2><div class="tile-grid">${category.objects.map(object => tileHtml(object)).join('')}</div></section>`);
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
    view.classList.add('browsing');
  }
  lock = null;
  browse.block = realBlock(state.group);
  browse.sections = sectionsOf(browse.block);
  const keep = state.category && state.group.categories.includes(state.category) ? state.category.id : null;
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
export const objectsInView = () => (searching() ? matchedObjects() : state.group.categories.flatMap(category => category.objects));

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

  // The group whose block is a third of the way down the gallery: once the next fills most of the view, it counts.
  const y = view.scrollTop + view.clientHeight / 3;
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
  seenWidth = view.clientWidth;
  holdUntil = performance.now() + 300;
  if (anchor?.section.isConnected) view.scrollTop = anchor.section.offsetTop + anchor.fraction * anchor.section.offsetHeight;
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


// ---- Clicks

view.addEventListener('click', e => {
  const tile = e.target.closest('.tile');
  if (!tile) return;
  const object = objectById(tile.dataset.object);
  if (object === state.object) back();   // the open tile again closes it
  else openObject(object, tile);
});
