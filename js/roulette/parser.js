// === European Roulette Parsing, Normalization & File Import ===
import { $ } from '../shared/dom.js';
import { nk, num, pd, ph } from '../shared/formatting.js';
import { readFile } from '../shared/file-import.js';
import { prog, showLoading, hideLoading } from '../shared/loading.js';
import { EXPN, EC, ECA, RState } from './state.js';
import { buildVal } from './calculations.js';
import { render } from './rendering.js';
import { resetRounds } from './rounds.js';

export function ecGroup(p) {
  for (const s of [p, ...p.split(/[.\/:|]/)]) {
    const k = s.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (ECA[k]) return ECA[k];
  }
  return null;
}

export function pp(p, game) {
  const key = p + '|' + game;
  if (RState.PM[key]) return RState.PM[key];
  const [t, ...r] = p.split('.');
  const rest = r.join('.');
  let n = null, ty = t;
  if (game && !/roulette/i.test(game)) return RState.PM[key] = { ty: 'Game', n: null, raw: t };
  if (t === 'Column' || t === 'Dozen') {
    const k = /first|1st|^1$/i.test(rest) ? 0 : /second|2nd|^2$/i.test(rest) ? 1 : /third|3rd|^3$/i.test(rest) ? 2 : -1;
    if (k >= 0) n = t === 'Column' ? Array.from({ length: 12 }, (_, j) => 1 + k + 3 * j) : Array.from({ length: 12 }, (_, j) => 1 + 12 * k + j);
  } else if (EXPN[t]) {
    const a = rest.split('-').map(Number);
    if (a.length === EXPN[t] && a.every(x => Number.isInteger(x) && x >= 0 && x <= 36)) n = a;
  } else {
    const g = ecGroup(p);
    if (g) { n = EC[g]; ty = 'Even'; }
  }
  if (!n) ty = 'Other';
  return RState.PM[key] = { ty, n, raw: t };
}

export function normPos(p) {
  let m = p.match(/^(STRAIGHT_UP|STRAIGHT|SPLIT|STREET|CORNER|SIX_LINE|LINE)_(\d[\d_-]*)$/i);
  if (m) {
    const T = {
      straightup: 'Straight', straight: 'Straight',
      split: 'Split', street: 'Street',
      corner: 'Corner', sixline: 'Line', line: 'Line'
    }[m[1].toLowerCase().replace(/_/g, '')];
    return T + '.' + m[2].replace(/_/g, '-');
  }
  // Range labels, e.g. SPLIT_1_TO_4, CORNER_1_TO_5, STREET_19_TO_21, SIX_LINE_19_TO_24
  m = p.match(/^(SPLIT|CORNER|STREET|SIX_LINE)_(\d+)_TO_(\d+)$/i);
  if (m) {
    const t = m[1].toUpperCase(), a = +m[2], z = +m[3], d = z - a;
    if (z <= 36) {
      if (t === 'SPLIT' && ((a === 0 && d >= 1 && d <= 3) || (a > 0 && (d === 3 || (d === 1 && a % 3 !== 0))))) return `Split.${a}-${z}`;
      if (t === 'CORNER' && a === 0 && z === 3) return 'Corner.0-1-2-3';
      if (t === 'CORNER' && a > 0 && d === 4 && a % 3 !== 0) return `Corner.${a}-${a + 1}-${a + 3}-${z}`;
      if (t === 'STREET' && d === 2 && a % 3 === 1) return `Street.${a}-${a + 1}-${z}`;
      if (t === 'SIX_LINE' && d === 5 && a % 3 === 1) return 'Line.' + Array.from({ length: 6 }, (_, j) => a + j).join('-');
    }
  }
  // Dozens (FIRST_12) and halves (FIRST_HALF)
  m = p.match(/^(FIRST|SECOND|THIRD)_12$/i);
  if (m) return 'Dozen.' + m[1].toLowerCase();
  m = p.match(/^(FIRST|SECOND)_HALF$/i);
  if (m) return m[1].toUpperCase() === 'FIRST' ? '1-18' : '19-36';
  m = p.match(/^(COLUMN|DOZEN)_(FIRST|SECOND|THIRD|1ST|2ND|3RD|1|2|3)$/i);
  if (m) return m[1][0].toUpperCase() + m[1].slice(1).toLowerCase() + '.' + m[2].toLowerCase();
  return p;
}

