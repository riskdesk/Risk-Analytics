// === Common Blackjack Excel Export (single workbook) ===
import { $ } from '../shared/dom.js';
import { today } from '../shared/formatting.js';
import { sd, R2, colL, expMsg } from '../shared/utilities.js';
import { EXJS, loadLib, saveFile } from '../shared/file-import.js';
import { CATS, B } from '../blackjack/state.js';
import { ftxt } from '../blackjack/filters.js';

const FE = '"€"#,##0.00;-"€"#,##0.00', FI = '#,##0', FN = '0.00';
const fill = argb => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const bd = { style: 'thin', color: { argb: 'FFE3E6EC' } }, BD = { top: bd, left: bd, right: bd, bottom: bd };
const sign = (op, argb, priority) => ({ type: 'cellIs', operator: op, formulae: [0], priority, style: { font: { color: { argb }, bold: true } } });

// cols: [header, number format, width, add to total row]
function table(ws, r0, cols, rows, o = {}) {
  cols.forEach(([h, , w], i) => {
    const c = ws.getRow(r0).getCell(i + 1);
    Object.assign(c, { value: h, font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: fill('FF14181F'), border: BD });
    c.alignment = { vertical: 'middle', horizontal: i ? 'right' : 'left', wrapText: true };
    ws.getColumn(i + 1).width = Math.max(ws.getColumn(i + 1).width || 0, w || 14);
  });
  const total = o.total && rows.length;
  const all = total ? rows.concat([cols.map(([, , , s], i) => {
    if (!i) return 'Total';
    if (!s) return null;
    const L = colL(i + 1);
    return { formula: `SUM(${L}${r0 + 1}:${L}${r0 + rows.length})`, result: rows.reduce((a, x) => a + (+x[i] || 0), 0) };
  })]) : rows;
  all.forEach((rw, k) => cols.forEach(([, f], i) => {
    const c = ws.getRow(r0 + 1 + k).getCell(i + 1), isTot = total && k === rows.length;
    c.value = rw[i] ?? null;
    if (f) c.numFmt = f;
    c.border = BD;
    if (i) c.alignment = { horizontal: 'right' };
    if (isTot) { c.font = { bold: true }; c.fill = fill('FFE9ECF2'); }
    else if (k % 2) c.fill = fill('FFF8F9FC');
  }));
  cols.forEach(([h], i) => {
    if (h === 'NET EUR' && all.length) ws.addConditionalFormatting({
      ref: `${colL(i + 1)}${r0 + 1}:${colL(i + 1)}${r0 + all.length}`,
      rules: [sign('greaterThan', 'FFD6352B', 1), sign('lessThan', 'FF1F6FEB', 2)]
    });
  });
  if (o.list && rows.length) {
    ws.autoFilter = { from: { row: r0, column: 1 }, to: { row: r0, column: cols.length } };
    ws.views = [{ state: 'frozen', ySplit: r0, showGridLines: false }];
  }
  return r0 + all.length;
}

