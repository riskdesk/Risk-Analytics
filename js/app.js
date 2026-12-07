// === Main Application Entry Point ===
import { initNavigation } from './navigation.js';
import { selectModule, initGlobalDragDrop, preloadAllFragments } from './router.js';

async function initApp() {
  initNavigation(selectModule);
  initGlobalDragDrop();
  await preloadAllFragments();
  await selectModule('pa-roulette-eu');
}

initApp();
