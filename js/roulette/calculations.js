// === European Roulette Calculations, Aggregations & Validation ===
import { $ } from '../shared/dom.js';
import { eur, sg, cls } from '../shared/formatting.js';
import { sum } from '../shared/utilities.js';
import { enhTable } from '../components.js';
import { ORDER, TYPES, RState } from './state.js';
import { flt, rdOk } from './filters.js';

export function agg(ls) {
  const B = Array(37).fill(0), W = Array(37).fill(0), N = Array(37).fill(0);
  let ub = 0, uw = 0, b = 0, w = 0, nsum = 0, hit = 0, mx = null;
  const R = new Set();
  for (const l of ls) {
    b += l.b;
    w += l.w;
    nsum += l.nt;
    if (l.w > 0) hit++;
    if (!mx || l.w > mx.w) mx = l;
    R.add(l.r);
    const n = RState.PM[l.pos].n;
    if (n) {
      const k = 1 / n.length;
      for (const x of n) {
        B[x] += l.b * k;
        W[x] += l.w * k;
        N[x] += l.nt * k;
      }
    } else {
      ub += l.b;
      uw += l.w;
    }
  }
  return { B, W, N, ub, uw, b, w, n: nsum, hit, mx, lines: ls.length, rounds: R.size };
}

export function best(a, k) {
  let b = -Infinity, s = 0;
  for (let i = 0; i < 37; i++) {
    let x = 0;
    for (let j = 0; j < k; j++) x += a[ORDER[(i + j) % 37]];
    if (x > b) {
      b = x;
      s = i;
    }
  }
  return { sum: b, nums: Array.from({ length: k }, (_, j) => ORDER[(s + j) % 37]) };
}

export const zf = z => (z >= 0 ? '+' : '−') + Math.abs(z).toFixed(1);
export const flag = z => {
  const a = Math.abs(z);
  return a >= 3 ? '<span class="fl a">Alert</span>' : a >= 2 ? '<span class="fl w">Watch</span>' : '—';
};
export const zc = z => Math.abs(z) >= 3 ? (z > 0 ? 'var(--up)' : 'var(--dn)') : Math.abs(z) >= 2 ? '#f59e0b' : 'var(--mute)';

// Z score method from "Roulette z score per player per table.xlsx"
const ZVAR = { Straight: 34.0804, Split: 16.5413, Street: 10.7451, Corner: 7.8641, Line: 4.9123, Dozen: 1.9701, Column: 1.9701, Even: 1 };
const ZEV = 0.027; // expected house result per EUR staked

// Computed per player per table, then combined (sheet "Final total").
// Negative z = the player is ahead of expectation.
export function zStats(ls) {
  const G = new Map();
  for (const l of ls) {
    if (!(l.ty in ZVAR)) continue;
    const k = l.pl + '|' + l.t;
    let g = G.get(k);
    if (!g) G.set(k, g = new Map());
    let r = g.get(l.r);
    if (!r) g.set(l.r, r = { b: 0, net: 0, s: {} });
    r.b += l.b;
    r.net += l.w - l.b; // player net of the round
    r.s[l.ty] = (r.s[l.ty] || 0) + l.b;
  }
  const z = { exp: 0, act: 0, dev: 0, V: 0, devE: 0, VE: 0 };
  for (const g of G.values()) {
    const R = [...g.values()], n = R.length;
    const bet = R.reduce((a, r) => a + r.b, 0), net = R.reduce((a, r) => a + r.net, 0);
    const exp = bet * ZEV, act = -net;
    z.exp += exp;
    z.act += act;
    z.dev += act - exp;
    for (const r of R) for (const t in r.s) z.V += r.s[t] ** 2 * ZVAR[t];
    if (n > 1) { // STDEV.S needs at least two rounds
      const m = net / n;
      z.VE += R.reduce((a, r) => a + (r.net - m) ** 2, 0) / (n - 1) * n;
      z.devE += act - exp;
    }
  }
  z.sd = Math.sqrt(z.V);
  z.sdE = Math.sqrt(z.VE);
  z.zt = z.sd ? z.dev / z.sd : null;
  z.ze = z.sdE ? z.devE / z.sdE : null;
  return z;
}

