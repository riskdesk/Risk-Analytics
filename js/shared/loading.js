// === Shared Loading Overlay & Progress Updates ===
import { $ } from './dom.js';

export const tick = () => new Promise(r => setTimeout(r, 25));

export async function prog(p, txt, sub) {
  p = Math.max(0, Math.min(100, p));
  const lpc = $('lpc');
  const lrg = $('lrg');
  const lbi = $('lbi');
  const lst = $('lst');
  const lsub = $('lsub');
  if (lpc) lpc.textContent = Math.round(p) + '%';
  if (lrg) lrg.style.strokeDashoffset = 339.29 * (1 - p / 100);
  if (lbi) lbi.style.width = p + '%';
  if (txt && lst) lst.textContent = txt;
  if (sub !== undefined && lsub) lsub.textContent = sub;
  await tick();
}

export function showLoading() {
  const ld = $('ld');
  if (ld) ld.classList.add('on');
}

export function hideLoading() {
  const ld = $('ld');
  if (ld) ld.classList.remove('on');
}
