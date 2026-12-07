// === Common Blackjack Aggregations & Round/Dealer/Table Calculations ===
import { sd } from '../shared/utilities.js';
import { CATS } from './state.js';

export function agg(L, kf) {
  const m = new Map();
  for (const l of L) {
    const k = kf(l);
    let o = m.get(k);
    if (!o) m.set(k, o = { k, n: 0, bet: 0, win: 0, net: 0, mx: 0, R: new Set(), D: new Set(), T: new Set() });
    o.n++;
    o.bet += l.bet;
    o.win += l.win;
    o.net += l.net;
    if (l.bet > o.mx) o.mx = l.bet;
    o.R.add(l.rid);
    o.D.add(l.dl);
    o.T.add(l.tb);
  }
  return [...m.values()];
}

export function mat(L, kf) {
  const m = new Map();
  for (const l of L) {
    const k = kf(l);
    let o = m.get(k);
    if (!o) m.set(k, o = {});
    o[l.cat] = (o[l.cat] || 0) + l.bet;
  }
  return m;
}

export function compute(L) {
  const A = { L }, M = new Map();
  for (const l of L) {
    let o = M.get(l.rid);
    if (!o) M.set(l.rid, o = { rid: l.rid, ts: l.ts, pl: l.pl, tb: l.tb, dl: l.dl, Main: 0, Double: 0, Split: 0, Pair: 0, '21+3': 0, Insurance: 0, Other: 0, bet: 0, win: 0, net: 0, ls: [] });
    o[l.cat] += l.bet;
    o.bet += l.bet;
    o.win += l.win;
    o.net += l.net;
    o.ls.push(l);
  }
  A.R = [...M.values()];
  A.t = agg(L, () => 1)[0] || { n: 0, bet: 0, win: 0, net: 0, mx: 0, R: new Set(), D: new Set(), T: new Set() };
  A.days = agg(L, l => l.day).sort((a, b) => a.k < b.k ? -1 : 1).map(o => ({ k: o.k, bet: o.bet, win: o.win, net: o.net, rounds: o.R.size, avg: sd(o.bet, o.n) }));
  let cu = 0;
  A.days.forEach(d => d.cum = cu += d.net);
  A.cats = CATS.concat(L.some(l => l.cat === 'Other') ? ['Other'] : []).map(c => {
    const o = agg(L.filter(l => l.cat === c), () => 1)[0] || { n: 0, bet: 0, win: 0, net: 0, mx: 0, R: new Set() };
    return { k: c, n: o.n, bet: o.bet, win: o.win, net: o.net, mx: o.mx, rounds: o.R.size };
  });
  const rt = A.R.filter(r => r.bet > 0).map(r => r.net / r.bet);
  const mu = sd(rt.reduce((a, b) => a + b, 0), rt.length);
  const s = Math.sqrt(sd(rt.reduce((a, b) => a + (b - mu) ** 2, 0), Math.max(1, rt.length - 1)));
  const grp = kf => {
    const g = new Map();
    for (const r of A.R) {
      let o = g.get(kf(r));
      if (!o) g.set(kf(r), o = { k: kf(r), rounds: 0, bet: 0, win: 0, net: 0, mx: 0, n: 0, Main: 0, Double: 0, Split: 0, side: 0, rs: [], D: new Set() });
      o.rounds++;
      o.bet += r.bet;
      o.win += r.win;
      o.net += r.net;
      o.Main += r.Main;
      o.Double += r.Double;
      o.Split += r.Split;
      o.side += r.Pair + r['21+3'] + r.Insurance;
      if (r.bet > 0) o.rs.push(r.net / r.bet);
      o.D.add(r.dl);
      for (const l of r.ls) {
        o.n++;
        if (l.bet > o.mx) o.mx = l.bet;
      }
    }
    return [...g.values()].map(o => {
      const m = sd(o.rs.reduce((a, b) => a + b, 0), o.rs.length);
      o.z = s && o.rs.length > 2 ? (m - mu) / (s / Math.sqrt(o.rs.length)) : 0;
      o.rtp = sd(o.win, o.bet) * 100;
      o.hm = sd(o.bet - o.win, o.bet) * 100;
      o.avg = sd(o.bet, o.n);
      o.dn = o.D.size;
      return o;
    });
  };
  A.dl = grp(r => r.dl);
  A.tb = grp(r => r.tb);
  A.mt = mat(L, l => l.tb);
  A.md = mat(L, l => l.dl);
  A.pos = agg(L, l => l.pos).sort((a, b) => b.bet - a.bet);
  return A;
}
