// === European Roulette Round-by-round analysis ===
import { $, esc } from '../shared/dom.js';
import { eur, sg, cls, fi } from '../shared/formatting.js';
import { ORDER, RED, TYPES, RState } from './state.js';

const PS = 15;
export const EVEN_NAMES = ['1–18', 'EVEN', 'RED', 'BLACK', 'ODD', '19–36'];
export const COLS = [['Straight','Straight'],['Split','Split'],['Street','Street'],['Corner','Corner'],['Line','Six Line'],['Column','Column'],['Dozen','Dozen'],['Even','Even']];
const TEXT = ['ts','pl','rid','tb','dl'];
let V, lines = [], sig = '';
export const resetRounds = () => {
  V = { q: '', pg: 0, sk: 'net', sd: -1, metric: 'bet', open: new Set() };
  if ($('rrQ')) $('rrQ').value = '';
};
resetRounds();

// One row per player per table round
function build(src = lines) {
  const M = new Map();
  for (const l of src) {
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

// Used by the PDF / Excel exports: same grouping as the on-screen table, for any set of lines
export const buildRounds = src => build(src);

// Table-board geometry: one entry per original bet position with its board coordinates
export function boardPositions(r, metric = V.metric || 'bet') {
  const groups = new Map();
  for (const l of r.ls) {
    const key = l.pos0 || l.lbl || 'Unknown';
    let g = groups.get(key);
    if (!g) groups.set(key, g = { pos: key, bet: 0, win: 0, net: 0, lines: 0, sample: l });
    g.bet += l.b;
    g.win += l.w;
    g.net += l.nt;
    g.lines++;
  }

  const evenSets = [
    Array.from({ length: 18 }, (_, i) => i + 1),
    Array.from({ length: 18 }, (_, i) => i + 1).filter(n => n % 2 === 0),
    [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36],
    [2,4,6,8,10,11,13,15,17,20,22,24,26,28,29,31,33,35],
    Array.from({ length: 18 }, (_, i) => i + 1).filter(n => n % 2 === 1),
    Array.from({ length: 18 }, (_, i) => i + 19)
  ];
  const coord = n => n === 0 ? { x: .5, y: 1.5 } : { x: 1.5 + Math.floor((n - 1) / 3), y: .5 + ((n - 1) % 3) };

  const positioned = [];
  for (const g of groups.values()) {
    const p = RState.PM[g.sample.pos];
    const nums = p && p.n ? p.n : [];
    let x = null, y = null, kind = p ? p.ty : 'Other';
    if (kind === 'Column' && nums.length) {
      const row = (nums[0] - 1) % 3;
      x = 13.5; y = row + .5;
    } else if (kind === 'Dozen' && nums.length) {
      const first = Math.min(...nums);
      const startCol = Math.floor((first - 1) / 3);
      x = 3 + startCol; y = 3.5;
    } else if (kind === 'Street' && nums.length === 3 && nums.every(n => n > 0 && Math.floor((n - 1) / 3) === Math.floor((nums[0] - 1) / 3))) {
      x = 1 + Math.floor((nums[0] - 1) / 3); y = 1.5;
    } else if (kind === 'Even' && nums.length) {
      const sig = nums.slice().sort((a,b) => a-b).join(',');
      const idx = evenSets.findIndex(a => a.join(',') === sig);
      if (idx >= 0) { x = 2 + idx * 2; y = 4.5; }
    } else if (nums.length) {
      const pts = nums.map(coord);
      x = pts.reduce((s,p0) => s + p0.x, 0) / pts.length;
      y = pts.reduce((s,p0) => s + p0.y, 0) / pts.length;
    }
    if (x !== null && y !== null) positioned.push({ ...g, x, y, kind });
  }

  const max = Math.max(.01, ...positioned.map(g => Math.abs(g[metric])));
  return { positioned, max, metric };
}

// Chip label, e.g. €1.2k, €350, €12.5, €0.50
export const boardChipText = v => {
  const a = Math.abs(v);
  const body = a >= 1000 ? (a / 1000).toFixed(a >= 10000 ? 0 : 1) + 'k' : a >= 100 ? Math.round(a).toString() : a >= 10 ? a.toFixed(1) : a.toFixed(2);
  return (v < 0 ? '−' : '') + '€' + body;
};

function detailTableBoard(r) {
  const { positioned, max, metric } = boardPositions(r, V.metric || 'bet');
  const valueOf = g => g[metric];
  const chipText = boardChipText;

  let chips = '';
  positioned.forEach(g => {
    const v = valueOf(g), d = 19 + 6 * Math.sqrt(Math.abs(v) / max);
    const state = Math.abs(v) < .000001 ? 'zero' : metric === 'net' ? (v > 0 ? 'positive' : 'negative') : 'active';
    chips += '<span class="rr-table-chip ' + metric + ' ' + state + '" style="left:' + (g.x / 14 * 100).toFixed(3) + '%;top:' + (g.y / 5 * 100).toFixed(3) + '%;width:' + d.toFixed(1) + 'px;height:' + d.toFixed(1) + 'px" title="' +
      esc(g.pos + ' · ' + metric.toUpperCase() + ': ' + eur(v) + ' · ' + g.lines + ' line(s)') + '">' + chipText(v) + '</span>';
  });

  let cells = '<div class="rr-board-zero" style="grid-column:1;grid-row:1 / span 3">0</div>';
  for (let n = 1; n <= 36; n++) {
    const col = Math.floor((n - 1) / 3), row = (n - 1) % 3;
    const bg = RED.has(n) ? '#c92f38' : '#20232d';
    cells += '<div class="rr-board-number" style="grid-column:' + (col + 2) + ';grid-row:' + (row + 1) + ';background:' + bg + '">' + n + '</div>';
  }
  for (let row = 0; row < 3; row++) {
    cells += '<div class="rr-board-2to1" style="grid-column:14;grid-row:' + (row + 1) + '">2 to 1</div>';
  }
  ['FIRST DOZEN','SECOND DOZEN','THIRD DOZEN'].forEach((label,i) => {
    cells += '<div class="rr-board-dozen" style="grid-column:' + (2 + i * 4) + ' / span 4;grid-row:4">' + label + '</div>';
  });
  EVEN_NAMES.forEach((label,i) => {
    const content = i === 2 ? '<span class="rr-red-diamond">◆</span>' : i === 3 ? '<span class="rr-black-diamond">◆</span>' : label;
    cells += '<div class="rr-board-even" style="grid-column:' + (2 + i * 2) + ' / span 2;grid-row:5">' + content + '</div>';
  });
  return '<div class="rr-board-scroll"><div class="rr-board">' + cells + '<div class="rr-board-chip-layer">' + chips + '</div></div></div>';
}

// Per-number values of one round (multi-number bets split equally over the numbers they cover)
export function wheelValues(r, metric = V.metric || 'bet') {
  const values = Array(37).fill(0);
  const totals = { bet: 0, win: 0, net: 0 };
  const unallocated = { bet: 0, win: 0, net: 0 };
  const key = metric === 'bet' ? 'b' : metric === 'win' ? 'w' : 'nt';
  for (const l of r.ls) {
    totals.bet += l.b;
    totals.win += l.w;
    totals.net += l.nt;
    const p = RState.PM[l.pos];
    if (p && p.n && p.n.length) {
      const share = 1 / p.n.length;
      for (const n of p.n) values[n] += l[key] * share;
    } else {
      unallocated.bet += l.b;
      unallocated.win += l.w;
      unallocated.net += l.nt;
    }
  }
  return { values, totals, unallocated, allocated: values.reduce((a, b) => a + b, 0) };
}

// Round wheel as an SVG string (also rasterised for the PDF export)
export function wheelSvg(r, metric = V.metric || 'bet') {
  const { values, totals } = wheelValues(r, metric);
  const amount = totals[metric];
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
  svg += '<circle cx="260" cy="260" r="236" fill="none" stroke="var(--line)" stroke-width="1"/>';
  ORDER.forEach((n, i) => {
    const a0 = (i - .5) * step, a1 = (i + .5) * step, mid = i * step;
    const v = values[n], magnitude = Math.abs(v), bar = magnitude ? 78 + magnitude / max * 95 : 78;
    const pocket = n === 0 ? '#159447' : RED.has(n) ? '#d93434' : '#202329';
    const barColour = metric === 'net' ? (v >= 0 ? '#dc4545' : '#3478df') : colour;
    const p = point(212, mid), turn = (mid * 180 / Math.PI).toFixed(2); // centre of the number ring
    svg += '<path d="' + sector(192, 232, a0, a1) + '" fill="' + pocket + '" stroke="var(--card)" stroke-width="1.5"><title>Number ' + n + ' · ' + fmt(v) + '</title></path>';
    if (magnitude > 0.000001) {
      svg += '<path d="' + sector(78, bar, a0 + .018, a1 - .018) + '" fill="' + barColour + '" opacity=".9"><title>Number ' + n + ' · ' + fmt(v) + '</title></path>';
    }
    svg += '<text x="' + p[0].toFixed(1) + '" y="' + p[1].toFixed(1) + '" text-anchor="middle" dy=".35em" transform="rotate(' + turn + ' ' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')" font-size="17" font-weight="700" fill="#fff">' + n + '</text>';
  });
  svg += '<circle cx="260" cy="260" r="73" fill="var(--card)" stroke="var(--line)" stroke-width="1.5"/>';
  svg += '<text x="260" y="239" text-anchor="middle" font-size="12" letter-spacing="1.2" fill="var(--mute)">' + (metric === 'bet' ? 'TOTAL BET' : metric === 'win' ? 'TOTAL WIN' : 'TOTAL NET') + '</text>';
  svg += '<text x="260" y="273" text-anchor="middle" font-size="22" font-weight="700" fill="var(--ink)">' + fmt(amount) + '</text>';
  svg += '<text x="260" y="294" text-anchor="middle" font-size="10" fill="var(--mute)">per-round result</text></svg>';
  return svg;
}

function detailWheel(r) {
  const metric = V.metric || 'bet';
  const { totals, unallocated, allocated } = wheelValues(r, metric);
  const fmt = v => metric === 'net' ? sg(v) : eur(v);
  const svg = wheelSvg(r, metric);

  return '<div class="rr-detail">' +
    '<div class="rr-detail-head"><div><b>Round exposure by roulette number and table position</b><div class="mut">Wheel bars attribute multi-number bets across covered numbers; table chips show each original bet position.</div></div>' +
    '<div class="rr-metric-switch">' +
    ['bet','win','net'].map(k => '<button type="button" class="chip ' + (metric === k ? 'prim' : '') + '" data-a="metric" data-v="' + k + '">' + k.toUpperCase() + '</button>').join('') +
    '</div></div>' +
    '<div class="rr-visual-grid"><div class="rr-wheel-wrap">' + svg + '</div>' +
    '<div class="rr-table-wrap">' + detailTableBoard(r) + '</div></div>' +
    '<div class="rr-wheel-summary"><div><span>Total bet</span><b>' + eur(totals.bet) + '</b></div>' +
    '<div><span>Total win</span><b>' + eur(totals.win) + '</b></div>' +
    '<div><span>NET result</span><b class="' + cls(totals.net) + '">' + sg(totals.net) + '</b></div>' +
    '<div><span>Allocated ' + metric + '</span><b>' + fmt(allocated) + '</b></div>' +
    (Math.abs(unallocated[metric]) > 0.000001 ? '<p class="mut rr-unallocated">Unallocated ' + metric + ': ' + fmt(unallocated[metric]) + ' (positions that do not map to roulette numbers).</p>' : '') +
    '</div></div>';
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
    } else if (a === 'open') V.open.has(v) ? V.open.delete(v) : V.open.add(v);
    else if (a === 'metric') V.metric = v;
    draw();
  };
  $('rrQ').oninput = e => { V.q = e.target.value; V.pg = 0; draw(); };
  draw();
}
