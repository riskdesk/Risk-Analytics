// === Shared Mathematical & Table Utilities ===
export const sum = a => a.reduce((x, y) => x + y, 0);

export const sd = (a, b) => b ? a / b : 0;

export const R2 = v => Math.round(v * 100) / 100;

export const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

export const colL = n => {
  let s = '';
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};

export const expMsg = e => e && e.code === 'declined' ? 'Save cancelled.' : (e && e.message) || String(e);
