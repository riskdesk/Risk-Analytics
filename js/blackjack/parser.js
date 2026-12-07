// === Common Blackjack Parsing & File Import ===
import { $ } from '../shared/dom.js';
import { nk, num, fi } from '../shared/formatting.js';
import { readFile } from '../shared/file-import.js';
import { prog, showLoading, hideLoading } from '../shared/loading.js';
import { B } from './state.js';
import { buildFlt } from './filters.js';
import { render } from './rendering.js';

export const hm = v => typeof v === 'number' ? new Date(Math.round(v * 864e5)).toISOString().slice(11, 19) : String(v == null ? '' : v).trim();

export function pdt(v) {
  let s;
  if (v instanceof Date) s = v.toISOString().slice(0, 19).replace('T', ' ');
  else if (typeof v === 'number') s = new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 19).replace('T', ' ');
  else {
    s = String(v == null ? '' : v).trim();
    const m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})[ T]*(.*)$/);
    if (m) s = m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') + ' ' + m[4];
  }
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s : null;
}

export const idv = v => v == null || v === '' ? 'n/a' : String(v).trim().replace(/\.0+$/, '');

export const catOf = p => {
  const q = p.toLowerCase();
  return q.startsWith('main') ? 'Main'
    : q.startsWith('double') ? 'Double'
    : q.startsWith('split') ? 'Split'
    : q.startsWith('pair') ? 'Pair'
    : /^21\s*\+\s*3/.test(q) ? '21+3'
    : q.startsWith('insurance') ? 'Insurance'
    : 'Other';
};

export function parse(rows) {
  const H = (rows[0] || []).map(nk), ix = (...a) => {
    for (const n of a) {
      const i = H.indexOf(n);
      if (i >= 0) return i;
    }
    return -1;
  };
  const c = {
    d: ix('datetime', 'date'),
    tm: ix('time'),
    pl: ix('playerid', 'player'),
    ip: ix('ipaddress', 'ip'),
    dl: ix('dealerid', 'dealer'),
    r: ix('roundid'),
    gt: ix('gametype', 'game'),
    tb: ix('tableid', 'table'),
    p: ix('betposition', 'position'),
    cu: ix('currency'),
    b: ix('beteur'),
    w: ix('wineur'),
    n: ix('neteur')
  };
  const miss = [['d', 'Date (or Date / Time)'], ['tb', 'Table (or Table ID)'], ['p', 'Bet Position'], ['b', 'Bet EUR']].filter(x => c[x[0]] < 0).map(x => x[1]);
  if (c.w < 0 && c.n < 0) miss.push('Win EUR or NET EUR');
  if (miss.length) throw new Error('Missing required column(s): ' + miss.join(', '));

  const inv = { rows: Math.max(0, rows.length - 1), ok: 0, sum: 0, bad: 0, dup: 0, calcWin: c.w < 0, calcNet: c.n < 0, noRound: c.r < 0, ex: [] }, L = [], seen = new Set();
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.every(v => v == null || v === '')) continue;
    if (/^(grand\s*)?totals?\b/i.test(String(r[0] == null ? '' : r[0]).trim())) { inv.sum++; continue; }
    let ts = pdt(r[c.d]);
    const pos = r[c.p] == null ? '' : String(r[c.p]).trim(), tb = idv(r[c.tb]);
    if (!ts || !pos || tb === 'n/a' || r[c.b] == null || r[c.b] === '') {
      inv.bad++;
      if (inv.ex.length < 5) inv.ex.push(i + 1);
      continue;
    }
    const bet = num(r[c.b]);
    if (c.tm >= 0 && ts.length === 10 && r[c.tm] != null) ts += ' ' + hm(r[c.tm]);
    const nv = c.n >= 0 && r[c.n] != null && r[c.n] !== '' ? num(r[c.n]) : null;
    const win = c.w >= 0 ? num(r[c.w]) : Math.round((bet + (nv || 0)) * 100) / 100;
    const net = nv !== null ? nv : Math.round((win - bet) * 100) / 100;
    const l = {
      ts,
      day: ts.slice(0, 10),
      hr: +ts.slice(11, 13) || 0,
      pl: c.pl >= 0 ? idv(r[c.pl]) : 'n/a',
      ip: c.ip >= 0 ? idv(r[c.ip]) : '',
      dl: c.dl >= 0 ? idv(r[c.dl]) : 'n/a',
      rid: c.r >= 0 && r[c.r] != null ? idv(r[c.r]) : ts + '|' + tb,
      gt: c.gt >= 0 ? idv(r[c.gt]) : 'n/a',
      tb,
      pos,
      cat: catOf(pos),
      cu: c.cu >= 0 ? idv(r[c.cu]) : 'n/a',
      bet,
      win,
      net
    };
    const k = [l.ts, l.rid, l.pl, l.tb, l.pos, bet, net].join('|');
    if (seen.has(k)) { inv.dup++; continue; }
    seen.add(k);
    L.push(l);
  }
  if (!L.length) throw new Error('No valid betting records were found in the file.');
  inv.ok = L.length;
  if (c.gt >= 0 && !L.some(l => /blackjack/i.test(l.gt))) {
    throw new Error('This does not look like blackjack data (Game Type: ' + [...new Set(L.map(l => l.gt))].slice(0, 3).join(', ') + ').');
  }
  return { L, inv, has: { pl: c.pl >= 0, dl: c.dl >= 0, gt: c.gt >= 0, cu: c.cu >= 0 } };
}

export async function imp(f) {
  try {
    if (!/\.(xlsx|xls|csv)$/i.test(f.name)) throw new Error('Only Excel (.xlsx, .xls) or CSV files are accepted.');
    if (typeof XLSX === 'undefined') throw new Error('The spreadsheet reader could not be loaded (check your connection).');
    showLoading();
    await prog(1, 'Reading file…', f.name);
    const buf = await readFile(f, x => prog(1 + x * 28));
    await prog(30, 'Opening workbook…');
    const wb = XLSX.read(buf, { type: 'array', raw: /\.csv$/i.test(f.name) });
    await prog(55, 'Validating and parsing bet lines…');
    const r = parse(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: null, raw: true }));
    B.L = r.L;
    B.inv = r.inv;
    B.has = r.has;
    B.name = f.name;
    B.cat = 'Main';
    B.pg = 0;
    B.q = '';
    B.open = new Set();
    buildFlt();
    await prog(85, 'Building dashboard…');
    $('bjEmpty').style.display = 'none';
    $('bjApp').style.display = '';
    render();
    $('bjMsg').textContent = f.name + ' · ' + fi(r.inv.ok) + ' records imported';
    await prog(100, 'Done');
    await new Promise(x => setTimeout(x, 300));
    hideLoading();
  } catch (e) {
    hideLoading();
    if ($('bjMsg')) $('bjMsg').textContent = 'Import failed: ' + e.message;
  }
}
