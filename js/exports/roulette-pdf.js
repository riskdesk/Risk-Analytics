// === European Roulette PDF Export (A4 Landscape) ===
import { $, pu } from '../shared/dom.js';
import { eur, sg, pct, today } from '../shared/formatting.js';
import { sum, hx, expMsg } from '../shared/utilities.js';
import { PDFLIBS, loadLib, saveFile, svgPng } from '../shared/file-import.js';
import { prog, showLoading, hideLoading } from '../shared/loading.js';
import { RED, TC, MN, cname, tnm, RState } from '../roulette/state.js';
import { filtText } from '../roulette/filters.js';
import { ct, mkSc } from '../roulette/charts.js';

export function domTbl(id, idx) {
  const el = $(id), tb = el && el.querySelectorAll('table')[idx || 0];
  if (!tb) return null;
  const trs = [...tb.querySelectorAll('tr')], hc = [...trs[0].children], keep = hc.map(th => th.dataset.ns === undefined);
  const txt = c => {
    const k = c.cloneNode(true);
    k.querySelectorAll('.sb,i.dot').forEach(x => x.remove());
    return pu(k.textContent.replace(/\s+/g, ' ').trim());
  };
  const head = hc.filter((_, i) => keep[i]).map(txt), body = [], tot = [];
  trs.slice(1).forEach(r => {
    const row = [...r.children].filter((_, i) => keep[i]).map(txt);
    (r.classList.contains('tot') ? tot : body).push(row);
  });
  return { head, body, tot };
}

export function ptxt(p) {
  const c = p.cloneNode(true);
  c.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
  c.querySelectorAll('.pill').forEach(s => s.textContent = s.textContent + ' ');
  return pu(c.textContent.replace(/[ \t]+/g, ' ').trim());
}

