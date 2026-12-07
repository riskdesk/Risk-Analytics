// === Navigation Hierarchy, Icons & Sidebar Rendering ===
import { $ } from './shared/dom.js';

export const SVG_CHEV = '<svg class="rat-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';

export const ICONS = {
  players: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  tables: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="9" x2="9" y2="21"/></svg>',
  checkbox: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  roulette: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><line x1="12" y1="3" x2="12" y2="8"/><line x1="12" y1="16" x2="12" y2="21"/><line x1="3" y1="12" x2="8" y2="12"/><line x1="16" y1="12" x2="21" y2="12"/></svg>',
  blackjack: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="4" width="11" height="15" rx="2"/><path d="M9 2h10a2 2 0 0 1 2 2v13"/></svg>',
  baccarat: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><polygon points="12 3 20 12 12 21 4 12 12 3"/></svg>',
  wheel: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><line x1="12" y1="3" x2="12" y2="10"/><line x1="19.8" y1="7.5" x2="13.7" y2="11"/><line x1="19.8" y1="16.5" x2="13.7" y2="13"/><line x1="12" y1="21" x2="12" y2="14"/><line x1="4.2" y1="16.5" x2="10.3" y2="13"/><line x1="4.2" y1="7.5" x2="10.3" y2="11"/></svg>',
  sicbo: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1" fill="currentColor"/></svg>',
  bacbo: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="8" height="8" rx="1.5"/><rect x="13" y="11" width="8" height="8" rx="1.5"/></svg>',
  dragontiger: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>',
  football: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><polygon points="12 8 15.5 10.5 14 14.5 10 14.5 8.5 10.5"/></svg>'
};

export const NAV_TREE = [
  {
    id: 'pa', label: 'Player Analyses', icon: 'players',
    children: [
      {
        id: 'pa-roulette', label: 'Roulette', icon: 'roulette',
        children: [
          { id: 'pa-roulette-eu', label: 'European Roulette', live: true },
          { id: 'pa-roulette-us', label: 'American Roulette' },
          { id: 'pa-roulette-mp', label: 'Multiplayer Roulette' }
        ]
      },
      {
        id: 'pa-blackjack', label: 'Blackjack', icon: 'blackjack',
        children: [
          { id: 'pa-bj-common', label: 'Common Blackjack', live: true },
          { id: 'pa-bj-ultimate', label: 'Ultimate Blackjack' }
        ]
      },
      { id: 'pa-baccarat', label: 'Baccarat', icon: 'baccarat' },
      {
        id: 'pa-wheel', label: 'Wheel', icon: 'wheel',
        children: [
          { id: 'pa-wheel-golden', label: 'Golden Wheel' },
          { id: 'pa-wheel-ra', label: 'Land of Ra' }
        ]
      },
      { id: 'pa-sicbo', label: 'Sic Bo', icon: 'sicbo' },
      { id: 'pa-bacbo', label: 'Bac Bo', icon: 'bacbo' },
      { id: 'pa-dragontiger', label: 'Dragon Tiger', icon: 'dragontiger' },
      { id: 'pa-football', label: 'Football Duel', icon: 'football' }
    ]
  },
  {
    id: 'ta', label: 'Table Analysis', icon: 'tables',
    children: [
      {
        id: 'ta-roulette', label: 'Roulette', icon: 'roulette',
        children: [
          { id: 'ta-roulette-eu', label: 'European Roulette' },
          { id: 'ta-roulette-us', label: 'American Roulette' },
          { id: 'ta-roulette-mp', label: 'Multiplayer Roulette' }
        ]
      },
      {
        id: 'ta-wheel', label: 'Wheel', icon: 'wheel',
        children: [
          { id: 'ta-wheel-golden', label: 'Golden Wheel' },
          { id: 'ta-wheel-ra', label: 'Land of Ra' }
        ]
      }
    ]
  },
  { id: 'checkbox', label: 'Checkbox', icon: 'checkbox', standalone: true }
];

export const OPEN_GROUPS = new Set(['pa', 'pa-roulette']);
export const META = {};

function indexTree(nodes, trail = []) {
  for (const n of nodes) {
    const path = [...trail, n.label];
    META[n.id] = { ...n, path };
    if (n.children) indexTree(n.children, path);
  }
}
indexTree(NAV_TREE);

