// === Shared Formatting & Parsing Helpers ===
export const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export const eur = v => '€' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Roulette signed EUR (with 0.004 threshold)
export const sg = v => (v > 0.004 ? '+' : v < -0.004 ? '−' : '') + eur(Math.abs(v));

// Roulette class helper (with 0.004 threshold)
export const cls = v => v > 0.004 ? 'up' : v < -0.004 ? 'dn' : '';

// Blackjack signed EUR (exact >0 / <0)
export const sgBj = v => (v > 0 ? '+' : v < 0 ? '−' : '') + eur(Math.abs(v));

// Blackjack class helper (exact >0 / <0)
export const clsBj = v => v > 0 ? 'up' : v < 0 ? 'dn' : '';

export const pct = (a, b) => b ? (a / b * 100).toFixed(1) + '%' : '—';

export const pc = (v, d) => (isFinite(v) ? v : 0).toFixed(d == null ? 1 : d) + '%';

export const fi = v => v.toLocaleString('en-US');

export const short = v => {
  const a = Math.abs(v);
  return (v < 0 ? '−' : '') + (a >= 1000 ? +(a / 1000).toFixed(1) + 'k' : +a.toFixed(2));
};

export const cp = v => {
  const a = Math.abs(v);
  return (v < 0 ? '-' : '') + (a >= 1e6 ? (a / 1e6).toFixed(1) + 'M' : a >= 1e3 ? (a / 1e3).toFixed(a >= 1e4 ? 0 : 1) + 'K' : a.toFixed(0));
};

export const today = () => new Date().toISOString().slice(0, 10);

export const nk = h => String(h == null ? '' : h).toLowerCase().replace(/[^a-z0-9]/g, '');

export function num(v) {
  if (v == null || v === '') return 0;
  if (typeof v === 'number') return v;
  let s = String(v).replace(/[\s\u00a0]/g, '');
  if (s.includes(',') && s.includes('.')) s = s.replace(/,/g, '');
  else s = s.replace(',', '.');
  const x = parseFloat(s);
  return isNaN(x) ? 0 : x;
}

export function pd(v) {
  if (v instanceof Date) return new Date(Math.round(v.getTime() / 864e5) * 864e5).toISOString().slice(0, 10);
  if (typeof v === 'number') return new Date((Math.floor(v) - 25569) * 864e5).toISOString().slice(0, 10);
  const s = String(v == null ? '' : v).trim();
  let m;
  if (m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)) return m[1] + '-' + m[2] + '-' + m[3];
  if (m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})/)) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
  const t = Date.parse(s);
  return isNaN(t) ? null : new Date(t).toISOString().slice(0, 10);
}

export function ph(v) {
  if (typeof v === 'number') return Math.min(23, Math.floor((v % 1) * 24 + 1e-7));
  const m = String(v == null ? '' : v).match(/(\d{1,2}):\d{2}/);
  return m ? Math.min(23, +m[1]) : -1;
}
