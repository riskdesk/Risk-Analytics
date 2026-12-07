// === Shared DOM Helpers ===
export const $ = id => document.getElementById(id);

export const esc = s => String(s).replace(/[&<>"]/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;'
}[c]));

export const pu = s => String(s == null ? '' : s)
  .replace(/[−–—]/g, '-')
  .replace(/≥/g, '>=')
  .replace(/≤/g, '<=')
  .replace(/[‘’]/g, "'")
  .replace(/[“”]/g, '"')
  .replace(/\u00a0/g, ' ')
  .replace(/[^\x00-\xFF€]/g, '');