let activeId = 'pa-roulette-eu';

export function getActiveId() {
  return activeId;
}

export function setActiveId(id) {
  activeId = id;
}

export function renderNav() {
  const nav = $('ratNav');
  if (!nav) return;
  let html = '';
  for (const sec of NAV_TREE) {
    if (sec.standalone) {
      const isAct = activeId === sec.id;
      html += `<div class="rat-sec">
        <button type="button" class="rat-sec-btn ${isAct ? 'has-act' : ''}" style="${isAct ? 'background:var(--sb-act);color:var(--acc)' : ''}" data-nav-leaf="${sec.id}" title="${sec.label}">
          <span class="rat-ico">${ICONS[sec.icon]}</span>
          <span class="rat-lbl">${sec.label}</span>
        </button>
      </div>`;
      continue;
    }
    const secOpen = OPEN_GROUPS.has(sec.id);
    const secHasAct = META[activeId] && META[activeId].path[0] === sec.label;
    html += `<div class="rat-sec ${secOpen ? 'open' : ''}">
      <button type="button" class="rat-sec-btn ${secHasAct ? 'has-act' : ''}" data-nav-tog="${sec.id}" title="${sec.label}">
        <span class="rat-ico">${ICONS[sec.icon]}</span>
        <span class="rat-lbl">${sec.label}</span>
        ${SVG_CHEV}
      </button>
      <div class="rat-sublist"><div class="rat-sublist-in rat-l2">`;
    for (const cat of sec.children) {
      if (cat.children) {
        const catOpen = OPEN_GROUPS.has(cat.id);
        const catHasAct = META[activeId] && META[activeId].path[0] === sec.label && META[activeId].path[1] === cat.label;
        html += `<div class="${catOpen ? 'open' : ''}">
          <button type="button" class="rat-item ${catHasAct ? 'has-act' : ''}" data-nav-tog="${cat.id}">
            <span class="rat-ico">${ICONS[cat.icon]}</span>
            <span class="rat-lbl">${cat.label}</span>
            ${SVG_CHEV}
          </button>
          <div class="rat-sublist"><div class="rat-sublist-in rat-l3">`;
        for (const leaf of cat.children) {
          const on = activeId === leaf.id;
          html += `<button type="button" class="rat-item ${on ? 'on' : ''}" data-nav-leaf="${leaf.id}">
            <span class="rat-lbl">${leaf.label}</span>
            ${leaf.live ? '<span class="rat-badge">Live</span>' : ''}
          </button>`;
        }
        html += `</div></div></div>`;
      } else {
        const on = activeId === cat.id;
        html += `<button type="button" class="rat-item ${on ? 'on' : ''}" data-nav-leaf="${cat.id}">
          <span class="rat-ico">${ICONS[cat.icon]}</span>
          <span class="rat-lbl">${cat.label}</span>
        </button>`;
      }
    }
    html += `</div></div></div>`;
  }
  nav.innerHTML = html;
}

export function initNavigation(onSelectLeaf) {
  document.addEventListener('click', e => {
    const tog = e.target.closest('[data-nav-tog]');
    if (tog) {
      const id = tog.dataset.navTog;
      if ($('ratShell').classList.contains('sb-col') && innerWidth > 860) {
        $('ratShell').classList.remove('sb-col');
        OPEN_GROUPS.add(id);
      } else {
        OPEN_GROUPS.has(id) ? OPEN_GROUPS.delete(id) : OPEN_GROUPS.add(id);
      }
      renderNav();
      return;
    }
    const leaf = e.target.closest('[data-nav-leaf]');
    if (leaf) {
      onSelectLeaf(leaf.dataset.navLeaf);
    }
  });

  $('ratTog').onclick = () => {
    const sh = $('ratShell');
    if (innerWidth <= 860) {
      sh.classList.remove('sb-open');
    } else {
      sh.classList.toggle('sb-col');
      const svg = $('ratTog').querySelector('svg');
      if (svg) svg.style.transform = sh.classList.contains('sb-col') ? 'rotate(180deg)' : '';
    }
  };
  $('ratMbtn').onclick = () => $('ratShell').classList.add('sb-open');
  $('ratBack').onclick = () => $('ratShell').classList.remove('sb-open');

  renderNav();
}
