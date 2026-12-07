// === European Roulette Wheel, Colour Scale & SVG Charts ===
import { eur, sg, short, MON } from '../shared/formatting.js';
import { sum } from '../shared/utilities.js';
import { ORDER, ncol, RState } from './state.js';
import { zf, zc } from './calculations.js';

export const SEQ = [[0,[39,80,122]], [.35,[31,164,138]], [.7,[240,192,64]], [1,[240,80,60]]];
export const NEU = [233,237,245], POS = [220,38,38], NEG = [37,99,235];

export const mix = (a, b, u) => a.map((c, j) => Math.round(c + (b[j] - c) * u));

export function ct(t, neg, m) {
  if (m === 'N') return mix(NEU, neg ? NEG : POS, t);
  for (let i = 1; i < SEQ.length; i++) {
    if (t <= SEQ[i][0]) {
      const [a, ca] = SEQ[i - 1], [b, cb] = SEQ[i];
      return mix(ca, cb, (t - a) / (b - a));
    }
  }
  return SEQ[3][1];
}

export function col(v, sc) {
  if (!v || !sc.mx || Math.abs(v) < 1e-9) return null;
  return ct(Math.min(1, Math.sqrt(Math.abs(v) / sc.mx)), v < 0, sc.m);
}

export const rgb = c => c ? `rgb(${c})` : 'var(--zero)';
export const dark = c => !c || (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) < 150;
export const mkSc = (a, m) => ({ m, mx: Math.max(0, ...a.map(Math.abs)) });

export function seg(r0, r1, a0, a1) {
  const p = (r, a) => (300 + r * Math.sin(a)).toFixed(1) + ' ' + (300 - r * Math.cos(a)).toFixed(1);
  return `M${p(r1, a0)}A${r1} ${r1} 0 0 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 0 0 ${p(r0, a0)}Z`;
}

export function wheel(a, sc, big, hot) {
  const { S } = RState;
  const st = 2 * Math.PI / 37;
  let o = '<svg viewBox="0 0 600 600" role="img" aria-label="Roulette wheel">';
  ORDER.forEach((n, i) => {
    const a0 = (i - .5) * st, a1 = (i + .5) * st, am = i * st, v = a[n], c = col(v, sc), tc = dark(c) ? '#fff' : '#111', h = hot && hot.has(n), R = big ? [225, 272] : [195, 285];
    o += `<g class="seg" data-n="${n}"><path d="${seg(285, 296, a0, a1)}" fill="${ncol(n)}"/><path class="f" d="${seg(R[0], R[1], a0, a1)}" fill="${rgb(c)}" stroke="${h ? '#fff' : 'var(--card)'}" stroke-width="${h ? 3 : 1.2}"/>`;
    if (big) {
      const Lh = 88 * Math.sqrt(Math.abs(v) / (sc.mx || 1));
      if (c) o += `<path d="${seg(205 - Lh, 205, a0 + .012, a1 - .012)}" fill="${rgb(c)}" opacity=".9"/>`;
      else o += `<path d="${seg(203, 205, a0 + .012, a1 - .012)}" fill="var(--line)"/>`;
      const x = 300 + 250 * Math.sin(am), y = 300 - 250 * Math.cos(am);
      o += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="15" font-weight="700" fill="${tc}" transform="rotate(${(am * 180 / Math.PI).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})">${n}</text>`;
    }
    o += '</g>';
  });
  if (big) {
    const T = sum(a);
    o += `<text x="300" y="285" text-anchor="middle" font-size="13" fill="var(--mute)" letter-spacing="1.5">${S.m === 'N' ? 'NET RESULT' : S.m === 'W' ? 'WIN ALLOCATED' : 'BET EXPOSURE'}</text><text x="300" y="316" text-anchor="middle" font-size="26" font-weight="700" fill="var(--ink)">${S.m === 'N' ? sg(T) : eur(T)}</text>`;
  }
  return o + '</svg>';
}

export function legend(sc) {
  let g, tk;
  if (sc.m === 'N') {
    const u = [-1, -.75, -.5, -.25, 0, .25, .5, .75, 1];
    g = u.map((x, i) => `rgb(${ct(Math.abs(x), x < 0, 'N')}) ${i * 12.5}%`).join(',');
    tk = [[-1, -1], [-.25, -.5], [0, 0], [.25, .5], [1, 1]].map(([x, u]) => `<i style="left:${(u + 1) * 50}%">${sg(sc.mx * x)}</i>`).join('');
  } else {
    g = SEQ.map(([t, c]) => `rgb(${c}) ${t * 100}%`).join(',');
    tk = [0, .05, .25, .5, 1].map(x => `<i style="left:${Math.sqrt(x) * 100}%">${eur(sc.mx * x)}</i>`).join('');
  }
  return `<div class="legend"><div class="grad" style="background:linear-gradient(90deg,${g})"></div><div class="ticks">${tk}</div><div class="mut" style="font-size:12px;margin-top:6px">${sc.m === 'N' ? 'Blue = favours the house · red = costs the house (player ahead) · pale = near zero' : 'Blue = low · green/yellow = medium · red = high · grey = none'} · square-root scale · white outline = densest 5-number neighbourhood · inner bars = size</div></div>`;
}

export function nice(m) {
  if (m <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(m))), f = m / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}

export function lab(k) {
  if (k.length === 7) {
    const [y, m] = k.split('-');
    return MON[+m - 1] + ' ' + y.slice(2);
  }
  if (k.length === 10) {
    const [y, m, d] = k.split('-');
    return d + ' ' + MON[+m - 1];
  }
  return k;
}

export function barsSVG(keys, ser) {
  const W = 640, H = 230, pl = 46, pr = 8, pt = 10, pb = 28, n = keys.length;
  if (!n) return '<p class="mut">No data in this selection.</p>';
  const mx = nice(Math.max(0.01, ...ser.flatMap(s => s.v))), bw = (W - pl - pr) / n, g = bw * .14, w = (bw - 2 * g) / ser.length;
  let o = `<svg viewBox="0 0 ${W} ${H}">`;
  for (let i = 0; i <= 4; i++) {
    const y = pt + (H - pt - pb) * (1 - i / 4);
    o += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${pl - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="var(--mute)">${short(mx * i / 4)}</text>`;
  }
  keys.forEach((k, i) => {
    ser.forEach((s, j) => {
      const h = (H - pt - pb) * s.v[i] / mx;
      o += `<rect x="${(pl + i * bw + g + j * w).toFixed(1)}" y="${(H - pb - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${s.c}"><title>${lab(k)} · ${s.n}: ${eur(s.v[i])}</title></rect>`;
    });
    if (i % Math.ceil(n / 9) === 0) o += `<text x="${(pl + i * bw + bw / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="var(--mute)">${lab(k)}</text>`;
  });
  return o + '</svg>';
}

export function lineSVG(keys, vals) {
  const W = 640, H = 230, pl = 52, pr = 10, pt = 12, pb = 28, n = keys.length;
  if (!n) return '<p class="mut">No data in this selection.</p>';
  let lo = Math.min(0, ...vals), hi = Math.max(0, ...vals);
  if (hi === lo) hi = lo + 1;
  const pad = (hi - lo) * .08;
  lo -= pad; hi += pad;
  const X = i => pl + (n === 1 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (n - 1));
  const Y = v => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo));
  let o = `<svg viewBox="0 0 ${W} ${H}">`;
  for (let i = 0; i <= 4; i++) {
    const v = lo + (hi - lo) * i / 4, y = Y(v);
    o += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${pl - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="var(--mute)">${short(v)}</text>`;
  }
  o += `<line x1="${pl}" x2="${W - pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--mute)" stroke-dasharray="4 3"/>`;
  const pts = vals.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ');
  o += `<polygon points="${X(0)},${Y(0)} ${pts} ${X(n - 1)},${Y(0)}" fill="var(--up)" opacity=".10"/><polyline points="${pts}" fill="none" stroke="var(--up)" stroke-width="2.4" stroke-linejoin="round"/>`;
  vals.forEach((v, i) => {
    o += `<circle cx="${X(i)}" cy="${Y(v)}" r="3.2" fill="${v >= 0 ? 'var(--up)' : 'var(--dn)'}"><title>${lab(keys[i])} · cumulative ${sg(v)}</title></circle>`;
    if (i % Math.ceil(n / 9) === 0) o += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="var(--mute)">${lab(keys[i])}</text>`;
  });
  return o + '</svg>';
}

