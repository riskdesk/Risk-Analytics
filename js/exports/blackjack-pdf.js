// === Common Blackjack Investigation PDF Export (A4 Portrait) ===
import { $, pu } from '../shared/dom.js';
import { eur, sgBj as sg, pc, fi, cp, today } from '../shared/formatting.js';
import { sd } from '../shared/utilities.js';
import { PDFLIBS, loadLib, saveFile, LIGHT } from '../shared/file-import.js';
import { prog, showLoading, hideLoading } from '../shared/loading.js';
import { CATS, CC, B } from '../blackjack/state.js';
import { agg } from '../blackjack/calculations.js';

export async function expPdf() {
  const A = B.A;
  if (!A) return;
  try {
    showLoading();
    await prog(3, 'Preparing Investigation PDF…', 'Loading PDF libraries');
    await loadLib(PDFLIBS[0]);
    window.jsPDF = window.jspdf.jsPDF;
    await loadLib(PDFLIBS[1]);

    const doc = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const INK = [20, 24, 31], SUBINK = [43, 51, 66], MUT = [102, 112, 125], ACC = [31, 111, 235];
    const AMB = [245, 158, 11], GRN = [15, 122, 61];
    const UP = [214, 53, 43], DN = [31, 111, 235], LN = [227, 230, 236], BG_SOFT = [248, 249, 252], ZERO = [233, 236, 242];
    const CAT_RGB = { Main: [59,130,246], Double: [20,184,166], Split: [168,85,247], Pair: [245,158,11], '21+3': [236,72,153], Insurance: [34,197,94], Other: [148,163,184] };

    const E = v => pu(eur(v));
    const SG = v => pu(sg(v));
    const PC = (v, d = 1) => pu(pc(v, d));
    const FI = v => pu(fi(v));
    const genStr = new Date().toLocaleString('en-GB');
    const F = B.F;

    const PW = 210, PH = 297, M = 13, TOP = 21, BOT = PH - 16, W = PW - 2 * M;
    let y = TOP;

    const newPage = () => {
      doc.addPage('a4', 'portrait');
      y = TOP;
    };
    const ensure = h => {
      if (y + h > BOT) newPage();
    };

    const secHdr = (numLabel, title, sub) => {
      ensure(20);
      doc.setFillColor(...ACC);
      doc.rect(M, y, 2, 7.5, 'F');
      doc.setFont('helvetica', 'bold').setFontSize(7.5).setTextColor(...ACC);
      doc.text(pu(numLabel).toUpperCase(), M + 4.5, y + 3);
      doc.setFont('helvetica', 'bold').setFontSize(12.5).setTextColor(...INK);
      doc.text(pu(title), M + 4.5, y + 7.8);
      if (sub) {
        doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUT);
        doc.text(pu(sub), M + 4.5, y + 11.8);
        doc.setDrawColor(...LN).setLineWidth(0.25).line(M, y + 14, PW - M, y + 14);
        y += 17.5;
      } else {
        doc.setDrawColor(...LN).setLineWidth(0.25).line(M, y + 10.5, PW - M, y + 10.5);
        y += 14;
      }
    };

    const subHdr = (title, xPos = M, yPos = y) => {
      doc.setFont('helvetica', 'bold').setFontSize(8.8).setTextColor(...SUBINK);
      doc.text(pu(title), xPos, yPos + 3.5);
    };

    const renderSvgToPng = (svgStr, scale = 2.6) => new Promise((res, rej) => {
      let s = svgStr.replace(/var\(--([a-z]+)\)/g, (m, k) => LIGHT[k] || '#888');
      const vb = s.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
      if (!vb) return rej(new Error('Invalid chart viewBox.'));
      const w = +vb[1], h = +vb[2];
      s = s.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * scale)}" height="${Math.round(h * scale)}" font-family="Helvetica,Arial,sans-serif" `);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = Math.round(w * scale);
        c.height = Math.round(h * scale);
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0);
        res({ url: c.toDataURL('image/png'), w, h });
      };
      img.onerror = () => rej(new Error('Chart rasterization failed.'));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
    });

    const addSvg = async (svgStr, x, yPos, w, scale = 2.6) => {
      const p = await renderSvgToPng(svgStr, scale);
      const h = w * p.h / p.w;
      doc.addImage(p.url, 'PNG', x, yPos, w, h);
      return h;
    };

    /* High-res bespoke SVG builders tuned for A4 Portrait */
    const buildGroupedBarSvg = (labels, series, fmtFn, Wv = 720, Hv = 235) => {
      if (!labels.length) return null;
      const L = 58, R = 14, T = 16, Bm = 32, iw = Wv - L - R, ih = Hv - T - Bm;
      const mx = Math.max(1, ...series.flatMap(s => s.vals));
      let s = `<svg viewBox="0 0 ${Wv} ${Hv}">`;
      for (let i = 0; i <= 4; i++) {
        const yy = T + ih - (ih * i / 4);
        s += `<line x1="${L}" x2="${Wv - R}" y1="${yy}" y2="${yy}" stroke="#e3e6ec" stroke-width="1"/>`;
        s += `<text x="${L - 7}" y="${yy + 3.5}" text-anchor="end" font-size="10.5" fill="#667085">${pu(fmtFn(mx * i / 4))}</text>`;
      }
      const bw = iw / labels.length;
      const step = labels.length <= 12 ? 1 : Math.ceil(labels.length / 9);
      labels.forEach((lbl, i) => {
        series.forEach((sr, j) => {
          const val = sr.vals[i] || 0;
          const h = Math.max(0, (val / mx) * ih);
          const w = (bw * 0.78) / series.length;
          const x = L + i * bw + bw * 0.11 + j * w;
          s += `<rect x="${x.toFixed(1)}" y="${(T + ih - h).toFixed(1)}" width="${Math.max(1.5, w - 0.8).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${sr.color}"/>`;
        });
        if (i % step === 0) {
          s += `<text x="${(L + i * bw + bw / 2).toFixed(1)}" y="${Hv - 10}" text-anchor="middle" font-size="10" fill="#667085">${pu(lbl)}</text>`;
        }
      });
      return s + '</svg>';
    };

    const buildLineSvg = (labels, vals, color, zeroLine, fmtFn, areaFill, Wv = 720, Hv = 235) => {
      if (!labels.length) return null;
      const L = 62, R = 16, T = 16, Bm = 32, iw = Wv - L - R, ih = Hv - T - Bm;
      let mn = zeroLine ? Math.min(0, ...vals) : Math.min(...vals);
      let mx = zeroLine ? Math.max(0, ...vals) : Math.max(...vals);
      if (mx === mn) { mx += 1; mn = zeroLine ? Math.min(0, mn) : mn - 1; }
      const pad = (mx - mn) * 0.08;
      mn -= pad; mx += pad;
      const sp = mx - mn;
      const X = i => L + (labels.length > 1 ? (i * iw) / (labels.length - 1) : iw / 2);
      const Y = v => T + ih - ((v - mn) / sp) * ih;
      let s = `<svg viewBox="0 0 ${Wv} ${Hv}">`;
      for (let i = 0; i <= 4; i++) {
        const val = mn + (sp * i) / 4;
        const yy = Y(val);
        s += `<line x1="${L}" x2="${Wv - R}" y1="${yy}" y2="${yy}" stroke="#e3e6ec" stroke-width="1"/>`;
        s += `<text x="${L - 7}" y="${yy + 3.5}" text-anchor="end" font-size="10.5" fill="#667085">${pu(fmtFn(val))}</text>`;
      }
      if (zeroLine && mn <= 0 && mx >= 0) {
        s += `<line x1="${L}" x2="${Wv - R}" y1="${Y(0)}" y2="${Y(0)}" stroke="#667085" stroke-width="1.2" stroke-dasharray="4 3"/>`;
      }
      const pts = vals.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
      if (areaFill && labels.length > 1) {
        const base = zeroLine ? Y(0) : (T + ih);
        s += `<polygon points="${X(0).toFixed(1)},${base.toFixed(1)} ${pts} ${X(labels.length - 1).toFixed(1)},${base.toFixed(1)}" fill="${color}" opacity="0.11"/>`;
      }
      if (labels.length > 1) {
        s += `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
      }
      const step = labels.length <= 12 ? 1 : Math.ceil(labels.length / 9);
      vals.forEach((v, i) => {
        const ptCol = zeroLine ? (v >= 0 ? '#d6352b' : '#1f6feb') : color;
        s += `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${labels.length > 45 ? 2.2 : 3.4}" fill="${ptCol}"/>`;
        if (i % step === 0) {
          s += `<text x="${X(i).toFixed(1)}" y="${Hv - 10}" text-anchor="middle" font-size="10" fill="#667085">${pu(labels[i])}</text>`;
        }
      });
      return s + '</svg>';
    };

    const buildDonutSvg = (cats, totBet) => {
      const Wv = 400, Hv = 250, cx = 135, cy = 125, r = 82, C = 2 * Math.PI * r;
      const tot = totBet || 1;
      let off = 0;
      let s = `<svg viewBox="0 0 ${Wv} ${Hv}"><g transform="rotate(-90 ${cx} ${cy})">`;
      cats.forEach(c => {
        if (c.bet <= 0) return;
        const len = (c.bet / tot) * C;
        s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${CC[c.k] || '#94a3b8'}" stroke-width="34" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}"/>`;
        off += len;
      });
      s += `</g><text x="${cx}" y="${cy - 6}" text-anchor="middle" font-size="11.5" fill="#667085">TOTAL VOLUME</text>`;
      s += `<text x="${cx}" y="${cy + 15}" text-anchor="middle" font-size="18" font-weight="700" fill="#14181f">${pu('€' + cp(totBet))}</text>`;
      let ly = 32;
      cats.forEach(c => {
        const share = totBet ? (c.bet / totBet * 100).toFixed(1) + '%' : '0.0%';
        s += `<rect x="248" y="${ly - 9}" width="11" height="11" rx="2.5" fill="${CC[c.k] || '#94a3b8'}"/>`;
        s += `<text x="265" y="${ly}" font-size="11.5" font-weight="700" fill="#14181f">${pu(c.k)}</text>`;
        s += `<text x="265" y="${ly + 13}" font-size="10" fill="#667085">${pu(share)}</text>`;
        ly += 33;
      });
      return s + '</svg>';
    };

    const buildHorizBarSvg = (items, fmtFn, diverging = false, Wv = 680, Hv = null) => {
      if (!items.length) return null;
      const rowH = 26, T = 10, Bm = 12, L = 96, R = 95;
      const H = Hv || (T + Bm + items.length * rowH);
      const iw = Wv - L - R;
      const mx = Math.max(0.01, ...items.map(i => Math.abs(i.v)));
      let s = `<svg viewBox="0 0 ${Wv} ${H}">`;
      if (diverging) {
        const midX = L + iw / 2;
        s += `<line x1="${midX}" x2="${midX}" y1="${T - 3}" y2="${H - Bm + 3}" stroke="#667085" stroke-width="1.2"/>`;
        items.forEach((it, idx) => {
          const yy = T + idx * rowH;
          const barW = (Math.abs(it.v) / mx) * (iw / 2);
          const bx = it.v >= 0 ? midX : midX - barW;
          const col = it.v >= 0 ? '#d6352b' : '#1f6feb';
          s += `<text x="${L - 8}" y="${yy + 15}" text-anchor="end" font-size="11" font-weight="700" fill="#14181f">${pu(it.k).slice(0, 14)}</text>`;
          s += `<rect x="${L}" y="${yy + 4}" width="${iw}" height="14" rx="3" fill="#f1f3f7"/>`;
          if (barW > 0.5) s += `<rect x="${bx.toFixed(1)}" y="${yy + 4}" width="${barW.toFixed(1)}" height="14" rx="3" fill="${col}"/>`;
          s += `<text x="${Wv - 6}" y="${yy + 15}" text-anchor="end" font-size="10.5" font-weight="700" fill="${col}">${pu(fmtFn(it.v))}</text>`;
        });
      } else {
        items.forEach((it, idx) => {
          const yy = T + idx * rowH;
          const barW = (Math.max(0, it.v) / mx) * iw;
          s += `<text x="${L - 8}" y="${yy + 15}" text-anchor="end" font-size="11" font-weight="700" fill="#14181f">${pu(it.k).slice(0, 14)}</text>`;
          s += `<rect x="${L}" y="${yy + 4}" width="${iw}" height="14" rx="3" fill="#f1f3f7"/>`;
          if (barW > 0.5) s += `<rect x="${L}" y="${yy + 4}" width="${barW.toFixed(1)}" height="14" rx="3" fill="${it.color || '#1f6feb'}"/>`;
          s += `<text x="${Wv - 6}" y="${yy + 15}" text-anchor="end" font-size="10.5" font-weight="700" fill="#14181f">${pu(fmtFn(it.v))}</text>`;
        });
      }
      return s + '</svg>';
    };

    const buildHeatmapSvg = (M, keys, Wv = 780) => {
      if (!keys.length) return null;
      const ov = {};
      let Tbet = 0;
      for (const k of keys) {
        for (const c of CATS) {
          const v = (M.get(k) || {})[c] || 0;
          ov[c] = (ov[c] || 0) + v;
          Tbet += v;
        }
      }
      const L = 105, R = 14, T = 28, Bm = 10, rowH = 24;
      const cw = (Wv - L - R) / CATS.length;
      const H = T + keys.length * rowH + Bm;
      let s = `<svg viewBox="0 0 ${Wv} ${H}">`;
      CATS.forEach((c, j) => {
        s += `<text x="${L + j * cw + cw / 2}" y="18" text-anchor="middle" font-size="11" font-weight="700" fill="#14181f">${pu(c)}</text>`;
      });
      keys.forEach((k, i) => {
        const yy = T + i * rowH;
        const o = M.get(k) || {};
        const rowTot = CATS.reduce((a, c) => a + (o[c] || 0), 0);
        s += `<text x="${L - 8}" y="${yy + 16}" text-anchor="end" font-size="11" font-weight="700" fill="#14181f">${pu(k).slice(0, 15)}</text>`;
        CATS.forEach((c, j) => {
          const v = o[c] || 0;
          const sh = sd(v, rowTot);
          const ratio = sd(ov[c] || 0, Tbet) ? sh / (ov[c] / Tbet) : 0;
          const alpha = v > 0 ? Math.max(0.08, Math.min(0.88, (ratio - 0.4) / 2.2)) : 0;
          const fill = alpha > 0 ? `rgba(31,111,235,${alpha.toFixed(2)})` : '#f4f5f8';
          const tc = alpha > 0.48 ? '#ffffff' : '#14181f';
          s += `<rect x="${(L + j * cw + 2).toFixed(1)}" y="${yy + 2}" width="${(cw - 4).toFixed(1)}" height="${rowH - 4}" rx="4" fill="${fill}" stroke="#e3e6ec" stroke-width="0.6"/>`;
          s += `<text x="${(L + j * cw + cw / 2).toFixed(1)}" y="${yy + 16}" text-anchor="middle" font-size="10.5" font-weight="${v > 0 ? '700' : '400'}" fill="${tc}">${(sh * 100).toFixed(0)}%</text>`;
        });
      });
      return s + '</svg>';
    };

    /* =========================================================================
       SECTION 1 – COVER AND EXECUTIVE OVERVIEW (PORTRAIT)
       ========================================================================= */
    doc.setFillColor(...INK);
    doc.rect(0, 0, PW, 45, 'F');
    doc.setFillColor(...ACC);
    doc.rect(0, 45, PW, 2, 'F');

    doc.setFont('helvetica', 'bold').setFontSize(8.8).setTextColor(120, 175, 255);
    doc.text('CASINO RISK MANAGEMENT  |  CONFIDENTIAL INVESTIGATION REPORT', M, 13.5);
    doc.setFont('helvetica', 'bold').setFontSize(22).setTextColor(255, 255, 255);
    doc.text('Common Blackjack Analysis', M, 24.5);
    doc.setFont('helvetica', 'normal').setFontSize(9.2).setTextColor(195, 205, 220);
    doc.text(pu(`Risk Analysis Tool  ·  Source Dataset: ${B.name || 'Uploaded File'}`), M, 32.5);
    doc.text(pu(`Report Generated: ${genStr}  ·  Filtered Records: ${fi(A.t.n)} of ${fi(B.L.length)} (${fi(A.R.length)} rounds)`), M, 38.8);

    y = 53;
    secHdr('Section 1 · Case Parameters', 'Reporting Scope & Applied Dashboard Filters');

    const uniqPlayers = [...new Set(A.L.map(l => l.pl).filter(x => x && x !== 'n/a'))];
    const playerDisp = F.pl !== 'ALL' ? F.pl : (uniqPlayers.length === 1 ? uniqPlayers[0] : (uniqPlayers.length > 1 ? `All (${uniqPlayers.length} players)` : 'Not specified in file'));
    const tablesDisp = F.tb !== 'ALL' ? `Table ${F.tb}` : `All (${A.tb.length} active table${A.tb.length === 1 ? '' : 's'})`;
    const activeDlrs = A.dl.filter(d => d.k !== 'n/a');
    const dealersDisp = F.dl !== 'ALL' ? `Dealer ${F.dl}` : (activeDlrs.length ? `All (${activeDlrs.length} active dealer${activeDlrs.length === 1 ? '' : 's'})` : 'Not specified in file');
    const extraFilters = [];
    if (F.gt !== 'ALL') extraFilters.push(`Game: ${F.gt}`);
    if (F.cat !== 'ALL') extraFilters.push(`Category: ${F.cat}`);
    if (F.pos !== 'ALL') extraFilters.push(`Position: ${F.pos}`);
    if (F.cu !== 'ALL') extraFilters.push(`Currency: ${F.cu}`);
    const appliedDisp = extraFilters.length ? extraFilters.join(' | ') : 'None (all categories & positions)';

    const metaGrid = [
      ['Reporting Period', `${F.d0} to ${F.d1}`],
      ['Player ID', playerDisp],
      ['Selected Tables', tablesDisp],
      ['Selected Dealers', dealersDisp],
      ['Applied Filters', appliedDisp],
      ['Report Generation Date', genStr]
    ];
    const mbW = (W - 6) / 2;
    metaGrid.forEach(([k, v], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const bx = M + col * (mbW + 6), by = y + row * 14;
      doc.setDrawColor(...LN).setFillColor(...BG_SOFT);
      doc.roundedRect(bx, by, mbW, 12, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold').setFontSize(6.8).setTextColor(...MUT);
      doc.text(pu(k).toUpperCase(), bx + 3.5, by + 4.3);
      doc.setFont('helvetica', 'bold').setFontSize(9.2).setTextColor(...INK);
      doc.text(doc.splitTextToSize(pu(v), mbW - 7)[0], bx + 3.5, by + 9.6);
    });
    y += 46;

    secHdr('Executive KPIs', 'Core Financial & Operational Metrics (Filtered Selection)');
    const t = A.t, rd = A.R.length;
    const rtpVal = sd(t.win, t.bet) * 100;
    const hmVal = sd(t.bet - t.win, t.bet) * 100;
    const avgBet = sd(t.bet, t.n);
    const avgRndBet = sd(t.bet, rd);

    const kpiCards = [
      { lab: 'Total Bet EUR', val: E(t.bet), sub: `${FI(t.n)} betting records`, col: INK },
      { lab: 'Total Win EUR', val: E(t.win), sub: `Payout ratio ${PC(rtpVal, 2)}`, col: INK },
      { lab: 'Total NET EUR', val: SG(t.net), sub: t.net >= 0 ? 'Player ahead (House loss)' : 'House ahead (Player loss)', col: t.net > 0.004 ? UP : (t.net < -0.004 ? DN : INK) },
      { lab: 'RTP (Return to Player)', val: PC(rtpVal, 2), sub: 'Win EUR / Bet EUR', col: rtpVal > 100 ? UP : INK },
      { lab: 'House Margin', val: PC(hmVal, 2), sub: '(Bet - Win) / Bet', col: hmVal < 0 ? UP : GRN },
      { lab: 'Total Rounds', val: FI(rd), sub: `Avg ${E(avgRndBet)} / round`, col: INK },
      { lab: 'Average Bet', val: E(avgBet), sub: 'Per individual bet record', col: INK },
      { lab: 'Maximum Bet', val: E(t.mx), sub: 'Highest single bet line', col: INK }
    ];
    const kw = (W - 6) / 2;
    kpiCards.forEach((c, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const kx = M + col * (kw + 6), ky = y + row * 19;
      doc.setDrawColor(...LN).setFillColor(255, 255, 255);
      doc.roundedRect(kx, ky, kw, 17, 2.2, 2.2, 'FD');
      doc.setFillColor(...c.col);
      doc.rect(kx, ky + 2.5, 1.5, 12, 'F');
      doc.setFont('helvetica', 'bold').setFontSize(7).setTextColor(...MUT);
      doc.text(pu(c.lab).toUpperCase(), kx + 5, ky + 5.3);
      doc.setFont('helvetica', 'bold').setFontSize(13.5).setTextColor(...c.col);
      doc.text(pu(c.val), kx + 5, ky + 12);
      doc.setFont('helvetica', 'normal').setFontSize(7.2).setTextColor(...MUT);
      doc.text(pu(c.sub), kx + kw - 4, ky + 12, { align: 'right' });
    });
    y += 80;

    secHdr('Financial Overview', 'Turnover, Payout Balance & Betting Mix Indicators');
    doc.setDrawColor(...LN).setFillColor(...BG_SOFT);
    doc.roundedRect(M, y, W, 44, 2.5, 2.5, 'FD');

    const barX = M + 5, barW = W - 10;
    let by = y + 6.5;
    doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor(...INK);
    doc.text('Bet Turnover vs. Total Player Win Comparison', barX, by);
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUT);
    doc.text(pu(`Net Position: ${SG(t.net)}  |  House Hold: ${PC(hmVal, 2)}`), barX + barW, by, { align: 'right' });
    by += 3.5;

    const maxBW = Math.max(1, t.bet, t.win);
    const betBarW = (t.bet / maxBW) * (barW - 44);
    const winBarW = (t.win / maxBW) * (barW - 44);

    doc.setFillColor(59, 130, 246);
    doc.roundedRect(barX, by, Math.max(2, betBarW), 4.8, 1.2, 1.2, 'F');
    doc.setFont('helvetica', 'bold').setFontSize(7.4).setTextColor(...INK);
    doc.text(pu(`Bet: ${E(t.bet)}`), barX + Math.max(2, betBarW) + 3, by + 3.6);
    by += 6.5;

    doc.setFillColor(...(t.win > t.bet ? UP : AMB));
    doc.roundedRect(barX, by, Math.max(2, winBarW), 4.8, 1.2, 1.2, 'F');
    doc.text(pu(`Win: ${E(t.win)}`), barX + Math.max(2, winBarW) + 3, by + 3.6);
    by += 9.5;

    doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor(...INK);
    doc.text('Betting Volume Composition by Category', barX, by);
    by += 3;
    let sx = barX;
    const totVol = t.bet || 1;
    A.cats.forEach(c => {
      const segW = (c.bet / totVol) * barW;
      if (segW > 0.3) {
        doc.setFillColor(...(CAT_RGB[c.k] || [148, 163, 184]));
        doc.rect(sx, by, segW, 5.2, 'F');
        sx += segW;
      }
    });
    by += 9;
    let lx = barX;
    A.cats.forEach(c => {
      const share = t.bet ? (c.bet / t.bet * 100).toFixed(1) + '%' : '0.0%';
      const lbl = `${c.k} ${share}`;
      doc.setFillColor(...(CAT_RGB[c.k] || [148, 163, 184]));
      doc.circle(lx + 1.5, by - 1.2, 1.3, 'F');
      doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(...SUBINK);
      doc.text(pu(lbl), lx + 3.8, by);
      lx += doc.getTextWidth(pu(lbl)) + 7.5;
    });
    y += 48;

    const inv = B.inv;
    doc.setFont('helvetica', 'normal').setFontSize(7.2).setTextColor(...MUT);
    const invLine = `Data Integrity Check: ${fi(inv.rows)} source rows read · ${fi(inv.ok)} valid records imported · ${fi(inv.sum)} summary rows excluded · ${fi(inv.bad)} malformed skipped · ${fi(inv.dup)} duplicates removed.` + (inv.calcWin ? ' Win EUR derived from Bet + NET.' : '') + (inv.calcNet ? ' NET EUR derived from Win - Bet.' : '');
    doc.text(doc.splitTextToSize(pu(invLine), W), M, y + 2);

    /* =========================================================================
       SECTION 2 – BETTING ACTIVITY OVERVIEW (PORTRAIT)
       ========================================================================= */
    await prog(20, 'Building Investigation PDF…', 'Section 2: Betting Activity Overview');
    newPage();
    secHdr('Section 2', 'Betting Activity Overview', 'Time-Series Progression, Daily Volume & Round Activity');

    const dayLabels = A.days.map(d => d.k.slice(5));
    const hw = (W - 6) / 2;

    subHdr('1. Total Bet vs Total Win Over Time (Daily EUR)', M, y);
    subHdr('2. Daily Betting Volume (EUR)', M + hw + 6, y);
    y += 4.5;
    const s2_1 = buildGroupedBarSvg(dayLabels, [{ vals: A.days.map(d => d.bet), color: '#3b82f6' }, { vals: A.days.map(d => d.win), color: '#f59e0b' }], v => '€' + cp(v), 660, 250);
    const s2_2 = buildGroupedBarSvg(dayLabels, [{ vals: A.days.map(d => d.bet), color: '#1f6feb' }], v => '€' + cp(v), 660, 250);
    let hRow1 = 0;
    if (s2_1) hRow1 = Math.max(hRow1, await addSvg(s2_1, M, y, hw, 2.4));
    if (s2_2) hRow1 = Math.max(hRow1, await addSvg(s2_2, M + hw + 6, y, hw, 2.4));
    y += hRow1 + 6;

    subHdr('3. Daily NET Progression (Cumulative Player NET EUR)', M, y);
    subHdr('4. Average Bet Progression (Daily Avg Bet EUR)', M + hw + 6, y);
    y += 4.5;
    const s2_3 = buildLineSvg(dayLabels, A.days.map(d => d.cum), '#1f6feb', true, v => '€' + cp(v), true, 660, 250);
    const s2_4 = buildLineSvg(dayLabels, A.days.map(d => d.avg), '#a855f7', false, v => '€' + cp(v), true, 660, 250);
    let hRow2 = 0;
    if (s2_3) hRow2 = Math.max(hRow2, await addSvg(s2_3, M, y, hw, 2.4));
    if (s2_4) hRow2 = Math.max(hRow2, await addSvg(s2_4, M + hw + 6, y, hw, 2.4));
    y += hRow2 + 7;

    /* Chart 5: Betting Activity by Round (Chronological Wager & Cumulative NET) */
    const chronoRounds = A.R.slice().sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : String(a.rid).localeCompare(String(b.rid), undefined, { numeric: true })));
    let runCum = 0;
    chronoRounds.forEach((r, idx) => { runCum += r.net; r._cum = runCum; r.idx = `R${idx + 1}`; });
    const maxPts = 110;
    let rSample = chronoRounds;
    let sampleNote = `Showing all ${fi(chronoRounds.length)} rounds in chronological order.`;
    if (chronoRounds.length > maxPts) {
      const step = Math.ceil(chronoRounds.length / maxPts);
      rSample = [];
      for (let i = 0; i < chronoRounds.length; i += step) {
        const chunk = chronoRounds.slice(i, i + step);
        rSample.push({
          idx: `R${i + 1}`,
          bet: chunk.reduce((s, r) => s + r.bet, 0) / chunk.length,
          _cum: chunk[chunk.length - 1]._cum
        });
      }
      sampleNote = `Aggregated across ${fi(chronoRounds.length)} chronological rounds (${step}-round bins) for visual clarity.`;
    }

    subHdr('5A. Total Bet per Round (Chronological)', M, y);
    subHdr('5B. Cumulative Round NET Progression (EUR)', M + hw + 6, y);
    y += 4.5;
    const s2_5a = buildGroupedBarSvg(rSample.map(r => r.idx), [{ vals: rSample.map(r => r.bet), color: '#14b8a6' }], v => '€' + cp(v), 660, 250);
    const s2_5b = buildLineSvg(rSample.map(r => r.idx), rSample.map(r => r._cum), '#d6352b', true, v => '€' + cp(v), true, 660, 250);
    let hRow3 = 0;
    if (s2_5a) hRow3 = Math.max(hRow3, await addSvg(s2_5a, M, y, hw, 2.4));
    if (s2_5b) hRow3 = Math.max(hRow3, await addSvg(s2_5b, M + hw + 6, y, hw, 2.4));
    y += hRow3 + 4;
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUT);
    doc.text(pu(sampleNote), M, y + 3);
    y += 8;

    ensure(54);
    subHdr('5C. Daily Round Count & Session Intensity', M, y);
    y += 4.5;
    const s2_5c = buildGroupedBarSvg(dayLabels, [{ vals: A.days.map(d => d.rounds), color: '#3b82f6' }], v => fi(Math.round(v)), 1340, 220);
    if (s2_5c) {
      const h5c = await addSvg(s2_5c, M, y, W, 2.2);
      y += h5c + 4;
    }

    /* =========================================================================
       SECTION 3 – BET CATEGORY ANALYSIS (PORTRAIT)
       ========================================================================= */
    await prog(38, 'Building Investigation PDF…', 'Section 3: Bet Category Analysis');
    newPage();
    secHdr('Section 3', 'Bet Category Analysis', 'Main, Double, Split, Pair, 21+3 & Insurance Breakdown');

    subHdr('Betting-Volume Composition & Share', M, y);
    y += 4.5;
    const s3_donut = buildDonutSvg(A.cats, t.bet);
    if (s3_donut) {
      const hd = await addSvg(s3_donut, M + (W - 115) / 2, y, 115, 2.6);
      y += hd + 5;
    }

    subHdr('Total Amount by Category (EUR)', M, y);
    subHdr('Bet Frequency (Records Count)', M + hw + 6, y);
    y += 4.5;
    const s3_amt = buildGroupedBarSvg(A.cats.map(c => c.k), [{ vals: A.cats.map(c => c.bet), color: '#1f6feb' }], v => '€' + cp(v), 660, 240);
    const s3_freq = buildGroupedBarSvg(A.cats.map(c => c.k), [{ vals: A.cats.map(c => c.n), color: '#14b8a6' }], v => fi(Math.round(v)), 660, 240);
    let hCatRow = 0;
    if (s3_amt) hCatRow = Math.max(hCatRow, await addSvg(s3_amt, M, y, hw, 2.4));
    if (s3_freq) hCatRow = Math.max(hCatRow, await addSvg(s3_freq, M + hw + 6, y, hw, 2.4));
    y += hCatRow + 6;

    ensure(58);
    subHdr('Detailed Category Numerical Summary Table', M, y);
    y += 4.5;
    const catBody = A.cats.map(c => [
      c.k,
      FI(c.n),
      FI(c.rounds),
      PC(sd(c.rounds, rd) * 100, 1),
      E(c.bet),
      PC(sd(c.bet, t.bet) * 100, 1),
      E(sd(c.bet, c.n)),
      E(c.mx),
      E(c.win),
      SG(c.net),
      PC(sd(c.win, c.bet) * 100, 1)
    ]);
    const catFoot = [[
      'TOTAL',
      FI(t.n),
      FI(rd),
      '100%',
      E(t.bet),
      '100%',
      E(avgBet),
      E(t.mx),
      E(t.win),
      SG(t.net),
      PC(rtpVal, 1)
    ]];
    doc.autoTable({
      head: [['Category', 'Recs', 'Rounds', 'Freq.', 'Total Bet', '% Vol', 'Avg Bet', 'Max Bet', 'Total Win', 'NET EUR', 'RTP']],
      body: catBody,
      foot: catFoot,
      startY: y,
      margin: { left: M, right: M, top: TOP, bottom: 16 },
      theme: 'grid',
      styles: { font: 'helvetica', fontSize: 6.7, cellPadding: 1.3, lineColor: LN, lineWidth: 0.15, textColor: INK },
      headStyles: { fillColor: INK, textColor: 255, fontStyle: 'bold', fontSize: 6.8 },
      footStyles: { fillColor: ZERO, textColor: INK, fontStyle: 'bold', fontSize: 6.8 },
      alternateRowStyles: { fillColor: BG_SOFT },
      columnStyles: { 0: { fontStyle: 'bold' } },
      didParseCell: d => {
        d.cell.styles.halign = d.column.index ? 'right' : 'left';
        if (d.section !== 'head' && d.column.index === 9) {
          const tx = (d.cell.text || []).join('');
          if (tx.startsWith('+')) d.cell.styles.textColor = UP;
          else if (tx.startsWith('-')) d.cell.styles.textColor = DN;
        }
      }
    });
    y = doc.lastAutoTable.finalY + 6;

    /* =========================================================================
       SECTION 4 – TABLE COMPARISON (PORTRAIT)
       ========================================================================= */
    await prog(56, 'Building Investigation PDF…', 'Section 4: Table Comparison');
    newPage();
    secHdr('Section 4', 'Table Comparison', 'Volume, Win, NET, RTP, Average Bet & Category Distribution by Table');

    const tblSorted = A.tb.slice().sort((a, b) => b.bet - a.bet);
    const tblTop = tblSorted.slice(0, 12);
    const tblLabels = tblTop.map(o => o.k);

    subHdr('Total Bet vs Total Win by Table (EUR)', M, y);
    subHdr('Player NET Result by Table (EUR)', M + hw + 6, y);
    y += 4.5;
    const s4_bw = buildGroupedBarSvg(tblLabels, [{ vals: tblTop.map(o => o.bet), color: '#3b82f6' }, { vals: tblTop.map(o => o.win), color: '#f59e0b' }], v => '€' + cp(v), 660, 240);
    const s4_net = buildHorizBarSvg(tblTop.slice(0, 8).map(o => ({ k: o.k, v: o.net })), v => SG(v), true, 660);
    let hT1 = 0;
    if (s4_bw) hT1 = Math.max(hT1, await addSvg(s4_bw, M, y, hw, 2.3));
    if (s4_net) hT1 = Math.max(hT1, await addSvg(s4_net, M + hw + 6, y, hw, 2.3));
    y += hT1 + 6;

    subHdr('RTP (%) by Table', M, y);
    subHdr('Category Distribution by Table (% Mix)', M + hw + 6, y);
    y += 4.5;
    const s4_rtp = buildGroupedBarSvg(tblLabels, [{ vals: tblTop.map(o => o.rtp), color: '#14b8a6' }], v => v.toFixed(0) + '%', 660, 230);
    const s4_hm = buildHeatmapSvg(A.mt, tblTop.slice(0, 8).map(o => o.k), 680);
    let hT2 = 0;
    if (s4_rtp) hT2 = Math.max(hT2, await addSvg(s4_rtp, M, y, hw, 2.3));
    if (s4_hm) hT2 = Math.max(hT2, await addSvg(s4_hm, M + hw + 6, y, hw, 2.3));
    y += hT2 + 6;

    ensure(34);
    subHdr('Detailed Table Performance Summary', M, y);
    y += 4.5;
    doc.autoTable({
      head: [['Table', 'Rounds', 'Recs', 'Dlrs', 'Total Bet', 'Total Win', 'NET EUR', 'RTP', 'Margin', 'Avg Bet', 'Max Bet']],
      body: tblSorted.map(o => [
        o.k,
        FI(o.rounds),
        FI(o.n),
        FI(o.dn),
        E(o.bet),
        E(o.win),
        SG(o.net),
        PC(o.rtp, 1),
        PC(o.hm, 1),
        E(o.avg),
        E(o.mx)
      ]),
      startY: y,
      margin: { left: M, right: M, top: TOP, bottom: 16 },
      theme: 'grid',
      styles: { font: 'helvetica', fontSize: 6.7, cellPadding: 1.3, lineColor: LN, lineWidth: 0.15, textColor: INK },
      headStyles: { fillColor: INK, textColor: 255, fontStyle: 'bold', fontSize: 6.8 },
      alternateRowStyles: { fillColor: BG_SOFT },
      columnStyles: { 0: { fontStyle: 'bold' } },
      didParseCell: d => {
        d.cell.styles.halign = d.column.index ? 'right' : 'left';
        if (d.section !== 'head' && d.column.index === 6) {
          const tx = (d.cell.text || []).join('');
          if (tx.startsWith('+')) d.cell.styles.textColor = UP;
          else if (tx.startsWith('-')) d.cell.styles.textColor = DN;
        }
      }
    });
    y = doc.lastAutoTable.finalY + 6;

    /* =========================================================================
       SECTION 5 – DEALER ANALYSIS (PORTRAIT)
       ========================================================================= */
    await prog(72, 'Building Investigation PDF…', 'Section 5: Dealer Analysis');
    newPage();
    secHdr('Section 5', 'Dealer Analysis', 'Statistical Investigation Signals Only — Not Definitive Evidence of Suspicious Activity');

    doc.setDrawColor(245, 158, 11).setFillColor(255, 251, 235);
    doc.roundedRect(M, y, W, 14, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold').setFontSize(7.5).setTextColor(146, 64, 14);
    doc.text('METHODOLOGY & GOVERNANCE NOTICE:', M + 3.5, y + 4.5);
    doc.setFont('helvetica', 'normal').setFontSize(7.2).setTextColor(120, 53, 15);
    const govLines = doc.splitTextToSize('Statistical indicators (RTP, NET variance, and deviation sigma) reflect observed sample dispersion and serve strictly as investigation signals for review, not proof of collusion or irregular conduct.', W - 7);
    doc.text(govLines, M + 3.5, y + 8.8);
    y += 17.5;

    const dlrByBet = A.dl.slice().sort((a, b) => b.bet - a.bet);
    const dlrByNet = A.dl.slice().sort((a, b) => Math.abs(b.net) - Math.abs(a.net));

    subHdr('Total Betting Volume by Dealer (Top 10, EUR)', M, y);
    subHdr('Player NET Result by Dealer (Top 10 by Size)', M + hw + 6, y);
    y += 4.5;
    const s5_vol = buildHorizBarSvg(dlrByBet.slice(0, 10).map(o => ({ k: o.k, v: o.bet, color: '#1f6feb' })), v => E(v), false, 660);
    const s5_net = buildHorizBarSvg(dlrByNet.slice(0, 10).map(o => ({ k: o.k, v: o.net })), v => SG(v), true, 660);
    let hD1 = 0;
    if (s5_vol) hD1 = Math.max(hD1, await addSvg(s5_vol, M, y, hw, 2.3));
    if (s5_net) hD1 = Math.max(hD1, await addSvg(s5_net, M + hw + 6, y, hw, 2.3));
    y += hD1 + 6;

    ensure(62);
    subHdr('RTP (%) & Average Bet (EUR) by Top Dealers', M, y);
    subHdr('Category Distribution by Dealer (% Mix, Top 8)', M + hw + 6, y);
    y += 4.5;
    const dlrTop8 = dlrByBet.slice(0, 8);
    const s5_rtp = buildGroupedBarSvg(dlrTop8.map(o => o.k), [{ vals: dlrTop8.map(o => o.rtp), color: '#14b8a6' }, { vals: dlrTop8.map(o => o.avg), color: '#a855f7' }], v => v.toFixed(0), 660, 230);
    const s5_hm = buildHeatmapSvg(A.md, dlrTop8.map(o => o.k), 680);
    let hD2 = 0;
    if (s5_rtp) hD2 = Math.max(hD2, await addSvg(s5_rtp, M, y, hw, 2.3));
    if (s5_hm) hD2 = Math.max(hD2, await addSvg(s5_hm, M + hw + 6, y, hw, 2.3));
    y += hD2 + 6;

    ensure(36);
    subHdr('Structured Dealer Ranking & Activity Comparison Table', M, y);
    y += 4.5;
    doc.autoTable({
      head: [['#', 'Dealer', 'Rnds', 'Total Bet', 'Total Win', 'NET EUR', 'RTP', 'Margin', 'Avg Bet', 'Main', 'Double', 'Split', 'Side', 'Dev. (σ)']],
      body: dlrByBet.map((o, idx) => [
        idx + 1,
        o.k,
        FI(o.rounds),
        E(o.bet),
        E(o.win),
        SG(o.net),
        PC(o.rtp, 1),
        PC(o.hm, 1),
        E(o.avg),
        E(o.Main),
        E(o.Double),
        E(o.Split),
        E(o.side),
        (o.z >= 0 ? '+' : '') + o.z.toFixed(2)
      ]),
      startY: y,
      margin: { left: M, right: M, top: TOP, bottom: 16 },
      theme: 'grid',
      styles: { font: 'helvetica', fontSize: 6.1, cellPadding: 1.0, lineColor: LN, lineWidth: 0.15, textColor: INK },
      headStyles: { fillColor: INK, textColor: 255, fontStyle: 'bold', fontSize: 6.2 },
      alternateRowStyles: { fillColor: BG_SOFT },
      columnStyles: { 0: { halign: 'center' }, 1: { fontStyle: 'bold' } },
      didParseCell: d => {
        if (d.column.index > 1) d.cell.styles.halign = 'right';
        if (d.section !== 'head') {
          const tx = (d.cell.text || []).join('');
          if (d.column.index === 5) {
            if (tx.startsWith('+')) d.cell.styles.textColor = UP;
            else if (tx.startsWith('-')) d.cell.styles.textColor = DN;
          }
          if (d.column.index === 13 && Math.abs(parseFloat(tx)) >= 3) {
            d.cell.styles.textColor = [185, 122, 0];
            d.cell.styles.fontStyle = 'bold';
          }
        }
      }
    });
    y = doc.lastAutoTable.finalY + 6;

    /* =========================================================================
       SECTION 6 – ADVANCED BETTING PATTERNS (PORTRAIT)
       ========================================================================= */
    await prog(85, 'Building Investigation PDF…', 'Section 6: Advanced Betting Patterns');
    newPage();
    secHdr('Section 6', 'Advanced Betting Patterns', 'Empirical Wager Structure, Volatility & Concentration Signals (No Card-Level Inference)');

    const dblMap = new Map(agg(A.L.filter(l => l.cat === 'Double'), l => l.day).map(o => [o.k, o.bet]));
    const splMap = new Map(agg(A.L.filter(l => l.cat === 'Split'), l => l.day).map(o => [o.k, o.bet]));
    const sideMap = new Map(agg(A.L.filter(l => l.cat === 'Pair' || l.cat === '21+3' || l.cat === 'Insurance'), l => l.day).map(o => [o.k, o.bet]));
    const mainMap = new Map(agg(A.L.filter(l => l.cat === 'Main'), l => l.day).map(o => [o.k, o.bet]));

    subHdr('Main vs. Double & Split Volume by Day (EUR)', M, y);
    subHdr('Side-Bet Participation by Day (Pair, 21+3, Insur.)', M + hw + 6, y);
    y += 4.5;
    const s6_mds = buildGroupedBarSvg(dayLabels, [
      { vals: A.days.map(d => mainMap.get(d.k) || 0), color: '#3b82f6' },
      { vals: A.days.map(d => dblMap.get(d.k) || 0), color: '#14b8a6' },
      { vals: A.days.map(d => splMap.get(d.k) || 0), color: '#a855f7' }
    ], v => '€' + cp(v), 660, 240);
    const s6_side = buildGroupedBarSvg(dayLabels, [
      { vals: A.days.map(d => sideMap.get(d.k) || 0), color: '#f59e0b' }
    ], v => '€' + cp(v), 660, 240);
    let hP1 = 0;
    if (s6_mds) hP1 = Math.max(hP1, await addSvg(s6_mds, M, y, hw, 2.3));
    if (s6_side) hP1 = Math.max(hP1, await addSvg(s6_side, M + hw + 6, y, hw, 2.3));
    y += hP1 + 6;

    const rBets = A.R.map(r => r.bet);
    const rMin = rBets.length ? Math.min(...rBets) : 0;
    const rMax = rBets.length ? Math.max(...rBets) : 0;
    const nBins = 7, bStep = (rMax - rMin) / nBins || 1;
    const bins = Array.from({ length: nBins }, (_, i) => ({ k: `€${cp(rMin + i * bStep)}+`, v: 0 }));
    rBets.forEach(v => { bins[Math.min(nBins - 1, Math.floor((v - rMin) / bStep))].v++; });

    const topTblShare = tblSorted.slice(0, 4).map(o => ({ k: 'Tbl ' + o.k, v: sd(o.bet, t.bet) * 100, color: '#1f6feb' }));
    const topDlrShare = dlrByBet.slice(0, 4).map(o => ({ k: 'Dlr ' + o.k, v: sd(o.bet, t.bet) * 100, color: '#14b8a6' }));

    subHdr('Round Wager Size Distribution (Betting Amounts)', M, y);
    subHdr('Volume Concentration: Top Tables & Dealers (%)', M + hw + 6, y);
    y += 4.5;
    const s6_hist = buildGroupedBarSvg(bins.map(b => b.k), [{ vals: bins.map(b => b.v), color: '#6366f1' }], v => fi(Math.round(v)), 660, 230);
    const s6_conc = buildHorizBarSvg(topTblShare.concat(topDlrShare), v => v.toFixed(1) + '%', false, 660);
    let hP2 = 0;
    if (s6_hist) hP2 = Math.max(hP2, await addSvg(s6_hist, M, y, hw, 2.3));
    if (s6_conc) hP2 = Math.max(hP2, await addSvg(s6_conc, M + hw + 6, y, hw, 2.3));
    y += hP2 + 6;

    const dblRounds = A.R.filter(r => r.Double > 0);
    const splRounds = A.R.filter(r => r.Split > 0);
    const sideRounds = A.R.filter(r => (r.Pair + r['21+3'] + r.Insurance) > 0);
    const insRounds = A.R.filter(r => r.Insurance > 0);
    const dblMainSum = dblRounds.reduce((s, r) => s + r.Main, 0);
    const dblSum = dblRounds.reduce((s, r) => s + r.Double, 0);
    const splMainSum = splRounds.reduce((s, r) => s + r.Main, 0);
    const splSum = splRounds.reduce((s, r) => s + r.Split, 0);

    let bigJumpCnt = 0;
    for (let i = 1; i < chronoRounds.length; i++) {
      const prev = chronoRounds[i - 1].bet, curr = chronoRounds[i].bet;
      if (prev > 0 && curr >= prev * 3) bigJumpCnt++;
    }

    ensure(30);
    doc.setDrawColor(...LN).setFillColor(...BG_SOFT);
    doc.roundedRect(M, y, W, 26, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold').setFontSize(7.6).setTextColor(...INK);
    doc.text('EMPIRICAL BETTING PATTERN SUMMARY (CALCULATED FROM UPLOADED WAGER RECORDS):', M + 4, y + 5.5);
    doc.setFont('helvetica', 'normal').setFontSize(7.3).setTextColor(...SUBINK);
    const pLines = doc.splitTextToSize(pu(
      `• Double & Split Activity: Double placed in ${fi(dblRounds.length)} rounds (${PC(sd(dblRounds.length, rd) * 100, 1)}, ${dblMainSum ? (dblSum / dblMainSum).toFixed(2) + 'x' : 'n/a'} of Main); Split placed in ${fi(splRounds.length)} rounds (${PC(sd(splRounds.length, rd) * 100, 1)}, ${splMainSum ? (splSum / splMainSum).toFixed(2) + 'x' : 'n/a'} of Main).\n` +
      `• Side-Bet Participation: ${fi(sideRounds.length)} rounds (${PC(sd(sideRounds.length, rd) * 100, 1)}) included Pair, 21+3, or Insurance; Insurance taken in ${fi(insRounds.length)} rounds.\n` +
      `• Wager Fluctuations: Round bets ranged from ${E(rMin)} to ${E(rMax)} (${rMin > 0 ? (rMax / rMin).toFixed(1) + 'x spread' : 'n/a'}), with ${fi(bigJumpCnt)} step jump(s) >= 3x prior round.`
    ), W - 8);
    doc.text(pLines, M + 4, y + 10.5);
    y += 30;

    /* =========================================================================
       FINAL SECTION – RISK MANAGEMENT CONCLUSION & INVESTIGATION NOTES (PORTRAIT)
       ========================================================================= */
    await prog(94, 'Building Investigation PDF…', 'Final Section: Risk Management Conclusion');
    newPage();
    secHdr('Final Section', 'RISK MANAGEMENT CONCLUSION & INVESTIGATION NOTES', 'For Manual Completion & Physical Sign-Off');

    const drawWritingBox = (numTitle, subtitle, boxHeight) => {
      ensure(boxHeight + 10);
      doc.setFont('helvetica', 'bold').setFontSize(9.8).setTextColor(...INK);
      doc.text(pu(numTitle), M, y + 4);
      if (subtitle) {
        doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUT);
        doc.text(pu(subtitle), M, y + 8.3);
        y += 10.2;
      } else {
        y += 6;
      }
      doc.setDrawColor(195, 203, 214).setFillColor(255, 255, 255).setLineWidth(0.3);
      doc.roundedRect(M, y, W, boxHeight, 2, 2, 'FD');
      doc.setDrawColor(232, 236, 242).setLineWidth(0.2);
      const lineSpacing = 8.2;
      for (let ly = y + lineSpacing; ly < y + boxHeight - 3; ly += lineSpacing) {
        doc.line(M + 4, ly, PW - M - 4, ly);
      }
      y += boxHeight + 6;
    };

    drawWritingBox(
      '1. Investigation Summary',
      'Document overall investigation scope, player activity overview, and key context:',
      68
    );
    drawWritingBox(
      '2. Key Findings',
      'Record primary analytical observations, anomalies, table/dealer patterns, or statistical signals:',
      68
    );
    drawWritingBox(
      '3. Risk Assessment',
      'Evaluate potential advantage play indicators, unusual betting behavior, collusion risk, or operational exposure:',
      68
    );

    newPage();
    secHdr('Final Section (Cont.)', 'RISK MANAGEMENT CONCLUSION & INVESTIGATION NOTES', 'Final Disposition & Investigator Sign-Off');

    doc.setFont('helvetica', 'bold').setFontSize(9.8).setTextColor(...INK);
    doc.text('4. Final Assessment & Recommended Actions', M, y + 4);
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUT);
    doc.text('Select disposition manually and document specific operational actions required:', M, y + 8.3);
    y += 10.8;

    const actionOptions = [
      'Regular monitoring',
      'Under observation',
      'Further investigation',
      'Escalation',
      'No suspicious activity identified'
    ];
    doc.setDrawColor(195, 203, 214).setFillColor(...BG_SOFT).setLineWidth(0.3);
    doc.roundedRect(M, y, W, 22, 2, 2, 'FD');
    actionOptions.forEach((opt, idx) => {
      const col = idx % 3, row = Math.floor(idx / 3);
      const ox = M + 5 + col * ((W - 10) / 3);
      const oy = y + 6.5 + row * 8.5;
      doc.setDrawColor(120, 130, 145).setFillColor(255, 255, 255).setLineWidth(0.35);
      doc.rect(ox, oy - 3.3, 3.8, 3.8, 'FD');
      doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...INK);
      doc.text(opt, ox + 5.6, oy - 0.3);
    });
    y += 25;

    doc.setDrawColor(195, 203, 214).setFillColor(255, 255, 255).setLineWidth(0.3);
    doc.roundedRect(M, y, W, 56, 2, 2, 'FD');
    doc.setDrawColor(232, 236, 242).setLineWidth(0.2);
    for (let ly = y + 8.2; ly < y + 53; ly += 8.2) {
      doc.line(M + 4, ly, PW - M - 4, ly);
    }
    y += 63;

    drawWritingBox(
      '5. Additional Comments',
      'Space for supplementary case notes, cross-references, or follow-up review remarks:',
      74
    );

    doc.setFont('helvetica', 'bold').setFontSize(9.8).setTextColor(...INK);
    doc.text('6. Investigator / Reviewer', M, y + 4);
    y += 7;
    doc.setDrawColor(195, 203, 214).setFillColor(...BG_SOFT).setLineWidth(0.3);
    doc.roundedRect(M, y, W, 44, 2, 2, 'FD');

    const signFields = [
      'Prepared by:',
      'Reviewed by:',
      'Date:',
      'Case / Ticket Reference:'
    ];
    const sfW = (W - 14) / 2;
    signFields.forEach((lbl, idx) => {
      const col = idx % 2, row = Math.floor(idx / 2);
      const sx0 = M + 5 + col * (sfW + 4);
      const sy0 = y + 10 + row * 19;
      doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(...SUBINK);
      doc.text(lbl, sx0, sy0);
      doc.setDrawColor(150, 160, 175).setLineWidth(0.3);
      doc.line(sx0, sy0 + 8.5, sx0 + sfW - 2, sy0 + 8.5);
    });

    /* =========================================================================
       GLOBAL HEADERS & FOOTERS ACROSS ALL PAGES (PORTRAIT)
       ========================================================================= */
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      if (i > 1) {
        doc.setFillColor(...INK);
        doc.rect(0, 0, PW, 12.5, 'F');
        doc.setFillColor(...ACC);
        doc.rect(0, 12.5, PW, 0.9, 'F');
        doc.setTextColor(255, 255, 255).setFont('helvetica', 'bold').setFontSize(8.2);
        doc.text('CASINO RISK MANAGEMENT  |  BLACKJACK INVESTIGATION REPORT', M, 8.2);
        doc.setFont('helvetica', 'normal').setFontSize(6.8).setTextColor(195, 205, 220);
        const hdrRight = `Period: ${F.d0} to ${F.d1} | Player: ${F.pl === 'ALL' ? 'All' : F.pl}`;
        doc.text(pu(hdrRight), PW - M, 8.2, { align: 'right' });
      }

      doc.setDrawColor(...LN).setLineWidth(0.25).line(M, PH - 11.5, PW - M, PH - 11.5);
      doc.setFont('helvetica', 'normal').setFontSize(7.2).setTextColor(...MUT);
      doc.text(pu(`Confidential — Internal Casino Risk Management Documentation  |  Generated ${genStr}`), M, PH - 6.8);
      doc.setFont('helvetica', 'bold').setFontSize(7.2).setTextColor(...SUBINK);
      doc.text(`Page ${i} of ${totalPages}`, PW - M, PH - 6.8, { align: 'right' });
    }

    await prog(99, 'Saving Investigation PDF…', '');
    await saveFile('Common_Blackjack_Risk_Investigation_' + today() + '.pdf', doc.output('blob'));
    await prog(100, 'Done');
  } catch (e) {
    if ($('bjMsg')) $('bjMsg').textContent = 'Export failed: ' + ((e && e.message) || e);
    console.error(e);
  } finally {
    hideLoading();
  }
}
