// === European Roulette Module Entry Point ===
import { bindRouletteEvents } from './events.js';
import { importFile } from './parser.js';

export function initRouletteModule() {
  bindRouletteEvents();
}

export { importFile as importRouletteFile };