// HH:MM:SS from an Excel serial number or a text date/time
function timeOf(v) {
  if (typeof v === 'number') {
    const s = Math.round((v % 1) * 86400) % 86400;
    return [s / 3600, s / 60 % 60, s % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':');
  }
  const m = String(v == null ? '' : v).match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  return m ? `${m[1].padStart(2, '0')}:${m[2]}:${m[3] || '00'}` : '';
}

export async function parseRows(rows, onp) {
  if (!rows || rows.length < 2) throw new Error('The file has no data rows.');
  const hd = rows[0].map(nk), ix = k => hd.indexOf(k);
  const c = {
    d: ix('date'), h: ix('time'), pl: ix('playerid'), r: ix('roundid'),
    g: ix('gametype'), t: ix('table'), p: ix('betposition'),
    b: ix('beteur'), w: ix('wineur'), nt: ix('neteur'), dl: ix('dealerid')
  };
  if (c.d < 0) c.d = ix('datetime');
  if (c.h < 0) c.h = ix('datetime');
  if (c.t < 0 && ix('tableid') >= 0 && c.p < 0) {
    throw new Error('This looks like an aggregated pivot file. Please upload the table-lines export (one row per bet position).');
  }
  if (c.t < 0 && c.p >= 0) c.t = ix('tableid');
  const miss = [['d','Date'],['t','Table'],['p','Bet Position'],['b','Bet EUR'],['w','Win EUR']]
    .filter(([k]) => c[k] < 0 && !(k === 'w' && c.nt >= 0))
    .map(x => x[1]);
  if (miss.length) throw new Error('Missing required column(s): ' + miss.join(', ') + '.');

  const out = [], G = new Map(), bad = new Set(), N = rows.length;
  let skip = 0;
  for (let i = 1; i < N; i++) {
    if (i % 2500 === 0) await onp(i / N, i.toLocaleString() + ' of ' + (N - 1).toLocaleString() + ' rows');
    const r = rows[i];
    if (!r || r[c.t] == null || r[c.t] === '') continue;
    const d = pd(r[c.d]);
    if (!d) { skip++; continue; }
    let pos = String(r[c.p] == null ? '' : r[c.p]).trim();
    if (typeof r[c.p] === 'number' && r[c.p] > 20000) {
      const dd = new Date((Math.floor(r[c.p]) - 25569) * 864e5);
      if (dd.getUTCMonth() === 0 && dd.getUTCDate() === 18) pos = '1-18';
    }
    const lbl = typeof r[c.p] === 'number' ? pos : String(r[c.p] == null ? '' : r[c.p]).trim();
    pos = normPos(pos);
    const tm = timeOf(r[c.h >= 0 ? c.h : c.d]);
    const game = c.g >= 0 && r[c.g] != null ? String(r[c.g]) : '';
    const P = pp(pos, game);
    if (P.ty === 'Other') bad.add(pos.split('.')[0] || '(empty)');
    const b = num(r[c.b]);
    const nv = c.nt >= 0 && r[c.nt] !== '' && r[c.nt] != null ? num(r[c.nt]) : null;
    const w = c.w >= 0 ? num(r[c.w]) : Math.round((b + (nv === null ? 0 : nv)) * 100) / 100;
    const ln = {
      ri: i - 1,
      g: game,
      d,
      ts: tm ? d + ' ' + tm : d,
      lbl,
      h: c.h >= 0 ? ph(r[c.h]) : -1,
      t: String(r[c.t]).trim(),
      pl: c.pl >= 0 ? String(r[c.pl]) : '—',
      dl: c.dl >= 0 && r[c.dl] != null && r[c.dl] !== '' ? String(r[c.dl]) : '—',
      r: c.r >= 0 ? r[c.r] : i,
      pos: pos + '|' + game,
      ty: P.ty,
      b,
      w,
      nc: nv,
      nt: nv !== null ? nv : w - b,
      pos0: pos
    };
    out.push(ln);
    const key = ln.t + '|' + ln.r;
    let g = G.get(key);
    if (!g) G.set(key, g = []);
    g.push(ln);
  }
  if (!out.length) throw new Error('No valid data rows were found.');
  return { out, G, skip, bad: [...bad], hasD: c.dl >= 0 };
}

