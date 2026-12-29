// état partagé entre les écrans
import { OPPS } from '../ai/adversaires.js';
import { sv } from './sauvegarde.js';
export const E = {
  scr: 'home',
  sel: Math.min(sv.sel | 0, OPPS.length - 1),
  foe: null,
  shake: 0,
  camK: 0,
  vueK: 0,
  t0: 0,
  hintT: 0,
  tally: {},
  J: { coups: [], points: [] },
  revJoue: () => { },
  svK: ''
};
