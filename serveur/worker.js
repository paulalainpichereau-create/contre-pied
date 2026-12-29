// ===== SERVEUR CLOUDFLARE : une Salle par match (arbitre + relais), une Ligue unique (joueurs, cotes, ligues privées) =====
import { DurableObject } from 'cloudflare:workers';
import { Arbitre } from './arbitre.js';
import { DEPART, nouvelleCote, tableau, nomPropre, habillage, robots } from './classement.js';
const ligueUnique = env => { const E = env.LOCAL ? env.LIGUE : env.LIGUE.jurisdiction('eu'); return E.get(E.idFromName('unique')); }; // les données des joueurs restent dans l'Union européenne (LOCAL : tests sur ordinateur, où cette option n'existe pas)
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const empreinte = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');

export class Ligue extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.q = ctx.storage.sql; for (const t of ['joueurs(id TEXT PRIMARY KEY, cle TEXT, nom TEXT, cote INTEGER, joues INTEGER, gagnes INTEGER, vu INTEGER)', 'matchs(id TEXT PRIMARY KEY, a TEXT, b TEXT, gagnant TEXT, detail TEXT, quand INTEGER)', 'privees(code TEXT PRIMARY KEY, chef TEXT, habillage TEXT, quand INTEGER)', 'membres(code TEXT, joueur TEXT, joues INTEGER, gagnes INTEGER, PRIMARY KEY(code, joueur))']) this.q.exec('CREATE TABLE IF NOT EXISTS ' + t); }
  un(s, ...a) { return this.q.exec(s, ...a).toArray()[0] || null; }
  freine(qui, max, duree) { const t = Date.now(), F = this.f ||= new Map(); if (F.size > 5000) F.clear(); const e = F.get(qui); if (!e || t - e.t > duree) { F.set(qui, { t, n: 1 }); return false; } return ++e.n > max; } // compteur en mémoire, rien n'est enregistré sur l'adresse
  async inscrit(nom, ip) { if (this.freine('i' + ip, 20, 3600000)) return { erreur: 'trop d’inscriptions, réessaie plus tard' }; const id = hex(8), cle = hex(24), n = nomPropre(nom) || 'Joueur'; this.q.exec('INSERT INTO joueurs VALUES(?,?,?,?,0,0,?)', id, await empreinte(cle), n, DEPART, Date.now()); return { id, cle, nom: n, cote: DEPART }; }
  async verifie(id, cle) { if (typeof id !== 'string' || typeof cle !== 'string') return null; const j = this.un('SELECT * FROM joueurs WHERE id=?', id); return j && j.cle === await empreinte(cle) ? { id: j.id, nom: j.nom, cote: j.cote, joues: j.joues } : null; }
  classement() { return tableau(this.q.exec('SELECT id,nom,cote,joues,gagnes FROM joueurs WHERE joues>0 ORDER BY cote DESC LIMIT 200').toArray()).map(j => j.robot ? { rang: j.rang, nom: j.nom, cote: j.cote, robot: true } : { rang: j.rang, nom: j.nom, cote: j.cote, joues: j.joues, gagnes: j.gagnes }); }
  resultat(m) { // une seule fois par match
    if (this.un('SELECT id FROM matchs WHERE id=?', m.id)) return null; const lit = id => id.startsWith('bot-') ? robots(0).find(b => b.id === id) : this.un('SELECT * FROM joueurs WHERE id=?', id), a = lit(m.a), b = lit(m.b); if (!a || !b || a.id === b.id) return null; const ga = m.gagnant === m.a ? 1 : 0;
    const ca = nouvelleCote(a, b, ga), cb = nouvelleCote(b, a, 1 - ga); if (!m.prive) for (const [j, c, g] of [[a, ca, ga], [b, cb, 1 - ga]]) if (!j.robot) this.q.exec('UPDATE joueurs SET cote=?,joues=joues+1,gagnes=gagnes+?,vu=? WHERE id=?', c, g, Date.now(), j.id);
    if (m.prive) for (const [j, g] of [[a, ga], [b, 1 - ga]]) this.q.exec('UPDATE membres SET joues=joues+1,gagnes=gagnes+? WHERE code=? AND joueur=?', g, m.prive, j.id);
    this.q.exec('INSERT INTO matchs VALUES(?,?,?,?,?,?)', m.id, m.a, m.b, m.gagnant, JSON.stringify(m.detail || null), Date.now()); return m.prive ? null : { [a.id]: ca, [b.id]: cb }; }
  creePrivee(chef, h) { if (this.un('SELECT COUNT(*) AS n FROM privees WHERE chef=?', chef).n >= 10) return { erreur: 'dix ligues au plus' }; const r = habillage(h); if (r.erreur) return r; const code = hex(4); this.q.exec('INSERT INTO privees VALUES(?,?,?,?)', code, chef, JSON.stringify(r), Date.now()); this.rejoint(code, chef); return { code, ...r }; }
  modifiePrivee(code, qui, h) { const l = this.un('SELECT * FROM privees WHERE code=?', code); if (!l) return { erreur: 'ligue inconnue' }; if (l.chef !== qui) return { erreur: 'réservé à l’organisateur' }; const r = habillage({ ...JSON.parse(l.habillage), ...h }); if (r.erreur) return r; this.q.exec('UPDATE privees SET habillage=? WHERE code=?', JSON.stringify(r), code); return { code, ...r }; }
  rejoint(code, j) { if (!this.un('SELECT code FROM privees WHERE code=?', code)) return { erreur: 'ligue inconnue' }; this.q.exec('INSERT OR IGNORE INTO membres VALUES(?,?,0,0)', code, j); return { ok: true }; }
  privee(code) { const l = this.un('SELECT habillage FROM privees WHERE code=?', code); return l && { code, habillage: JSON.parse(l.habillage), tableau: this.q.exec('SELECT j.nom, m.joues, m.gagnes FROM membres m JOIN joueurs j ON j.id=m.joueur WHERE m.code=? ORDER BY m.gagnes DESC, m.joues ASC', code).toArray() }; }
  membre(code, j) { return !!this.un('SELECT 1 AS x FROM membres WHERE code=? AND joueur=?', code, j); }
}

