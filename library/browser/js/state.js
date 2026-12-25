// What the page is showing, shared by every part, and the page's fixed elements.

export const state = {
  search: null,      // the current search's result ({terms, matches}), or null while browsing
  hits: null,        // while searching: a Map of each matched object to its match
  group: null,       // the chosen group
  category: null,    // the category in view
  object: null,      // the open object
  openTile: null,    // the tile the open object came from, to go back to
  fullOpen: false,   // the open object's tools are open, beside its picture in the peek (the full page, until 2026-12-11)
  version: null,     // the version the big picture shows: {object, variant, damage, look}, as places in the spec's lists,
                     // and the state chosen in the Shape tab by name (null for the variant's first)
  shapes: {},        // what was changed in the Shape tab, per object id: {variant, sizes, picks, switches} (see shapeOf)
  tints: {},         // the tints chosen in the Texture tab, per object id: {zone: color word}, only those off the default
  baseline: null,    // the baseline the picture shows in the detailed model's place (js/baseline.js), or null
  format: 'GLB',     // the model format chosen on the Export tab
};

// The looping list's motion, in pixels: row j sits on the line when position = j * rowHeight.
export const list = {
  position: 0,
  target: 0,
  rowHeight: 64,
  dragging: false,
  following: false,  // gliding to keep up with the gallery: ignore the groups it passes
  wake: 0,           // 0: only the chosen group shows; 1: the whole list shows
  wakeTo: 0,
};

const byId = id => document.getElementById(id);

export const el = {
  app: byId('app'),
  sidebar: document.querySelector('.sidebar'),
  search: document.querySelector('.search'),
  searchInput: byId('search-input'),
  searchClear: byId('search-clear'),
  groupList: byId('group-list'),
  categoryLinks: byId('category-links'),
  categoryLinksList: byId('category-links-list'),
  matches: byId('matches'),
  matchNames: byId('match-names'),
  pageSettings: byId('page-settings'),
  filter: byId('filter'),
  filterPanel: byId('filter-panel'),
  filterWord: byId('filter-word'),
  filterCount: byId('filter-count'),
  filterClear: byId('filter-clear'),
  gallery: byId('gallery'),
  peek: byId('peek'),
  peekBody: byId('peek-body'),
  fullPage: byId('full-page'),   // the tools' panel in the peek (a page of its own until 2026-12-11, hence its name)
  toolsSearch: byId('tools-search'),
};

export const searching = () => !!state.search;

// A phone, either way up, or a tablet held upright: phone.css is loaded for a narrow window, a touch screen taller
// than it is wide, or one lower than 500 px, a phone on its side (the owner's calls, 2026-12-07; a computer's
// window wider than 700 px stays as it was). The query is in two places:
// here, and the <link> for phone.css in index.html. Change both. The address's ?phone gives the phone's layout
// at any size, for the mock-ups and tests (index.html does the same for phone.css).
export const phone = matchMedia(/[?&]phone(&|=|$)/.test(location.search) ? 'all' : '(max-width: 700px), (pointer: coarse) and (orientation: portrait), (pointer: coarse) and (max-height: 500px)');
