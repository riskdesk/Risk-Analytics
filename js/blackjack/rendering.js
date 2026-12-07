// === Common Blackjack Dashboard Rendering ===
import { $, esc } from '../shared/dom.js';
import { eur, sgBj as sg, clsBj as cls, pc, fi, cp } from '../shared/formatting.js';
import { sd } from '../shared/utilities.js';
import { CATS, CC, B } from './state.js';
import { agg, compute } from './calculations.js';
import { view, fchips } from './filters.js';
import { gbars, lchart, donut, hb, heat } from './charts.js';

export const tbl = (h, rows, id) => '<div class="scroll"' + (id ? ' id="' + id + '"' : '') + '><table><tr>' + h.map(x => '<th>' + x + '</th>').join('') + '</tr>' + rows.map(r => '<tr>' + r.map(x => '<td>' + x + '</td>').join('') + '</tr>').join('') + '</table></div>';
export const kp = (l, v, s, c) => '<div class="card kpi"><span>' + l + '</span><b' + (c ? ' class="' + c + '"' : '') + '>' + v + '</b>' + (s ? '<i>' + s + '</i>' : '') + '</div>';
export const nc = v => '<span class="' + cls(v) + '">' + sg(v) + '</span>';

export function render() {
  const L = view(), A = B.A = compute(L), t = A.t, rd = A.R.length, cn = c => A.cats.find(x => x.k === c) || { n: 0, bet: 0 };
  B.K = [
    ['Total Bet EUR', eur(t.bet)],
    ['Total Win EUR', eur(t.win)],
    ['Total NET EUR (player)', sg(t.net)],
    ['RTP', pc(sd(t.win, t.bet) * 100, 2)],
    ['House Margin', pc(sd(t.bet - t.win, t.bet) * 100, 2)],
    ['Total Rounds', fi(rd)],
    ['Betting Records', fi(t.n)],
    ['Average Bet EUR', eur(sd(t.bet, t.n))],
    ['Maximum Bet EUR', eur(t.mx)],
    ['Average Bet per Round', eur(sd(t.bet, rd))],
    ['Active Dealers', fi(A.dl.filter(d => d.k !== 'n/a').length)],
    ['Active Tables', fi(A.tb.length)]
  ].concat(CATS.map(c => ['Total ' + c + ' Bets', eur(cn(c).bet) + ' (' + fi(cn(c).n) + ' records)']));

  const k = B.K;
  const inv = B.inv, notes = ['<b>' + fi(inv.ok) + '</b> records imported', '<b>' + fi(inv.sum) + '</b> summary row(s) excluded', '<b>' + fi(inv.bad) + '</b> malformed' + (inv.ex.length ? ' (rows ' + inv.ex.join(', ') + ')' : ''), '<b>' + fi(inv.dup) + '</b> duplicate(s) removed'];
  let h = '<div class="note" id="bjVal">' + notes.join(' · ') + (inv.calcWin ? ' · Win EUR calculated as Bet + NET (no Win column in file).' : '') + (inv.calcNet ? ' · NET EUR calculated as Win − Bet (no NET column in file).' : '') + (inv.noRound ? ' · No Round ID column: rounds are approximated by time + table.' : '') + ' · <span class="mut">Showing ' + fi(t.n) + ' of ' + fi(B.L.length) + ' records. NET is the player’s result (positive = player won).</span></div>';
  h += '<div class="kpis">' + k.slice(0, 12).map((x, i) => kp(x[0], i === 2 ? nc(t.net) : x[1], '', i === 2 ? '' : '')).join('') + '</div><div class="kpis">' + k.slice(12).map(x => kp(x[0], x[1].split(' (')[0], x[1].split(' (')[1] ? '(' + x[1].split(' (')[1] : '')).join('') + '</div>';
  h += '<div class="g3"><div class="card"><h2>Total bet vs total win by day</h2><div class="lg"><span><i class="dot" style="background:var(--cb)"></i>Bet</span><span><i class="dot" style="background:var(--cw)"></i>Win</span></div><div id="bjC1">' + gbars(A.days, ['bet', 'win'], ['#3b82f6', '#f59e0b']) + '</div></div><div class="card"><h2>Cumulative NET progression (player view)</h2><div id="bjC2">' + lchart(A.days, 'cum', '#1f6feb') + '</div></div></div>';
  h += '<div class="g3"><div class="card"><h2>Rounds per day</h2><div id="bjC3">' + gbars(A.days, ['rounds'], ['#14b8a6'], fi) + '</div></div><div class="card"><h2>Average bet progression</h2><div id="bjC4">' + lchart(A.days, 'avg', '#a855f7') + '</div></div></div>';

  const rb = A.R.map(r => r.bet), mn = Math.min(...rb), mx = Math.max(...rb), nb = 6, w = (mx - mn) / nb || 1, bk = Array.from({ length: nb }, (_, i) => ({ k: '€' + cp(mn + i * w) + '+', v: 0 }));
  rb.forEach(v => bk[Math.min(nb - 1, Math.floor((v - mn) / w))].v++);
  const tot = t.bet || 1;
  h += '<div class="g3"><div class="card"><h2>Bet category distribution</h2><div id="bjC5">' + donut(A.cats) + '</div><div class="lg" style="flex-wrap:wrap;justify-content:center;margin-top:8px">' + A.cats.map(c => '<span><i class="dot" style="background:' + CC[c.k] + '"></i>' + c.k + '</span>').join('') + '</div></div><div class="card"><h2>Category breakdown</h2>' + tbl(['Category', 'Bet EUR', 'Records', '% volume', 'Avg bet', 'Max bet', 'Win EUR', 'NET EUR'], A.cats.map(c => [c.k, eur(c.bet), fi(c.n), pc(c.bet / tot * 100), eur(sd(c.bet, c.n)), eur(c.mx), eur(c.win), nc(c.net)]), 'bjT1') + '</div></div>';

  /* category detail */
  const Lc = L.filter(l => l.cat === B.cat), ac = agg(Lc, () => 1)[0] || { n: 0, bet: 0, win: 0, net: 0, mx: 0, R: new Set() }, cd = agg(Lc, l => l.day).sort((a, b) => a.k < b.k ? -1 : 1).map(o => ({ k: o.k, bet: o.bet }));
  const byT = agg(Lc, l => l.tb).sort((a, b) => b.bet - a.bet), byD = agg(Lc, l => l.dl).sort((a, b) => b.bet - a.bet);
  let extra = '';
  if (B.cat === 'Double' || B.cat === 'Split') {
    const rs = A.R.filter(r => r[B.cat] > 0), m = rs.reduce((a, r) => a + r.Main, 0), d = rs.reduce((a, r) => a + r[B.cat], 0);
    extra = '<div class="note" style="margin-top:12px"><b>Main vs ' + B.cat + ' (same rounds only)</b>: ' + fi(rs.length) + ' round(s) contain a ' + B.cat + ' record. In those rounds Main = ' + eur(m) + ', ' + B.cat + ' = ' + eur(d) + (m ? ' (' + (d / m).toFixed(2) + '× Main)' : '') + '. The suffix of a bet position is kept as in the file and is not assumed to identify a specific hand or seat.</div>';
  }
  h += '<div class="card" style="margin-bottom:14px"><h2>Bet category analysis <span class="mut">(Main · Double · Split · Pair · 21+3 · Insurance)</span></h2><div class="chips" style="margin-bottom:12px">' + CATS.map(c => '<button class="chip' + (B.cat === c ? ' on' : '') + '" data-a="cat" data-v="' + c + '">' + c + '<small>' + fi(cn(c).n) + '</small></button>').join('') + '</div>' +
    '<div class="kpis">' + kp('Total ' + B.cat + ' EUR', eur(ac.bet)) + kp('Records', fi(ac.n)) + kp('Average', eur(sd(ac.bet, ac.n))) + kp('Maximum', eur(ac.mx)) + kp('Frequency', pc(sd(ac.R.size, rd) * 100), 'of rounds contain it') + kp('Win EUR', eur(ac.win)) + kp('NET EUR', nc(ac.net)) + '</div>' +
    '<div class="g3" style="margin-bottom:0"><div><h3 style="font-size:14px;margin:0 0 6px">' + B.cat + ' bet volume by day</h3><div id="bjC6">' + gbars(cd, ['bet'], [CC[B.cat]]) + '</div></div><div><h3 style="font-size:14px;margin:0 0 6px">By table</h3>' + tbl(['Table', 'Records', 'Bet EUR', 'Avg', 'Max', 'NET'], byT.map(o => [esc(o.k), fi(o.n), eur(o.bet), eur(sd(o.bet, o.n)), eur(o.mx), nc(o.net)])) + '<h3 style="font-size:14px;margin:12px 0 6px">By dealer <span class="mut">(top 8)</span></h3>' + tbl(['Dealer', 'Records', 'Bet EUR', 'Avg', 'Max', 'NET'], byD.slice(0, 8).map(o => [esc(o.k), fi(o.n), eur(o.bet), eur(sd(o.bet, o.n)), eur(o.mx), nc(o.net)])) + '</div></div>' + extra + '</div>';

  /* main vs double + round distribution + position */
  const dm = new Map(agg(L.filter(l => l.cat === 'Double'), l => l.day).map(o => [o.k, o.bet]));
  const md = agg(L.filter(l => l.cat === 'Main'), l => l.day).sort((a, b) => a.k < b.k ? -1 : 1).map(o => ({ k: o.k, Main: o.bet, Double: dm.get(o.k) || 0 }));
  h += '<div class="g3"><div class="card"><h2>Main vs Double (bet volume by day)</h2><div class="lg"><span><i class="dot" style="background:' + CC.Main + '"></i>Main</span><span><i class="dot" style="background:' + CC.Double + '"></i>Double</span></div><div id="bjC7">' + gbars(md, ['Main', 'Double'], [CC.Main, CC.Double]) + '</div></div><div class="card"><h2>Round-level betting distribution <span class="mut">(total bet per round)</span></h2>' + hb(bk, fi) + '<h2 style="margin-top:14px">Bet position distribution <span class="mut">(original positions, top 15)</span></h2>' + hb(A.pos.slice(0, 15).map(o => ({ k: o.k, v: o.bet })), eur) + '</div></div>';

  /* rounds */
  const q = B.q.toLowerCase(), RR = A.R.filter(r => !q || [r.rid, r.pl, r.tb, r.dl, r.ts].join(' ').toLowerCase().includes(q)).sort((a, b) => { const x = a[B.sk], y = b[B.sk]; return (x < y ? -1 : x > y ? 1 : 0) * B.sd; }), PS = 15, np = Math.max(1, Math.ceil(RR.length / PS));
  B.pg = Math.min(B.pg, np - 1);
  const sh = (k, l) => '<th data-a="sort" data-v="' + k + '" style="cursor:pointer">' + l + (B.sk === k ? (B.sd > 0 ? ' ▲' : ' ▼') : '') + '</th>';
  let rr = '<table><tr>' + sh('ts', 'Date / Time') + sh('pl', 'Player') + sh('rid', 'Round ID') + sh('tb', 'Table') + sh('dl', 'Dealer') + sh('Main', 'Main') + sh('Double', 'Double') + sh('Split', 'Split') + sh('Pair', 'Pair') + sh('21+3', '21+3') + sh('Insurance', 'Insur.') + sh('bet', 'Total bet') + sh('win', 'Total win') + sh('net', 'NET') + '</tr>';
  for (const r of RR.slice(B.pg * PS, B.pg * PS + PS)) {
    const o = B.open.has(r.rid);
    rr += '<tr class="click" data-a="open" data-v="' + esc(r.rid) + '"><td>' + (o ? '▾ ' : '▸ ') + esc(r.ts) + '</td><td>' + esc(r.pl) + '</td><td>' + esc(r.rid) + '</td><td>' + esc(r.tb) + '</td><td>' + esc(r.dl) + '</td>' + CATS.map(c => '<td>' + (r[c] ? eur(r[c]) : '–') + '</td>').join('') + '<td>' + eur(r.bet) + '</td><td>' + eur(r.win) + '</td><td>' + nc(r.net) + '</td></tr>';
    if (o) rr += '<tr><td colspan="14" style="background:var(--zero);text-align:left;white-space:normal">' + r.ls.map(l => '<span class="pill" style="background:' + CC[l.cat] + '" title="' + l.cat + '">' + esc(l.pos) + '</span> ' + eur(l.bet) + ' → ' + eur(l.win) + ' (' + sg(l.net) + ')').join(' &nbsp; ') + '</td></tr>';
  }
  h += '<div class="card" style="margin-bottom:14px"><h2>Round-by-round analysis <span class="mut">· ' + fi(RR.length) + ' rounds · click a row to expand · click a header to sort</span></h2><div class="row" style="margin-bottom:10px"><input id="bjQ" placeholder="Search round, player, table, dealer, date…" value="' + esc(B.q) + '" style="font:inherit;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:10px;padding:7px 10px;min-width:260px"><button class="chip" data-a="pg" data-v="-1">‹ Prev</button><span class="mut">Page ' + (B.pg + 1) + ' / ' + np + '</span><button class="chip" data-a="pg" data-v="1">Next ›</button></div><div class="scroll" id="bjT4">' + rr + '</table></div></div>';

  /* dealers */
  const DK = { net: 'Highest player NET', bet: 'Highest bet volume', rounds: 'Most rounds', rtp: 'Highest RTP', z: 'Largest deviation (σ)' };
  function DK_V(o) { return B.dk === 'z' ? Math.abs(o.z) : o[B.dk]; }
  const dr = A.dl.slice().sort((a, b) => DK_V(b) - DK_V(a));
  const zl = z => Math.abs(z) >= 3 ? '<b class="warn">' + z.toFixed(1) + 'σ</b>' : z.toFixed(1) + 'σ';
  h += '<div class="card" style="margin-bottom:14px"><h2>Dealer analysis <span class="mut">· indicators for further investigation, not proof of suspicious behaviour</span></h2><div class="row" style="margin-bottom:10px"><label class="sel">Rank by <select id="bjDK">' + Object.entries(DK).map(([k, v]) => '<option value="' + k + '"' + (k === B.dk ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></label></div><div class="g3" style="margin-bottom:12px"><div><h3 style="font-size:14px;margin:0 0 6px">Player NET by dealer</h3>' + hb(dr.slice(0, 12).map(o => ({ k: o.k, v: o.net })), sg) + '</div><div><h3 style="font-size:14px;margin:0 0 6px">Bet volume by dealer</h3>' + hb(A.dl.slice().sort((a, b) => b.bet - a.bet).slice(0, 12).map(o => ({ k: o.k, v: o.bet })), eur) + '</div></div>' +
    tbl(['#', 'Dealer', 'Rounds', 'Bet EUR', 'Win EUR', 'NET EUR', 'RTP', 'House margin', 'Avg bet', 'Max bet', 'Main', 'Double', 'Split', 'Side bets', 'Deviation σ'], dr.slice(0, 25).map((o, i) => [i + 1, esc(o.k), fi(o.rounds), eur(o.bet), eur(o.win), nc(o.net), pc(o.rtp, 2), pc(o.hm, 2), eur(o.avg), eur(o.mx), eur(o.Main), eur(o.Double), eur(o.Split), eur(o.side), zl(o.z)]), 'bjT2') +
    '<p class="mut" style="font-size:12px;margin:8px 0">Deviation σ compares the dealer’s average per-round result (NET ÷ bet) with the average of all rounds in the filtered data, scaled by that data’s own round-to-round spread. It uses no fixed RTP assumption. Top 25 shown; all dealers are in the exports.</p><h3 style="font-size:14px;margin:6px 0">Dealer × bet category heatmap <span class="mut">(top 15 by volume)</span></h3>' + heat(A.md, A.dl.slice().sort((a, b) => b.bet - a.bet).slice(0, 15).map(o => o.k)) + '</div>';

  /* tables */
  const tr = A.tb.slice().sort((a, b) => b.bet - a.bet);
  h += '<div class="card" style="margin-bottom:14px"><h2>Table analysis</h2><div class="g3" style="margin-bottom:12px"><div>' + tbl(['Table', 'Rounds', 'Bet EUR', 'Win EUR', 'NET EUR', 'RTP', 'Avg bet', 'Max bet', 'Dealers'], tr.map(o => [esc(o.k), fi(o.rounds), eur(o.bet), eur(o.win), nc(o.net), pc(o.rtp, 2), eur(o.avg), eur(o.mx), o.dn]), 'bjT3') + '</div><div><h3 style="font-size:14px;margin:0 0 6px">Table comparison: bet volume</h3>' + hb(tr.map(o => ({ k: 'Table ' + o.k, v: o.bet })), eur) + '<h3 style="font-size:14px;margin:12px 0 6px">Table comparison: player NET</h3>' + hb(tr.map(o => ({ k: 'Table ' + o.k, v: o.net })), sg) + '</div></div><h3 style="font-size:14px;margin:6px 0">Table × bet category heatmap</h3>' + heat(A.mt, tr.map(o => o.k)) + '</div>';
  h += '<div class="card"><h2>Basic strategy &amp; advantage play <span class="mut">· not available for this file</span></h2><p class="mut" style="margin:0">Strategy adherence (hit / stand / double / split decisions, hard and soft hands, pair splitting), true count and betting-spread analysis need card-level data: the cards dealt to the player and dealer, the player’s decisions and, for counting, the shoe or running count. The current export contains bet positions and financial results only, so no such metric is shown. This section is ready to be connected when those fields are provided.</p></div>';
  $('bjBody').innerHTML = h;
  fchips();
}