export class Salle extends DurableObject { // deux connexions, un arbitre en mémoire ; la salle vit le temps d'un match
  constructor(ctx, env) { super(ctx, env); this.j = [null, null]; this.arb = null; }
  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket attendu', { status: 426 }); const [c, s] = Object.values(new WebSocketPair()); s.accept(); this.code ||= new URL(req.url).pathname.split('/').pop(); let place = -1, debit = 0, quand = 0;
    const seul = setTimeout(() => place < 0 && s.close(4001, 'identification'), 8000);
    s.addEventListener('message', async e => {
      const t = Date.now(); if (t - quand > 1000) { quand = t; debit = 0; } if (++debit > 90 || typeof e.data !== 'string' || e.data.length > 4096) return s.close(4002, 'trop de messages'); let m; try { m = JSON.parse(e.data); } catch (_) { return; }
      if (place < 0) { if (!m || m.k !== 'moi') return; const l = this.ligue(), qui = await l.verifie(m.id, m.cle); if (!qui) return s.close(4003, 'identité refusée'); const prive = typeof m.prive === 'string' && m.prive ? m.prive : null; if (prive && !await l.membre(prive, qui.id)) return s.close(4005, 'pas membre');
        let i = this.j.findIndex(x => x && x.id === qui.id); if (i < 0) { i = this.j.findIndex(x => !x); if (i < 0 || (i && this.prive !== prive)) return s.close(4004, 'salle pleine'); if (!i) this.prive = prive; } clearTimeout(seul); clearTimeout(this.j[i] && this.j[i].parti); if (this.j[i] && this.j[i].s !== s) try { this.j[i].s.close(4006, 'remplacé'); } catch (_) { } place = i; this.j[i] = { ...qui, s }; this.dit(i, { k: 'place', place: i }); if (!this.arb && !(this.j[0] && this.j[1])) { clearTimeout(this.seule); this.seule = setTimeout(() => { if (!this.arb) try { s.close(4007, 'personne n’est venu'); } catch (_) { } }, 300000); } if (this.j[0] && this.j[1] && !this.arb) await this.debut(); else if (this.arb) this.dit(1 - i, { k: 'retour' }); return; }
      if (!this.arb) return; if (m && m.k === 'r') { this.dit(1 - place, { k: 'r', x: +m.x || 0, y: +m.y || 0 }); return; } if (m && m.k === 'ping') return this.dit(place, { k: 'pong', t: m.t }); if (this.arb.recoit(place, m, t)) this.dit(1 - place, m); });
    const parti = () => { clearTimeout(seul); if (place < 0 || !this.j[place] || this.j[place].s !== s) return; if (!this.arb) { this.j[place] = null; return; } this.dit(1 - place, { k: 'absent', secondes: 120 }); this.j[place].parti = setTimeout(() => this.arb.forfait(place), 120000); }; s.addEventListener('close', parti); s.addEventListener('error', parti); return new Response(null, { status: 101, webSocket: c });
  }
  ligue() { return ligueUnique(this.env); }
  dit(i, m) { try { this.j[i] && this.j[i].s.send(JSON.stringify(m)); } catch (_) { } }
  async debut() { clearTimeout(this.seule); let r = {}; if (this.prive) { const p = await this.ligue().privee(this.prive); if (p) r = { sets: p.habillage.sets, plafond: p.habillage.plafond }; } const premier = crypto.getRandomValues(new Uint8Array(1))[0] & 1; this.arb = new Arbitre({ ...r, premier, maintenant: Date.now(), emet: m => this.annonce(m) }); this.h = setInterval(() => { if (!this.j.some(x => x && x.parti)) this.arb.horloge(Date.now()); }, 500);
    for (const i of [0, 1]) this.dit(i, { k: 'debut', place: i, premier, regles: this.arb.s.o, contre: { nom: this.j[1 - i].nom, cote: this.j[1 - i].cote } }); }
  async annonce(m) { for (const i of [0, 1]) this.dit(i, m); if (m.k !== 'fini') return; clearInterval(this.h); const [a, b] = this.j, c = await this.ligue().resultat({ id: this.code, a: a.id, b: b.id, gagnant: this.j[m.gagnant].id, prive: this.prive, detail: { passes: m.passes, forfait: !!m.forfait, suspect: m.suspect } }); for (const i of [0, 1]) this.dit(i, { k: 'cote', avant: this.j[i].cote, apres: c ? c[this.j[i].id] : this.j[i].cote }); setTimeout(() => { for (const x of this.j) try { x && x.s.close(1000, 'match fini'); } catch (_) { } }, 5000); } // salle fermée : elle ne compte plus dans l'offre
}

