// PeerJS vient maintenant du paquet npm (même version 1.5.5). La liaison continue de le lire sur window, comme avant.
// Dans la version Claude, la salle de Claude remplace PeerJS.
import { Peer } from 'peerjs';
if (import.meta.env.MODE !== 'claude') window.Peer = Peer;
