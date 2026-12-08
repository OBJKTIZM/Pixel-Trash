// The library on a phone (backlog, phase 3). The layout is phone.css; this is what a phone needs from a script.
//
// The place: two rows at the top that say where you are in the gallery, the group over the category. The
// one you are in is lit and slid to the left edge, so the top reads as the place, and the others wait faint
// to the right: swipe a row and tap one to go there. As the gallery scrolls into the next category, or the
// next group, the rows glide along. On a phone the gallery has no headings of its own: these rows are them.
// The owner's pick, option F of mockups/phone-groups.html (2026-12-07).
//
// An open object's peek, on a phone, is the whole screen and has no full page (phone.css; full-page.js asks
// `phone` before opening one). If the window narrows to a phone while the full page is open, it closes.
import { groups, escapeHtml } from './catalog.js';
import { state, el, phone } from './state.js';
import { glide } from './util.js';
import { goToGroup } from './group-list.js';
import { renderGallery, cancelRender, glideToCategory } from './gallery.js';
import { closeObject } from './object.js';
import { back } from './route.js';

export { phone };

const place = document.createElement('nav');
place.className = 'phone-place';
place.setAttribute('aria-label', 'Where you are');
place.innerHTML = `<div class="phone-groups">${groups.map(group => `<button data-group="${group.id}">${escapeHtml(group.name)}</button>`).join('')}</div><div class="phone-categories"></div>`;
el.app.prepend(place);

const groupRow = place.firstElementChild;
const categoryRow = place.lastElementChild;

const showPlace = () => { place.hidden = !phone.matches; shown = ''; fitAboveKeyboard(); };
let shown = '';   // the group and category the rows were last set for
phone.addEventListener('change', showPlace);
phone.addEventListener('change', () => { if (phone.matches && state.fullOpen) back(); });   // no full page on a phone: back to the peek


// ---- The keyboard
// A phone's keyboard covers the bottom of the page, where the search is. An iPhone doesn't shrink the page for
// it: it slides the whole page up to keep the search in sight, and the place rows go off the top (found on a
// phone, 2026-12-07). So while the keyboard is up, the page is fitted to what is left above it: phone.css
// sizes and places the body by --phone-height and --phone-top, the part of the screen still seen.
// Android's Chrome is asked to shrink the page itself (interactive-widget in index.html's viewport).

const seen = window.visualViewport;
const root = document.documentElement;

function fitAboveKeyboard() {
  const keyboard = seen && phone.matches && innerHeight - seen.height > 80;   // less is the address bar coming and going
  if (keyboard) {
    root.style.setProperty('--phone-height', `${seen.height}px`);
    root.style.setProperty('--phone-top', `${seen.offsetTop}px`);
  } else {
    root.style.removeProperty('--phone-height');
    root.style.removeProperty('--phone-top');
  }
}

seen?.addEventListener('resize', fitAboveKeyboard);
seen?.addEventListener('scroll', fitAboveKeyboard);
showPlace();

// Slide a row so this word starts at the page's left margin.
function toLeft(row, word, instant) {
  if (!word) return;
  const margin = parseFloat(getComputedStyle(row).paddingLeft) || 0;
  const left = row.scrollLeft + word.getBoundingClientRect().left - row.getBoundingClientRect().left - margin;
  row.scrollTo({ left, behavior: instant ? 'instant' : glide() });
}

// Each frame (js/main.js): keep the rows on the gallery's place. Only does anything when the place changes.
export function tickPlace() {
  if (place.hidden || !state.group) return;
  const group = state.group, category = state.category;
  const now = `${group.id}/${category?.id || ''}`;
  if (now === shown) return;
  const first = !shown;
  const newGroup = shown.split('/')[0] !== group.id;
  shown = now;

  if (newGroup) {
    categoryRow.innerHTML = group.categories.map(each => `<button data-category="${each.id}">${escapeHtml(each.name)}</button>`).join('');
    categoryRow.scrollLeft = 0;
  }
  for (const button of groupRow.children) button.classList.toggle('on', button.dataset.group === group.id);
  for (const button of categoryRow.children) button.classList.toggle('on', button.dataset.category === category?.id);
  toLeft(groupRow, groupRow.querySelector('.on'), first);
  toLeft(categoryRow, categoryRow.querySelector('.on') || categoryRow.firstElementChild, first || newGroup);
}

// A tap on a group goes to its start, as the list does on a computer; on a category, the gallery glides to it.
place.addEventListener('click', e => {
  const button = e.target.closest('button');
  if (!button) return;
  if (button.dataset.group) {
    const group = groups.find(each => each.id === button.dataset.group);
    if (!group) return;
    if (state.object) closeObject(true);
    state.group = group;
    state.category = null;
    goToGroup(group, true);
    cancelRender();
    renderGallery();
  } else if (button.dataset.category) {
    if (state.object) closeObject(true);
    glideToCategory(button.dataset.category);
  }
});
