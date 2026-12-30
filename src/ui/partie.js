// la partie en cours
import { OPPS } from '../ai/adversaires.js';
import { Duel } from '../net/duel.js';
import { onEv } from './evenements.js';
import { E } from './etat.js';
import { duo, netSend } from '../net/liaison.js';
export const G = new Duel({ emit: onEv, send: m => netSend(m) });
E.G = G; // pour les textes affichés pendant le chargement, quand la partie n'existe pas encore
export const foeName = () => E.tm && E.tm.nom ? E.tm.nom : G.mode === 'duel' ? duo.name : G.mode === 'tuto' ? 'Le lance-balles' : OPPS[G.oi].name;
export const nouvelleGraine = () => { const g = crypto.getRandomValues(new Uint32Array(1))[0]; G.semer(g); return g; }; // chaque match reçoit sa graine, tirée hors de la simulation