export function dealerData() {
  const D = {};
  const src = flt('yl');
  for (const l of src) {
    const o = D[l.dl] || (D[l.dl] = { id: l.dl, lines: 0, R: new Set(), b: 0, w: 0, n: 0, hit: 0, E: 0, V: 0, ls: [], big: 0, hn: {}, hc: {}, rr: 0 });
    o.lines++;
    o.R.add(l.t + '|' + l.r);
    o.b += l.b;
    o.w += l.w;
    o.n += l.nt;
    if (l.w > 0) o.hit++;
    if (l.w > o.big) o.big = l.w;
    o.ls.push(l);
    const n = RState.PM[l.pos].n;
    if (n && l.b > 0) {
      o.E += l.b * 36 / 37;
    }
  }
  for (const q of RState.RD) {
    if (q.wn < 0 || !rdOk(q)) continue;
    const o = D[q.dl];
    if (!o) continue;
    o.rr++;
    o.hn[q.wn] = (o.hn[q.wn] || 0) + q.rw;
    o.hc[q.wn] = (o.hc[q.wn] || 0) + 1;
  }
  const ds = Object.values(D);
  ds.forEach(o => {
    o.rounds = o.R.size;
    o.st = zStats(o.ls);
    o.V = o.st.V;
    o.z = o.st.zt === null ? 0 : -o.st.zt; // charts and flags keep + = player ahead
    o.mg = o.b ? (o.b - o.w) / o.b : 0;
    let bn = -1, bc = 0;
    for (const x in o.hc) {
      if (o.hc[x] > bc || (o.hc[x] === bc && o.hn[x] > (o.hn[bn] || 0))) {
        bc = o.hc[x];
        bn = +x;
      }
    }
    o.top = bn;
    o.topc = bc;
  });
  return ds;
}

export function buildVal() {
  const { L } = RState;
  const G = {};
  L.forEach(l => (G[l.t] = G[l.t] || []).push(l));
  const ks = Object.keys(G).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const hasNet = L.some(l => l.nc !== null);
  let tb = 0, tw = 0, ta = 0, tu = 0, tnc = 0;
  const r = ks.map(k => {
    const ls = G[k], g = agg(ls), fb = g.b, fw = g.w, ab = sum(g.B), aw = sum(g.W), nc = ls.reduce((s, l) => s + (l.nc || 0), 0);
    const ok = Math.abs(fb - ab - g.ub) < .005 && Math.abs(fw - aw - g.uw) < .005;
    tb += fb; tw += fw; ta += ab; tu += g.ub; tnc += nc;
    return `<tr class="click" data-t="${k}"><td>Table ${k}</td><td>${ls.length.toLocaleString()}</td><td>${eur(fb)}</td><td>${eur(ab)}</td><td>${eur(g.ub)}</td><td>${eur(fw)}</td><td>${eur(aw)}</td><td>${hasNet ? sg(nc) : '—'}</td><td>${sg(fw - fb)}</td><td class="${ok ? 'ok' : 'warn'}">${ok ? (g.ub ? 'Reconciled (unallocated lines)' : 'Reconciled') : 'Check'}</td></tr>`;
  }).join('');

  let VALH = '<table><tr><th>Table</th><th>Lines</th><th>Bet (file)</th><th>Bet allocated</th><th>Unallocated bet</th><th>Win (file)</th><th>Win allocated</th><th>Net (file column)</th><th>Net (Win − Bet)</th><th>Status</th></tr>' +
    r +
    `<tr class="tot"><td><b>Total</b></td><td>${L.length.toLocaleString()}</td><td><b>${eur(tb)}</b></td><td><b>${eur(ta)}</b></td><td>${eur(tu)}</td><td><b>${eur(tw)}</b></td><td></td><td>${hasNet ? sg(tnc) : '—'}</td><td>${sg(tw - tb)}</td><td></td></tr></table>`;

  const TG = {}, GG = {};
  L.forEach(l => {
    const a = TG[l.ty] || (TG[l.ty] = { n: 0, b: 0, w: 0, nt: 0 });
    const g = GG[l.g || '(blank)'] || (GG[l.g || '(blank)'] = { n: 0, b: 0, w: 0 });
    a.n++; a.b += l.b; a.w += l.w; a.nt += l.nt;
    g.n++; g.b += l.b; g.w += l.w;
  });

  VALH += '<h2 style="margin:18px 0 8px;font-size:14px">By bet type (whole file)</h2><table><tr><th>Bet type</th><th>Lines</th><th>Bet</th><th>Win</th><th>Net</th></tr>' +
    TYPES.filter(x => TG[x[0]]).map(([k, nm]) => `<tr><td>${nm}</td><td>${TG[k].n.toLocaleString()}</td><td>${eur(TG[k].b)}</td><td>${eur(TG[k].w)}</td><td class="${cls(TG[k].nt)}">${sg(TG[k].nt)}</td></tr>`).join('') +
    '</table><h2 style="margin:18px 0 8px;font-size:14px">By game type (whole file)</h2><table><tr><th>Game type</th><th>Lines</th><th>Bet</th><th>Win</th></tr>' +
    Object.keys(GG).map(k => `<tr><td>${String(k).replace(/</g, '&lt;')}</td><td>${GG[k].n.toLocaleString()}</td><td>${eur(GG[k].b)}</td><td>${eur(GG[k].w)}</td></tr>`).join('') +
    '</table>';

  RState.VALH = VALH;
  if ($('val')) {
    $('val').innerHTML = VALH;
    enhTable('val', RState.SORT);
  }
}