const json = (o, st = 200, cors = '*') => new Response(JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': cors, 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'GET, POST, OPTIONS' } });
export default { async fetch(req, env) {
  const u = new URL(req.url), p = u.pathname.split('/').filter(Boolean), cors = env.ORIGINE || '*', R = (o, s) => json(o, s, cors); if (req.method === 'OPTIONS') return R({}); const L = ligueUnique(env);
  if (p[0] === 'salle' && /^[a-z0-9]{6,32}$/.test(p[1] || '')) { const o = req.headers.get('Origin'); if (env.ORIGINE && o !== env.ORIGINE) return R({ erreur: 'origine refusée' }, 403); return env.SALLE.get(env.SALLE.idFromName(p[1])).fetch(req); }
  if (p[0] === 'classement' && req.method === 'GET') return R(await L.classement());
  if (p[0] === 'privee' && p[1] && req.method === 'GET') { const l = await L.privee(p[1]); return l ? R(l) : R({ erreur: 'ligue inconnue' }, 404); }
  if (req.method !== 'POST') return R({ erreur: 'inconnu' }, 404); const brut = await req.text(); if (brut.length > 600000) return R({ erreur: 'trop gros' }, 413); let b; try { b = JSON.parse(brut || '{}'); } catch (_) { return R({ erreur: 'format' }, 400); }
  if (p[0] === 'joueur') { const r = await L.inscrit(b.nom, req.headers.get('CF-Connecting-IP') || '?'); return R(r, r.erreur ? 429 : 200); } const qui = await L.verifie(b.id, b.cle); if (!qui) return R({ erreur: 'identité refusée' }, 401); const rep = r => R(r, r.erreur ? 400 : 200);
  if (p[0] === 'privee' && !p[1]) return rep(await L.creePrivee(qui.id, b.habillage)); if (p[0] === 'privee' && p[2] === 'rejoindre') return rep(await L.rejoint(p[1], qui.id)); if (p[0] === 'privee' && p[2] === 'habillage') return rep(await L.modifiePrivee(p[1], qui.id, b.habillage)); return R({ erreur: 'inconnu' }, 404);
} };
