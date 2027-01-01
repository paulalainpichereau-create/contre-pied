import { GEAR, gearSum } from '../physics/constants.js';
import { OPPS } from '../ai/adversaires.js';
import { $, sv, COLORS, eq, has, PALIER, save, track } from './sauvegarde.js';
import { E } from './etat.js';
import { AC, master, audio, tone, SFX, buzz, VIBRE, publicSon } from './audio.js';
import { joie } from '../render/foule.js';
import { rimB } from '../render/scene.js';
import { peins, motFin, tireArene } from './habillage.js';
import { Robot } from '../render/raquettes.js';
import { hero, buildMine } from '../render/effets.js';
import { G, foeName, nouvelleGraine } from './partie.js';
import { txt, hint, raz, CONSEIL, scoreUI, setsUI, msg } from './messages.js';
import { revPrete, revFerme, revOuvre } from './panneau-revue.js';
import { setFoe } from './evenements.js';
import { dessin } from './icones.js';
import { duo, netPut, duoLeave } from '../net/liaison.js';
export function show(s) { E.scr = s; $('#home').hidden = s !== 'home'; $('#end').hidden = s !== 'end'; $('#pause').hidden = s !== 'pause'; $('#gear').hidden = s !== 'gear'; $('#duo').hidden = s !== 'duo'; $('#org').hidden = s !== 'org'; $('#tn').hidden = s !== 'tn'; $('#pod').hidden = s !== 'pod'; $('#poi').hidden = true; revFerme(); if (s === 'home') { $('#e1').disabled = false; E.retour = null; } if (s !== 'end') $('#e3').hidden = false; $('#e4').hidden = true; hero.visible = s === 'gear' || s === 'duo'; if (E.foe) E.foe.root.visible = s !== 'gear' && s !== 'duo'; $('#hud').hidden = !(s === 'play' || s === 'pause'); $('#pz').hidden = s !== 'play'; }
let tab = 'bois';
const STAT = [['v', 'Vitesse'], ['c', 'Contrôle'], ['e', 'Effet'], ['t', 'Toucher']];
function gear() { if (tab === 'col' && $('#tabs [data-t=col]').hidden) tab = 'bois'; show('gear'); const e = eq(), sum = gearSum(e); txt($('#pcs'), sv.pcs | 0);
  $('#stats').innerHTML = STAT.map(([k, n]) => { const v = Math.max(0, Math.min(10, 5 + sum[k])); return `<div><span>${n}</span><i>${[...Array(10)].map((_, i) => `<b class="${i < v ? (i >= 5 ? 'up' : 'on') : i < 5 ? 'dn' : ''}"></b>`).join('')}</i></div>`; }).join('');
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tab));
  const L = $('#parts'); L.textContent = ''; L.className = tab === 'col' ? 'cols' : '';
  (tab === 'col' ? COLORS.map((c, i) => ({ id: i, name: c[1], price: c[2], col: c[0], key: 'c' + i })) : GEAR[tab]).forEach(p => {
    const ok = tab === 'col' ? !p.price || (sv.own || []).includes(p.key) : has(p), on = e[tab] === p.id, b = document.createElement('button'), can = p.price && (sv.pcs | 0) >= p.price;
    b.className = (on ? 'on ' : '') + (ok ? '' : 'lk'); const t = document.createElement('strong'); t.textContent = p.name; const d = document.createElement('span'); const r = document.createElement('em'), dit = (n, t, v = '') => r.replaceChildren(dessin(n, 20, t), v, n === 'cadenas' ? dessin('trophee', 16) : ''); on ? dit('coche', 'Montée') : ok ? 0 : p.price ? dit('jeton', 'jetons', String(p.price)) : dit('cadenas', `Gagne ${PALIER[p.from]} matchs classés`, `${Math.min(sv.vic | 0, PALIER[p.from])}/${PALIER[p.from]}`); if (tab === 'col') { const c = document.createElement('u'); c.style.background = p.col; b.append(c); }
    b.append(t, d, r); if (p.m) { const m = document.createElement('small'); m.textContent = STAT.filter(([k]) => p.m[k]).map(([k, n]) => `${n} ${p.m[k] > 0 ? '+' : '−'}${Math.abs(p.m[k])}`).join(', '); m.textContent ? d.replaceWith(m) : d.remove(); }
    b.onclick = () => { if (!ok) { if (!can) { b.classList.remove('non'); void b.offsetWidth; b.classList.add('non'); return; } sv.pcs -= p.price; (sv.own = sv.own || []).push(p.key || p.id); SFX.ok(); } audio(); e[tab] = p.id; save(); buildMine(); track('raquette', { ...e }); tone(620, .12, .08, 0, 'triangle'); gear(); }; L.append(b); }); }
