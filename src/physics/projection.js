// passage de la salle à l’écran (calcul pur, utile aussi au moteur pour lire le geste)
import { CAM } from './constants.js';
import { _c, _s } from './trajectoire.js';
export function project(x, y, z, aspect) {
  const dy = y - CAM.y, dz = CAM.z - z, d = dz * _c - dy * _s, u = dy * _c + dz * _s;
  return { x: .5 + .5 * (x - CAM.x) / d / CAM.K, y: aspect / 2 - .5 * u / d / CAM.K, d };
}
export function unproject(sx, sy, z, aspect) {
  const a = (sx - .5) * 2 * CAM.K, b = (aspect / 2 - sy) * 2 * CAM.K; // direction caméra (a, b, 1)
  const ry = b * _c - _s, rz = b * _s + _c, k = (CAM.z - z) / rz;
  return { x: CAM.x + a * k, y: CAM.y + ry * k, z };
}
