// === European Roulette Excel Export (ExcelJS Workbook) ===
import { $ } from '../shared/dom.js';
import { nk, today } from '../shared/formatting.js';
import { sum, colL, expMsg } from '../shared/utilities.js';
import { EXJS, loadLib, saveFile } from '../shared/file-import.js';
import { prog, showLoading, hideLoading } from '../shared/loading.js';
import { ORDER, TYPES, SECT, MN, cname, tnm, RState } from '../roulette/state.js';
import { flt, filtText } from '../roulette/filters.js';
import { agg, best, zStats } from '../roulette/calculations.js';
import { COLS, buildRounds, wheelValues } from '../roulette/rounds.js';

export async function exportXLSX() {
  const { L, V, S, RAW, FILEI, DB, HASD } = RState;
  if (!L.length || !V.A) return;
  try {
    showLoading();
    await prog(2, 'Preparing Excel export…', 'Loading Excel library');
    await loadLib(EXJS);
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Roulette Exposure & Results Dashboard';
    wb.created = new Date();
    const FE = '"€"#,##0.00;-"€"#,##0.00', FP = '0.0%', FI = '#,##0', FZ = '+0.00;-0.00;0.00';
    const bd = { style: 'thin', color: { argb: 'FFE3E6EC' } }, BD = { top: bd, left: bd, right: bd, bottom: bd };
    const HF = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF14181F' } };
    const TF = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE9ECF2' } };
    const AF = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F9FC' } };
    const ft = filtText(), fline = ft.map(([k, v]) => k + ': ' + v).join('  |  '), A = V.A, AB = V.AB, TY = V.TY, tys = Object.keys(TY);
    const cfr = () => [
      { type: 'cellIs', operator: 'greaterThan', formulae: [0], priority: 1, style: { font: { color: { argb: 'FFD6352B' }, bold: true } } },
      { type: 'cellIs', operator: 'lessThan', formulae: [0], priority: 2, style: { font: { color: { argb: 'FF1F6FEB' }, bold: true } } }
    ];
    const sheet = (name, title, widths, note) => {
      const ws = wb.addWorksheet(name, { views: [{ showGridLines: false }] });
      ws.getCell('A1').value = title;
      ws.getCell('A1').font = { bold: true, size: 15, color: { argb: 'FF14181F' } };
      ws.getCell('A2').value = note || ('Filters: ' + fline);
      ws.getCell('A2').font = { italic: true, color: { argb: 'FF667085' } };
      widths.forEach((w, i) => ws.getColumn(i + 1).width = w);
      return ws;
    };
    const put = (ws, r0, heads, rows, fmts, o = {}) => {
      const c0 = o.c0 || 0, hr = ws.getRow(r0);
      heads.forEach((t, i) => {
        const c = hr.getCell(i + 1 + c0);
        c.value = t;
        c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        c.fill = HF;
        c.border = BD;
        c.alignment = { vertical: 'middle', horizontal: i ? 'right' : 'left', wrapText: true };
      });
      hr.height = 30;
      rows.forEach((rw, k) => {
        const r = ws.getRow(r0 + 1 + k);
        rw.forEach((v, i) => {
          const c = r.getCell(i + 1 + c0);
          if (v !== null && v !== undefined && v !== '') {
            c.value = typeof v === 'number' ? Math.round(v * 1e8) / 1e8 : v;
          }
          if (fmts[i]) c.numFmt = fmts[i];
          c.border = BD;
          if (i) c.alignment = { horizontal: 'right' };
          if (k % 2) c.fill = AF;
        });
      });
      const f = r0 + 1, l = r0 + rows.length;
      let t = null;
      if (o.tot && rows.length) {
        t = l + 1;
        const r = ws.getRow(t), sums = heads.map((_, i) => rows.reduce((s, x) => s + (typeof x[i] === 'number' ? x[i] : 0), 0));
        heads.forEach((_, i) => {
          const c = r.getCell(i + 1 + c0), sp = o.tot[i];
          if (i === 0) c.value = 'Total';
          else if (sp === 'sum') {
            const L2 = colL(i + 1 + c0);
            c.value = { formula: `SUM(${L2}${f}:${L2}${l})`, result: sums[i] };
          } else if (Array.isArray(sp)) {
            c.value = { formula: `IFERROR(${colL(sp[0] + 1 + c0)}${t}/${colL(sp[1] + 1 + c0)}${t},0)`, result: sums[sp[1]] ? sums[sp[0]] / sums[sp[1]] : 0 };
          } else if (sp !== undefined && sp !== null) c.value = sp;
          c.font = { bold: true };
          c.fill = TF;
          c.border = BD;
          if (fmts[i]) c.numFmt = fmts[i];
          if (i) c.alignment = { horizontal: 'right' };
        });
      }
      (o.cf || []).forEach(i => ws.addConditionalFormatting({ ref: `${colL(i + 1 + c0)}${f}:${colL(i + 1 + c0)}${t || l}`, rules: cfr() }));
      if (o.filter && rows.length) ws.autoFilter = { from: { row: r0, column: 1 + c0 }, to: { row: r0, column: heads.length + c0 } };
      if (o.freeze) ws.views = [{ state: 'frozen', ySplit: r0, showGridLines: false }];
      return { h: r0, f, l, t };
    };
    const sectOf = n => Object.keys(SECT).find(k => SECT[k].includes(n)) || '';
    const hid = (a, b) => b ? a / b : 0;

    /* Summary */
    await prog(8, 'Building Excel…', 'Summary');
    {
      const ws = sheet('Summary', 'Roulette Exposure & Results Dashboard: Export', [34, 38, 22, 22]);
      ws.getCell('A2').value = 'Generated ' + new Date().toLocaleString('en-GB') + '  |  Source file: ' + (FILEI.name || '-');
      ws.getCell('A4').value = 'Applied filters'; ws.getCell('A4').font = { bold: true, size: 12 };
      put(ws, 5, ['Filter', 'Selection'], ft, [null, null]);
      const cov = AB.B.filter(v => v > 1e-9).length;
      let r0 = 5 + ft.length + 3;
      ws.getCell('A' + (r0 - 1)).value = 'Key figures (current selection)'; ws.getCell('A' + (r0 - 1)).font = { bold: true, size: 12 };
      const kp = [
        ['Total bet (EUR)', A.b, FE],
        ['Total win (EUR)', A.w, FE],
        ['Player net (EUR)', A.n, FE],
        ['House result (EUR)', -A.n, FE],
        ['RTP (win / bet)', hid(A.w, A.b), FP],
        ['Hit rate (winning lines / lines)', hid(A.hit, A.lines), FP],
        ['Lines', A.lines, FI],
        ['Rounds', A.rounds, FI],
        ['Numbers covered (of 37)', cov, FI],
        ['Bet on Other Game / unrecognised lines (EUR)', A.ub, FE],
        ['Win on Other Game / unrecognised lines (EUR)', A.uw, FE],
        ['Largest single win (EUR)', A.mx ? A.mx.w : 0, FE]
      ];
      const pr = put(ws, r0, ['Metric', 'Value'], kp.map(k => [k[0], k[1]]), [null, null]);
      kp.forEach((k, i) => {
        const c = ws.getCell(pr.f + i, 2);
        c.numFmt = k[2];
        if (i === 2 || i === 3) c.font = { bold: true, color: { argb: (i === 2 ? k[1] : -k[1]) > 0.004 ? 'FFD6352B' : (i === 2 ? k[1] : -k[1]) < -0.004 ? 'FF1F6FEB' : 'FF14181F' } };
      });
      r0 = pr.l + 3;
      ws.getCell('A' + (r0 - 1)).value = 'Whole file (independent of filters)'; ws.getCell('A' + (r0 - 1)).font = { bold: true, size: 12 };
      const fb = L.reduce((s, l) => s + l.b, 0), fw = L.reduce((s, l) => s + l.w, 0), fn = L.reduce((s, l) => s + l.nt, 0);
      const wf = [
        ['Rows read from file', FILEI.rows || 0, FI],
        ['Lines imported', L.length, FI],
        ['Rows skipped (invalid date)', FILEI.skip || 0, FI],
        ['Date range', DB.min + ' to ' + DB.max, null],
        ['Tables', new Set(L.map(l => l.t)).size, FI],
        ['Dealers', HASD ? new Set(L.map(l => l.dl)).size : 'n/a', FI],
        ['Players', new Set(L.map(l => l.pl)).size, FI],
        ['Total bet (EUR)', fb, FE],
        ['Total win (EUR)', fw, FE],
        ['Player net (EUR)', fn, FE]
      ];
      const p2 = put(ws, r0, ['Metric', 'Value'], wf.map(k => [k[0], k[1]]), [null, null]);
      wf.forEach((k, i) => { if (k[2]) ws.getCell(p2.f + i, 2).numFmt = k[2]; });
      const nr = p2.l + 3;
      ws.getCell('A' + nr).value = 'Colour convention: red = player ahead (costs the house), blue = player behind (favours the house). Net result uses the NET EUR column when present, otherwise Win - Bet. Amounts in EUR.';
      ws.getCell('A' + nr).font = { italic: true, color: { argb: 'FF667085' } };
    }

    /* Raw data */
    await prog(14, 'Building Excel…', 'Raw data');
    {
      const ws = wb.addWorksheet('Raw Data', { views: [{ state: 'frozen', ySplit: 1 }] });
      const hdr = [...RAW.hdr], nc = hdr.length, dI = hdr.findIndex(h => nk(h) === 'date'), tI = hdr.findIndex(h => nk(h) === 'time');
      const hr = ws.addRow([...hdr, 'Dashboard Bet Type']);
      hr.eachCell((c, i) => {
        c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        c.fill = i > nc ? { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F6FEB' } } : HF;
        c.alignment = { vertical: 'middle' };
      });
      hr.height = 22;
      const tyBy = new Array(RAW.rows.length).fill('(not imported)');
      L.forEach(l => { tyBy[l.ri] = tnm(l.ty); });
      for (let i = 0; i < RAW.rows.length; i++) {
        const src = RAW.rows[i], row = [];
        for (let j = 0; j < nc; j++) row.push(src && src[j] !== undefined ? src[j] : null);
        row.push(tyBy[i]);
        const r = ws.addRow(row);
        if (dI >= 0 && typeof row[dI] === 'number') r.getCell(dI + 1).numFmt = 'yyyy-mm-dd';
        if (tI >= 0 && typeof row[tI] === 'number') r.getCell(tI + 1).numFmt = 'hh:mm:ss';
        if (i % 4000 === 3999) await prog(14 + i / RAW.rows.length * 30, 'Building Excel…', `Raw data: ${(i + 1).toLocaleString()} of ${RAW.rows.length.toLocaleString()} rows`);
      }
      hdr.forEach((h, i) => {
        const k = nk(h);
        ws.getColumn(i + 1).width = k === 'betposition' ? 24 : k === 'date' || k === 'time' ? 12 : k.endsWith('eur') ? 13 : k === 'gametype' ? 16 : 14;
      });
      ws.getColumn(nc + 1).width = 18;
      ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: nc + 1 } };
    }

    /* Bet types */
    await prog(46, 'Building Excel…', 'Bet type analysis');
    {
      const ws = sheet('Bet Type Analysis', 'Bet Type Analysis', [24, 10, 10, 14, 14, 16, 16, 10, 10, 12, 14, 14]);
      const ttl = AB.b || 1;
      const rows = tys.map(k => {
        const g = TY[k];
        return [tnm(k), g.lines, g.rounds, g.b, g.w, g.n, -g.n, hid(g.w, g.b), hid(g.hit, g.lines), g.b / ttl, hid(g.b, g.lines), (k === 'Game' || k === 'Other') ? null : g.B.filter(v => v > 1e-9).length];
      });
      const r = put(ws, 4, ['Bet type', 'Lines', 'Rounds', 'Bet (EUR)', 'Win (EUR)', 'Player net (EUR)', 'House result (EUR)', 'RTP', 'Hit rate', 'Share of bet', 'Avg bet per line', 'Numbers covered'], rows, [null, FI, FI, FE, FE, FE, FE, FP, FP, FP, FE, FI], { tot: [0, 'sum', AB.rounds, 'sum', 'sum', 'sum', 'sum', [4, 3], hid(AB.hit, AB.lines), 'sum', [3, 1], AB.B.filter(v => v > 1e-9).length], cf: [5, 6], filter: true, freeze: true });
      ws.getCell('A' + (r.t + 2)).value = 'Even Chances = Red, Black, Odd, Even, Low (1-18) and High (19-36); each covers 18 numbers and never includes 0. Other Game = records whose Game Type is not roulette (not placed on the wheel). Unrecognised = roulette positions the dashboard could not classify.';
      ws.getCell('A' + (r.t + 2)).font = { italic: true, color: { argb: 'FF667085' } };
    }

    /* Tables */
    await prog(52, 'Building Excel…', 'Table analysis');
    {
      const ws = sheet('Table Analysis', 'Table Analysis', [12, 10, 10, 14, 14, 16, 16, 10, 10, 12, 16, 12, 12, 16, 16]);
      const all = flt('t'), G = {};
      all.forEach(l => (G[l.t] = G[l.t] || []).push(l));
      const tot = agg(all), ttl = tot.b || 1;
      const ks = Object.keys(G).sort((a, b) => G[b].reduce((s, l) => s + l.b, 0) - G[a].reduce((s, l) => s + l.b, 0));
      const rows = ks.map(k => {
        const g = agg(G[k]), pk = g.B.indexOf(Math.max(...g.B));
        return ['Table ' + k, g.lines, g.rounds, g.b, g.w, g.n, -g.n, hid(g.w, g.b), hid(g.hit, g.lines), g.b / ttl, g.ub, g.B.filter(v => v > 1e-9).length, Math.max(...g.B) > 0 ? pk : null, Math.max(...g.B), sum(g.B) ? best(g.B, 5).sum / sum(g.B) : 0];
      });
      put(ws, 4, ['Table', 'Lines', 'Rounds', 'Bet (EUR)', 'Win (EUR)', 'Player net (EUR)', 'House result (EUR)', 'RTP', 'Hit rate', 'Share of bet', 'Bet not on numbers (EUR)', 'Numbers covered', 'Peak number', 'Peak number bet (EUR)', 'Densest 5 neighbours (share of bet)'], rows, [null, FI, FI, FE, FE, FE, FE, FP, FP, FP, FE, FI, '0', FE, FP], { tot: [0, 'sum', tot.rounds, 'sum', 'sum', 'sum', 'sum', [4, 3], hid(tot.hit, tot.lines), 'sum', 'sum', tot.B.filter(v => v > 1e-9).length, null, null, null], cf: [5, 6], filter: true, freeze: true });
    }

    /* Dealers */
    await prog(58, 'Building Excel…', 'Dealer analysis');
    {
      const ws = sheet('Dealer Analysis', 'Dealer Analysis', [12, 10, 10, 14, 14, 16, 16, 12, 10, 10, 14, 16, 10, 10, 14, 12, 10, 10, 14, 14, 14, 14, 14, 14, 14]);
      if (!HASD || !V.ds) {
        ws.getCell('A4').value = 'The imported file has no Dealer ID column.';
      } else {
        const ds = [...V.ds].sort((a, b) => b.n - a.n), ttl = sum(ds.map(o => o.b)) || 1;
        const rows = ds.map(o => ['Dealer ' + o.id, o.lines, o.rounds, o.b, o.w, o.n, -o.n, o.mg, hid(o.w, o.b), hid(o.hit, o.lines), o.big, o.E, o.V > 0 ? o.z : null, o.V > 0 ? (Math.abs(o.z) >= 3 ? 'Alert' : Math.abs(o.z) >= 2 ? 'Watch' : '-') : '-', o.rr, o.top >= 0 ? o.top : null, o.top >= 0 ? o.topc : null, o.b / ttl, o.V > 0 ? o.st.zt : null, o.st.exp, o.st.act, o.st.dev, o.st.sd, o.st.sdE || null, o.st.ze]);
        const TZ = zStats(ds.flatMap(o => o.ls));
        const r = put(ws, 4, ['Dealer', 'Lines', 'Rounds', 'Bet (EUR)', 'Win (EUR)', 'Player net (EUR)', 'House result (EUR)', 'House margin', 'RTP', 'Hit rate', 'Largest win (EUR)', 'Expected win at 97.3% RTP (EUR)', 'Luck score z', 'Flag', 'Rounds with resolved winning number', 'Most-hit number', 'Times hit', 'Share of bet', 'Z theoretical (house view)', 'Expected net, house (EUR)', 'Actual net, house (EUR)', 'Player deviation (EUR)', 'σ theoretical (EUR)', 'σ empirical (EUR)', 'Z empirical (house view)'], rows, [null, FI, FI, FE, FE, FE, FE, FP, FP, FP, FE, FE, FZ, null, FI, '0', FI, FP, FZ, FE, FE, FE, FE, FE, FZ], { tot: [0, 'sum', '', 'sum', 'sum', 'sum', 'sum', [6, 3], [4, 3], hid(ds.reduce((s, o) => s + o.hit, 0), ds.reduce((s, o) => s + o.lines, 0)), null, 'sum', null, null, 'sum', null, null, 'sum', TZ.zt, 'sum', 'sum', 'sum', TZ.sd, TZ.sdE || null, TZ.ze], cf: [5, 6, 12], filter: true, freeze: true });
        ws.getCell('A' + (r.t + 2)).value = 'Luck score z = (actual win - expected win at 97.3% return) / statistical spread of the bets. |z| >= 3 = Alert, 2 to 3 = Watch. An indicator for review, not proof of collusion; with many dealers some will exceed |2| by chance.';
        ws.getCell('A' + (r.t + 2)).font = { italic: true, color: { argb: 'FF667085' } };
        ws.getCell('A' + (r.t + 3)).value = 'Z theoretical / empirical, expected and actual net, deviation and the two sigmas are the dashboard\'s dealer-table figures: calculated per player per table, then combined; house view, so a negative z means the player is ahead of expectation.';
        ws.getCell('A' + (r.t + 3)).font = { italic: true, color: { argb: 'FF667085' } };
      }
    }

    /* Dealer x winning number */
    if (HASD && V.ds && V.ds.length) {
      await prog(62, 'Building Excel…', 'Dealer winning numbers');
      const ws = sheet('Dealer Numbers', 'Winning Numbers by Dealer', [14, 12, 14, ...ORDER.map(() => 9)], 'Winning number of a round is inferred from the lines: it must be covered by every winning line and by no losing line; rounds that cannot be pinned to one number are left out.  |  Filters: ' + fline);
      const ds = [...V.ds].sort((a, b) => Math.abs(b.z) - Math.abs(a.z)), pr = [];
      ds.forEach(o => { for (const x in o.hc) pr.push({ id: o.id, x: +x, c: o.hc[x], w: o.hn[x], s: o.hc[x] / o.rr }); });
      pr.sort((a, b) => b.w - a.w);
      ws.getCell('A4').value = 'Largest dealer-number wins (top 50 by player win)'; ws.getCell('A4').font = { bold: true, size: 12 };
      const p1 = put(ws, 5, ['Dealer', 'Number', 'Colour', 'Rounds hit', 'Player win (EUR)', 'Share of dealer rounds'], pr.slice(0, 50).map(p => ['Dealer ' + p.id, p.x, cname(p.x), p.c, p.w, p.s]), [null, '0', null, FI, FE, FP]);
      let r0 = p1.l + 4;
      const mat = (title, key, fmt) => {
        ws.getCell('A' + (r0 - 1)).value = title; ws.getCell('A' + (r0 - 1)).font = { bold: true, size: 12 };
        const m = put(ws, r0, ['Dealer', 'Luck score z', 'Resolved rounds', ...ORDER.map(String)], ds.map(o => ['Dealer ' + o.id, o.V > 0 ? o.z : null, o.rr, ...ORDER.map(x => o[key][x] || 0)]), [null, FZ, FI, ...ORDER.map(() => fmt)]);
        ORDER.forEach((x, i) => {
          const c = ws.getCell(m.h, 4 + i);
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: x === 0 ? 'FF0F7A3D' : cname(x) === 'Red' ? 'FFD6352B' : 'FF1B1F27' } };
          c.alignment = { horizontal: 'center', vertical: 'middle' };
        });
        if (ds.length) ws.addConditionalFormatting({ ref: `D${m.f}:${colL(3 + ORDER.length)}${m.l}`, rules: [{ type: 'colorScale', cfvo: [{ type: 'num', value: 0 }, { type: 'max' }], color: [{ argb: 'FFFFFFFF' }, { argb: 'FFF59E0B' }] }] });
        r0 = m.l + 4;
      };
      mat('Times each number was hit (columns in wheel order, rounds with a resolved winning number)', 'hc', '#,##0;-#,##0;;@');
      mat('Player win in the rounds where the number hit (EUR)', 'hn', '"€"#,##0.00;-"€"#,##0.00;;@');
      ws.views = [{ state: 'frozen', xSplit: 1, showGridLines: false }];
    }

    /* Numbers */
    await prog(66, 'Building Excel…', 'Number breakdown');
    {
      const tk = tys.filter(k => k !== 'Game' && k !== 'Other');
      const ws = sheet('Number Breakdown', 'Number Breakdown', [10, 10, 13, 12, 14, 14, 16, 10, 12, ...tk.map(() => 16), ...tk.map(() => 16), ...tk.map(() => 16)]), n0 = 9 + 2 * tk.length;
      const tt = sum(A.B) || 1;
      const rows = ORDER.map(n => n).sort((a, b) => a - b).map(n => [n, cname(n), sectOf(n), ORDER.indexOf(n) + 1, A.B[n], A.W[n], A.N[n], hid(A.W[n], A.B[n]), A.B[n] / tt, ...tk.map(k => TY[k].B[n]), ...tk.map(k => TY[k].W[n]), ...tk.map(k => TY[k].N[n])]);
      const r = put(ws, 4, ['Number', 'Colour', 'Sector', 'Wheel position', 'Bet (EUR)', 'Win (EUR)', 'Net result (EUR)', 'RTP', 'Share of bet', ...tk.map(k => 'Bet: ' + tnm(k)), ...tk.map(k => 'Win: ' + tnm(k)), ...tk.map(k => 'Net: ' + tnm(k))], rows, ['0', null, null, '0', FE, FE, FE, FP, FP, ...tk.map(() => FE), ...tk.map(() => FE), ...tk.map(() => FE)], { tot: [0, null, null, null, 'sum', 'sum', 'sum', [5, 4], 'sum', ...tk.map(() => 'sum'), ...tk.map(() => 'sum'), ...tk.map(() => 'sum')], cf: [6, ...tk.map((_, i) => n0 + i)], filter: true, freeze: true });
      rows.forEach((rw, i) => {
        const c = ws.getCell(r.f + i, 2), k = rw[1];
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: k === 'Red' ? 'FFD6352B' : k === 'Green' ? 'FF0F7A3D' : 'FF1B1F27' } };
        c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        c.alignment = { horizontal: 'center' };
      });
      ws.getCell('A' + (r.t + 2)).value = 'Bet, win and net per number are attributed by coverage (each line is split equally across the numbers it covers). Other Game and unrecognised lines are not included.';
      ws.getCell('A' + (r.t + 2)).font = { italic: true, color: { argb: 'FF667085' } };
    }

    /* Exposure */
    await prog(74, 'Building Excel…', 'Exposure analysis');
    {
      const ws = sheet('Exposure Analysis', 'Exposure Analysis', [26, 16, 16, 16, 16, 14, 14, 18]);
      ws.getCell('A4').value = 'Sectors'; ws.getCell('A4').font = { bold: true, size: 12 };
      const tb = sum(A.B) || 1;
      const sr = Object.entries(SECT).map(([k, ns]) => {
        const b = sum(ns.map(n => A.B[n])), w = sum(ns.map(n => A.W[n])), nn = sum(ns.map(n => A.N[n]));
        return [k, ns.length, b, w, nn, b / tb, ns.length / 37, b / tb - ns.length / 37];
      });
      const p1 = put(ws, 5, ['Sector', 'Numbers', 'Bet (EUR)', 'Win (EUR)', 'Net result (EUR)', 'Share of bet', 'Fair share', 'Over / under weight'], sr, [null, FI, FE, FE, FE, FP, FP, '+0.0%;-0.0%;0.0%'], { tot: [0, 'sum', 'sum', 'sum', 'sum', 'sum', 'sum', null], cf: [4, 7] });
      let r0 = p1.t + 3;
      ws.getCell('A' + (r0 - 1)).value = 'Concentration on neighbouring numbers (wheel order)'; ws.getCell('A' + (r0 - 1)).font = { bold: true, size: 12 };
      const nb = [];
      ['B', 'W', 'N'].forEach(m => [5, 9].forEach(k => {
        const b = best(A[m], k);
        nb.push([MN[m], k + ' neighbours', b.nums.join(', '), b.sum, m === 'N' ? null : hid(b.sum, sum(A[m])), k / 37]);
      }));
      const p2 = put(ws, r0, ['Metric', 'Window', 'Numbers', 'Amount (EUR)', 'Share of total', 'Share of wheel'], nb, [null, null, null, FE, FP, FP]);
      r0 = p2.l + 3;
      ws.getCell('A' + (r0 - 1)).value = 'Coverage'; ws.getCell('A' + (r0 - 1)).font = { bold: true, size: 12 };
      const z = ORDER.filter(n => A.B[n] < 1e-9).sort((a, b) => a - b);
      const ordM = [...Array(37).keys()].sort((x, y) => A[S.m][y] - A[S.m][x] || x - y), sgn = v => (v > 0.004 ? '+' : v < -0.004 ? '-' : '') + Math.abs(v).toFixed(2);
      const lo = S.m === 'N' ? ordM.slice(-5).reverse() : ordM.filter(n => A[S.m][n] > 1e-9).slice(-5).reverse();
      let run = 0, rb = 0, rs = 0;
      for (let i = 0; i < 74; i++) {
        if (A.B[ORDER[i % 37]] < 1e-9) {
          run++;
          if (run > rb && run <= 37) { rb = run; rs = i - run + 1; }
        } else run = 0;
      }
      const cv2 = [
        ['Numbers covered (any bet type)', AB.B.filter(v => v > 1e-9).length],
        ['Numbers covered (current selection)', A.B.filter(v => v > 1e-9).length],
        ['Numbers with no bet', z.length ? z.join(', ') : 'none'],
        [S.m === 'N' ? 'Most favourable to the house (net, 5 numbers)' : 'Lowest non-zero ' + MN[S.m].toLowerCase() + ' (5 numbers)', lo.length ? lo.map(n => n + ' (' + (S.m === 'N' ? sgn(A[S.m][n]) : A[S.m][n].toFixed(2)) + ')').join(', ') : 'none'],
        ['Longest uncovered run on the wheel', rb > 1 ? rb + ' numbers: ' + Array.from({ length: rb }, (_, j) => ORDER[(rs + j) % 37]).join(', ') : 'none']
      ];
      const p3 = put(ws, r0, ['Item', 'Value'], cv2, [null, null]);
      r0 = p3.l + 3;
      ws.getCell('A' + (r0 - 1)).value = 'Coverage by bet type'; ws.getCell('A' + (r0 - 1)).font = { bold: true, size: 12 };
      put(ws, r0, ['Bet type', 'Numbers covered', 'Bet on numbers (EUR)'], tys.filter(k => k !== 'Game' && k !== 'Other').map(k => [tnm(k), TY[k].B.filter(v => v > 1e-9).length, sum(TY[k].B)]), [null, FI, FE]);
    }

    /* Time & trend (bet vs win by period, cumulative net, activity by hour) */
    await prog(77, 'Building Excel…', 'Time and trend');
    const cur = flt();
    {
      const ws = sheet('Time & Trend', 'Time and Trend', [16, 16, 16, 18, 22, 10]);
      const ds2 = cur.map(l => l.d), span = cur.length ? (Date.parse(ds2.reduce((m, d) => d > m ? d : m, '0')) - Date.parse(ds2.reduce((m, d) => d < m ? d : m, '9'))) / 864e5 : 0, long = span > 62, P = {};
      cur.forEach(l => {
        const k = long ? l.d.slice(0, 7) : l.d, o = P[k] || (P[k] = { b: 0, w: 0, n: 0 });
        o.b += l.b; o.w += l.w; o.n += l.nt;
      });
      const pk = Object.keys(P).sort();
      let cu = 0;
      ws.getCell('A4').value = (long ? 'Monthly' : 'Daily') + ' bet vs win and cumulative net result (periods with activity only)'; ws.getCell('A4').font = { bold: true, size: 12 };
      const p1 = put(ws, 5, [long ? 'Month' : 'Date', 'Bet (EUR)', 'Win (EUR)', 'Player net (EUR)', 'Cumulative player net (EUR)', 'RTP'], pk.map(k => [k, P[k].b, P[k].w, P[k].n, cu += P[k].n, hid(P[k].w, P[k].b)]), [null, FE, FE, FE, FE, FP], { tot: [0, 'sum', 'sum', 'sum', null, [2, 1]], cf: [3, 4] });
      let r0 = (p1.t || p1.h + 1) + 4;
      ws.getCell('A' + (r0 - 1)).value = 'Activity by hour of day'; ws.getCell('A' + (r0 - 1)).font = { bold: true, size: 12 };
      if (cur.some(l => l.h >= 0)) {
        const H = Array.from({ length: 24 }, () => ({ b: 0, w: 0, n: 0 }));
        cur.forEach(l => { if (l.h >= 0) { H[l.h].b += l.b; H[l.h].w += l.w; H[l.h].n += l.nt; } });
        put(ws, r0, ['Hour', 'Bet (EUR)', 'Win (EUR)', 'Player net (EUR)', 'RTP'], H.map((h, i) => [String(i).padStart(2, '0') + ':00', h.b, h.w, h.n, hid(h.w, h.b)]), [null, FE, FE, FE, FP], { tot: [0, 'sum', 'sum', 'sum', [2, 1]], cf: [3] });
      } else ws.getCell('A' + r0).value = 'No time column in the file.';
    }

    /* Largest winning lines */
    await prog(79, 'Building Excel…', 'Largest wins');
    {
      const ws = sheet('Largest Wins', 'Largest Winning Lines', [18, 10, 16, 16, 10, 24, 16, 14, 14, 14, 10], 'Top 100 winning lines of the current selection (the dashboard shows the top 8).  |  Filters: ' + fline);
      const top = [...cur].filter(l => l.w > 0).sort((a, b) => b.w - a.w).slice(0, 100);
      put(ws, 4, ['Date / Time', 'Table', 'Player', 'Round ID', 'Dealer', 'Bet position', 'Bet type', 'Bet (EUR)', 'Win (EUR)', 'Net (EUR)', 'Win / bet'], top.map(l => [l.ts, l.t, l.pl, String(l.r), l.dl, l.pos0, tnm(RState.PM[l.pos].ty), l.b, l.w, l.nt, hid(l.w, l.b)]), [null, null, null, null, null, null, null, FE, FE, FE, '0.0"x"'], { cf: [9], filter: true, freeze: true });
    }

    /* Round-by-round analysis */
    await prog(81, 'Building Excel…', 'Round-by-round analysis');
    const allR = buildRounds(cur).sort((a, b) => b.win - a.win || b.net - a.net);
    const rcols = allR.some(r => r.Rest !== undefined) ? [...COLS, ['Rest', 'Other']] : COLS;
    const rHead = ['Date / Time', 'Player', 'Round ID', 'Table', 'Dealer', ...rcols.map(c => c[1] + ' bet (EUR)'), 'Total bet (EUR)', 'Total win (EUR)', 'Player net (EUR)', 'Win / bet', 'Lines', 'Bet positions'];
    const rFmt = [null, null, null, null, null, ...rcols.map(() => FE), FE, FE, FE, '0.0"x"', FI, FI];
    const rRow = r => [r.ts, r.pl, r.rid, r.tb, r.dl, ...rcols.map(([k]) => r[k] || 0), r.bet, r.win, r.net, hid(r.win, r.bet), r.ls.length, new Set(r.ls.map(l => l.pos0 || l.lbl)).size];
    const nb = 5 + rcols.length;
    {
      const ws = sheet('Round Analysis', 'Round-by-Round Analysis', [20, 16, 16, 10, 10, ...rcols.map(() => 14), 15, 15, 16, 10, 8, 12], 'One row per player per table round of the current selection, sorted by total win.  |  Filters: ' + fline);
      put(ws, 4, rHead, allR.map(rRow), rFmt, { tot: [0, null, null, null, null, ...rcols.map(() => 'sum'), 'sum', 'sum', 'sum', [nb + 1, nb], 'sum', null], cf: [nb + 2], filter: true, freeze: true });
    }

    /* Top 10 winning rounds: position table + per-number wheel values (data behind the round wheel and table board) */
    await prog(85, 'Building Excel…', 'Top winning rounds');
    {
      const ws = sheet('Top Rounds', 'Top 10 Winning Rounds', [24, 16, 16, 10, 12, ...rcols.map(() => 14), 15, 15, 16, 10, 8, 12], 'Ranked by total win in the current selection.  |  Filters: ' + fline);
      const top = allR.filter(r => r.win > 0).slice(0, 10);
      if (!top.length) {
        ws.getCell('A4').value = 'No winning rounds in this selection.';
      } else {
        const sm = put(ws, 4, rHead, top.map(rRow), rFmt, { cf: [nb + 2] });
        let r0 = sm.l + 4;
        for (let i = 0; i < top.length; i++) {
          const r = top[i], G = new Map();
          r.ls.forEach(l => {
            const k = l.pos0 || l.lbl || 'Unknown', g = G.get(k) || G.set(k, { pos: k, ty: tnm(RState.PM[l.pos].ty), n: 0, b: 0, w: 0, nt: 0 }).get(k);
            g.n++; g.b += l.b; g.w += l.w; g.nt += l.nt;
          });
          const pr = [...G.values()].sort((a, b) => b.w - a.w || b.b - a.b);
          ws.getCell('A' + r0).value = `#${i + 1}  Round ${r.rid}  |  ${r.ts}  |  Player ${r.pl}  |  Table ${r.tb}${HASD ? '  |  Dealer ' + r.dl : ''}`;
          ws.getCell('A' + r0).font = { bold: true, size: 12 };
          const p1 = put(ws, r0 + 1, ['Bet position', 'Bet type', 'Lines', 'Bet (EUR)', 'Win (EUR)', 'Net (EUR)', 'Win / bet'], pr.map(g => [g.pos, g.ty, g.n, g.b, g.w, g.nt, hid(g.w, g.b)]), [null, null, FI, FE, FE, FE, '0.0"x"'], { tot: [0, null, 'sum', 'sum', 'sum', 'sum', [4, 3]], cf: [5] });
          const wb2 = wheelValues(r, 'bet'), ww = wheelValues(r, 'win'), wn = wheelValues(r, 'net');
          const nr = [...Array(37).keys()].map(n => [n, cname(n), wb2.values[n], ww.values[n], wn.values[n]]);
          const p2 = put(ws, r0 + 1, ['Number', 'Colour', 'Bet (EUR)', 'Win (EUR)', 'Net (EUR)'], nr, ['0', null, FE, FE, FE], { c0: 8, tot: [0, null, 'sum', 'sum', 'sum'], cf: [4] });
          nr.forEach((rw, k) => {
            const c = ws.getCell(p2.f + k, 10);
            c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rw[1] === 'Red' ? 'FFD6352B' : rw[1] === 'Green' ? 'FF0F7A3D' : 'FF1B1F27' } };
            c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            c.alignment = { horizontal: 'center' };
          });
          const un = wb2.unallocated;
          if (Math.abs(un.bet) > 1e-6 || Math.abs(un.win) > 1e-6) {
            const c = ws.getCell(p2.t + 1, 9);
            c.value = `Not on numbers: bet ${un.bet.toFixed(2)}, win ${un.win.toFixed(2)}, net ${un.net.toFixed(2)} EUR (positions that do not map to roulette numbers).`;
            c.font = { italic: true, color: { argb: 'FF667085' } };
          }
          r0 = Math.max(p1.t, p2.t) + 5;
        }
        ws.getCell('A' + r0).value = 'Number columns attribute each line equally across the numbers it covers (the same split as the round wheel); bet positions are the original table positions shown as chips on the round table board.';
        ws.getCell('A' + r0).font = { italic: true, color: { argb: 'FF667085' } };
      }
    }

    /* Validation */
    await prog(88, 'Building Excel…', 'Validation');
    {
      const ws = sheet('Validation', 'Validation and Reconciliation', [26, 10, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 26], 'Whole file, independent of the filters.');
      const G = {};
      L.forEach(l => (G[l.t] = G[l.t] || []).push(l));
      const ks = Object.keys(G).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), hasNet = L.some(l => l.nc !== null);
      const rows = ks.map(k => {
        const ls = G[k], g = agg(ls), ab = sum(g.B), aw = sum(g.W), nc = ls.reduce((s, l) => s + (l.nc || 0), 0), ok = Math.abs(g.b - ab - g.ub) < .005 && Math.abs(g.w - aw - g.uw) < .005;
        return ['Table ' + k, ls.length, g.b, ab, g.ub, g.b - ab - g.ub, g.w, aw, g.uw, g.w - aw - g.uw, hasNet ? nc : null, g.w - g.b, hasNet ? nc - (g.w - g.b) : null, ok ? (g.ub ? 'Reconciled (some lines not on numbers)' : 'Reconciled') : 'Check'];
      });
      const r = put(ws, 4, ['Table', 'Lines', 'Bet in file (EUR)', 'Bet allocated to numbers', 'Bet not on numbers', 'Bet difference', 'Win in file (EUR)', 'Win allocated to numbers', 'Win not on numbers', 'Win difference', 'Net: NET EUR column', 'Net: Win - Bet', 'Net difference (rounding)', 'Status'], rows, [null, FI, FE, FE, FE, FE, FE, FE, FE, FE, FE, FE, FE, null], { tot: [0, 'sum', 'sum', 'sum', 'sum', 'sum', 'sum', 'sum', 'sum', 'sum', 'sum', 'sum', 'sum', null], cf: [10, 11], filter: true, freeze: true });
      let r0 = r.t + 3;
      ws.getCell('A' + (r0 - 1)).value = 'By bet type (whole file)'; ws.getCell('A' + (r0 - 1)).font = { bold: true, size: 12 };
      const TG = {}, GG = {};
      L.forEach(l => {
        const a = TG[l.ty] || (TG[l.ty] = { n: 0, b: 0, w: 0, nt: 0 }), k = l.g || '(blank)', g = GG[k] || (GG[k] = { n: 0, b: 0, w: 0, nt: 0 });
        a.n++; a.b += l.b; a.w += l.w; a.nt += l.nt;
        g.n++; g.b += l.b; g.w += l.w; g.nt += l.nt;
      });
      const p2 = put(ws, r0, ['Bet type', 'Lines', 'Bet (EUR)', 'Win (EUR)', 'Net (EUR)'], TYPES.filter(x => TG[x[0]]).map(([k, nm]) => [nm, TG[k].n, TG[k].b, TG[k].w, TG[k].nt]), [null, FI, FE, FE, FE], { tot: [0, 'sum', 'sum', 'sum', 'sum'], cf: [4] });
      r0 = p2.t + 3;
      ws.getCell('A' + (r0 - 1)).value = 'By game type (whole file)'; ws.getCell('A' + (r0 - 1)).font = { bold: true, size: 12 };
      const p3 = put(ws, r0, ['Game type', 'Lines', 'Bet (EUR)', 'Win (EUR)', 'Net (EUR)'], Object.keys(GG).map(k => [k, GG[k].n, GG[k].b, GG[k].w, GG[k].nt]), [null, FI, FE, FE, FE], { tot: [0, 'sum', 'sum', 'sum', 'sum'], cf: [4] });
      r0 = p3.t + 3;
      ws.getCell('A' + (r0 - 1)).value = 'File checks'; ws.getCell('A' + (r0 - 1)).font = { bold: true, size: 12 };
      put(ws, r0, ['Check', 'Value'], [['Rows read from file', FILEI.rows || 0], ['Lines imported', L.length], ['Rows skipped (invalid date)', FILEI.skip || 0], ['Raw Data sheet rows', RAW.rows.length]], [null, FI]);
    }

    await prog(92, 'Writing workbook…', '');
    const buf = await wb.xlsx.writeBuffer();
    await saveFile(`Roulette_Dashboard_Export_${today()}.xlsx`, new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    await prog(100, 'Done');
    await new Promise(r => setTimeout(r, 300));
    hideLoading();
  } catch (e) {
    hideLoading();
    if ($('imp')) $('imp').textContent = 'Excel export: ' + expMsg(e);
    console.error(e);
  }
}
