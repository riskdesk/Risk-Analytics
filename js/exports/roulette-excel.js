// === European Roulette Excel Export (ExcelJS 8-Sheet Workbook) ===
import { $ } from '../shared/dom.js';
import { nk, today } from '../shared/formatting.js';
import { sum, colL, expMsg } from '../shared/utilities.js';
import { EXJS, loadLib, saveFile } from '../shared/file-import.js';
import { prog, showLoading, hideLoading } from '../shared/loading.js';
import { ORDER, TYPES, SECT, MN, cname, tnm, RState } from '../roulette/state.js';
import { flt, filtText } from '../roulette/filters.js';
import { agg, best } from '../roulette/calculations.js';

export async function exportXLSX() {
  const { L, V, RAW, FILEI, DB, HASD } = RState;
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
      const hr = ws.getRow(r0);
      heads.forEach((t, i) => {
        const c = hr.getCell(i + 1);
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
          const c = r.getCell(i + 1);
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
          const c = r.getCell(i + 1), sp = o.tot[i];
          if (i === 0) c.value = 'Total';
          else if (sp === 'sum') {
            const L2 = colL(i + 1);
            c.value = { formula: `SUM(${L2}${f}:${L2}${l})`, result: sums[i] };
          } else if (Array.isArray(sp)) {
            c.value = { formula: `IFERROR(${colL(sp[0] + 1)}${t}/${colL(sp[1] + 1)}${t},0)`, result: sums[sp[1]] ? sums[sp[0]] / sums[sp[1]] : 0 };
          } else if (sp !== undefined && sp !== null) c.value = sp;
          c.font = { bold: true };
          c.fill = TF;
          c.border = BD;
          if (fmts[i]) c.numFmt = fmts[i];
          if (i) c.alignment = { horizontal: 'right' };
        });
      }
      (o.cf || []).forEach(i => ws.addConditionalFormatting({ ref: `${colL(i + 1)}${f}:${colL(i + 1)}${t || l}`, rules: cfr() }));
      if (o.filter && rows.length) ws.autoFilter = { from: { row: r0, column: 1 }, to: { row: r0, column: heads.length } };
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
      const ws = sheet('Dealer Analysis', 'Dealer Analysis', [12, 10, 10, 14, 14, 16, 16, 12, 10, 10, 14, 16, 10, 10, 14, 12, 10]);
      if (!HASD || !V.ds) {
        ws.getCell('A4').value = 'The imported file has no Dealer ID column.';
      } else {
        const ds = [...V.ds].sort((a, b) => b.n - a.n), ttl = sum(ds.map(o => o.b)) || 1;
        const rows = ds.map(o => ['Dealer ' + o.id, o.lines, o.rounds, o.b, o.w, o.n, -o.n, o.mg, hid(o.w, o.b), hid(o.hit, o.lines), o.big, o.E, o.V > 0 ? o.z : null, o.V > 0 ? (Math.abs(o.z) >= 3 ? 'Alert' : Math.abs(o.z) >= 2 ? 'Watch' : '-') : '-', o.rr, o.top >= 0 ? o.top : null, o.top >= 0 ? o.topc : null, o.b / ttl]);
        const r = put(ws, 4, ['Dealer', 'Lines', 'Rounds', 'Bet (EUR)', 'Win (EUR)', 'Player net (EUR)', 'House result (EUR)', 'House margin', 'RTP', 'Hit rate', 'Largest win (EUR)', 'Expected win at 97.3% RTP (EUR)', 'Luck score z', 'Flag', 'Rounds with resolved winning number', 'Most-hit number', 'Times hit', 'Share of bet'], rows, [null, FI, FI, FE, FE, FE, FE, FP, FP, FP, FE, FE, FZ, null, FI, '0', FI, FP], { tot: [0, 'sum', '', 'sum', 'sum', 'sum', 'sum', [6, 3], [4, 3], hid(ds.reduce((s, o) => s + o.hit, 0), ds.reduce((s, o) => s + o.lines, 0)), null, 'sum', null, null, 'sum', null, null, 'sum'], cf: [5, 6, 12], filter: true, freeze: true });
        ws.getCell('A' + (r.t + 2)).value = 'Luck score z = (actual win - expected win at 97.3% return) / statistical spread of the bets. |z| >= 3 = Alert, 2 to 3 = Watch. An indicator for review, not proof of collusion; with many dealers some will exceed |2| by chance.';
        ws.getCell('A' + (r.t + 2)).font = { italic: true, color: { argb: 'FF667085' } };
      }
    }

    /* Numbers */
    await prog(66, 'Building Excel…', 'Number breakdown');
    {
      const tk = tys.filter(k => k !== 'Game' && k !== 'Other');
      const ws = sheet('Number Breakdown', 'Number Breakdown', [10, 10, 13, 12, 14, 14, 16, 10, 12, ...tk.map(() => 16)]);
      const tt = sum(A.B) || 1;
      const rows = ORDER.map(n => n).sort((a, b) => a - b).map(n => [n, cname(n), sectOf(n), ORDER.indexOf(n) + 1, A.B[n], A.W[n], A.N[n], hid(A.W[n], A.B[n]), A.B[n] / tt, ...tk.map(k => TY[k].B[n])]);
      const r = put(ws, 4, ['Number', 'Colour', 'Sector', 'Wheel position', 'Bet (EUR)', 'Win (EUR)', 'Net result (EUR)', 'RTP', 'Share of bet', ...tk.map(k => 'Bet: ' + tnm(k))], rows, ['0', null, null, '0', FE, FE, FE, FP, FP, ...tk.map(() => FE)], { tot: [0, null, null, null, 'sum', 'sum', 'sum', [5, 4], 'sum', ...tk.map(() => 'sum')], cf: [6], filter: true, freeze: true });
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
        ['Longest uncovered run on the wheel', rb > 1 ? rb + ' numbers: ' + Array.from({ length: rb }, (_, j) => ORDER[(rs + j) % 37]).join(', ') : 'none']
      ];
      const p3 = put(ws, r0, ['Item', 'Value'], cv2, [null, null]);
      r0 = p3.l + 3;
      ws.getCell('A' + (r0 - 1)).value = 'Coverage by bet type'; ws.getCell('A' + (r0 - 1)).font = { bold: true, size: 12 };
      put(ws, r0, ['Bet type', 'Numbers covered', 'Bet on numbers (EUR)'], tys.filter(k => k !== 'Game' && k !== 'Other').map(k => [tnm(k), TY[k].B.filter(v => v > 1e-9).length, sum(TY[k].B)]), [null, FI, FE]);
    }

    /* Validation */
    await prog(82, 'Building Excel…', 'Validation');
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
