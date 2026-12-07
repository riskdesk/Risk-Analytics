// === European Roulette Constants, Geometry & Isolated State ===
export const ORDER = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
export const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
export const TYPES = [
  ['Straight','Straight Up'],
  ['Split','Split'],
  ['Street','Street'],
  ['Corner','Corner'],
  ['Line','Six Line'],
  ['Column','Column'],
  ['Dozen','Dozen'],
  ['Even','Even Chances'],
  ['Game','Other Game'],
  ['Other','Unrecognised']
];
export const TC = {
  Straight: '#3b82f6',
  Split: '#14b8a6',
  Street: '#a855f7',
  Corner: '#f59e0b',
  Line: '#ec4899',
  Column: '#22c55e',
  Dozen: '#06b6d4',
  Even: '#e11d48',
  Game: '#8b5cf6',
  Other: '#94a3b8'
};
export const EXPN = { Straight: 1, Split: 2, Street: 3, Corner: 4, Line: 6, Column: 12, Dozen: 12 };
export const SECT = {
  Voisins: [22,18,29,7,28,12,35,3,26,0,32,15,19,4,21,2,25],
  Tiers: [27,13,36,11,30,8,23,10,5,24,16,33],
  Orphelins: [1,20,14,31,9,17,34,6]
};
export const MN = { B: 'Bet', W: 'Win', N: 'Net result' };
export const MK = { B: 'b', W: 'w', N: 'n' };
export const IMP0 = 'Nothing is preloaded: every figure is calculated from the file you upload.';

export const ncol = n => n === 0 ? 'var(--grn)' : RED.has(n) ? 'var(--red)' : 'var(--blk)';
export const cname = n => n === 0 ? 'Green' : RED.has(n) ? 'Red' : 'Black';
export const tnm = k => TYPES.find(x => x[0] === k)[1];

const RN = Array.from({ length: 36 }, (_, i) => i + 1);
export const EC = {
  red: RN.filter(x => RED.has(x)),
  black: RN.filter(x => !RED.has(x)),
  odd: RN.filter(x => x % 2 === 1),
  even: RN.filter(x => x % 2 === 0),
  low: RN.slice(0, 18),
  high: RN.slice(18)
};
export const ECA = {
  red: 'red', rouge: 'red',
  black: 'black', noir: 'black',
  odd: 'odd', impair: 'odd',
  even: 'even', pair: 'even',
  low: 'low', manque: 'low', small: 'low', '118': 'low', '1to18': 'low',
  high: 'high', passe: 'high', big: 'high', '1936': 'high', '19to36': 'high'
};

// Isolated Roulette Module State
export const RState = {
  RAW: null,
  FILEI: {},
  L: [],
  PM: {},
  V: {},
  S: { t: 'ALL', f: 'ALL', m: 'B', d0: '', d1: '', pl: 'ALL', dl: 'ALL', sel: null, hmo: 'z', hmm: 'w' },
  DB: { min: '', max: '' },
  VALH: '',
  RD: [],
  HASD: false,
  SORT: {},
  bound: false
};
