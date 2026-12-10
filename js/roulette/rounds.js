// === European Roulette Round-by-round analysis ===
import { $, esc } from '../shared/dom.js';
import { eur, sg, cls, fi } from '../shared/formatting.js';
import { ORDER, RED, TYPES, TC, RState } from './state.js';

const PS = 15;
const COLS = [['Straight','Straight'],['Split','Split'],['Street','Street'],['Corner','Corner'],['Line','Six Line'],['Column','Column'],['Dozen','Dozen'],['Even','Even']];
const TEXT = ['ts','pl','rid','tb','dl'];
let V, lines = [], sig = '';
export const resetRounds = () => {
  V = { q: '', pg: 0, sk: 'net', sd: -1, metric: 'bet', open: new Set() };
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


function detailWheel(r) {
  const values = Array(37).fill(0);
  const totals = { bet: 0, win: 0, net: 0 };
  let unallocated = { bet: 0, win: 0, net: 0 };
  for (const l of r.ls) {
    totals.bet += l.b;
    totals.win += l.w;
    totals.net += l.nt;
    const p = RState.PM[l.pos];
    if (p && p.n && p.n.length) {
      const share = 1 / p.n.length;
      for (const n of p.n) values[n] += l[V.metric === 'bet' ? 'b' : V.metric === 'win' ? 'w' : 'nt'] * share;
    } else {
      unallocated.bet += l.b;
      unallocated.win += l.w;
      unallocated.net += l.nt;
    }
  }

  const metric = V.metric || 'bet';
  const amount = totals[metric];
  const allocated = values.reduce((a, b) => a + b, 0);
  const max = Math.max(0.01, ...values.map(Math.abs));
  const colour = metric === 'bet' ? '#3b82f6' : metric === 'win' ? '#14b8a6' : null;
  const fmt = v => metric === 'net' ? sg(v) : eur(v);
  const point = (radius, angle) => [260 + radius * Math.sin(angle), 260 - radius * Math.cos(angle)];
  const sector = (inner, outer, a0, a1) => {
    const p1 = point(outer, a0), p2 = point(outer, a1), p3 = point(inner, a1), p4 = point(inner, a0);
    return `M${p1[0].toFixed(2)} ${p1[1].toFixed(2)} A${outer} ${outer} 0 0 1 ${p2[0].toFixed(2)} ${p2[1].toFixed(2)} L${p3[0].toFixed(2)} ${p3[1].toFixed(2)} A${inner} ${inner} 0 0 0 ${p4[0].toFixed(2)} ${p4[1].toFixed(2)} Z`;
  };
  const step = Math.PI * 2 / 37;
  let svg = '<svg class="rr-wheel" viewBox="0 0 520 520" role="img" aria-label="Round roulette wheel showing per-number ' + metric + ' values">';
  svg += '<circle cx="260" cy="260" r="232" fill="none" stroke="var(--line)" stroke-width="1"/>';
  ORDER.forEach((n, i) => {
    const a0 = (i - .5) * step, a1 = (i + .5) * step, mid = i * step;
    const v = values[n], magnitude = Math.abs(v), bar = magnitude ? 78 + magnitude / max * 95 : 78;
    const pocket = n === 0 ? '#159447' : RED.has(n) ? '#d93434' : '#202329';
    const barColour = metric === 'net' ? (v >= 0 ? '#dc4545' : '#3478df') : colour;
    const p = point(218, mid);
    svg += '<path d="' + sector(198, 225, a0, a1) + '" fill="' + pocket + '" stroke="var(--card)" stroke-width="1.5"><title>Number ' + n + ' · ' + fmt(v) + '</title></path>';
    if (magnitude > 0.000001) {
      svg += '<path d="' + sector(78, bar, a0 + .018, a1 - .018) + '" fill="' + barColour + '" opacity=".9"><title>Number ' + n + ' · ' + fmt(v) + '</title></path>';
    }
    svg += '<text x="' + p[0].toFixed(1) + '" y="' + p[1].toFixed(1) + '" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="700" fill="#fff">' + n + '</text>';
  });
  svg += '<circle cx="260" cy="260" r="73" fill="var(--card)" stroke="var(--line)" stroke-width="1.5"/>';
  svg += '<text x="260" y="239" text-anchor="middle" font-size="12" letter-spacing="1.2" fill="var(--mute)">' + (metric === 'bet' ? 'TOTAL BET' : metric === 'win' ? 'TOTAL WIN' : 'TOTAL NET') + '</text>';
  svg += '<text x="260" y="273" text-anchor="middle" font-size="22" font-weight="700" fill="var(--ink)">' + fmt(amount) + '</text>';
  svg += '<text x="260" y="294" text-anchor="middle" font-size="10" fill="var(--mute)">per-round result</text></svg>';

  return '<div class="rr-detail">' +
    '<div class="rr-detail-head"><div><b>Round exposure by roulette number</b><div class="mut">Each bet position is divided equally across the numbers it covers.</div></div>' +
    '<div class="rr-metric-switch">' +
    ['bet','win','net'].map(k => '<button type="button" class="chip ' + (metric === k ? 'prim' : '') + '" data-a="metric" data-v="' + k + '">' + k.toUpperCase() + '</button>').join('') +
    '</div></div>' +
    '<div class="rr-wheel-layout"><div class="rr-wheel-wrap">' + svg + '</div>' +
    '<div class="rr-wheel-summary"><div><span>Total bet</span><b>' + eur(totals.bet) + '</b></div>' +
    '<div><span>Total win</span><b>' + eur(totals.win) + '</b></div>' +
    '<div><span>NET result</span><b class="' + cls(totals.net) + '">' + sg(totals.net) + '</b></div>' +
    '<div><span>Allocated ' + metric + '</span><b>' + fmt(allocated) + '</b></div>' +
    (Math.abs(unallocated[metric]) > 0.000001 ? '<p class="mut rr-unallocated">Unallocated ' + metric + ': ' + fmt(unallocated[metric]) + ' (positions that do not map to roulette numbers).</p>' : '') +
    '</div></div></div>';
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
    if (o) h += '<tr class="rr-detail-row"><td colspan="' + heads.length + '">' + detailWheel(r) + '</td></tr>';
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
    } else if (a === 'open') V.open.has(v) ? V.open.delete(v) : V.open.add(v);\n    else if (a === 'metric') V.metric = v;
    draw();
  };
  $('rrQ').oninput = e => { V.q = e.target.value; V.pg = 0; draw(); };
  draw();
}
