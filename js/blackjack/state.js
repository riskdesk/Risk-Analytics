// === Common Blackjack Constants & Isolated State ===
export const CATS = ['Main', 'Double', 'Split', 'Pair', '21+3', 'Insurance'];

export const CC = {
  Main: '#3b82f6',
  Double: '#14b8a6',
  Split: '#a855f7',
  Pair: '#f59e0b',
  '21+3': '#ec4899',
  Insurance: '#22c55e',
  Other: '#94a3b8'
};

export const F0 = () => ({
  d0: '',
  d1: '',
  pl: 'ALL',
  tb: 'ALL',
  dl: 'ALL',
  gt: 'ALL',
  cat: 'ALL',
  pos: 'ALL',
  cu: 'ALL'
});

export const B = {
  L: [],
  inv: null,
  F: {},
  cat: 'Main',
  pg: 0,
  q: '',
  sk: 'ts',
  sd: 1,
  open: new Set(),
  dk: 'net',
  A: null,
  name: '',
  has: {},
  days: [],
  K: [],
  bound: false
};
