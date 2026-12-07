// === Common Blackjack Filters, Filter Chips & Reset ===
import { $, esc } from '../shared/dom.js';
import { CATS, B, F0 } from './state.js';

export function view() {
  const F = B.F;
  return B.L.filter(l =>
    (!F.d0 || l.day >= F.d0) &&
    (!F.d1 || l.day <= F.d1) &&
    (F.pl === 'ALL' || l.pl === F.pl) &&
    (F.tb === 'ALL' || l.tb === F.tb) &&
    (F.dl === 'ALL' || l.dl === F.dl) &&
    (F.gt === 'ALL' || l.gt === F.gt) &&
    (F.cat === 'ALL' || l.cat === F.cat) &&
    (F.pos === 'ALL' || l.pos === F.pos) &&
    (F.cu === 'ALL' || l.cu === F.cu)
  );
}

const opts = (a, all) => '<option value="ALL">' + all + '</option>' + a.map(v => '<option value="' + esc(v) + '">' + esc(v) + '</option>').join('');
const srt = a => [...new Set(a)].sort((x, y) => String(x).localeCompare(String(y), undefined, { numeric: true }));

export function buildFlt() {
  const L = B.L, days = srt(L.map(l => l.day));
  const sl = (id, lab, vals, all, show) => show === false ? '' : '<label class="sel">' + lab + ' <select id="bjf_' + id + '">' + opts(vals, all) + '</select></label>';
  $('bjFlt').innerHTML = '<div class="row"><label class="sel">From <input type="date" id="bjf_d0" min="' + days[0] + '" max="' + days[days.length - 1] + '" value="' + days[0] + '"></label><label class="sel">To <input type="date" id="bjf_d1" min="' + days[0] + '" max="' + days[days.length - 1] + '" value="' + days[days.length - 1] + '"></label>' +
    sl('pl', 'Player', srt(L.map(l => l.pl)), 'All players', B.has.pl) +
    sl('tb', 'Table', srt(L.map(l => l.tb)), 'All tables') +
    sl('dl', 'Dealer', srt(L.map(l => l.dl)), 'All dealers', B.has.dl) +
    sl('gt', 'Game type', srt(L.map(l => l.gt)), 'All game types', B.has.gt) +
    sl('cat', 'Category', CATS.concat(L.some(l => l.cat === 'Other') ? ['Other'] : []), 'All categories') +
    sl('pos', 'Position', srt(L.map(l => l.pos)), 'All positions') +
    sl('cu', 'Currency', srt(L.map(l => l.cu)), 'All currencies', B.has.cu) +
    '</div><div class="row"><div class="chips" id="bjChips"></div></div><div class="row act-row"><button class="chip" data-a="clr">Clear filters</button><button class="chip prim" data-a="pdf">⬇ Export PDF</button><select id="bjCsv" class="chip prim" style="padding:7px 13px"><option value="">⬇ Export CSV…</option><option value="rec">Filtered betting records</option><option value="rnd">Round-level summaries</option><option value="dlr">Dealer analysis</option><option value="tbl">Table comparison</option><option value="cat">Bet category breakdown</option><option value="kpi">KPI summary</option></select></div>';
  B.F = F0();
  B.F.d0 = days[0];
  B.F.d1 = days[days.length - 1];
  B.days = [days[0], days[days.length - 1]];
}

export function fchips() {
  const F = B.F, a = [];
  if (F.d0 !== B.days[0] || F.d1 !== B.days[1]) a.push('Dates ' + F.d0 + ' → ' + F.d1);
  [['pl', 'Player'], ['tb', 'Table'], ['dl', 'Dealer'], ['gt', 'Game'], ['cat', 'Category'], ['pos', 'Position'], ['cu', 'Currency']].forEach(([k, n]) => {
    if (F[k] !== 'ALL') a.push(n + ': ' + F[k]);
  });
  $('bjChips').innerHTML = a.length ? a.map(x => '<span class="chip on">' + esc(x) + '</span>').join('') : '<span class="mut">No filters applied: all imported records.</span>';
}

export const ftxt = () => {
  const F = B.F;
  return [
    ['Period', F.d0 + ' to ' + F.d1],
    ['Player', F.pl === 'ALL' ? 'All' : F.pl],
    ['Table', F.tb === 'ALL' ? 'All' : F.tb],
    ['Dealer', F.dl === 'ALL' ? 'All' : F.dl],
    ['Game type', F.gt === 'ALL' ? 'All' : F.gt],
    ['Category', F.cat === 'ALL' ? 'All' : F.cat],
    ['Position', F.pos === 'ALL' ? 'All' : F.pos],
    ['Currency', F.cu === 'ALL' ? 'All' : F.cu]
  ];
};

export function reset() {
  B.L = [];
  B.A = null;
  if ($('bjApp')) $('bjApp').style.display = 'none';
  if ($('bjEmpty')) $('bjEmpty').style.display = '';
  if ($('bjMsg')) $('bjMsg').textContent = 'Nothing is preloaded: every figure is calculated from the file you upload.';
}