export async function expXlsx() {
  const A = B.A;
  if (!A) return;
  const msg = t => { if ($('bjMsg')) $('bjMsg').textContent = t; };
  try {
    msg('Building Excel…');
    await loadLib(EXJS);
    const wb = new ExcelJS.Workbook();
    const note = 'Filters: ' + ftxt().map(([k, v]) => k + ': ' + v).join('  |  ');
    const sheet = (name, title) => {
      const ws = wb.addWorksheet(name, { views: [{ showGridLines: false }] });
      ws.getCell('A1').value = title;
      ws.getCell('A1').font = { bold: true, size: 15, color: { argb: 'FF14181F' } };
      ws.getCell('A2').value = note;
      ws.getCell('A2').font = { italic: true, color: { argb: 'FF667085' } };
      return ws;
    };
    const money = (h, s = true) => [h, FE, 16, s];
    const count = h => [h, FI, 11, true];
    const text = (h, w) => [h, null, w];

    let ws = sheet('Summary', 'Common Blackjack: Export');
    const r = table(ws, 4, [text('Filter', 34), text('Selection', 38)], ftxt());
    table(ws, r + 2, [text('KPI'), text('Value')], B.K.map(x => [x[0], x[1]]));

    ws = sheet('Dealer Analysis', 'Dealer Analysis');
    table(ws, 4, [text('Dealer ID', 16), count('Rounds'), money('Bet EUR'), money('Win EUR'), money('NET EUR'), ['RTP %', FN], ['House margin %', FN], money('Avg bet', false), money('Max bet', false), money('Main'), money('Double'), money('Split'), money('Side bets'), ['Deviation sigma', FN]],
      A.dl.slice().sort((a, b) => b.bet - a.bet).map(o => [o.k, o.rounds, R2(o.bet), R2(o.win), R2(o.net), R2(o.rtp), R2(o.hm), R2(o.avg), R2(o.mx), R2(o.Main), R2(o.Double), R2(o.Split), R2(o.side), R2(o.z)]), { total: true, list: true });

    ws = sheet('Table Comparison', 'Table Comparison');
    table(ws, 4, [text('Table', 14), count('Rounds'), money('Bet EUR'), money('Win EUR'), money('NET EUR'), ['RTP %', FN], ['House margin %', FN], money('Avg bet', false), money('Max bet', false), ['Dealers', FI]],
      A.tb.map(o => [o.k, o.rounds, R2(o.bet), R2(o.win), R2(o.net), R2(o.rtp), R2(o.hm), R2(o.avg), R2(o.mx), o.dn]), { total: true, list: true });

    ws = sheet('Bet Categories', 'Bet Category Breakdown');
    const r2 = table(ws, 4, [text('Category', 20), money('Bet EUR'), count('Records'), ['% of volume', FN], money('Avg bet', false), money('Max bet', false), money('Win EUR'), money('NET EUR')],
      A.cats.map(c => [c.k, R2(c.bet), c.n, R2(c.bet / (A.t.bet || 1) * 100), R2(sd(c.bet, c.n)), R2(c.mx), R2(c.win), R2(c.net)]), { total: true });
    table(ws, r2 + 2, [text('Original position'), money('Bet EUR'), count('Records')], A.pos.map(o => [o.k, R2(o.bet), o.n]), { total: true });

    ws = sheet('Rounds', 'Round-level Summaries');
    table(ws, 4, [text('Date/Time', 20), text('Player ID', 14), text('Round ID', 16), text('Table', 10), text('Dealer ID', 11), ...CATS.map(c => money(c)), money('Total bet'), money('Total win'), money('NET EUR'), text('Positions', 36)],
      A.R.map(x => [x.ts, x.pl, x.rid, x.tb, x.dl, ...CATS.map(c => R2(x[c])), R2(x.bet), R2(x.win), R2(x.net), x.ls.map(l => l.pos).join(' ')]), { total: true, list: true });

    ws = sheet('Betting Records', 'Filtered Betting Records');
    table(ws, 4, [text('Date/Time', 20), text('Player ID', 14), text('IP address', 16), text('Dealer ID', 11), text('Round ID', 16), text('Game type', 16), text('Table', 10), text('Bet position', 16), text('Category', 12), text('Currency', 10), money('Bet EUR'), money('Win EUR'), money('NET EUR')],
      A.L.map(l => [l.ts, l.pl, l.ip, l.dl, l.rid, l.gt, l.tb, l.pos, l.cat, l.cu, l.bet, l.win, l.net]), { total: true, list: true });

    const buf = await wb.xlsx.writeBuffer();
    await saveFile(`Common_Blackjack_Export_${today()}.xlsx`, new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    msg('Excel export ready.');
  } catch (e) {
    msg('Excel export failed: ' + expMsg(e));
    console.error(e);
  }
}
