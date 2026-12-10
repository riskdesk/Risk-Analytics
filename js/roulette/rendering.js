// === European Roulette Dashboard & Dealer Rendering ===
import { $ } from '../shared/dom.js';
import { eur, sg, cls, pct } from '../shared/formatting.js';
import { sum } from '../shared/utilities.js';
import { enhTable } from '../components.js';
import { ORDER, TYPES, TC, SECT, MN, MK, ncol, cname, RState } from './state.js';
import { flt, rdOk, syncControls } from './filters.js';
import { renderRounds } from './rounds.js';
import { agg, best, dealerData, zStats, zf, flag } from './calculations.js';
import { ct, rgb, dark, mkSc, wheel, legend, barsSVG, lineSVG, scatter } from './charts.js';

export function render() {
  const { L, S, SORT } = RState;
  const has = L.length > 0;
  if (!$('app') || !$('empty')) return;
  $('app').style.display = has ? '' : 'none';
  $('empty').style.display = has ? 'none' : '';
  if (!has) return;
  syncControls();

  const cur = flt(), A = agg(cur), M = A[S.m], base = flt('y'), AB = agg(base), sc = mkSc(M, S.m), scB = mkSc(AB[S.m], S.m), mk = MK[S.m];
  const tys = TYPES.map(x => x[0]).filter(k => base.some(l => l.ty === k)), TY = {};
  tys.forEach(k => TY[k] = agg(base.filter(l => l.ty === k)));
  RState.V = { A, AB, TY };
  renderRounds(cur);
  const tn = k => TYPES.find(x => x[0] === k)[1], T = sum(M);

  $('chips').innerHTML = [['ALL', 'All bet types', AB]]
    .concat(tys.map(k => [k, tn(k), TY[k]]))
    .map(([k, n, g]) => `<button class="chip ${S.f === k ? 'on' : ''}" data-f="${k}">${n}<small>${S.m === 'N' ? sg(g.n) : eur(g[mk])}</small></button>`)
    .join('');

  $('warn').innerHTML = (A.ub || A.uw) ? `<div class="note"><b>${eur(A.ub)}</b> bet and <b>${eur(A.uw)}</b> won in this selection sit on Other Game records or unrecognised roulette positions, which cover no numbers, so they are not on the wheel but stay in the totals.</div>` : '';

  $('kpis').innerHTML = [
    ['Total bet', eur(A.b), A.lines.toLocaleString() + ' lines · ' + A.rounds.toLocaleString() + ' rounds', ''],
    ['Total win', eur(A.w), 'Largest: ' + (A.mx ? eur(A.mx.w) : '—'), ''],
    ['Player net', sg(A.n), 'House result ' + sg(-A.n), cls(A.n)],
    ['Return to player', pct(A.w, A.b), 'win ÷ bet', ''],
    ['Hit rate', pct(A.hit, A.lines), A.hit + ' winning lines', ''],
    ['Numbers covered', AB.B.filter(v => v > 1e-9).length + ' / 37', A.b ? 'avg bet/round ' + eur(A.b / A.rounds) : '', '']
  ].map(([l, v, s, c]) => `<div class="card kpi"><span>${l}</span><b class="${c}">${v}</b><i>${s}</i></div>`).join('');

  const h5 = T || Math.max(...M) > 0 ? best(M, 5) : null;
  $('wheel').innerHTML = `<h2>${S.t === 'ALL' ? 'All tables' : 'Table ' + S.t} · ${MN[S.m]} · ${S.f === 'ALL' ? 'all bet types' : tn(S.f)}${S.dl !== 'ALL' ? ' · Dealer ' + S.dl : ''}</h2>` +
    wheel(M, sc, true, h5 && new Set(h5.nums)) +
    (sc.mx ? legend(sc) : '<p class="mut">No exposure in this selection.</p>');

  const order = [...Array(37).keys()].sort((x, y) => M[y] - M[x] || x - y), s = S.sel;
  const fm = v => S.m === 'N' ? sg(v) : eur(v), rc = v => S.m === 'N' ? (v < 0 ? 'var(--dn)' : 'var(--up)') : 'var(--acc)';
  let det = '';
  if (s !== null) {
    det = `<div class="note"><b>Number ${s}</b> · ${cname(s)}<br>Bet ${eur(A.B[s])} · Win ${eur(A.W[s])} · Net <span class="${cls(A.N[s])}">${sg(A.N[s])}</span> · RTP ${pct(A.W[s], A.B[s])}<br><span class="mut">${tys.map(k => tn(k) + ': ' + fm(TY[k][S.m][s])).join(' · ')}</span></div>`;
  }
  $('side').innerHTML = det + `<h2>Top numbers by ${MN[S.m].toLowerCase()}</h2>` +
    (sc.mx ? order.slice(0, 10).map(n => `<div class="rank" data-n="${n}"><span class="nb" style="background:${ncol(n)}">${n}</span><div class="rb"><i style="width:${Math.abs(M[n]) / sc.mx * 100}%;background:${rc(M[n])}"></i></div><em class="${S.m === 'N' ? cls(M[n]) : ''}">${fm(M[n])}</em></div>`).join('') : '<p class="mut">Nothing to rank.</p>');

  /* charts */
  const long = cur.length && (Date.parse(cur.reduce((m, l) => l.d > m ? l.d : m, '0')) - Date.parse(cur.reduce((m, l) => l.d < m ? l.d : m, '9'))) / 864e5 > 62, P = {};
  cur.forEach(l => {
    const k = long ? l.d.slice(0, 7) : l.d, o = P[k] || (P[k] = { b: 0, w: 0, n: 0 });
    o.b += l.b; o.w += l.w; o.n += l.nt;
  });
  const pk = Object.keys(P).sort();
  $('ch1').innerHTML = barsSVG(pk, [{ n: 'Bet', c: 'var(--cb)', v: pk.map(k => P[k].b) }, { n: 'Win', c: 'var(--cw)', v: pk.map(k => P[k].w) }]);
  let cu = 0;
  $('ch2').innerHTML = lineSVG(pk, pk.map(k => cu += P[k].n)) + `<p class="mut" style="margin:6px 0 0">${long ? 'Monthly' : 'Daily'} buckets with activity only · red above zero = player ahead.</p>`;

  const H = Array.from({ length: 24 }, () => ({ b: 0, w: 0 }));
  cur.forEach(l => { if (l.h >= 0) { H[l.h].b += l.b; H[l.h].w += l.w; } });
  const hk = H.map((_, i) => String(i).padStart(2, '0'));
  $('ch3').innerHTML = cur.some(l => l.h >= 0) ? barsSVG(hk, [{ n: 'Bet', c: 'var(--cb)', v: H.map(x => x.b) }, { n: 'Win', c: 'var(--cw)', v: H.map(x => x.w) }]) : '<p class="mut">No time column in the file.</p>';

  const TT = {};
  flt('t').forEach(l => {
    const o = TT[l.t] || (TT[l.t] = { b: 0, w: 0, n: 0, c: 0 });
    o.b += l.b; o.w += l.w; o.n += l.nt; o.c++;
  });
  const tk = Object.keys(TT).sort((a, b) => TT[b].b - TT[a].b), tm = Math.max(0.01, ...tk.map(k => Math.max(TT[k].b, TT[k].w)));
  $('tcmp').innerHTML = tk.length ? '<table><tr><th>Table</th><th data-ns>Bet / win</th><th>Bet</th><th>Win</th><th>Net</th><th>RTP</th></tr>' +
    tk.map(k => {
      const o = TT[k];
      return `<tr class="click ${S.t === k ? 'on' : ''}" data-t="${k}"><td>Table ${k}</td><td style="min-width:110px"><div class="bb" style="width:${o.b / tm * 100}%;background:var(--cb)"></div><div class="bb" style="width:${o.w / tm * 100}%;background:var(--cw)"></div></td><td>${eur(o.b)}</td><td>${eur(o.w)}</td><td class="${cls(o.n)}">${sg(o.n)}</td><td>${pct(o.w, o.b)}</td></tr>`;
    }).join('') + '</table>' : '<p class="mut">No data.</p>';

  $('tmix').innerHTML = `<div class="stack">${tys.map(k => `<i style="width:${TY[k].b / (AB.b || 1) * 100}%;background:${TC[k]}" title="${tn(k)}"></i>`).join('')}</div><table><tr><th>Type</th><th>Lines</th><th>Bet</th><th>Win</th><th>Net</th><th>RTP</th><th>Hit</th></tr>` +
    tys.map(k => {
      const g = TY[k];
      return `<tr class="click" data-f="${k}"><td><i class="dot" style="background:${TC[k]}"></i>${tn(k)}</td><td>${g.lines.toLocaleString()}</td><td>${eur(g.b)}</td><td>${eur(g.w)}</td><td class="${cls(g.n)}">${sg(g.n)}</td><td>${pct(g.w, g.b)}</td><td>${pct(g.hit, g.lines)}</td></tr>`;
    }).join('') + '</table>';

  /* concentration */
  let cc = '<h2>Concentration &amp; sectors</h2>';
  const hi = S.m === 'N' ? 'highest player net' : S.m === 'W' ? 'highest win' : 'highest bet exposure';
  if (sc.mx) {
    const h9 = best(M, 9), tot = T || 1;
    cc += `<p><b>Densest 5 neighbours (${hi}):</b> ${h5.nums.map(n => `<span class="pill" style="background:${ncol(n)}">${n}</span>`).join('')}<br><span class="mut">${fm(h5.sum)} on 13.5% of the wheel${S.m === 'N' ? '' : ' · ' + (h5.sum / tot * 100).toFixed(1) + '% of total'}</span></p><p><b>Densest 9 neighbours:</b> ${h9.nums.map(n => `<span class="pill" style="background:${ncol(n)}">${n}</span>`).join('')}<br><span class="mut">${fm(h9.sum)} on 24.3% of the wheel${S.m === 'N' ? '' : ' · ' + (h9.sum / tot * 100).toFixed(1) + '% of total'}</span></p>`;
    const tb = sum(A.B) || 1;
    cc += '<table><tr><th>Sector</th><th>Nums</th><th>Bet</th><th>Win</th><th>Net</th><th>Bet share</th><th>Fair</th></tr>' +
      Object.entries(SECT).map(([k, ns]) => {
        const b = sum(ns.map(n => A.B[n])), w = sum(ns.map(n => A.W[n])), nn = sum(ns.map(n => A.N[n]));
        return `<tr><td>${k}</td><td>${ns.length}</td><td>${eur(b)}</td><td>${eur(w)}</td><td class="${cls(nn)}">${sg(nn)}</td><td>${(b / tb * 100).toFixed(1)}%</td><td>${(ns.length / 37 * 100).toFixed(1)}%</td></tr>`;
      }).join('') + '</table>';
  } else {
    cc += '<p class="mut">No allocated exposure.</p>';
  }
  $('conc').innerHTML = cc;

  const z = ORDER.filter(n => A.B[n] < 1e-9), lo = S.m === 'N' ? order.slice(-5).reverse() : order.filter(n => M[n] > 1e-9).slice(-5).reverse();
  let run = 0, rb = 0, rs = 0;
  for (let i = 0; i < 74; i++) {
    if (A.B[ORDER[i % 37]] < 1e-9) {
      run++;
      if (run > rb && run <= 37) { rb = run; rs = i - run + 1; }
    } else run = 0;
  }
  $('low').innerHTML = '<h2>Least covered &amp; gaps</h2>' + (A.B.some(v => v > 0) ? `<p><b>Numbers with no bet (${z.length}):</b> ${z.length ? z.map(n => `<span class="pill" style="background:${ncol(n)}">${n}</span>`).join('') : '<span class="mut">none, every number covered</span>'}</p><p><b>${S.m === 'N' ? 'Most favourable to the house' : 'Lowest non-zero ' + MN[S.m].toLowerCase()}:</b><br>${lo.map(n => `<span class="pill" style="background:${ncol(n)}">${n}</span> ${fm(M[n])}`).join(' &nbsp; ')}</p>${rb > 1 ? `<p><b>Longest uncovered run on the wheel:</b> ${rb} numbers (${Array.from({ length: rb }, (_, j) => ORDER[(rs + j) % 37]).join(', ')})</p>` : ''}` : '<p class="mut">Nothing to analyse.</p>');

  $('big').innerHTML = '<table><tr><th>Date</th><th>Table</th><th>Position</th><th>Bet</th><th>Win</th><th>×</th></tr>' +
    [...cur].sort((a, b) => b.w - a.w).slice(0, 8).filter(l => l.w > 0).map(l => `<tr><td>${l.d}</td><td>${l.t}</td><td>${l.pos0}</td><td>${eur(l.b)}</td><td class="up">${eur(l.w)}</td><td>${l.b ? (l.w / l.b).toFixed(1) : '—'}</td></tr>`).join('') + '</table>';

  $('mtl').textContent = '· ' + MN[S.m] + ' · shared colour scale · click a wheel to filter';
  $('multi').innerHTML = [['ALL', 'Combined', AB]].concat(tys.map(k => [k, tn(k), TY[k]])).map(([k, n, g]) => `<div class="mini ${S.f === k ? 'on' : ''}" data-f="${k}"><b>${n}</b><span>${S.m === 'N' ? sg(g.n) : eur(g[mk])}</span>${wheel(g[S.m], scB, false)}</div>`).join('');

  const rows = [...Array(37).keys()].sort((x, y) => M[y] - M[x] || x - y);
  $('brk').innerHTML = '<table><tr><th>#</th><th>Wheel pos</th><th>Bet</th><th>Win</th><th>Net</th><th>RTP</th><th>Bet share</th></tr>' +
    rows.map(n => `<tr class="click" data-n="${n}"><td><span class="pill" style="background:${ncol(n)}">${n}</span></td><td>${ORDER.indexOf(n) + 1}</td><td>${eur(A.B[n])}</td><td>${eur(A.W[n])}</td><td class="${cls(A.N[n])}">${sg(A.N[n])}</td><td>${pct(A.W[n], A.B[n])}</td><td>${pct(A.B[n], sum(A.B))}</td></tr>`).join('') +
    `<tr class="tot"><td><b>Sum</b></td><td></td><td><b>${eur(sum(A.B))}</b></td><td><b>${eur(sum(A.W))}</b></td><td class="${cls(sum(A.N))}"><b>${sg(sum(A.N))}</b></td><td>${pct(sum(A.W), sum(A.B))}</td><td>100%</td></tr></table>`;

  renderDealers();
  ['brk', 'tmix', 'conc', 'big', 'tcmp', 'dtab', 'dpair'].forEach(id => enhTable(id, SORT));
}

