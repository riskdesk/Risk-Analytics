// === European Roulette PDF Export (A4 Landscape) ===
import { $, pu } from '../shared/dom.js';
import { eur, sg, pct, today } from '../shared/formatting.js';
import { sum, hx, expMsg } from '../shared/utilities.js';
import { PDFLIBS, loadLib, saveFile, svgPng } from '../shared/file-import.js';
import { prog, showLoading, hideLoading } from '../shared/loading.js';
import { RED, TC, MN, cname, tnm, RState } from '../roulette/state.js';
import { filtText, flt } from '../roulette/filters.js';
import { ct, mkSc } from '../roulette/charts.js';
import { COLS, EVEN_NAMES, buildRounds, boardPositions, boardChipText, wheelSvg, wheelValues } from '../roulette/rounds.js';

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

// Draws the roulette table board (same layout as the round detail view) with one chip per bet position
const CHIP = {
  bet: { f: [245, 213, 74], l: [134, 101, 26], t: [50, 37, 10] },
  win: { f: [69, 213, 176], l: [8, 100, 79], t: [7, 60, 49] },
  pos: { f: [237, 102, 102], l: [140, 34, 43], t: [80, 16, 21] },
  neg: { f: [108, 167, 237], l: [32, 76, 130], t: [16, 45, 80] },
  zero: { f: [185, 189, 197], l: [112, 118, 128], t: [66, 71, 80] }
};
function drawBoard(doc, x, y, w, data) {
  const cw = w / 14, rh = w / 14, h = rh * 5, LINE = [23, 25, 35];
  const cell = (cx, cy, cwid, chei, fill, label, fs) => {
    doc.setFillColor(...fill).setDrawColor(...LINE).setLineWidth(.2);
    doc.rect(cx, cy, cwid, chei, 'FD');
    if (label) {
      doc.setFont('helvetica', 'bold').setFontSize(fs || 7).setTextColor(247, 247, 250);
      doc.text(pu(label), cx + cwid / 2, cy + chei / 2 + (fs || 7) * .12, { align: 'center' });
    }
  };
  const diamond = (cx, cy, r, col) => {
    doc.setFillColor(...col);
    doc.triangle(cx - r, cy, cx + r, cy, cx, cy - r * 1.3, 'F');
    doc.triangle(cx - r, cy, cx + r, cy, cx, cy + r * 1.3, 'F');
  };
  doc.setFillColor(48, 49, 64).rect(x, y, w, h, 'F');
  cell(x, y, cw, rh * 3, [18, 134, 95], '0', 10);
  for (let n = 1; n <= 36; n++) {
    cell(x + (Math.floor((n - 1) / 3) + 1) * cw, y + ((n - 1) % 3) * rh, cw, rh, RED.has(n) ? [201, 47, 56] : [32, 35, 45], String(n), 8);
  }
  for (let r = 0; r < 3; r++) cell(x + 13 * cw, y + r * rh, cw, rh, [48, 49, 64], '2 to 1', 6);
  ['FIRST DOZEN', 'SECOND DOZEN', 'THIRD DOZEN'].forEach((t, i) => cell(x + (1 + i * 4) * cw, y + 3 * rh, cw * 4, rh, [52, 52, 67], t, 6.5));
  EVEN_NAMES.forEach((t, i) => {
    const cx = x + (1 + i * 2) * cw;
    cell(cx, y + 4 * rh, cw * 2, rh, [52, 52, 67], i === 2 || i === 3 ? '' : t, 6.5);
    if (i === 2) diamond(cx + cw, y + 4.5 * rh, 2.2, [220, 48, 56]);
    if (i === 3) diamond(cx + cw, y + 4.5 * rh, 2.2, [5, 6, 9]);
  });
  const { positioned, max, metric } = data;
  doc.setLineWidth(.25);
  positioned.forEach(g => {
    const v = g[metric], c = Math.abs(v) < 1e-6 ? CHIP.zero : metric === 'net' ? (v > 0 ? CHIP.pos : CHIP.neg) : CHIP[metric];
    const d = w * (19 + 6 * Math.sqrt(Math.abs(v) / max)) / 570, cx = x + g.x / 14 * w, cy = y + g.y / 5 * h;
    doc.setFillColor(...c.f).setDrawColor(...c.l);
    doc.circle(cx, cy, d / 2, 'FD');
    doc.setFont('helvetica', 'bold').setFontSize(5).setTextColor(...c.t);
    doc.text(pu(boardChipText(v)), cx, cy + .65, { align: 'center' });
  });
  return h;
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

    const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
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

    /* round-by-round: top 10 winning rounds */
    await prog(84, 'Building PDF…', 'Round-by-round analysis');
    {
      const RM = S.m === 'W' ? 'win' : S.m === 'N' ? 'net' : 'bet', RN = { bet: 'Bet', win: 'Win', net: 'Net result' }[RM];
      const allR = buildRounds(flt()), nTotal = new Set(allR.map(r => r.tb + '|' + r.rid)).size;
      const top = allR.filter(r => r.win > 0).sort((a, b) => b.win - a.win || b.net - a.net).slice(0, 10);
      np();
      sec('Round-by-round analysis', 'top 10 winning rounds of the selection');
      para(`${nTotal.toLocaleString()} rounds in the selection (one row per player per table round). Only the ${top.length} rounds with the highest total win are detailed here, ranked by total win; the complete round list is in the Excel export. Exposure on each round page shows: ${RN.toLowerCase()}.`, 8.5, INK);
      if (!top.length) {
        para('No winning rounds in this selection.', 8.5, INK);
      } else {
        const cols = (allR.some(r => r.Rest !== undefined) ? [...COLS, ['Rest', 'Other']] : COLS).filter(([k]) => top.some(r => r[k]));
        const head = ['#', 'Date / Time', 'Player', 'Round ID', 'Table', ...(HASD ? ['Dealer'] : []), ...cols.map(c => c[1]), 'Total bet', 'Total win', 'NET', 'Win / bet'];
        doc.autoTable({
          head: [head],
          body: top.map((r, i) => [i + 1, r.ts, r.pl, r.rid, r.tb, ...(HASD ? [r.dl] : []), ...cols.map(([k]) => r[k] ? E(r[k]) : '-'), E(r.bet), E(r.win), SG(r.net), r.bet ? (r.win / r.bet).toFixed(1) + 'x' : '-'].map(pu)),
          startY: y,
          margin: { left: M, right: M, top: TOP, bottom: 16 },
          theme: 'grid',
          styles: { font: 'helvetica', fontSize: 7.5, cellPadding: 1.5, lineColor: LN, lineWidth: .15, textColor: INK, overflow: 'linebreak' },
          headStyles: { fillColor: INK, textColor: 255, fontStyle: 'bold' },
          alternateRowStyles: { fillColor: [248, 249, 252] },
          didParseCell: d => {
            const tx = (d.cell.text || []).join('');
            d.cell.styles.halign = d.column.index >= (HASD ? 6 : 5) ? 'right' : 'left';
            if (d.section === 'head') return;
            if (/^\+[€\d]/.test(tx)) d.cell.styles.textColor = UP;
            else if (/^-[€\d]/.test(tx)) d.cell.styles.textColor = DN;
          }
        });
        y = doc.lastAutoTable.finalY + 6;

        for (let i = 0; i < top.length; i++) {
          const r = top[i];
          await prog(84 + (i + 1) / top.length * 5, 'Building PDF…', `Round ${i + 1} of ${top.length}`);
          np();
          sec(`#${i + 1}  Round ${r.rid}`, `${r.ts}  |  Player ${r.pl}  |  Table ${r.tb}${HASD ? '  |  Dealer ' + r.dl : ''}`);
          [
            ['Total bet', E(r.bet), `${r.ls.length} line(s)`],
            ['Total win', E(r.win), r.bet ? `${(r.win / r.bet).toFixed(1)}x the bet` : ''],
            ['Player net', SG(r.net), 'player view (win - bet)', r.net > 0.004 ? UP : r.net < -0.004 ? DN : INK],
            ['House result', SG(-r.net), 'positive = house ahead', -r.net > 0.004 ? DN : -r.net < -0.004 ? UP : INK]
          ].forEach((c, k) => card(M + k * (cw4 + 4), y, cw4, 24, c[0], c[1], c[2], c[3]));
          y += 28;
          const wsz = 72, avail = W - wsz - 8, bw = Math.min(avail, 165), bx = M + wsz + 8 + (avail - bw) / 2, wp = await svgPng(wheelSvg(r, RM), 2.2);
          doc.addImage(wp.url, 'PNG', M, y, wsz, wsz);
          const bh = drawBoard(doc, bx, y + 2, bw, boardPositions(r, RM));
          doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUT);
          const nt = doc.splitTextToSize(pu(`Table chips show the ${RN.toLowerCase()} on each original bet position; wheel bars attribute multi-number bets equally across the numbers they cover. ${RM === 'net' ? 'Red = player ahead, blue = player behind.' : ''}`), bw);
          doc.text(nt, bx, y + bh + 6);
          const wv = wheelValues(r, RM);
          if (Math.abs(wv.unallocated[RM]) > 1e-6) {
            doc.text(pu(`Unallocated ${RM}: ${RM === 'net' ? sg(wv.unallocated[RM]) : eur(wv.unallocated[RM])} (positions that do not map to roulette numbers).`), bx, y + bh + 6 + nt.length * 3.4 + 1);
          }
          y += wsz + 5;
          const G = new Map();
          r.ls.forEach(l => {
            const k = l.pos0 || l.lbl || 'Unknown', g = G.get(k) || G.set(k, { pos: k, n: 0, b: 0, w: 0, nt: 0 }).get(k);
            g.n++; g.b += l.b; g.w += l.w; g.nt += l.nt;
          });
          const pr = [...G.values()].sort((a, b) => b.w - a.w || b.b - a.b);
          doc.autoTable({
            head: [['Bet position', 'Lines', 'Bet', 'Win', 'Net (player)', 'Win / bet']],
            body: pr.map(g => [g.pos, g.n, E(g.b), E(g.w), SG(g.nt), g.b ? (g.w / g.b).toFixed(1) + 'x' : '-'].map(pu)),
            foot: [['Total', r.ls.length, E(r.bet), E(r.win), SG(r.net), r.bet ? (r.win / r.bet).toFixed(1) + 'x' : '-'].map(pu)],
            showFoot: 'lastPage',
            startY: y,
            margin: { left: M, right: M, top: TOP, bottom: 16 },
            theme: 'grid',
            styles: { font: 'helvetica', fontSize: 7, cellPadding: .9, lineColor: LN, lineWidth: .15, textColor: INK },
            headStyles: { fillColor: INK, textColor: 255, fontStyle: 'bold' },
            footStyles: { fillColor: [233, 236, 242], textColor: INK, fontStyle: 'bold' },
            alternateRowStyles: { fillColor: [248, 249, 252] },
            columnStyles: { 0: { fontStyle: 'bold' } },
            didParseCell: d => {
              const tx = (d.cell.text || []).join('');
              d.cell.styles.halign = d.column.index ? 'right' : 'left';
              if (d.section === 'head') return;
              if (/^\+[€\d]/.test(tx)) d.cell.styles.textColor = UP;
              else if (/^-[€\d]/.test(tx)) d.cell.styles.textColor = DN;
            }
          });
          y = doc.lastAutoTable.finalY + 6;
        }
      }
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
