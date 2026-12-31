// ===== MATCH ARBITRÉ : les deux téléphones passent par la salle du serveur, qui tient le score. Un ou plusieurs sets =====
import { SERVEUR } from './tournoi-api.js';
export const versSalle = code => () => new WebSocket(`${SERVEUR.replace(/^http/, 'ws')}/salle/${code}`);
import { duo } from './liaison.js';
import { DUEL } from './duel.js';
import { gearSum } from '../physics/constants.js';
import { unproject } from '../physics/projection.js';
import { $, sv, eq } from '../ui/sauvegarde.js';
import { E } from '../ui/etat.js';
import { audio, SFX, buzz } from '../ui/audio.js';
import { STYLE, Player, couleurDe } from '../render/raquettes.js';
import { G, nouvelleGraine } from '../ui/partie.js';
import { txt, msg, hint, raz, scoreUI, setsUI } from '../ui/messages.js';
import { show, decor } from '../ui/menus.js';
import { tireArene } from '../ui/habillage.js';
import { joie } from '../render/foule.js';
export function salle(relieA, { nom, fini, etat, cote, style, titre }) { // relieA() ouvre la liaison : le serveur, ou la table du téléphone
  let ws = null, place = -1, sets = [0, 0], passes = [], regles = { sets: 1 }, joue = false, clos = false, essais = 0, rAt = 0, dernier = null, bat = 0, soutien = 0; const moi = a => a[place], lui = a => a[1 - place], mesSets = fini => setsUI({ but: regles.sets, sets: [moi(sets), lui(sets)], passes: passes.map(p => [moi(p), lui(p)]), fini });
  const dit = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  const S = duo.salle = { envoie: dit, tic(now) { if (!joue || now - rAt < 85) return; rAt = now; const u = unproject(G.r.x, G.r.y, 1.55, G.aspect); dit({ k: 'r', x: Math.round(u.x * 100) / 100, y: Math.round(u.y * 100) / 100 }); if (E.scr === 'play' && G.waiting(performance.now())) { hint('En attente de ' + duo.name + '…'); E.hintT = .4; } }, fin() { }, quitte() { clos = true; clearInterval(bat); duo.salle = null; joue = false; try { ws && ws.close(); } catch (e) { } } }; E.quitte = S.quitte;
  function set(premier, score) { // on garde les numéros de message : la salle les suit d'un set à l'autre
    const o = G.out || 0, v = G.seen || 0, rx = joue ? G.rx : null; $('#q').classList.remove('in'); $('#msg').classList.remove('in'); $('#ral').classList.remove('on'); G.plafond = regles.plafond || 0; G.cible = regles.cible || 0; G.gear = gearSum(eq()); G.cal = sv.cal || null; G.main = sv.main || 'd'; nouvelleGraine(); const av = joue && G.stats; G.startDuel(premier === place ? 0 : 1); if (av) for (const k in av) if (typeof av[k] === 'number') G.stats[k] = k === 'rally' ? Math.max(av[k], G.stats[k]) : av[k] + (G.stats[k] || 0); if (joue) { G.out = o; G.seen = v; G.rx = rx; } if (score) { G.score = [moi(score), lui(score)]; G.nextPoint(); }
    show('play'); hint(''); txt($('#on'), duo.name); mesSets(); scoreUI(); joue = true; msg(titre && !(sets[0] + sets[1]) ? titre : regles.sets > 1 ? `Set ${sets[0] + sets[1] + 1}` : duo.name, (style && !(sets[0] + sets[1]) ? style[0].toUpperCase() + style.slice(1) + '. ' : '') + (G.server() === 0 ? 'Tu sers' : 'Son service'), 1.8); }
  function debut(m) { place = m.place; regles = m.regles || regles; if (m.contre) duo.name = m.contre.nom; G.robot = !!(m.contre && m.contre.robot); STYLE.duo.c = couleurDe(duo.name); STYLE.duo.wd = '#d3a566'; audio(); SFX.armed(); if (E.foe) E.foe.dispose(); E.foe = new Player(DUEL); tireArene(); decor(); raz(); E.t0 = performance.now(); $('#hud').classList.remove('tu'); }
  function recoit(m) {
    if (m.k === 'place') { place = m.place; if (!joue) etat('attente'); } else if (m.k === 'debut') { sets = [0, 0]; passes = []; debut(m); set(m.premier); }
    else if (m.k === 'reprise') { sets = m.sets; passes = m.passes || passes; if (!joue) { debut(m); G.out = m.vu | 0; set(m.serveur0, m.points); G.out = m.vu | 0; } else corrige(m.points); }
    else if (m.k === 's' || m.k === 'm' || m.k === 'o') G.hear(m); else if (m.k === 'r') G.remote = { x: Math.max(-1.2, Math.min(1.2, m.x)), y: Math.max(.5, Math.min(1.8, m.y || 1)), l: Math.sign(m.l) || 0 };
    else if (m.k === 'absent') { hint(duo.name + ' a perdu la connexion', 'Il a deux minutes pour revenir'); E.hintT = 8; } else if (m.k === 'retour') hint(''); else if (m.k === 'cote') cote && cote(m); else if (m.k === 'public') { const n = m.ola[0] + m.ola[1]; if (n && joue) { joie(Math.min(1, .4 + n * .1), 1.2); SFX.crowd(Math.min(.8, .2 + n * .1)); } if (joue) { const p = m.pour[place]; if (p > soutien && G.state !== 'rally') { hint(p > 1 ? `${p} spectateurs te soutiennent` : 'Un spectateur te soutient'); E.hintT = 2; soutien = p; } } }
    else if (m.k === 'score') { sets = m.sets; passes = m.passes || passes; dernier = m; if (m.etape !== 'point') setTimeout(() => clos && E.scr !== 'play' || mesSets(true), 700); if (m.etape === 'point') { const p = m.points; setTimeout(() => { if (joue && dernier === m) corrige(p); }, 2600); } else if (m.etape === 'set') { const g = m.gagnant === place; setTimeout(() => { if (!joue || clos) return; msg(g ? 'Set pour toi' : 'Set pour ' + duo.name, `${moi(sets)} set${moi(sets) > 1 ? 's' : ''} à ${lui(sets)}`, 2.2); buzz([30, 60, 30]); }, 900); setTimeout(() => { if (joue && !clos) set(m.serveur); }, 3600); } }
    else if (m.k === 'fini') { joue = false; clos = true; clearInterval(bat); const g = m.gagnant === place, P = m.passes.map(p => [moi(p), lui(p)]); setTimeout(() => { duo.salle = null; E.quitte = null; fini({ gagne: g, passes: P, forfait: !!m.forfait }); }, m.forfait ? 0 : 1300); } }
  function corrige(p) { const a = moi(p), b = lui(p); if (G.score[0] === a && G.score[1] === b) return; G.score = [a, b]; G.rx = null; G.nextPoint(); scoreUI(); } // le score du serveur fait foi
  function relie() { ws = relieA(); ws.onopen = () => { essais = 0; dit({ k: 'moi', id: sv.moi && sv.moi.id, cle: sv.moi && sv.moi.cle }); }; ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } if (m && typeof m === 'object') recoit(m); };
    ws.onclose = e => { if (clos) return; if (e.code >= 4000 && e.code !== 4002) { S.quitte(); etat({ 4005: 'Ce match n’est plus le tien, ou il est déjà terminé.', 4006: 'Le match est ouvert sur un autre écran.', 4007: 'Personne n’est venu. Réessaie au prochain rendez-vous.' }[e.code] || 'La salle a refusé la connexion.'); return; } if (++essais > 20) { S.quitte(); etat('Connexion perdue.'); return; } if (joue) { hint('Connexion perdue, je réessaie…'); E.hintT = 3; } setTimeout(() => clos || relie(), Math.min(5000, 600 * essais)); }; }
  duo.name = nom; relie(); bat = setInterval(() => dit({ k: 'ping', t: Date.now() }), 15000); return S; }
