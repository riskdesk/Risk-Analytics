// === Shared UI Components (Under Construction View & Table Sorting) ===
import { $ } from './shared/dom.js';

export const LOGO_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L4 5.5v6.2c0 5.1 3.4 9.8 8 11.3 4.6-1.5 8-6.2 8-11.3V5.5L12 2z"/><path d="M7.5 13h2.3l1.4-3.2 2.1 5.2 1.5-2h1.7"/></svg>';
export const CONSTR_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';

export function renderUnderConstruction(item) {
  const ucCard = $('ratUcCard');
  if (!ucCard || !item) return;
  ucCard.innerHTML = `
    <div class="rat-uc-crumb">${item.path.join(' → ')}</div>
    <div class="rat-uc-icons">
      <div class="rat-uc-box">${LOGO_SVG}</div>
      <div class="rat-uc-box warn-ico">${CONSTR_SVG}</div>
    </div>
    <h2>${item.label}</h2>
    <div class="rat-uc-tag">Under Construction</div>
    <p>This analytical module is currently under development and will be available in a future update.</p>
    <div class="rat-uc-foot">${LOGO_SVG}<span><strong>Risk Analysis Tool</strong> · Casino Risk Intelligence Platform</span></div>
  `;
}

// Table sorting helpers
export function cv(t) {
  t = t.trim();
  const s = t.replace(/[€,+\s]/g, '').replace('−', '-');
  if (/^-?\d+(\.\d+)?%?$/.test(s)) return parseFloat(s);
  const m = t.match(/^(?:Table|T|Dealer|D)\s*(-?\d+(?:\.\d+)?)$/);
  return m ? parseFloat(m[1]) : t;
}

export function sortTable(tb, st) {
  const trs = [...tb.querySelectorAll('tr')].slice(1);
  if (!trs.length) return;
  const rows = trs.filter(r => !r.classList.contains('tot'));
  const tot = trs.filter(r => r.classList.contains('tot'));
  const val = r => cv(r.children[st.i] ? r.children[st.i].textContent : '');
  rows.sort((a, b) => {
    const x = val(a), y = val(b);
    let c;
    if (typeof x === 'string' && typeof y === 'string') {
      c = x.localeCompare(y, undefined, { numeric: true });
    } else {
      const p = typeof x === 'number' ? x : -Infinity;
      const q = typeof y === 'number' ? y : -Infinity;
      c = p < q ? -1 : p > q ? 1 : 0;
    }
    return -st.d * c;
  });
  const par = trs[0].parentNode;
  rows.concat(tot).forEach(r => par.appendChild(r));
}

export function enhTable(id, sortMap) {
  const el = $(id);
  if (!el) return;
  el.querySelectorAll('table').forEach((tb, ti) => {
    const key = id + ti;
    const st = sortMap[key];
    const hr = tb.querySelector('tr');
    if (!hr) return;
    [...hr.children].forEach((th, i) => {
      if (th.dataset.ns !== undefined) return;
      const on = st && st.i === i;
      th.insertAdjacentHTML('beforeend', `<button class="sb ${on ? 'on' : ''}" data-sk="${key}" data-i="${i}" title="Sort highest to lowest / lowest to highest">${on ? (st.d > 0 ? '▼' : '▲') : '⇅'}</button>`);
    });
    if (st) sortTable(tb, st);
  });
}

export function handleSortClick(b, sortMap) {
  const key = b.dataset.sk;
  const i = +b.dataset.i;
  const st = sortMap[key];
  const ns = st && st.i === i ? { i, d: -st.d } : { i, d: 1 };
  const tb = b.closest('table');
  sortMap[key] = ns;
  sortTable(tb, ns);
  tb.querySelectorAll('.sb').forEach(x => {
    const on = +x.dataset.i === i;
    x.classList.toggle('on', on);
    x.textContent = on ? (ns.d > 0 ? '▼' : '▲') : '⇅';
  });
}
