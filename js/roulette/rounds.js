// === European Roulette Round-by-round analysis ===
import { $, esc } from '../shared/dom.js';
import { eur, sg, cls, fi } from '../shared/formatting.js';
import { TYPES, TC, RState } from './state.js';

const PS = 15;
const COLS = [['Straight','Straight'],['Split','Split'],['Street','Street'],['Corner','Corner'],['Line','Six Line'],['Column','Column'],['Dozen','Dozen'],['Even','Even']];
const TEXT = ['ts','pl','rid','tb','dl'];
let V, lines = [], sig = '';
export const resetRounds = () => {
  V = { q: '', pg: 0, sk: 'net', sd: -1, open: new Set() };
  if ($('rrQ')) $('rrQ').value = '';
};
resetRounds();

// One row per player per table round
function build() {
  const M = new Map();
  for (const l of lines) {
    const k = [l.t, l.r, l.pl].join('|');
    let o = M.get(k);
    if (!o) M.set(k, o = { k, ts: l.ts, pl: l.pl, rid: String(l.r), tb: l.t, dl: l.dl, bet: 0, win: 0, net: 0, ls: [] });
    const c = COLS.some(x => x[0] === l.ty) ? l.ty : 'Rest';
    o[c] = (o[c] || 0) + l.b;
    o.bet += l.b;
    o.win += l.w;
    o.net += l.nt;
    o.ls.push(l);
  }
  return [...M.values()];
}

function draw() {
  const all = build(), q = V.q.toLowerCase();
  const cols = all.some(r => r.Rest !== undefined) ? [...COLS, ['Rest','Other']] : COLS;
  const val = r => TEXT.includes(V.sk) ? r[V.sk] : r[V.sk] || 0;
  const RR = all.filter(r => !q || [r.rid, r.pl, r.tb, r.dl, r.ts].join(' ').toLowerCase().includes(q))
    .sort((a, b) => {
      const x = val(a), y = val(b);
      return (typeof x === 'string' ? x.localeCompare(y, undefined, { numeric: true }) : x - y) * V.sd;
    });
  const np = Math.max(1, Math.ceil(RR.length / PS));
  V.pg = Math.min(V.pg, np - 1);
  const sh = ([k, n]) => `<th data-a="sort" data-v="${k}" style="cursor:pointer">${n}${V.sk === k ? (V.sd > 0 ? ' ▲' : ' ▼') : ''}</th>`;
  const heads = [['ts','Date / Time'],['pl','Player'],['rid','Round ID'],['tb','Table'],['dl','Dealer'], ...cols, ['bet','Total bet'],['win','Total win'],['net','NET']];
  const money = v => `<span class="${cls(v)}">${sg(v)}</span>`;
  let h = '<table><tr>' + heads.map(sh).join('') + '</tr>';
  for (const r of RR.slice(V.pg * PS, (V.pg + 1) * PS)) {
    const o = V.open.has(r.k);
    h += `<tr class="click" data-a="open" data-v="${esc(r.k)}"><td>${o ? '▾' : '▸'} ${esc(r.ts)}</td>` +
      [r.pl, r.rid, r.tb, r.dl].map(x => `<td>${esc(x)}</td>`).join('') +
      cols.map(([k]) => `<td>${r[k] ? eur(r[k]) : '–'}</td>`).join('') +
      `<td>${eur(r.bet)}</td><td>${eur(r.win)}</td><td>${money(r.net)}</td></tr>`;
    if (o) h += `<tr><td colspan="${heads.length}" style="background:var(--zero);text-align:left;white-space:normal">` +
      r.ls.map(l => `<span class="pill" style="background:${TC[l.ty]}" title="${TYPES.find(x => x[0] === l.ty)[1]}">${esc(l.lbl)}</span> ${eur(l.b)} → ${eur(l.w)} (${sg(l.nt)})`).join(' &nbsp; ') + '</td></tr>';
  }
  $('rrT').innerHTML = h + '</table>';
  $('rrN').textContent = `· ${fi(new Set(RR.map(r => r.tb + '|' + r.rid)).size)} rounds · click a row to expand · click a header to sort`;
  $('rrPg').textContent = `Page ${V.pg + 1} / ${np}`;
}

export function renderRounds(cur) {
  const card = $('rrCard');
  if (!card) return;
  lines = cur;
  const S = RState.S, s = [S.t, S.f, S.d0, S.d1, S.pl, S.dl].join('|');
  if (s !== sig) { sig = s; V.pg = 0; }
  card.onclick = e => {
    const t = e.target.closest('[data-a]');
    if (!t) return;
    const { a, v } = t.dataset;
    if (a === 'pg') V.pg = Math.max(0, V.pg + +v);
    else if (a === 'sort') {
      V.sd = V.sk === v ? -V.sd : TEXT.includes(v) ? 1 : -1;
      V.sk = v;
      V.pg = 0;
    } else if (a === 'open') V.open.has(v) ? V.open.delete(v) : V.open.add(v);
    draw();
  };
  $('rrQ').oninput = e => { V.q = e.target.value; V.pg = 0; draw(); };
  draw();
}