export async function resolveRounds(G, onp) {
  const RDl = [];
  let i = 0;
  const tot = G.size;
  for (const [k, ls] of G) {
    const f = ls[0], cand = Array(37).fill(true);
    let aw = false, rw = 0, rb = 0;
    for (const l of ls) {
      rw += l.w;
      rb += l.b;
      const n = RState.PM[l.pos].n;
      if (!n) continue;
      if (l.w > 0) {
        aw = true;
        const s = new Set(n);
        for (let x = 0; x < 37; x++) if (!s.has(x)) cand[x] = false;
      } else if (l.b > 0) {
        for (const x of n) cand[x] = false;
      }
    }
    let wn = -1;
    if (aw) {
      const c = [];
      cand.forEach((v, x) => v && c.push(x));
      if (c.length === 1) wn = c[0];
    }
    RDl.push({ dl: f.dl, t: f.t, d: f.d, pl: f.pl, wn, aw, rw, rb });
    if (++i % 3000 === 0) await onp(i / tot, i.toLocaleString() + ' of ' + tot.toLocaleString() + ' rounds');
  }
  return RDl;
}

export function loadLines(out, name, info, rd, hasD) {
  RState.L = out;
  RState.RD = rd;
  RState.HASD = hasD;
  RState.SORT = {};
  resetRounds();
  RState.DB.min = out.reduce((m, l) => l.d < m ? l.d : m, '9999');
  RState.DB.max = out.reduce((m, l) => l.d > m ? l.d : m, '0');
  RState.S = {
    ...RState.S,
    t: 'ALL',
    f: 'ALL',
    d0: RState.DB.min,
    d1: RState.DB.max,
    pl: 'ALL',
    dl: 'ALL',
    sel: null
  };
  buildVal();
  render();
  $('imp').textContent = `${name}: ${RState.L.length.toLocaleString()} lines · ${RState.DB.min} to ${RState.DB.max}. ${info}`;
}

export async function importFile(f) {
  try {
    if (!/\.(xlsx|xls|csv)$/i.test(f.name)) throw new Error('Only Excel (.xlsx, .xls) or CSV files are accepted.');
    if (typeof XLSX === 'undefined') throw new Error('The spreadsheet reader could not be loaded (check your connection).');
    showLoading();
    await prog(1, 'Reading file…', f.name + ' · ' + Math.round(f.size / 1024).toLocaleString() + ' KB');
    const buf = await readFile(f, x => prog(1 + x * 19));
    await prog(22, 'Opening workbook…');
    const wb = XLSX.read(buf, { type: 'array', raw: /\.csv$/i.test(f.name) });
    await prog(36, 'Extracting rows…');
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: null, raw: true });
    await prog(42, 'Validating columns…');
    RState.RAW = { hdr: rows[0], rows: rows.slice(1) };
    RState.PM = {};
    const r = await parseRows(rows, (p, t) => prog(42 + p * 40, 'Parsing bet lines…', t));
    await prog(83, 'Resolving winning numbers…', '');
    const rd = await resolveRounds(r.G, (p, t) => prog(83 + p * 12, 'Resolving winning numbers…', t));
    await prog(96, 'Building dashboard…', '');
    RState.FILEI = { rows: rows.length - 1, skip: r.skip, name: f.name };
    loadLines(
      r.out,
      f.name,
      (r.bad.length ? `Unrecognised bet types kept as unallocated: ${r.bad.slice(0, 5).join(', ')}. ` : 'All bet positions recognised. ') +
      (r.hasD ? '' : 'No Dealer ID column, dealer analysis is hidden. ') +
      (r.skip ? `${r.skip} row(s) skipped (invalid date).` : ''),
      rd,
      r.hasD
    );
    await prog(100, 'Done');
    await new Promise(x => setTimeout(x, 350));
    hideLoading();
  } catch (e) {
    hideLoading();
    if ($('imp')) $('imp').textContent = 'Import failed: ' + e.message;
  }
}