export function home() { G.state = 'idle'; if (E.quitte) { const q = E.quitte; E.quitte = null; q(); } if (E.tm && E.scr !== 'tn') { const f = E.tm; E.tm = null; if (f.sortie) return f.sortie(); } if (duo.on) duoLeave(); G.mode = 'match'; show('home'); const o = OPPS[E.sel]; if (!E.foe || E.foe.o !== o) setFoe(E.sel); G.opp.x = 0; G.opp.z = -1.85; G.cfg = OPPS[E.sel]; decor(); const f = sv.fi, neuf = !sv.tuto && !f; txt($('#nm'), f ? String(f.cote) : ''); $('#tu').classList.toggle('cue', neuf || !sv.cal); save(); if (E.accueil) E.accueil(); }
export function decor() { peins(false); rimB.color.set('#ffb27a'); }
function prep(i) { audio(); setsUI(null); tireArene(); decor(); $('#q').classList.remove('in'); for (const e of ['#s0', '#s1']) $(e).classList.remove('pop'); E.sel = i; if (!E.foe || E.foe.o !== OPPS[i]) setFoe(i); show('play'); E.t0 = performance.now(); hint(''); $('#msg').classList.remove('in'); $('#ral').classList.remove('on'); txt($('#on'), OPPS[i].name); $('#hud').classList.remove('tu'); }
export function startMatch(i) { raz(); G.plafond = G.cible = 0; G.cal = sv.cal || null; G.main = sv.main || 'd'; G.gear = gearSum(eq()); prep(i); sv.first = 1 - (sv.first | 0); nouvelleGraine(); G.start(i, sv.first ? 1 : 0, 0); scoreUI(); track('debut', { o: OPPS[i].id }); }
export function startTuto(id = null) { E.tm = null; prep(E.sel); if (E.foe) E.foe.dispose(); E.foe = new Robot(); $('#hud').classList.add('tu'); G.plafond = G.cible = 0; G.gear = gearSum(eq()); nouvelleGraine(); G.cal = sv.cal || null; G.main = sv.main || 'd'; G.startTuto(typeof id === 'string' ? id : null); }
export function endScreen(d) { E.tm && E.tm.fin ? E.tm.fin(d) : home(); } // seuls les matchs de la démonstration de tournoi passent par ici
$('#e3').onclick = revOuvre; $('#r0').onclick = () => revFerme(); $('#r1').onclick = () => { revFerme(true); E.revJoue(); }; $('#ge').onclick = () => { audio(); gear(); }; $('#g0').onclick = home; document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; gear(); });
const bascule = (s, mot, on) => { $(s).setAttribute('aria-label', mot); $(s).setAttribute('aria-pressed', String(on)); }; // un dessin, plein ou barré
export const rondUI = () => { bascule('#p3', 'Cercle d’aide', sv.rond !== false); }; $('#p3').onclick = () => { sv.rond = sv.rond === false; save(); rondUI(); track('rond', { on: sv.rond }); };
const optUI = () => { bascule('#p4', 'Son du public', sv.pub !== false); bascule('#p5', 'Vibrations', sv.vib !== false); $('#p5').hidden = !VIBRE; }; optUI();
$('#p4').onclick = () => { sv.pub = sv.pub === false; save(); publicSon(); optUI(); }; $('#p5').onclick = () => { sv.vib = sv.vib === false; save(); optUI(); buzz(30); };
export const sndUI = () => { $('#snd').innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="#ffffff"/>${sv.snd ? '<path d="M16.5 8.5a5 5 0 010 7"/>' : '<path d="M16 9l5 6m0-6l-5 6"/>'}</svg>`; }; $('#snd').onclick = () => { sv.snd = !sv.snd; audio(); if (master) master.gain.value = sv.snd ? .9 : 0; sndUI(); save(); };
export const GEL = 1.8; // à la reprise : 3, 2, 1, le temps de reposer le doigt
const pause = () => { if (E.scr === 'play' && G.mode !== 'voir') { if (G.mode === 'duel') { duo.pz = true; netPut(); } if (duo.salle) duo.salle.envoie({ k: 'pause', v: 1 }); if (!E.pzA) E.pzA = performance.now(); E.gel = 0; $('#msg').classList.remove('in'); txt($('#p2'), 'Quitter'); show('pause'); $('#hint').classList.remove('on'); txt($('#pause h2'), G.mode === 'tuto' ? 'Pause' : `${G.score[0]} – ${G.score[1]}`); txt($('#pause .sc'), ''); } };
$('#pz').onclick = pause; $('#p1').onclick = () => { audio(); show('play'); if (G.mode !== 'tuto') E.gel = GEL; if (duo.pz) { duo.pz = false; netPut(); } }; $('#p2').onclick = () => { if (duo.salle && $('#p2').textContent === 'Quitter') return txt($('#p2'), `Forfait ${E.forf || ''} ?`); track('abandon', { m: G.mode, sc: G.score.join('-') }); home(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); AC && AC.suspend(); } else AC && AC.resume().catch(() => { }); });
const revLog = () => { const n = k => sv.log.filter(l => l.k === k), r = n('revue'), b = n('objectif'); return `\n\nRevue ouverte ${r.length} fois pour ${n('fin').length + n('finduel').length} matchs, ${r.filter(l => l.rejoue).length} fois suivie d’un nouveau match\nObjectifs tenus : ${b.filter(l => l.ok).length} sur ${b.length}`; };
let taps = []; $('#logo').addEventListener('pointerdown', () => { const n = Date.now(); taps = taps.filter(t => n - t < 4000); taps.push(n); if (taps.length >= 5) { taps = []; const f = sv.log.filter(l => l.k === 'fin'); $('#log pre').textContent = OPPS.map(o => { const a = f.filter(l => l.o === o.id); return a.length ? `${o.name} : ${a.length} matchs, ${a.filter(l => l.win).length} gagnés, ${Math.round(a.reduce((s, l) => s + l.s, 0) / a.length)} s en moyenne` : ''; }).filter(Boolean).join('\n') + revLog() + '\n\n' + JSON.stringify(sv.log); $('#log').hidden = false; } });
$('#l1').onclick = () => { navigator.clipboard && navigator.clipboard.writeText($('#log pre').textContent).then(() => txt($('#l1'), 'Copié')).catch(() => { }); }; $('#l2').onclick = () => { $('#log').hidden = true; txt($('#l1'), 'Copier'); };
