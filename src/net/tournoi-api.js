// ===== D'où viennent les tournois : le serveur s'il existe, sinon une démonstration dans le téléphone, avec les mêmes règles =====
import * as TO from '../../serveur/tournoi.js';
import { habillage as controle, nomPropre } from '../../serveur/classement.js';
import { OPPS } from '../ai/adversaires.js';
import { sv, save } from '../ui/sauvegarde.js';
import { vueT } from '../langue/index.js';
export const SERVEUR = import.meta.env.VITE_SERVEUR || '', DEMO = !SERVEUR;
export async function appelle(chemin, corps) { let r; try { r = await fetch(SERVEUR + chemin, corps ? { method: 'POST', body: JSON.stringify(corps) } : undefined); } catch (e) { return { erreur: 'Serveur injoignable. Vérifie ta connexion.' }; } try { return vueT(await r.json()); } catch (e) { return { erreur: 'réponse illisible' }; } }
export async function identite(nom) { // un pseudo et une clé tirée au hasard, gardée dans ce téléphone ; ni adresse mail ni mot de passe
  if (sv.moi && (!nom || nomPropre(nom) === sv.moi.nom)) return sv.moi; if (sv.moi) { const x = await appelle('/profil/nom', { id: sv.moi.id, cle: sv.moi.cle, nom }); if (x.erreur) return x; sv.moi.nom = sv.nm = x.nom; save(); return sv.moi; } const r = await appelle('/joueur', { nom: nom || sv.nm || 'Joueur' }); if (r.erreur) return r; sv.moi = { id: r.id, cle: r.cle, nom: r.nom }; save(); return sv.moi; }
const enLigne = {
  async cree(h, max, nom) { const m = await identite(nom); return m.erreur ? m : appelle('/tournoi', { id: m.id, cle: m.cle, habillage: h, max }); },
  voir: (code, leger) => sv.moi ? appelle(`/tournoi/${code}/voir`, { id: sv.moi.id, cle: sv.moi.cle, leger }) : appelle('/tournoi/' + code),
  async agit(code, quoi, o = {}) { const m = quoi === 'rejoindre' ? await identite(o.nom) : sv.moi; if (!m || m.erreur) return m || { erreur: 'inscris-toi d’abord' }; return appelle(`/tournoi/${code}/${quoi}`, { ...o, id: m.id, cle: m.cle }); },
  habille: (code, h) => appelle(`/privee/${code}/habillage`, { id: sv.moi.id, cle: sv.moi.cle, habillage: h }),
  maintenant: () => Date.now() };
// ----- démonstration : toi, et des bots annoncés comme tels
const CLE = 'sidespin-demo', MOI = 'moi'; let D = null; try { D = JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (e) { }
const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(D)); } catch (e) { } }, t = () => Date.now() + (D ? D.avance : 0), Q = TO.H / 4;
function bots(force) { // les bots jouent leurs matchs et te proposent des heures. Un de leurs matchs reste en direct tant que tu peux le regarder
  const mien = TO.matchDe(D.T, MOI), L = D.T.tours.flat().filter(m => m.etat === 'ouvert' && m.a !== MOI && m.b !== MOI), encore = D.T.joueurs.some(j => j.id === MOI) && !D.T.tours.flat().some(m => m.etat === 'fini' && (m.a === MOI || m.b === MOI) && m.gagnant !== MOI), vif = force || (encore && !mien) ? null : L.find(m => m.direct) || L[0]; if (vif) vif.direct = true;
  for (let k = 0; k < 200; k++) { const m = D.T.tours.flat().find(m => m.etat === 'ouvert' && m.a !== MOI && m.b !== MOI && !(vif && m.n === vif.n)); if (!m) break; const p = () => { const b = Math.random() * 9.99 | 0; return Math.random() < .5 ? [11, b] : [b, 11]; }, S = []; let a = 0, b = 0; const n = 1; while (a < n && b < n) { const s = p(); S.push(s); s[0] > s[1] ? a++ : b++; } TO.resultat(D.T, m.n, a > b ? m.a : m.b, S, t()); }
  const m = TO.matchDe(D.T, MOI), l = m && (m.a === MOI ? m.b : m.a); if (m && !(m.creneaux[l] || []).length) { const j = new Date(t()).setHours(0, 0, 0, 0), S = []; for (let d = 0; d < 3; d++) for (const h of [12.5, 18, 20.5]) { const v = j + (d * 24 + h) * TO.H; if (v > t() + Q && v <= m.limite) S.push(v); } TO.propose(D.T, l, S.sort(() => Math.random() - .5).slice(0, 3), t()); } if (m && m.accord == null) { const c = (m.creneaux[MOI] || [])[0]; if (c) TO.accepte(D.T, l, c, t()); } }
const vueD = () => ({ code: 'demo', habillage: D.habillage, demo: true, ...TO.vue(D.T, MOI) }), bouge = (r, force) => { if (r && r.erreur) return r; if (D.T.etape === 'cours') bots(force); garde(); return vueD(); };
const demo = {
  async cree(h, max, nom) { const r = controle(h); if (r.erreur) return r; D = { T: TO.cree({ max }, MOI, Date.now()), habillage: r, avance: 0 }; D.T.paye = true; TO.inscrit(D.T, MOI, nomPropre(nom) || 'Joueur'); garde(); return vueD(); },
  async voir() { if (!D) return { erreur: 'tournoi inconnu' }; TO.echeances(D.T, t()); return bouge(); },
  async agit(code, quoi, o = {}) { if (!D) return { erreur: 'tournoi inconnu' }; const T = D.T; let r;
    if (quoi === 'bots') { for (let i = T.joueurs.length - 1; T.joueurs.length < T.max; i++) TO.inscrit(T, 'bot' + i, OPPS[i % 6].name, true); r = { ok: true }; } else if (quoi === 'avancer') { D.avance += 24 * TO.H; TO.echeances(T, t()); r = { ok: true }; } else if (quoi === 'direct') r = TO.resultat(T, o.n, (m => m && m[o.gagnant])(T.tours.flat().find(m => m.n === o.n)), o.score, t()); else if (quoi === 'fin') r = TO.resultat(T, o.n, o.gagne ? MOI : (m => m && (m.a === MOI ? m.b : m.a))(TO.matchDe(T, MOI)), o.score, t());
    else if (quoi === 'lancer') r = TO.lance(T, t()); else if (quoi === 'creneaux') r = TO.propose(T, MOI, o.creneaux, t()); else if (quoi === 'accepter') r = TO.accepte(T, MOI, o.creneau, t()); else if (quoi === 'retirer') r = T.joueurs[o.place] ? TO.retire(T, T.joueurs[o.place].id, t()) : { erreur: 'joueur inconnu' }; else if (quoi === 'trancher') { const m = T.tours.flat().find(m => m.n === o.n); r = m ? TO.resultat(T, m.n, m[o.gagnant], null, t(), 'décision') : { erreur: 'match inconnu' }; } else if (quoi === 'rejoindre') r = TO.inscrit(T, MOI, nomPropre(o.nom) || 'Joueur'); else r = { erreur: 'inconnu' };
    return bouge(r, quoi === 'avancer'); },
  async habille(code, h) { const r = controle(h); if (r.erreur) return r; D.habillage = r; garde(); return r; },
  maintenant: t, adversaire: () => { const m = TO.matchDe(D.T, MOI), l = m && (m.a === MOI ? m.b : m.a); return l ? (+l.slice(3) || 0) % 6 : 0; } };
export const api = DEMO ? demo : enLigne;
