"use strict";
const VIES = {
  maximum: 5,             // la recharge gratuite s'arrête là (les vies achetées peuvent dépasser)
  recharge: 60 * 60000,   // une vie par heure
  packs: [                // prix de la version d'essai ; dans l'application, c'est le store qui donne le prix
  ],
  essai: true, // réglé par achats.js : faux dans l'application du store, où le paiement est réel
};
window.Vies = (() => {
  const CLE = "demo-pitou-vies", M = VIES.maximum; let s = { n: M, t: Date.now() };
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

// ---------- boules à pouvoir ----------
const POUVOIRS = {
  depart: 2, // offertes au premier lancement, de chaque sorte
  liste: [
    { id: "arc", niveau: 18, nom: "Arc-en-ciel", effet: "Éclate chaque couleur touchée" },
    { id: "soleil", niveau: 6, nom: "Soleil", effet: "Explose tout autour" },
    { id: "lave", niveau: 10, nom: "Lave", effet: "Traverse tout sur son chemin" },
    { id: "eclair", niveau: 14, nom: "Éclair", effet: "Balaie deux rangées" },
  ],
  packs: [ // prix provisoires, à décider par l'auteur
  ],
  grands: [
  ],
};
window.Pouvoirs = (() => {
  const CLE = "demo-pitou-pouvoirs", s = {}; for (const x of POUVOIRS.liste) s[x.id] = POUVOIRS.depart;
  try { const l = JSON.parse(localStorage.getItem(CLE)); if (l) for (const k in s) if (Number.isFinite(l[k])) s[k] = Math.max(0, Math.floor(l[k])); } catch (e) { /* navigation privée */ }
  const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(s)); } catch (e) { /* navigation privée */ } };
  return { n: k => s[k], ajouter(p) { for (const k in p) if (k in s) s[k] += p[k]; garder(); }, prendre(k) { if (!s[k]) return false; s[k]--; garder(); return true; }, info: k => POUVOIRS.liste.find(x => x.id === k) };
})();

// ---------- niveaux tutoriels : ce que dit Pitou, ce qu'il montre, ce qu'il attend ----------
const TUTOS = {
  1: { nom: "viser", image: "b0", etapes: [{ t: "Glisse ton doigt pour viser,\nlâche pour tirer !", fin: "tir" }, { t: "Trois boules pareilles éclatent.\nFais-les toutes tomber !", fin: "tir" }] },
  2: { nom: "échanger", image: "b1", etapes: [{ t: "Pas la bonne couleur ?\nTouche la boule d’après !", montre: "apres", fin: "echange" }, { t: "Bien ! Vise les boules violettes.", fin: "tir" }] },
  4: { nom: "l’éruption", image: "lave", charge: 1, etapes: [{ t: "Je déborde de lave !\nTouche-moi vite !", montre: "pitou", fin: "eruption" }, { t: "Chaque boule qui éclate\nremplit ma jauge.", fin: "tir" }] },
  6: { nom: "le Soleil", image: "p-soleil", pouvoir: "soleil", etapes: [{ t: "Un nouveau pouvoir : le Soleil !\nTouche-le pour le prendre.", montre: "pouvoir", fin: "choix" }, { t: "Il explose tout autour.\nTire tout droit, dans le tas !", fin: "pouvoir" }] },
  9: { nom: "les pierres", image: "roche", etapes: [{ t: "Les pierres n’éclatent jamais.\nCoupe ce qui les tient !", fin: "tir" }, { t: "Un pouvoir ou une éruption\npeut aussi les casser.", fin: "tir" }] },
  10: { nom: "la Lave", image: "p-lave", pouvoir: "lave", etapes: [{ t: "Voici la Boule de lave !\nTouche-la pour la prendre.", montre: "pouvoir", fin: "choix" }, { t: "Elle traverse tout.\nTire tout droit dans la tour !", fin: "pouvoir" }] },
  14: { nom: "l’Éclair", image: "p-eclair", pouvoir: "eclair", etapes: [{ t: "Attention, ça pique : l’Éclair !\nTouche-le pour le prendre.", montre: "pouvoir", fin: "choix" }, { t: "Il balaie deux rangées entières.\nTire où tu veux !", fin: "pouvoir" }] },
  18: { nom: "l’Arc-en-ciel", image: "p-arc", pouvoir: "arc", etapes: [{ t: "Le plus beau : l’Arc-en-ciel !\nTouche-le pour le prendre.", montre: "pouvoir", fin: "choix" }, { t: "Il éclate chaque couleur touchée.\nTire tout droit, dans le creux !", fin: "pouvoir" }] },
};
