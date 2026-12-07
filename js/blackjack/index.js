// === Common Blackjack Module Entry Point ===
import { B } from './state.js';
import { parse, imp } from './parser.js';
import { compute } from './calculations.js';
import { buildFlt } from './filters.js';
import { render } from './rendering.js';
import { bindBlackjackEvents } from './events.js';
import { expCsv } from '../exports/blackjack-csv.js';

export function initBlackjackModule() {
  bindBlackjackEvents();
  window.bjImport = imp;
  window.BJ = { B, parse, compute, render, buildFlt, imp, expCsv };
}

export { imp as importBlackjackFile };