export async function exportPDF() {
  const { L, V, S, DB, FILEI, HASD } = RState;
  if (!L.length || !V.A) return;
  try {
    showLoading();
    await prog(2, 'Preparing PDF report…', 'Loading PDF libraries');
    await loadLib(PDFLIBS[0]);
    window.jsPDF = window.jspdf.jsPDF;
    await loadLib(PDFLIBS[1]);

    const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const PW = 297, PH = 210, M = 12, TOP = 22, BOT = PH - 16, W = PW - 2 * M;
    let y = TOP;
    const INK = [20, 24, 31], MUT = [102, 112, 125], ACC = [31, 111, 235], LN = [227, 230, 236];
    const A = V.A, AB = V.AB, TY = V.TY, ft = filtText(), gen = new Date().toLocaleString('en-GB');
    const E = v => pu(eur(v)), SG = v => pu(sg(v)), np = () => { doc.addPage(); y = TOP; }, ens = h => { if (y + h > BOT) np(); };

    const sec = (t, sub) => {
      ens(18);
      doc.setFillColor(...ACC);
      doc.rect(M, y, 1.6, 6.5, 'F');
      doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(...INK);
      doc.text(pu(t), M + 4, y + 5);
      const w = doc.getTextWidth(pu(t));
      if (sub) {
        doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...MUT);
        doc.text(pu(sub), M + 8 + w, y + 5);
      }
      y += 11;
    };
    const sub2 = (t, x) => {
      doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...INK);
      doc.text(pu(t), x, y + 3);
    };
    const para = (t, fs, col, w) => {
      doc.setFont('helvetica', 'normal').setFontSize(fs || 8.5).setTextColor(...(col || MUT));
      const ls = doc.splitTextToSize(pu(t), w || W);
      ens(ls.length * (fs ? fs * .5 : 4.2) + 3);
      doc.text(ls, M, y + 3);
      y += ls.length * (fs ? fs * .5 : 4.2) + 3;
    };
    const card = (x, yy, w, h, lab, val, sub, col) => {
      doc.setDrawColor(...LN).setFillColor(255, 255, 255);
      doc.roundedRect(x, yy, w, h, 2.5, 2.5, 'FD');
      doc.setFont('helvetica', 'bold').setFontSize(7).setTextColor(...MUT);
      doc.text(pu(lab).toUpperCase(), x + 4, yy + 6);
      doc.setFontSize(16).setTextColor(...(col || INK));
      doc.text(pu(val), x + 4, yy + 15);
      doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUT);
      doc.text(pu(sub || ''), x + 4, yy + 21);
    };
    const tbl = (id, idx, o = {}) => {
      const t = domTbl(id, idx);
      if (!t || !t.body.length) return false;
      ens(24);
      doc.autoTable({
        head: [t.head],
        body: t.body,
        foot: t.tot.length ? t.tot : undefined,
        showFoot: 'lastPage',
        startY: y,
        margin: { left: o.left || M, right: M, top: TOP, bottom: 16 },
        tableWidth: o.width || 'auto',
        theme: 'grid',
        styles: { font: 'helvetica', fontSize: o.fs || 7.5, cellPadding: o.pad || 1.4, lineColor: LN, lineWidth: .15, textColor: INK, overflow: 'linebreak' },
        headStyles: { fillColor: INK, textColor: 255, fontStyle: 'bold' },
        footStyles: { fillColor: [233, 236, 242], textColor: INK, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 249, 252] },
        columnStyles: { 0: { fontStyle: 'bold' } },
        didParseCell: d => {
          const c = d.cell, tx = (c.text || []).join('');
          c.styles.halign = d.column.index ? 'right' : 'left';
          if (d.section === 'head') return;
          if (/^\+[€\d]/.test(tx)) c.styles.textColor = [214, 53, 43];
          else if (/^-[€\d]/.test(tx)) c.styles.textColor = [31, 111, 235];
          else if (tx === 'Alert') { c.styles.textColor = [214, 53, 43]; c.styles.fontStyle = 'bold'; }
          else if (tx === 'Watch') { c.styles.textColor = [185, 122, 0]; c.styles.fontStyle = 'bold'; }
        }
      });
      y = doc.lastAutoTable.finalY + 6;
      return true;
    };
    const svgOf = id => {
      const e = $(id) && $(id).querySelector('svg');
      return e ? e.outerHTML : null;
    };
    const img = async (id, x, w, sc) => {
      const s = svgOf(id);
      if (!s) return 0;
      const p = await svgPng(s, sc || 2.4), h = w * p.h / p.w;
      doc.addImage(p.url, 'PNG', x, y, w, h);
      return h;
    };

    /* page 1 */
    doc.setFillColor(...INK); doc.rect(0, 0, PW, 40, 'F');
    doc.setFillColor(...ACC); doc.rect(0, 40, PW, 1.6, 'F');
    doc.setTextColor(255, 255, 255).setFont('helvetica', 'bold').setFontSize(24);
    doc.text('Roulette Exposure & Results Report', M, 19);
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(190, 200, 215);
    doc.text(pu(`Generated ${gen}  |  Source file: ${FILEI.name || 'uploaded file'}`), M, 28);
    doc.text(pu(`${L.length.toLocaleString()} lines imported  |  ${DB.min} to ${DB.max}`), M, 34);
    y = 47;
    sec('Applied filters', 'the report reflects exactly this selection');
    const bw = (W - 8) / 3;
    ft.forEach(([k, v], i) => {
      const x = M + (i % 3) * (bw + 4), yy = y + Math.floor(i / 3) * 16;
      doc.setDrawColor(...LN).setFillColor(248, 249, 252);
      doc.roundedRect(x, yy, bw, 14, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold').setFontSize(7).setTextColor(...MUT);
      doc.text(pu(k).toUpperCase(), x + 4, yy + 5);
      doc.setFontSize(10).setTextColor(...INK);
      doc.text(doc.splitTextToSize(pu(v), bw - 8)[0], x + 4, yy + 11);
    });
    y += 35;

    sec('Key figures');
    const cw4 = (W - 12) / 4, cw3 = (W - 8) / 3, UP = [214, 53, 43], DN = [31, 111, 235], cov = AB.B.filter(v => v > 1e-9).length;
    [
      ['Total bet', E(A.b), `${A.lines.toLocaleString()} lines | ${A.rounds.toLocaleString()} rounds`],
      ['Total win', E(A.w), `Largest win ${A.mx ? E(A.mx.w) : '-'}`],
      ['Player net', SG(A.n), 'player view (win - bet)', A.n > 0.004 ? UP : A.n < -0.004 ? DN : INK],
      ['House result', SG(-A.n), 'positive = house ahead', -A.n > 0.004 ? DN : -A.n < -0.004 ? UP : INK]
    ].forEach((c, i) => card(M + i * (cw4 + 4), y, cw4, 24, c[0], c[1], c[2], c[3]));
    y += 28;
    [
      ['RTP (return to player)', pct(A.w, A.b), 'win / bet'],
      ['Hit rate', pct(A.hit, A.lines), `${A.hit.toLocaleString()} winning lines of ${A.lines.toLocaleString()}`],
      ['Number coverage', `${cov} / 37`, 'numbers with at least one bet']
    ].forEach((c, i) => card(M + i * (cw3 + 4), y, cw3, 24, c[0], c[1], c[2]));
    y += 29;

    const pk = A[S.m].indexOf(Math.max(...A[S.m])), hl = [];
    if (A.ub || A.uw) hl.push(`${E(A.ub)} bet and ${E(A.uw)} won sit on Other Game records or unrecognised positions: included in totals, not on the wheel.`);
    if (Math.max(...A[S.m]) > 0) hl.push(`Highest ${MN[S.m].toLowerCase()} on number ${pk} (${S.m === 'N' ? SG(A[S.m][pk]) : E(A[S.m][pk])}).`);
    if (V.ds) {
      const al = V.ds.filter(o => o.V > 0 && Math.abs(o.z) >= 3).length;
      hl.push(`${V.ds.length} dealers in selection, ${al} with a luck score beyond |3| (indicator for review, not proof).`);
    }
    if (hl.length) {
      sub2('Highlights', M);
      y += 5;
      hl.forEach(t => para('- ' + t, 8.5, INK));
    }

    /* page 2: wheel */
    await prog(20, 'Building PDF…', 'Roulette wheel');
    np();
    sec('Roulette wheel exposure', `${MN[S.m]} | ${S.f === 'ALL' ? 'all bet types' : tnm(S.f)}`);
    const wp = await svgPng(svgOf('wheel'), 3);
    doc.addImage(wp.url, 'PNG', M, y, 146, 146);
    const rx = M + 154, rw = W - 154;
    doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...INK);
    doc.text('Colour scale', rx, y + 3);
    const sc = mkSc(A[S.m], S.m);
    if (sc.mx) {
      for (let i = 0; i < 80; i++) {
        const u = i / 79;
        const c = S.m === 'N' ? ct(Math.abs(u * 2 - 1), u < .5, 'N') : ct(u, false, S.m);
        doc.setFillColor(...c);
        doc.rect(rx + i * rw / 80, y + 6, rw / 80 + .15, 5, 'F');
      }
      doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(...MUT);
      const tk = S.m === 'N' ? [[-1, 0], [-.25, .25], [0, .5], [.25, .75], [1, 1]] : [[0, 0], [.05, Math.sqrt(.05)], [.25, .5], [.5, Math.sqrt(.5)], [1, 1]];
      tk.forEach(([v, p], i) => doc.text(pu(S.m === 'N' ? sg(sc.mx * v) : eur(sc.mx * v)), rx + p * rw, y + 15, { align: i === 0 ? 'left' : i === tk.length - 1 ? 'right' : 'center' }));
    }
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUT);
    const lg = doc.splitTextToSize(pu(S.m === 'N' ? 'Blue favours the house, red costs the house (player ahead). Square-root scale. White outline marks the densest 5-number neighbourhood; inner bars show size.' : 'Blue = low, green/yellow = medium, red = high exposure, grey = none. Square-root scale. White outline marks the densest 5-number neighbourhood; inner bars show size.'), rw);
    doc.text(lg, rx, y + 20);
    const M0 = A[S.m], ord = [...Array(37).keys()].sort((a, b) => M0[b] - M0[a] || a - b).slice(0, 10);
    const tt = sum(M0);
    doc.autoTable({
      head: [['Rank', 'Number', 'Colour', MN[S.m], 'Share']],
      body: ord.map((n, i) => [i + 1, n, cname(n), S.m === 'N' ? SG(M0[n]) : E(M0[n]), S.m === 'N' ? '-' : pct(M0[n], tt)]),
      startY: y + 34,
      margin: { left: rx, right: M, top: TOP, bottom: 16 },
      tableWidth: rw,
      theme: 'grid',
      styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.5, lineColor: LN, lineWidth: .15, textColor: INK },
      headStyles: { fillColor: INK, textColor: 255 },
      alternateRowStyles: { fillColor: [248, 249, 252] },
      didParseCell: d => {
        if (d.section === 'body' && d.column.index === 1) {
          const n = +d.cell.text[0];
          d.cell.styles.fontStyle = 'bold';
          d.cell.styles.textColor = n === 0 ? [15, 122, 61] : RED.has(n) ? [214, 53, 43] : INK;
        }
      }
    });
    y += 150;

    /* page 3: charts */
    await prog(35, 'Building PDF…', 'Charts');
    np();
    sec('Bet vs win and cumulative net result');
    const hw = (W - 5) / 2;
    sub2('Bet vs win by period', M);
    sub2('Cumulative net result (player view)', M + hw + 5);
    y += 5;
    const h1 = await img('ch1', M, hw), h2 = await img('ch2', M + hw + 5, hw);
    y += Math.max(h1, h2) + 6;
    ens(70);
    sub2('Activity by hour of day', M);
    sub2('Largest winning lines', M + hw + 5);
    y += 5;
    const yy0 = y, h3 = await img('ch3', M, hw);
    const ys = y;
    y = yy0;
    tbl('big', 0, { left: M + hw + 5, width: hw, fs: 7 });
    y = Math.max(y, ys + h3 + 6);

    /* page 4: bet types */
    await prog(48, 'Building PDF…', 'Bet types');
    np();
    sec('Bet type breakdown', "includes Even Chances and Other Game");
    let sx = M;
    const ttl = AB.b || 1;
    doc.setLineWidth(.1);
    for (const k of Object.keys(TY)) {
      const w = TY[k].b / ttl * W;
      if (w <= 0) continue;
      doc.setFillColor(...hx(TC[k]));
      doc.rect(sx, y, w, 6, 'F');
      sx += w;
    }
    y += 10;
    let lx = M;
    Object.keys(TY).forEach(k => {
      doc.setFillColor(...hx(TC[k]));
      doc.circle(lx + 1.5, y + 1.5, 1.4, 'F');
      doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...INK);
      const t = `${tnm(k)} ${pct(TY[k].b, ttl)}`;
      doc.text(pu(t), lx + 4.5, y + 2.8);
      lx += doc.getTextWidth(pu(t)) + 10;
    });
    y += 8;
    tbl('tmix', 0, { fs: 8.5, pad: 2 });
    const minis = [...$('multi').querySelectorAll('.mini')];
    if (minis.length) {
      ens(70);
      sec('Bet types vs combined exposure', `${MN[S.m]} | shared colour scale`);
      const mw = (W - 4 * 5) / 5;
      let col = 0;
      for (const m of minis) {
        if (col === 5) { col = 0; y += mw + 12; ens(mw + 12); }
        const s = m.querySelector('svg').outerHTML, p = await svgPng(s, 2.2), x = M + col * (mw + 5);
        doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(...INK);
        doc.text(pu(m.querySelector('b').textContent), x + mw / 2, y + 3, { align: 'center' });
        doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUT);
        doc.text(pu(m.querySelector('span').textContent), x + mw / 2, y + 7, { align: 'center' });
        doc.addImage(p.url, 'PNG', x, y + 8, mw, mw);
        col++;
      }
      y += mw + 14;
    }

    /* tables & exposure */
    await prog(60, 'Building PDF…', 'Tables and exposure');
    np();
    sec('Table analysis', S.t === 'ALL' ? 'all tables in the selection' : 'filtered to Table ' + S.t);
    tbl('tcmp', 0, { fs: 8 });
    np();
    sec('Exposure, concentration and sectors');
    [...$('conc').querySelectorAll('p')].forEach(p => para(ptxt(p), 8.5, INK));
    tbl('conc', 0, { fs: 8 });
    ens(30);
    [...$('low').querySelectorAll('p')].forEach(p => para(ptxt(p), 8.5, INK));

    /* number breakdown */
    np();
    sec('Number-by-number breakdown', 'Bet, win and net result per number (allocated by coverage)');
    tbl('brk', 0, { fs: 6.5, pad: .5 });

    /* dealers */
    if (HASD && V.ds && V.ds.length) {
      await prog(72, 'Building PDF…', 'Dealer analysis');
      np();
      sec('Dealer analysis', 'indicators for possible dealer-player collusion');
      para(ptxt($('dsum')), 8.5, INK);
      sub2('Luck score vs bet volume', M);
      sub2('Largest dealer results (player net, top 14 by size)', M + hw + 5);
      y += 5;
      const ys0 = y;
      const hs = await img('dsc', M, hw, 2.2);
      const dl = [...V.ds].sort((a, b) => Math.abs(b.n) - Math.abs(a.n)).slice(0, 14), mx = Math.max(.01, ...dl.map(o => Math.abs(o.n))), bx = M + hw + 5, cx = bx + 16 + 34;
      dl.forEach((o, i) => {
        const yy = ys0 + i * 4.9;
        doc.setFont('helvetica', 'bold').setFontSize(7.5).setTextColor(...INK);
        doc.text('D' + o.id, bx, yy + 3.2);
        const L2 = Math.abs(o.n) / mx * 34;
        doc.setFillColor(...(o.n >= 0 ? [214, 53, 43] : [31, 111, 235]));
        doc.rect(o.n >= 0 ? cx : cx - L2, yy + .6, L2, 3.2, 'F');
        doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(...MUT);
        doc.text(pu(`${sg(o.n)}  (${(o.mg * 100).toFixed(1)}%)`), bx + hw, yy + 3.2, { align: 'right' });
      });
      doc.setDrawColor(...MUT).setLineWidth(.2).line(cx, ys0, cx, ys0 + 14 * 4.9);
      y = Math.max(ys0 + 14 * 4.9, ys0 + hs) + 6;
      await prog(80, 'Building PDF…', 'Dealer heatmap');
      ens(95);
      sub2('Winning numbers by dealer (wheel order; player win in rounds where the number hit)', M);
      y += 5;
      const hh = await img('dhm', M, W, 2);
      y += hh + 3;
      para('Winning numbers are inferred per round: covered by every winning line and by no losing line; unresolved rounds are left out.', 7.5);
      np();
      sec('Dealer table');
      tbl('dtab', 0, { fs: 7, pad: 1 });
      ens(40);
      sec('Largest dealer-number wins');
      tbl('dpair', 0, { fs: 8 });
    }

    /* validation */
    await prog(90, 'Building PDF…', 'Validation');
    np();
    sec('Data validation and reconciliation', 'whole file, independent of filters');
    para(`File: ${FILEI.name || '-'} | rows read ${(FILEI.rows || 0).toLocaleString()} | lines imported ${L.length.toLocaleString()} | rows skipped ${(FILEI.skip || 0).toLocaleString()}`, 8.5, INK);
    sub2('Per table: file totals vs amounts allocated to numbers', M);
    y += 5;
    tbl('val', 0, { fs: 7 });
    ens(60);
    sub2('By bet type', M);
    y += 5;
    tbl('val', 1, { fs: 8, width: 150 });
    ens(40);
    sub2('By game type', M);
    y += 5;
    tbl('val', 2, { fs: 8, width: 150 });
    para('Method: each line is spread equally across the numbers it covers (Straight 100%, Split /2, Street /3, Corner /4, Six Line /6, Column and Dozen /12, Red, Black, Odd, Even, Low and High /18 with 0 excluded). Win and net use the same split, so per-number win and net are attributed results, not spin outcomes. Other Game records and unrecognised positions are never placed on the wheel but remain in all totals. Net uses the NET EUR column when present.', 8);

    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      if (i > 1) {
        doc.setFillColor(...INK); doc.rect(0, 0, PW, 12, 'F');
        doc.setFillColor(...ACC); doc.rect(0, 12, PW, .8, 'F');
        doc.setTextColor(255, 255, 255).setFont('helvetica', 'bold').setFontSize(9);
        doc.text('Roulette Exposure & Results Report', M, 7.8);
        doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(190, 200, 215);
        doc.text(pu(ft.slice(0, 5).map(([k, v]) => k + ': ' + v.replace(/All data \(.*\)/, 'All data')).join('  |  ')), PW - M, 7.8, { align: 'right' });
      }
      doc.setDrawColor(...LN).setLineWidth(.2).line(M, PH - 11, PW - M, PH - 11);
      doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUT);
      doc.text('Generated ' + gen, M, PH - 6.5);
      doc.text(`Page ${i} of ${n}`, PW - M, PH - 6.5, { align: 'right' });
    }
    await prog(97, 'Saving PDF…', '');
    await saveFile(`Roulette_Report_${today()}.pdf`, doc.output('blob'));
    await prog(100, 'Done');
    await new Promise(r => setTimeout(r, 300));
    hideLoading();
  } catch (e) {
    hideLoading();
    if ($('imp')) $('imp').textContent = 'PDF export: ' + expMsg(e);
    console.error(e);
  }
}