export function renderDealers() {
  const { S, RD, HASD, V } = RState;
  const sec = $('dsec');
  if (!sec) return;
  if (!HASD) {
    sec.style.display = 'none';
    return;
  }
  sec.style.display = '';
  const ds = dealerData();
  V.ds = ds;
  let rw = 0, rs = 0;
  for (const q of RD) {
    if (rdOk(q) && q.aw) {
      rw++;
      if (q.wn >= 0) rs++;
    }
  }
  const al = ds.filter(o => o.V > 0 && Math.abs(o.z) >= 3).length, wt = ds.filter(o => o.V > 0 && Math.abs(o.z) >= 2 && Math.abs(o.z) < 3).length;
  $('dsum').innerHTML = `<b>${ds.length}</b> dealers · <b class="up">${al}</b> alert (|z| ≥ 3) · <b>${wt}</b> watch (2 ≤ |z| &lt; 3) · winning number resolved in <b>${rs.toLocaleString()}</b> of ${rw.toLocaleString()} rounds with a win.<br><span class="mut">Luck score z = (actual win − expected win at the standard 97.3% return) ÷ statistical spread of those bets. With ${ds.length} dealers about ${(ds.length * 0.0455).toFixed(1)} would exceed |2| by chance alone, so this is an indicator for review, not proof.</span>`;

  const by = [...ds].sort((a, b) => b.n - a.n), mx = Math.max(0.01, ...ds.map(o => Math.abs(o.n)));
  $('dvl').innerHTML = by.map(o => `<div class="dv ${S.dl === o.id ? 'on' : ''}" data-dl="${o.id}"><b>D${o.id}</b><div class="dvb"><i style="${o.n >= 0 ? 'left' : 'right'}:50%;width:${Math.abs(o.n) / mx * 50}%;background:var(--${o.n >= 0 ? 'up' : 'dn'})"></i></div><small>${sg(o.n)}<br>margin ${(o.mg * 100).toFixed(1)}% · ${eur(o.b)}</small></div>`).join('') || '<p class="mut">No data.</p>';

  $('dsc').innerHTML = scatter(ds);
  $('dscn').textContent = 'Each dot is a dealer: size = volume, red = player unusually lucky, blue = unusually unlucky, amber = watch. Click a dot to filter.';

  const rows = [...ds].sort(S.hmo === 'n' ? (a, b) => b.n - a.n : S.hmo === 'b' ? (a, b) => b.b - a.b : (a, b) => Math.abs(b.z) - Math.abs(a.z)).slice(0, 14);
  const key = S.hmm === 'c' ? 'hc' : 'hn';
  let mv = 0;
  rows.forEach(o => ORDER.forEach(x => mv = Math.max(mv, o[key][x] || 0)));
  const lw = 108, cw = 28, ch = 24, W = lw + 37 * cw + 10, H = 40 + rows.length * ch;
  let h = `<svg viewBox="0 0 ${W} ${H}">`;
  ORDER.forEach((x, i) => {
    h += `<rect x="${lw + i * cw}" y="6" width="${cw - 2}" height="22" rx="4" fill="${ncol(x)}"/><text x="${lw + i * cw + cw / 2 - 1}" y="21" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${x}</text>`;
  });
  rows.forEach((o, r) => {
    const y = 34 + r * ch;
    h += `<text data-dl="${o.id}" x="${lw - 8}" y="${y + 16}" text-anchor="end" font-size="12" font-weight="600" fill="${Math.abs(o.z) >= 3 ? 'var(--up)' : Math.abs(o.z) >= 2 ? '#b97a00' : 'var(--ink)'}" style="cursor:pointer">D${o.id} <tspan fill="var(--mute)" font-size="10" font-weight="400">${zf(o.z)}</tspan></text>`;
    ORDER.forEach((x, i) => {
      const v = o[key][x] || 0, c = v > 0 ? ct(Math.min(1, Math.sqrt(v / mv)), false, 'B') : null;
      h += `<rect x="${lw + i * cw}" y="${y}" width="${cw - 2}" height="${ch - 2}" rx="4" fill="${rgb(c)}"><title>Dealer ${o.id} · number ${x} · hit ${o.hc[x] || 0} round(s) · player won ${eur(o.hn[x] || 0)} in those rounds</title></rect>`;
      if (v > 0 && S.hmm === 'c') h += `<text x="${lw + i * cw + cw / 2 - 1}" y="${y + 16}" text-anchor="middle" font-size="11" font-weight="700" fill="${dark(c) ? '#fff' : '#111'}" pointer-events="none">${v}</text>`;
    });
  });
  $('dhm').innerHTML = rows.length ? h + '</svg>' : '<p class="mut">No data.</p>';

  const TZ = zStats(ds.flatMap(o => o.ls));
  const zCells = z => `<td>${sg(z.exp)}</td><td>${sg(z.act)}</td><td>${sg(z.dev)}</td><td>${eur(z.sd)}</td><td>${z.sdE ? eur(z.sdE) : '—'}</td><td>${z.ze === null ? '—' : zf(z.ze)}</td>`;
  let T = { l: 0, b: 0, w: 0, n: 0 };
  ds.forEach(o => { T.l += o.lines; T.b += o.b; T.w += o.w; T.n += o.n; });
  $('dtab').innerHTML = '<table><tr><th>Dealer</th><th>Lines</th><th>Rounds</th><th>Bet</th><th>Win</th><th>Net (player)</th><th>House margin</th><th>RTP</th><th>Hit rate</th><th>Z theoretical</th><th>Flag</th><th>Most-hit number</th><th>Expected net (house)</th><th>Actual net (house)</th><th>Player deviation</th><th>σ theoretical</th><th>σ empirical</th><th>Z empirical</th></tr>' +
    by.map(o => `<tr class="click ${S.dl === o.id ? 'on' : ''}" data-dl="${o.id}"><td>Dealer ${o.id}</td><td>${o.lines.toLocaleString()}</td><td>${o.rounds.toLocaleString()}</td><td>${eur(o.b)}</td><td>${eur(o.w)}</td><td class="${cls(o.n)}">${sg(o.n)}</td><td>${(o.mg * 100).toFixed(1)}%</td><td>${pct(o.w, o.b)}</td><td>${pct(o.hit, o.lines)}</td><td>${o.V > 0 ? zf(o.st.zt) : '—'}</td><td>${o.V > 0 ? flag(o.z) : '—'}</td><td>${o.top >= 0 ? o.top + ' ×' + o.topc : '—'}</td>${zCells(o.st)}</tr>`).join('') +
    `<tr class="tot"><td><b>Total</b></td><td>${T.l.toLocaleString()}</td><td></td><td><b>${eur(T.b)}</b></td><td><b>${eur(T.w)}</b></td><td class="${cls(T.n)}"><b>${sg(T.n)}</b></td><td>${T.b ? ((T.b - T.w) / T.b * 100).toFixed(1) + '%' : '—'}</td><td>${pct(T.w, T.b)}</td><td>${TZ.zt === null ? '—' : zf(TZ.zt)}</td><td></td><td></td>${zCells(TZ)}</tr></table>`;

  const pr = [];
  ds.forEach(o => { for (const x in o.hc) pr.push({ id: o.id, x: +x, c: o.hc[x], w: o.hn[x], s: o.hc[x] / o.rr }); });
  pr.sort((a, b) => b.w - a.w);
  $('dpair').innerHTML = '<table><tr><th>Dealer</th><th>Number</th><th>Rounds hit</th><th>Player win</th><th>Share of dealer rounds</th></tr>' +
    pr.slice(0, 15).map(p => `<tr class="click" data-dl="${p.id}"><td>Dealer ${p.id}</td><td><span class="pill" style="background:${ncol(p.x)}">${p.x}</span></td><td>${p.c}</td><td class="up">${eur(p.w)}</td><td>${(p.s * 100).toFixed(1)}%</td></tr>`).join('') + '</table>';
}
