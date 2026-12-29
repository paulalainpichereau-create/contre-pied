// la partie en cours
import { OPPS } from '../ai/adversaires.js';
import { Duel } from '../net/duel.js';
import { onEv } from './evenements.js';
import { duo, netSend } from '../net/liaison.js';
export const G = new Duel({ emit: onEv, send: m => netSend(m) });
export const foeName = () => G.mode === 'duel' ? duo.name : G.mode === 'tuto' ? 'Le lance-balles' : OPPS[G.oi].name;
