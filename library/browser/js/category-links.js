// The chosen group's categories, as links under its word, with a line beside them that fills as the
// gallery scrolls through the group. They come in as the rest of the list fades out, and travel with the
// words when the group changes.
import { state, list, el, searching } from './state.js';
import { escapeHtml } from './catalog.js';
import { clamp, ease, approach } from './util.js';
import { browse, isBrowsing, watchGallery, glideToCategory } from './gallery.js';
import { onListWheel } from './group-list.js';

const links = el.categoryLinks;
const buttons = () => [...links.querySelectorAll('button')];

let linksFor = null;    // the group the links are showing
let swapping = false;   // one group's links are leaving so the next group's can come in
let direction = 1;      // which way the list last moved
let shown = 0;          // 0 to 1: how far the links have come in
let shift = 0;          // how far they are from their place, in px, while swapping

// Put in the chosen group's links. Done only once the old ones have faded out.
function fill() {
  el.categoryLinksList.innerHTML = state.group.categories.map(category => `<button data-category="${category.id}">${escapeHtml(category.name)}</button>`).join('');
  linksFor = state.group;
  browse.marked = null;
  links.classList.remove('animate');
  links.style.removeProperty('--line-top');
  links.style.removeProperty('--progress');
  watchGallery();
}

// Fill the links at once, without waiting for a fade, as when a search closes.
export function showLinksNow() {
  if (state.group && isBrowsing()) fill();
}

// The view is being built again: the links belong to no group until they are filled.
export function forgetLinks(empty) {
  if (empty) el.categoryLinksList.innerHTML = '';
  linksFor = null;
  swapping = false;
}

// Mark the link of the category in view, and set the ends of the line beside the links.
export function markLink(categoryId) {
  const all = buttons();
  all.forEach(button => button.classList.toggle('on', button.dataset.category === categoryId));
  if (!all.length) return;
  const first = all[0], last = all[all.length - 1];
  if (links.style.getPropertyValue('--line-top')) requestAnimationFrame(() => links.classList.add('animate'));   // no growing on the first placing
  links.style.setProperty('--line-top', (first.offsetTop + 9) + 'px');
  links.style.setProperty('--line-bottom', (last.offsetTop + last.offsetHeight - 9) + 'px');
}

// How far the gallery has scrolled through the group, as a point on the line beside the links.
// "section" is the category at the top of the gallery, and y is where the gallery is scrolled to.
export function showProgress(section, y) {
  const all = buttons();
  const sections = browse.sections;
  const i = sections.indexOf(section);
  if (!section || !all[i] || !browse.block) return;
  if (linksFor?.id !== browse.block.dataset.group) return;   // the links are for another group, for a moment, while the gallery catches up

  // A category is done when the next one reaches the top; the last one, as the next group comes up.
  const nextSection = sections[i + 1], nextBlock = browse.block.nextElementSibling;
  const end = nextSection ? nextSection.offsetTop
    : nextBlock ? nextBlock.offsetTop - el.gallery.clientHeight * .5
    : section.offsetTop + section.offsetHeight;
  const done = clamp((y - section.offsetTop) / Math.max(1, end - section.offsetTop));

  const middle = button => button.offsetTop + button.offsetHeight / 2;
  const from = middle(all[i]);
  const to = all[i + 1] ? middle(all[i + 1]) : all[i].offsetTop + all[i].offsetHeight - 6;
  links.style.setProperty('--progress', (from + (to - from) * done) + 'px');
}

// One frame: the links come in with the curtain, as the rest of the list fades out, once the word is nearly
// on the line. A new group's links are put in only once the old ones have gone. They travel with the words:
// out the way the old word goes, and in from where the new one comes, while it is still arriving.
export function tickLinks(dt) {
  const group = state.group;
  if (list.target !== list.position) direction = Math.sign(list.target - list.position);
  if (linksFor && linksFor !== group) swapping = true;
  if (group && !searching() && linksFor !== group && shown < .03 && isBrowsing()) fill();

  const settled = Math.abs(list.target - list.position) < list.rowHeight * (swapping ? .45 : .08);
  const ready = !searching() && !!group && list.wakeTo === 0 && !list.dragging && linksFor === group && settled;
  const goal = ready ? clamp(1 - list.wake * 1.4) : 0;
  if (shown !== goal) {
    shown = approach(shown, goal, dt, goal > shown ? (swapping ? 16 : 10) : 24, .004);
    links.style.setProperty('--shown', ease(shown).toFixed(3));
  }
  if (swapping && linksFor === group && shown === 1) swapping = false;

  const newShift = swapping ? (linksFor === group ? 1 : -1) * direction * (1 - ease(shown)) * list.rowHeight * .4 : 0;
  if (newShift !== shift) {
    shift = newShift;
    links.style.setProperty('--shift', shift.toFixed(1) + 'px');
  }
  if (links.classList.contains('on') !== shown > .5) links.classList.toggle('on', shown > .5);   // clickable once mostly in
}

links.addEventListener('click', e => {
  const button = e.target.closest('[data-category]');
  if (button) glideToCategory(button.dataset.category);
});

// The links sit over the list: scrolling on them turns it too.
links.addEventListener('wheel', onListWheel, { passive: false });
