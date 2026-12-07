// === Module Router & Fragment Loader ===
import { $ } from './shared/dom.js';
import { META, setActiveId, renderNav } from './navigation.js';
import { renderUnderConstruction } from './components.js';
import { initRouletteModule, importRouletteFile } from './roulette/index.js';
import { initBlackjackModule, importBlackjackFile } from './blackjack/index.js';

const loadedViews = {
  euro: false,
  bj: false,
  uc: false
};

let currentDropHandler = null;

async function ensureViewFragment(viewKey, containerId, url, initFn) {
  if (loadedViews[viewKey]) return;
  const container = $(containerId);
  if (!container) return;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}`);
  container.innerHTML = await res.text();
  loadedViews[viewKey] = true;
  if (initFn) initFn();
}

export async function selectModule(id) {
  const item = META[id];
  if (!item) return;
  setActiveId(id);

  const euroView = $('ratViewEuro');
  const bjView = $('ratViewBj');
  const ucView = $('ratViewUc');

  // Hide floating tooltip on module switch
  if ($('tip')) $('tip').style.display = 'none';

  if (id === 'pa-bj-common') {
    await ensureViewFragment('bj', 'ratViewBj', 'pages/common-blackjack.html', initBlackjackModule);
    euroView.style.display = 'none';
    ucView.style.display = 'none';
    bjView.style.display = '';
    currentDropHandler = importBlackjackFile;
    window.RAT_DROP = importBlackjackFile;
  } else if (id === 'pa-roulette-eu' || item.live) {
    await ensureViewFragment('euro', 'ratViewEuro', 'pages/european-roulette.html', initRouletteModule);
    euroView.style.display = '';
    ucView.style.display = 'none';
    bjView.style.display = 'none';
    currentDropHandler = importRouletteFile;
    window.RAT_DROP = null;
  } else {
    await ensureViewFragment('uc', 'ratViewUc', 'pages/under-construction.html');
    bjView.style.display = 'none';
    euroView.style.display = 'none';
    ucView.style.display = '';
    currentDropHandler = null;
    window.RAT_DROP = null;
    renderUnderConstruction(item);
  }

  $('ratShell').classList.remove('sb-open');
  renderNav();
}

export function initGlobalDragDrop() {
  window.addEventListener('dragover', e => e.preventDefault());
  window.addEventListener('drop', e => {
    e.preventDefault();
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!f) return;
    if (window.RAT_DROP) {
      window.RAT_DROP(f);
    } else if (currentDropHandler) {
      currentDropHandler(f);
    }
  });
}

export async function preloadAllFragments() {
  await Promise.all([
    ensureViewFragment('euro', 'ratViewEuro', 'pages/european-roulette.html', initRouletteModule),
    ensureViewFragment('bj', 'ratViewBj', 'pages/common-blackjack.html', initBlackjackModule),
    ensureViewFragment('uc', 'ratViewUc', 'pages/under-construction.html')
  ]);
}
