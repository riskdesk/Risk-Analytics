// === Common Blackjack Event Listeners ===
import { $ } from '../shared/dom.js';
import { B } from './state.js';
import { imp } from './parser.js';
import { buildFlt, reset } from './filters.js';
import { render } from './rendering.js';
import { expCsv } from '../exports/blackjack-csv.js';
import { expPdf } from '../exports/blackjack-pdf.js';

export function bindBlackjackEvents() {
  if (B.bound) return;
  B.bound = true;

  $('bjImp').onclick = () => $('bjFi').click();
  $('bjFi').onchange = e => {
    if (e.target.files[0]) imp(e.target.files[0]);
    e.target.value = '';
  };
  $('bjRst').onclick = reset;

  const root = $('bjRoot');
  if (!root) return;

  root.addEventListener('click', e => {
    const t = e.target.closest('[data-a]');
    if (!t) return;
    const a = t.dataset.a, v = t.dataset.v;
    if (a === 'cat') { B.cat = v; render(); }
    else if (a === 'pg') { B.pg = Math.max(0, B.pg + +v); render(); }
    else if (a === 'sort') {
      B.sd = B.sk === v ? -B.sd : (v === 'ts' || v === 'pl' || v === 'rid' || v === 'tb' || v === 'dl' ? 1 : -1);
      B.sk = v;
      B.pg = 0;
      render();
    } else if (a === 'open') {
      B.open.has(v) ? B.open.delete(v) : B.open.add(v);
      render();
    } else if (a === 'clr') {
      buildFlt();
      B.pg = 0;
      render();
    } else if (a === 'pdf') {
      expPdf();
    }
  });

  root.addEventListener('change', e => {
    const id = e.target.id || '';
    if (id === 'bjCsv') {
      expCsv(e.target.value);
      e.target.value = '';
      return;
    }
    if (id === 'bjDK') {
      B.dk = e.target.value;
      render();
      return;
    }
    if (id.startsWith('bjf_')) {
      B.F[id.slice(4)] = e.target.value || (id.endsWith('d0') ? B.days[0] : id.endsWith('d1') ? B.days[1] : 'ALL');
      B.pg = 0;
      render();
    }
  });

  root.addEventListener('input', e => {
    if (e.target.id === 'bjQ') {
      B.q = e.target.value;
      B.pg = 0;
      const p = e.target.selectionStart;
      render();
      const q = $('bjQ');
      if (q) {
        q.focus();
        q.setSelectionRange(p, p);
      }
    }
  });
}
