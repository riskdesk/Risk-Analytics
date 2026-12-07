// === Common Blackjack CSV Exports ===
import { $ } from '../shared/dom.js';
import { today } from '../shared/formatting.js';
import { sd, R2 } from '../shared/utilities.js';
import { saveFile } from '../shared/file-import.js';
import { CATS, B } from '../blackjack/state.js';
import { ftxt } from '../blackjack/filters.js';

export const csvq = v => {
  v = String(v == null ? '' : v);
  return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
};

export async function csv(name, head, rows) {
  await saveFile(
    'Common_Blackjack_' + name + '_' + today() + '.csv',
    new Blob(['\ufeff' + [head].concat(rows).map(r => r.map(csvq).join(',')).join('\r\n')], { type: 'text/csv' })
  );
}

export const dRows = A => A.dl.slice().sort((a, b) => b.bet - a.bet).map(o => [
  o.k, o.rounds, R2(o.bet), R2(o.win), R2(o.net), R2(o.rtp), R2(o.hm), R2(o.avg), R2(o.mx), R2(o.Main), R2(o.Double), R2(o.Split), R2(o.side), R2(o.z)
]);

export const DH = ['Dealer ID', 'Rounds', 'Bet EUR', 'Win EUR', 'NET EUR', 'RTP %', 'House margin %', 'Avg bet', 'Max bet', 'Main', 'Double', 'Split', 'Side bets', 'Deviation sigma'];

export async function expCsv(k) {
  const A = B.A;
  if (!A || !k) return;
  try {
    if (k === 'rec') await csv('Records', ['Date/Time', 'Player ID', 'IP address', 'Dealer ID', 'Round ID', 'Game type', 'Table', 'Bet position', 'Category', 'Currency', 'Bet EUR', 'Win EUR', 'NET EUR'], A.L.map(l => [l.ts, l.pl, l.ip, l.dl, l.rid, l.gt, l.tb, l.pos, l.cat, l.cu, l.bet, l.win, l.net]));
    if (k === 'rnd') await csv('Rounds', ['Date/Time', 'Player ID', 'Round ID', 'Table', 'Dealer ID', 'Main', 'Double', 'Split', 'Pair', '21+3', 'Insurance', 'Total bet', 'Total win', 'NET EUR', 'Positions'], A.R.map(r => [r.ts, r.pl, r.rid, r.tb, r.dl, ...CATS.map(c => R2(r[c])), R2(r.bet), R2(r.win), R2(r.net), r.ls.map(l => l.pos).join(' ')]));
    if (k === 'dlr') await csv('Dealers', DH, dRows(A));
    if (k === 'tbl') await csv('Tables', ['Table', 'Rounds', 'Bet EUR', 'Win EUR', 'NET EUR', 'RTP %', 'House margin %', 'Avg bet', 'Max bet', 'Dealers'], A.tb.map(o => [o.k, o.rounds, R2(o.bet), R2(o.win), R2(o.net), R2(o.rtp), R2(o.hm), R2(o.avg), R2(o.mx), o.dn]));
    if (k === 'cat') await csv('Categories', ['Category', 'Bet EUR', 'Records', '% of volume', 'Avg bet', 'Max bet', 'Win EUR', 'NET EUR'], A.cats.map(c => [c.k, R2(c.bet), c.n, R2(c.bet / (A.t.bet || 1) * 100), R2(sd(c.bet, c.n)), R2(c.mx), R2(c.win), R2(c.net)]).concat([[''], ['Original position', 'Bet EUR', 'Records']], A.pos.map(o => [o.k, R2(o.bet), o.n])));
    if (k === 'kpi') await csv('KPIs', ['KPI', 'Value'], ftxt().map(x => ['Filter: ' + x[0], x[1]]).concat(B.K.map(x => [x[0], x[1]])));
  } catch (e) {
    if ($('bjMsg')) $('bjMsg').textContent = 'Export failed: ' + ((e && e.message) || e);
  }
}
