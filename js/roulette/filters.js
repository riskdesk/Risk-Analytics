// === European Roulette Filters, Controls Sync & Reset ===
import { $ } from '../shared/dom.js';
import { eur } from '../shared/formatting.js';
import { hideLoading } from '../shared/loading.js';
import { RState, IMP0, MN, tnm } from './state.js';
import { render } from './rendering.js';
import { resetRounds } from './rounds.js';

export const flt = (skip = '') => {
  const { L, S } = RState;
  return L.filter(l =>
    (skip.includes('t') || S.t === 'ALL' || l.t === S.t) &&
    (skip.includes('y') || S.f === 'ALL' || l.ty === S.f) &&
    (skip.includes('d') || (l.d >= S.d0 && l.d <= S.d1)) &&
    (skip.includes('p') || S.pl === 'ALL' || l.pl === S.pl) &&
    (skip.includes('l') || S.dl === 'ALL' || l.dl === S.dl)
  );
};

export const rdOk = q => {
  const { S } = RState;
  return (S.t === 'ALL' || q.t === S.t) && q.d >= S.d0 && q.d <= S.d1 && (S.pl === 'ALL' || q.pl === S.pl);
};

export function syncControls() {
  const { L, S, DB, HASD } = RState;
  const ts = [...new Set(L.map(l => l.t))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const tb = {};
  L.forEach(l => tb[l.t] = (tb[l.t] || 0) + l.b);
  $('tsel').innerHTML = '<option value="ALL">All tables</option>' + ts.map(t => `<option value="${t}">Table ${t} · ${eur(tb[t])}</option>`).join('');
  $('tsel').value = S.t;
  $('d0').value = S.d0;
  $('d1').value = S.d1;
  $('d0').min = $('d1').min = DB.min;
  $('d0').max = $('d1').max = DB.max;
  const ps = [...new Set(L.map(l => l.pl))];
  $('plw').style.display = ps.length > 1 ? '' : 'none';
  $('psel').innerHTML = '<option value="ALL">All players</option>' + ps.map(p => `<option>${p}</option>`).join('');
  $('psel').value = S.pl;
  $('dlw').style.display = HASD ? '' : 'none';
  if (HASD) {
    const db = {};
    L.forEach(l => db[l.dl] = (db[l.dl] || 0) + l.b);
    $('dsel').innerHTML = '<option value="ALL">All dealers</option>' + Object.keys(db).sort((a, b) => db[b] - db[a]).map(k => `<option value="${k}">Dealer ${k} · ${eur(db[k])}</option>`).join('');
    $('dsel').value = S.dl;
  }
  $('hmo').value = S.hmo;
  $('hmm').value = S.hmm;
  document.querySelectorAll('#pre button').forEach(b => {
    const p = b.dataset.pre;
    const d1 = DB.max;
    const d0 = p === 'all' ? DB.min : (() => {
      const d = new Date(Date.parse(DB.max) - (+p - 1) * 864e5).toISOString().slice(0, 10);
      return d < DB.min ? DB.min : d;
    })();
    b.classList.toggle('on', S.d0 === d0 && S.d1 === d1);
  });
  document.querySelectorAll('#mseg button').forEach(b => b.classList.toggle('on', b.dataset.m === S.m));
}

export function preset(p) {
  const { S, DB } = RState;
  if (p === 'all') {
    S.d0 = DB.min;
    S.d1 = DB.max;
  } else {
    S.d1 = DB.max;
    const d = new Date(Date.parse(DB.max) - (+p - 1) * 864e5).toISOString().slice(0, 10);
    S.d0 = d < DB.min ? DB.min : d;
  }
  render();
}

// Clears every filter but keeps the imported data
export function clearFilters() {
  const { S, DB } = RState;
  Object.assign(S, { t: 'ALL', f: 'ALL', d0: DB.min, d1: DB.max, pl: 'ALL', dl: 'ALL', sel: null });
  resetRounds();
  render();
}

export function resetAll() {
  RState.RAW = null;
  RState.FILEI = {};
  RState.L = [];
  RState.PM = {};
  RState.RD = [];
  RState.HASD = false;
  RState.SORT = {};
  resetRounds();
  RState.S = { t: 'ALL', f: 'ALL', m: 'B', d0: '', d1: '', pl: 'ALL', dl: 'ALL', sel: null, hmo: 'z', hmm: 'w' };
  RState.DB = { min: '', max: '' };
  RState.V = {};
  RState.VALH = '';
  if ($('val')) $('val').innerHTML = '';
  hideLoading();
  if ($('tip')) $('tip').style.display = 'none';
  if ($('imp')) $('imp').textContent = IMP0;
  render();
  scrollTo({ top: 0, behavior: 'smooth' });
}

export function filtText() {
  const { S, DB, HASD } = RState;
  return [
    ['Table', S.t === 'ALL' ? 'All tables' : 'Table ' + S.t],
    ['Dealer', !HASD ? 'Not in file' : S.dl === 'ALL' ? 'All dealers' : 'Dealer ' + S.dl],
    ['Date range', S.d0 === DB.min && S.d1 === DB.max ? `All data (${DB.min} to ${DB.max})` : `${S.d0} to ${S.d1}`],
    ['Player', S.pl === 'ALL' ? 'All players' : 'Player ' + S.pl],
    ['Bet type', S.f === 'ALL' ? 'All bet types' : tnm(S.f)],
    ['Wheel metric', MN[S.m]]
  ];
}
