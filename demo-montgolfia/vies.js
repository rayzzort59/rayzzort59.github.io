"use strict";
// Vies et boutique. Réglages à changer ici.
const VIES = {
  maximum: 5,             // la recharge gratuite s'arrête là (les vies achetées peuvent dépasser)
  recharge: 60 * 60000,   // une vie par heure
  packs: [                // prix provisoires, à décider par l'auteur
  ],
  gain: 3,                // pièces reçues à chaque niveau gagné
  bonus: [                // utilisables pendant la partie ; débloqués à leur niveau tutoriel, qui en offre deux ; pieces : prix de l'unité
    { id: "marteau", niveau: 8, pieces: 9, nom: "Marteau", image: "marteau", texte: "Casse la case que tu touches." },
    { id: "coups", niveau: 10, pieces: 12, nom: "5 coups", image: "lave", signe: "+5", texte: "Cinq coups de plus dans la partie." },
    { id: "eruption", niveau: 9, pieces: 9, nom: "Éruption", image: "pitou-mini", texte: "Remplit la jauge de Pitou." },
    { id: "arc", niveau: 11, pieces: 15, nom: "Arc-en-ciel", image: "arc", texte: "Crée une boule arc-en-ciel." },
    { id: "comete", niveau: 12, pieces: 9, nom: "Comète", piece: [0, "h"], texte: "Donne des flammes à la case touchée." },
    { id: "ballon", niveau: 13, pieces: 9, nom: "Braise", piece: [3, "p"], texte: "Met une braise sur la case touchée." },
    { id: "explosion", niveau: 14, pieces: 12, nom: "Explosion", piece: [1, "b"], texte: "Met une explosion sur la case touchée." },
    { id: "echange", niveau: 15, pieces: 9, nom: "Échange", image: "ui/btn-spin", texte: "Échange deux voisins, même sans alignement." },
  ],
  lots: [                 // packs : plusieurs bonus d'un coup, moins chers qu'à l'unité ; payés en pièces ou en euros
  ],
};
window.Vies = (() => {
  const CLE = "demo-montgolfia-vies", M = VIES.maximum; let s = { n: M, t: Date.now() };
  try { const l = JSON.parse(localStorage.getItem(CLE)); if (l && Number.isFinite(l.n) && Number.isFinite(l.t)) s = { n: Math.max(0, Math.floor(l.n)), t: l.t }; } catch (e) { /* navigation privée */ }
  const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(s)); } catch (e) { /* navigation privée */ } };
  function maj() { // rend les vies gagnées pendant l'absence
    const h = Date.now(); if (s.n >= M || s.t > h) { s.t = h; if (s.n < M) garder(); return s.n; }
    const k = Math.floor((h - s.t) / VIES.recharge); if (k > 0) { s.n = Math.min(M, s.n + k); s.t = s.n >= M ? h : s.t + k * VIES.recharge; garder(); } return s.n;
  }
  return {
    maj, get n() { return maj(); }, get pleines() { return maj() >= M; },
    perdre() { return M; }, // demo : on recommence autant qu'on veut
    ajouter(k) { maj(); s.n += k; garder(); return s.n; },
    attente() { return maj() >= M ? 0 : Math.max(0, s.t + VIES.recharge - Date.now()); },
    chrono() { const r = Math.ceil(this.attente() / 1000); return r >= 3600 ? "60:00" : String(Math.floor(r / 60)).padStart(2, "0") + ":" + String(r % 60).padStart(2, "0"); },
  };
})();
window.Bonus = (() => {
  const CLE = "demo-montgolfia-bonus", s = {}; for (const b of VIES.bonus) s[b.id] = s["recu_" + b.id] = 0; s.pieces = 0; // recu_ : bonus déjà reçu ou acheté, donc ouvert pour toujours
  try { const l = JSON.parse(localStorage.getItem(CLE)) || {}; for (const k in s) if (Number.isFinite(l[k])) s[k] = Math.max(0, Math.floor(l[k])); } catch (e) { /* navigation privée */ }
  const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(s)); } catch (e) { /* navigation privée */ } };
  return { n: k => s[k], recu: k => !!s["recu_" + k] || s[k] > 0, ajouter(k, n) { s[k] += n; if ("recu_" + k in s) s["recu_" + k] = 1; garder(); return s[k]; }, get pieces() { return s.pieces; }, payer(n) { if (s.pieces < n) return false; s.pieces -= n; garder(); return true; }, prendre(k) { if (s[k] <= 0) return false; s[k]--; garder(); return true; } };
})();
