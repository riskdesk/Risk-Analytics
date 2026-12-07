// === Common Blackjack Charts & Visualisations ===
import { esc } from '../shared/dom.js';
import { eur, sgBj as sg, pc, cp } from '../shared/formatting.js';
import { sd } from '../shared/utilities.js';
import { CATS, CC } from './state.js';

export function gbars(D, ks, cs, f) {
  const W = 720, H = 230, L = 50, Bm = 24, T = 10, iw = W - L - 8, ih = H - Bm - T, mx = Math.max(1, ...D.flatMap(d => ks.map(k => d[k])));
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '">';
  for (let i = 0; i <= 3; i++) {
    const y = T + ih - ih * i / 3;
    s += '<line x1="' + L + '" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="var(--line)"/><text x="' + (L - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="10" fill="var(--mute)">' + cp(mx * i / 3) + '</text>';
  }
  const bw = iw / Math.max(1, D.length);
  D.forEach((d, i) => {
    ks.forEach((k, j) => {
      const h = d[k] / mx * ih, w = bw * .8 / ks.length;
      s += '<rect x="' + (L + i * bw + bw * .1 + j * w) + '" y="' + (T + ih - h) + '" width="' + w + '" height="' + h + '" rx="2" fill="' + cs[j] + '"><title>' + d.k + ' · ' + k + ': ' + (f ? f(d[k]) : eur(d[k])) + '</title></rect>';
    });
    if (D.length <= 14 || i % Math.ceil(D.length / 12) === 0) {
      s += '<text x="' + (L + i * bw + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="10" fill="var(--mute)">' + d.k.slice(5) + '</text>';
    }
  });
  return s + '</svg>';
}

export function lchart(D, k, col) {
  const W = 720, H = 230, L = 54, Bm = 24, T = 10, iw = W - L - 12, ih = H - Bm - T, v = D.map(d => d[k]), mn = Math.min(0, ...v), mx = Math.max(0, ...v), sp = (mx - mn) || 1;
  const X = i => L + (D.length > 1 ? i * iw / (D.length - 1) : iw / 2), Y = x => T + ih - (x - mn) / sp * ih;
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '">';
  for (let i = 0; i <= 3; i++) {
    const val = mn + sp * i / 3, y = Y(val);
    s += '<line x1="' + L + '" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="var(--line)"/><text x="' + (L - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="10" fill="var(--mute)">' + cp(val) + '</text>';
  }
  s += '<line x1="' + L + '" x2="' + W + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="var(--mute)" stroke-dasharray="3 3"/><path d="' + D.map((d, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(d[k])).join('') + '" fill="none" stroke="' + col + '" stroke-width="2.2"/>';
  D.forEach((d, i) => {
    s += '<circle cx="' + X(i) + '" cy="' + Y(d[k]) + '" r="3" fill="' + col + '"><title>' + d.k + ': ' + sg(d[k]) + '</title></circle>';
    if (D.length <= 14 || i % Math.ceil(D.length / 12) === 0) {
      s += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="10" fill="var(--mute)">' + d.k.slice(5) + '</text>';
    }
  });
  return s + '</svg>';
}

export function donut(rs) {
  const tot = rs.reduce((a, r) => a + r.bet, 0) || 1, C = 2 * Math.PI * 70;
  let off = 0, s = '<svg viewBox="0 0 200 200" style="max-width:260px;margin:0 auto"><g transform="rotate(-90 100 100)">';
  rs.forEach(r => {
    const len = r.bet / tot * C;
    s += '<circle cx="100" cy="100" r="70" fill="none" stroke="' + CC[r.k] + '" stroke-width="28" stroke-dasharray="' + len + ' ' + (C - len) + '" stroke-dashoffset="' + (-off) + '"><title>' + r.k + ': ' + pc(r.bet / tot * 100) + '</title></circle>';
    off += len;
  });
  return s + '</g><text x="100" y="97" text-anchor="middle" font-size="11" fill="var(--mute)">Total bet</text><text x="100" y="116" text-anchor="middle" font-size="16" font-weight="700" fill="var(--ink)">€' + cp(tot) + '</text></svg>';
}

export function hb(it, f) {
  const mx = Math.max(1, ...it.map(i => Math.abs(i.v))), dv = it.some(i => i.v < 0);
  return it.map(i => '<div style="display:grid;grid-template-columns:78px 1fr 118px;gap:8px;align-items:center;margin:4px 0"><span style="overflow:hidden;text-overflow:ellipsis">' + esc(i.k) + '</span><div style="position:relative;height:10px;background:var(--zero);border-radius:5px"><i style="position:absolute;top:0;height:10px;border-radius:5px;background:' + (i.v < 0 ? 'var(--dn)' : dv ? 'var(--up)' : 'var(--acc)') + ';' + (dv ? (i.v < 0 ? 'right:50%' : 'left:50%') + ';width:' + Math.abs(i.v) / mx * 50 : 'left:0;width:' + i.v / mx * 100) + '%"></i></div><b style="text-align:right;font-variant-numeric:tabular-nums">' + f(i.v) + '</b></div>').join('') || '<p class="mut">No data.</p>';
}

export function heat(M, keys) {
  const ov = {};
  let T = 0;
  for (const k of keys) {
    for (const c of CATS) {
      const v = (M.get(k) || {})[c] || 0;
      ov[c] = (ov[c] || 0) + v;
      T += v;
    }
  }
  return '<div class="scroll"><table><tr><th></th>' + CATS.map(c => '<th>' + c + '</th>').join('') + '</tr>' +
    keys.map(k => {
      const o = M.get(k) || {}, t = CATS.reduce((a, c) => a + (o[c] || 0), 0);
      return '<tr><td>' + esc(k) + '</td>' + CATS.map(c => {
        const v = o[c] || 0, sh = sd(v, t), r = sd(ov[c] || 0, T) ? sh / (ov[c] / T) : 0, a = Math.max(0, Math.min(.85, (r - .6) / 2.4));
        return '<td title="' + c + ': ' + eur(v) + ' · ' + pc(sh * 100) + ' of row · ' + r.toFixed(2) + '× overall mix" style="background:rgba(31,111,235,' + a.toFixed(2) + ');color:' + (a > .45 ? '#fff' : 'var(--ink)') + '">' + pc(sh * 100, 0) + '</td>';
      }).join('') + '</tr>';
    }).join('') + '</table></div><p class="mut" style="font-size:12px;margin:6px 0 0">Cell = share of that row’s bet volume. Darker = category is over-represented compared with the overall mix.</p>';
}
