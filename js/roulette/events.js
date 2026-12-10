// === European Roulette Event Listeners & Tooltip ===
import { $ } from '../shared/dom.js';
import { eur, sg, pct } from '../shared/formatting.js';
import { handleSortClick } from '../components.js';
import { TYPES, cname, RState } from './state.js';
import { importFile } from './parser.js';
import { preset, resetAll, clearFilters } from './filters.js';
import { render } from './rendering.js';
import { exportPDF } from '../exports/roulette-pdf.js';
import { exportXLSX } from '../exports/roulette-excel.js';

export function bindRouletteEvents() {
  if (RState.bound) return;
  RState.bound = true;

  $('impbtn').onclick = () => $('fi').click();
  $('fi').onchange = e => {
    if (e.target.files[0]) importFile(e.target.files[0]);
    e.target.value = '';
  };
  $('tsel').onchange = e => {
    RState.S.t = e.target.value;
    RState.S.sel = null;
    render();
  };
  $('psel').onchange = e => {
    RState.S.pl = e.target.value;
    render();
  };
  $('dsel').onchange = e => {
    RState.S.dl = e.target.value;
    render();
  };
  $('hmo').onchange = e => {
    RState.S.hmo = e.target.value;
    render();
  };
  $('hmm').onchange = e => {
    RState.S.hmm = e.target.value;
    render();
  };
  $('rstbtn').onclick = resetAll;
  $('clrbtn').onclick = clearFilters;
  $('expPdf').onclick = exportPDF;
  $('expXls').onclick = exportXLSX;
  $('d0').onchange = e => {
    RState.S.d0 = e.target.value || RState.DB.min;
    render();
  };
  $('d1').onchange = e => {
    RState.S.d1 = e.target.value || RState.DB.max;
    render();
  };

  const euroRoot = $('ratViewEuro');
  if (euroRoot) {
    euroRoot.addEventListener('click', e => {
      let c;
      const q = s => c = e.target.closest(s);
      if (q('.sb')) { handleSortClick(c, RState.SORT); return; }
      if (q('[data-pre]')) { preset(c.dataset.pre); return; }
      if (q('[data-dl]')) { RState.S.dl = RState.S.dl === c.dataset.dl ? 'ALL' : c.dataset.dl; render(); return; }
      if (q('[data-m]')) { RState.S.m = c.dataset.m; render(); return; }
      if (q('[data-f]')) { RState.S.f = c.dataset.f; render(); return; }
      if (q('[data-t]')) {
        RState.S.t = c.dataset.t;
        RState.S.sel = null;
        render();
        if (c.tagName === 'TR') scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (q('[data-n]')) { RState.S.sel = +c.dataset.n; render(); }
    });
  }

  document.addEventListener('mousemove', e => {
    const tip = $('tip');
    if (!tip) return;
    const g = e.target.closest && e.target.closest('.seg');
    if (!g || !RState.V.A) {
      tip.style.display = 'none';
      return;
    }
    const { S, V } = RState;
    const n = +g.dataset.n, mi = g.closest('.mini'), k = mi ? mi.dataset.f : null, src = mi ? (k === 'ALL' ? V.AB : V.TY[k]) : V.A, tn = x => TYPES.find(y => y[0] === x)[1];
    tip.innerHTML = `<b>${n}</b> · ${cname(n)}<br>Bet ${eur(src.B[n])}<br>Win ${eur(src.W[n])}<br>Net ${sg(src.N[n])} · RTP ${pct(src.W[n], src.B[n])}` +
      (mi ? '' : '<hr style="border:0;border-top:1px solid #333">' + Object.keys(V.TY).map(x => `${tn(x)}: ${S.m === 'N' ? sg(V.TY[x].N[n]) : eur(V.TY[x][S.m][n])}`).join('<br>'));
    tip.style.display = 'block';
    tip.style.left = Math.min(e.clientX + 14, innerWidth - 270) + 'px';
    tip.style.top = (e.clientY + 14) + 'px';
  });
}