export function scatter(ds) {
  const { S } = RState;
  const P = ds.filter(o => o.V > 0 && o.b > 0);
  if (!P.length) return '<p class="mut">Not enough data.</p>';
  const W = 640, H = 300, pl = 44, pr = 16, pt = 14, pb = 34;
  let x0 = Math.log10(Math.min(...P.map(o => o.b))), x1 = Math.log10(Math.max(...P.map(o => o.b)));
  if (x1 - x0 < .3) { x0 -= .15; x1 += .15; }
  const zm = Math.max(4, Math.ceil(Math.max(...P.map(o => Math.abs(o.z))) + .5));
  const X = v => pl + (Math.log10(v) - x0) / (x1 - x0) * (W - pl - pr);
  const Y = z => pt + (H - pt - pb) * (1 - (z + zm) / (2 * zm));
  let o = `<svg viewBox="0 0 ${W} ${H}">`;
  for (const [z, c, d] of [[0,'var(--mute)','0'],[2,'#f59e0b','4 3'],[-2,'#f59e0b','4 3'],[3,'var(--up)','4 3'],[-3,'var(--dn)','4 3']]) {
    o += `<line x1="${pl}" x2="${W - pr}" y1="${Y(z)}" y2="${Y(z)}" stroke="${c}" stroke-dasharray="${d}" opacity=".7"/><text x="${pl - 6}" y="${Y(z) + 4}" text-anchor="end" font-size="10" fill="var(--mute)">${z}</text>`;
  }
  for (let e = Math.ceil(x0); e <= Math.floor(x1); e++) {
    o += `<text x="${X(Math.pow(10, e))}" y="${H - 14}" text-anchor="middle" font-size="10" fill="var(--mute)">€${short(Math.pow(10, e))}</text>`;
  }
  o += `<text x="${W / 2}" y="${H - 1}" text-anchor="middle" font-size="10" fill="var(--mute)">Bet volume (log scale)</text><text x="12" y="${H / 2}" font-size="10" fill="var(--mute)" transform="rotate(-90 12 ${H / 2})" text-anchor="middle">Luck score z</text>`;
  const mb = Math.max(...P.map(o => o.b));
  P.forEach(q => {
    const r = 3 + 5 * Math.sqrt(q.b / mb), x = X(q.b), y = Y(q.z);
    o += `<circle data-dl="${q.id}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${zc(q.z)}" fill-opacity=".75" stroke="${S.dl === q.id ? 'var(--ink)' : 'none'}" stroke-width="2" style="cursor:pointer"><title>Dealer ${q.id} · z ${zf(q.z)} · bet ${eur(q.b)} · net ${sg(q.n)}</title></circle>`;
    if (Math.abs(q.z) >= 2) o += `<text x="${x + r + 2}" y="${y + 3}" font-size="10" fill="var(--ink)" pointer-events="none">${q.id}</text>`;
  });
  return o + '</svg>';
}
