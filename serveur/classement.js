// ===== CLASSEMENT UNIQUE : cote Elo, bots compris, et règles des ligues privées. Calcul pur =====
export const DEPART = 1000, PLACEMENT = 10;
export const attendu = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));
export function nouvelleCote(j, adv, resultat) { // resultat : 1 gagné, 0 perdu ; un match contre un bot compte moitié moins
  const K = (j.joues < PLACEMENT ? 48 : 32) * (adv.robot ? .5 : 1); return Math.max(100, Math.round(j.cote + K * (resultat - attendu(j.cote, adv.cote)))); }
const NOMS = ['Milo', 'Ada', 'Téo', 'Suri', 'Viktor', 'Iris'], BASE = [700, 850, 950, 1100, 1300, 1450];
export function robots(humains, cible = 60) { // les bots complètent le tableau et s'effacent un par un quand de vrais joueurs arrivent. Leur cote est fixe
  const n = Math.max(0, cible - humains), L = []; for (let i = 0; i < n; i++) { const m = i % 6, r = Math.floor(i / 6); L.push({ id: 'bot-' + i, nom: NOMS[m] + (r ? ' ' + (r + 1) : ''), modele: m, robot: true, cote: BASE[m] + r * 35 - 40, joues: null }); } return L; }
export function tableau(joueurs, cible) { const L = [...joueurs, ...robots(joueurs.length, cible)].sort((a, b) => b.cote - a.cote || String(a.nom).localeCompare(b.nom)); return L.map((j, i) => ({ rang: i + 1, ...j })); }
export const ecartMax = s => 75 + s * 15, ATTENTE = 20, REGLES = { sets: 2, plafond: 15 }; // un match classé : deux sets gagnants
export function adversaire(j, joueurs, attenteS = 0, cible, hasard = () => 0) { // écart de cote accepté : 75 au départ, s'élargit avec l'attente ; au bout de 20 s, on propose un bot, annoncé comme tel
  const large = ecartMax(attenteS), vrais = joueurs.filter(a => a.id !== j.id && Math.abs(a.cote - j.cote) <= large).sort((a, b) => Math.abs(a.cote - j.cote) - Math.abs(b.cote - j.cote)); if (vrais[0]) return vrais[0]; if (attenteS < ATTENTE) return null;
  return robots(0, cible).sort((a, b) => Math.abs(a.cote - j.cote) - Math.abs(b.cote - j.cote))[Math.floor(hasard() * 5)]; }
export const nomPropre = v => typeof v === 'string' ? v.replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 14) : '';
export function habillage(h) { // ligue privée : ce que l'organisateur peut changer, et rien d'autre
  if (!h || typeof h !== 'object') return { erreur: 'habillage absent' }; const coul = (v, d) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d, nom = typeof h.nom === 'string' ? h.nom.replace(/[<>]/g, '').trim().slice(0, 40) : ''; if (!nom) return { erreur: 'nom absent' };
  const image = (v, max = 280000) => { if (v == null || v === '') return null; if (typeof v !== 'string' || v.length > max || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)) return undefined; return v; }, logo = image(h.logo), part = (Array.isArray(h.partenaires) ? h.partenaires : []).slice(0, 3).map(v => image(v, 90000)).filter(v => v !== null); if (logo === undefined || part.includes(undefined)) return { erreur: 'image refusée : PNG, JPEG ou WebP, 200 Ko au plus' };
  const mot = typeof h.message === 'string' ? h.message.replace(/[<>]/g, '').trim().slice(0, 140) : ''; const court = v => typeof v === 'string' ? v.replace(/[<>]/g, '').trim().slice(0, 60) : '', un = (v, L) => L.includes(v) ? v : L[0];
  return { nom, logo, partenaires: part, message: mot, victoire: court(h.victoire), defaite: court(h.defaite), salle: un(h.salle, ['gymnase', 'arene', 'club']), police: un(h.police, ['affiche', 'ronde', 'classique', 'nette']), forme: un(h.forme, ['net', 'rond', 'carre']), logoSol: h.logoSol === true, sol: coul(h.sol, '#b23a22'), table: coul(h.table, '#1f6f86'), raquette: coul(h.raquette, null), accent: coul(h.accent, '#ffd23f'), sets: h.sets === 2 ? 2 : 1, plafond: h.plafond === 15 ? 15 : 0 }; }
