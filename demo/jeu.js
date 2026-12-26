"use strict";
(async () => {
  const { Partie, D, RH, L, ROCHE, LIMITE, NIVEAUX, ETAPES, debutMonde, mondeDe, dernierDuMonde, debutEtape, etapeDe, dernierDEtape, difficile, cx, cy, voisins } = Moteur, $ = i => document.getElementById(i);
  MONDES.length = Math.min(MONDES.length, Moteur.MONDES_NB); // les autres mondes attendent dans mondes.js
  const ENCRE = "#2b1426", CREME = "#fff3da", HAUT = 142, MINI = 1330;
  const toile = $("jeu"), g = toile.getContext("2d"), scene = $("scene");
  const RECUL = .88; // taille du menu, de la carte et de Pitou : recul « A » choisi par l'auteur
  let H = MINI, ech = 1, dpr = 1, KX = 1, KY = 1;
  if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); }; // iPhone d'avant iOS 16, vieux Android
  const enUnites = px => { const b = toile.getBoundingClientRect(); return (px - b.top) * H / b.height; }; // hauteur d'écran -> unités du jeu, encoche déduite

  // ---------- images ----------
  const NOMS = ["p-arc", "p-soleil", "p-lave", "p-eclair", "fx-eclair", "ui/carte", "b0", "b1", "b2", "b3", "roche", "lave", "eclat", "braise", "etoile", "prix", "lettres", ...[1, 2, 3, 4, 5].map(i => "pouf" + i), ...["flocon", "nuage", "nuit", "petale"].flatMap(n => [0, 1, 2].map(i => n + i))];
  const I = {}, charger = (s, essais = 4) => new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { if (essais > 1) setTimeout(() => charger(s, essais - 1).then(ok, non), 600); else non(new Error(s)); }; i.src = s; });
  const json = (u, essais = 4) => fetch(u).then(r => r.json()).catch(e => { if (essais < 2) throw e; return new Promise(ok => setTimeout(ok, 600)).then(() => json(u, essais - 1)); });
  const largeurToile = () => { const h = scene.clientHeight || innerHeight; return Math.min(innerWidth, h * L / MINI) * Math.min(window.devicePixelRatio || 1, 2.5); };
  const MOYEN = true, PITOU = "assets/p/"; // téléphones : Pitou à 72 %, soit sa taille à l'écran ; tablettes et ordinateurs : la grande version
  const [LET, PIT] = await Promise.all([json("assets/lettres.json"), json(PITOU + "pitou.json"), ...NOMS.map(async n => { I[n] = await charger("assets/" + n + ".webp"); }), document.fonts.load("40px Lilita", "AÉ").catch(() => 0)]);

  // Image réduite une fois à sa taille d'affichage : nette et légère à dessiner
  let cache = new Map();
  function net(nom, w) {
    const px = Math.max(1, Math.round(w * ech)), cle = nom + px; let c = cache.get(cle);
    if (!c) { const i = I[nom]; c = document.createElement("canvas"); c.width = px; c.height = Math.max(1, Math.round(px * i.height / i.width)); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, c.width, c.height); cache.set(cle, c); }
    return c;
  }
  function pose(nom, x, y, w, rot = 0, z = 1) { // toujours appelée sans autre transformation en cours
    const c = net(nom, w), h = w * c.height / c.width; if (!rot && z === 1) { g.drawImage(c, x - w / 2, y - h / 2, w, h); return; }
    const a = Math.cos(rot) * z, b = Math.sin(rot) * z; g.setTransform(KX * a, KY * b, -KX * b, KY * a, KX * x, KY * y); g.drawImage(c, -w / 2, -h / 2, w, h); g.setTransform(KX, 0, 0, KY, 0, 0);
  }
  // Un texte qui ne change pas est dessiné une fois, puis gardé en image
  const mots = new Map();
  function texte(t, x, y, s, coul = "#fff", bord = ENCRE, ep = .2) {
    const cle = t + "|" + s + "|" + coul + "|" + (bord ? ep : 0); let c = mots.get(cle);
    if (!c) {
      if (mots.size > 90) for (const k of [...mots.keys()].slice(0, 40)) mots.delete(k); const garde = g.font; g.font = s + "px Lilita,Arial Black"; const w = g.measureText(t).width + s * (ep + .2), h = s * 1.7; g.font = garde;
      c = document.createElement("canvas"); c.width = Math.max(2, Math.ceil(w * ech / 2) * 2); c.height = Math.max(2, Math.ceil(h * ech / 2) * 2); const x2 = c.getContext("2d"); x2.scale(ech, ech); ecrire(t, c.width / 2 / ech, c.height / 2 / ech, s, coul, bord, ep, x2); mots.set(cle, c);
    }
    const w = c.width / ech, h = c.height / ech; g.drawImage(c, Math.round((x - w / 2) * ech) / ech, Math.round((y - h / 2) * ech) / ech, w, h);
  }
  function ecrire(t, x, y, s, coul = "#fff", bord = ENCRE, ep = .2, g0 = g) { const g = g0; g.font = s + "px Lilita,Arial Black"; g.textAlign = "center"; g.textBaseline = "middle"; if (bord) { g.lineJoin = "round"; g.lineWidth = s * ep; g.strokeStyle = bord; g.strokeText(t, x, y + s * .04); } g.fillStyle = coul; g.fillText(t, x, y + s * .04); }
  function boite(x, y, w, h, r, fond, bord = ENCRE, ep = 6) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fond; g.fill(); if (bord) { g.lineWidth = ep; g.strokeStyle = bord; g.stroke(); } }

  // Titres : lettres dessinées de l'alphabet de lave
  function titre(t, h, large = 1e9) { // hauteur voulue, largeur à ne pas dépasser
    let w = 0; const l = [...t.toUpperCase()].map(c => { const q = LET.glyphes[c === "’" ? "'" : c]; const x = w; w += q ? q[2] - LET.chasse * .5 : 46; return [q, x]; }); w += 6; const e = Math.min(h / LET.hauteur, large / w), haut = Math.min(41, ...l.map(([q]) => q ? 44 + (q[4] || 0) : 41)), bas = Math.max(198, ...l.map(([q]) => q ? 44 + (q[4] || 0) + q[3] : 0)); // toile au plus près des lettres : centrée pour de vrai
    const c = document.createElement("canvas"), k = Math.min(3, window.devicePixelRatio || 1), e2 = Math.min(1, e * k); c.width = Math.ceil(w * e2); c.height = Math.ceil((bas - haut) * e2); c.style.width = c.width / k + "px"; c.setAttribute("role", "img"); c.setAttribute("aria-label", t);
    const x = c.getContext("2d"); x.imageSmoothingQuality = "high";
    for (const [q, p] of l) if (q) x.drawImage(I.lettres, q[0], q[1], q[2], q[3], p * e2, (44 + (q[4] || 0) - haut) * e2, q[2] * e2, q[3] * e2);
    return c;
  }
  const mettre = (id, ...t) => { const n = $(id); n.replaceChildren(...t.map(([s, h, l]) => titre(s, h, l))); };

  // ---------- Pitou : une image à la fois, décodée juste avant d'être vue, à sa taille à l'écran ----------
  let ouvrier = null, noDem = 0, vivant = false, reduit = true; const demandes = new Map();
  function sansOuvrier() { ouvrier = null; for (const f of [...demandes.values()]) f({ echec: true }); demandes.clear(); } // le travail reprend sur le fil principal
  try { ouvrier = new Worker("decodeur.js"); ouvrier.onmessage = e => { vivant = true; const f = demandes.get(e.data.id); if (f) f(e.data); else if (e.data.b) e.data.b.close(); }; ouvrier.onerror = sansOuvrier; } catch (e) { ouvrier = null; }
  function demander(d, recu) { const id = ++noDem; demandes.set(id, recu); try { ouvrier.postMessage({ id, ...d }); } catch (e) { sansOuvrier(); return id; } if (!vivant) setTimeout(() => { if (!vivant && ouvrier) sansOuvrier(); }, 3000); return id; }
  function direct(src, w, h) {
    if (w && reduit) { try { return createImageBitmap(src, { resizeWidth: w, resizeHeight: h, resizeQuality: "high" }).catch(() => { reduit = false; return createImageBitmap(src); }); } catch (e) { reduit = false; } }
    return createImageBitmap(src);
  }
  const cote = (w, k) => (k < 1 ? Math.ceil(w * k) : 0); // 0 : taille d'origine
  function bitmap(src, w, h, k) { const W = cote(w, k), Hh = cote(h, k); if (!ouvrier) return direct(src, W, Hh); return new Promise((ok, non) => { const id = demander({ src, w: W, h: Hh }, d => { demandes.delete(id); if (d.b) ok(d.b); else direct(src, W, Hh).then(ok, non); }); }); }
  const G = {};
  class Geste {
    constructor(nom) { this.nom = nom; Object.assign(this, PIT[nom]); this.n = this.im.length; this.bits = new Map(); this.der = null; }
    get k() { const k = ech * P.taille / this.taille; return MOYEN || k > .7 ? 1 : k; } // réduire coûte un peu : seulement si l'image est bien trop grande
    async charger() {
      if (!this.src) this.src = fetch(PITOU + "pitou-" + this.nom + (this.texte ? ".json" : ".bin")).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => { this.b = b; }).catch(() => { setTimeout(() => { this.src = null; }, 1500); }); return this.src; } // un échec : on réessaie
    morceau(k) { // une image du paquet ; page à partager : le même paquet, écrit en texte
      const [d, l] = this.im[k]; if (!this.texte) return Promise.resolve(this.b.slice(d, d + l, "image/webp")); return this.b.slice(d, d + l).text().then(t => new Blob([Uint8Array.from(atob(t), c => c.charCodeAt(0))], { type: "image/webp" })); }
    avance(i) { // garde 5 images d'avance, libère les autres
      if (!this.b) { this.charger(); return; }
      const s = SUITES[this.nom], veut = new Set(); if (s) s.forEach(k => veut.add(k)); else for (let k = 0; k < 6; k++) veut.add((i + k) % this.n);
      for (const [k, v] of this.bits) if (!veut.has(k) && v !== this.der && v.close) { v.close(); this.bits.delete(k); }
      for (const k of veut) if (!this.bits.has(k)) { const q = {}; this.bits.set(k, q); this.morceau(k).then(m => bitmap(m, this.w, this.h, this.k)).then(b => { if (this.bits.get(k) === q) this.bits.set(k, b); else b.close(); }, () => { if (this.bits.get(k) === q) this.bits.delete(k); }); }
    }
    image(i) { const b = this.bits.get(i); if (b && b.width) { this.der = b; this.derI = i; } return this.der; }
    vider() { for (const v of this.bits.values()) if (v.close) v.close(); this.bits.clear(); this.der = null; }
  }
  for (const n in PIT) G[n] = new Geste(n);
  // La colère n'utilise que ses premières images, en aller-retour (les suivantes ont des joues à lueur floue)
  // L'éruption : le jet monte, bouillonne, redescend (seulement les images où il est entier)
  const SUITES = { rouge: [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1], joie: [0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 6, 7, 8, 7, 6, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0] };
  const P = { geste: "danse", taille: 400, t: 0, apres: null, bond: 0, cible: null, fois: 0, penche: 0, cx: 0, cy: 0 };
  function pitou(geste, { fois = 0, apres = "repos" } = {}) { if (P.geste === geste && !P.cible) { P.fois = fois; P.apres = apres; return; } G[geste].charger(); G[geste].avance(0); P.cible = { geste, fois, apres }; if (!P.bond) P.bond = .001; }
  const numero = () => { const s = SUITES[P.geste], i = Math.floor(P.t * G[P.geste].ips); return s ? s[i % s.length] : i % G[P.geste].n; };
  function vivrePitou(dt) {
    P.t += dt; const q = G[P.geste], lon = (SUITES[P.geste] || q.im).length / q.ips;
    if (P.fois && !P.cible && P.t >= lon * P.fois) pitou(P.apres);
    if (P.bond) { const av = P.bond; P.bond += dt / .24; if (av < .5 && P.bond >= .5 && P.cible) { if (G[P.cible.geste].image((SUITES[P.cible.geste] || [0])[0])) { const v = P.geste; Object.assign(P, P.cible, { t: 0, cible: null }); if (v !== P.geste) G[v].vider(); } else { G[P.cible.geste].avance(0); P.bond = .49; } } if (P.bond >= 1) P.bond = P.cible ? .001 : 0; }
    G[P.geste].avance(numero());
  }
  function dessinerPitou(x, y, taille) { // taille : du cratère aux pieds, la même pour tous les gestes
    const q = G[P.geste], i = numero(), b = q.image(i); P.taille = taille; if (!b) return; const e = taille / q.taille, saut = -Math.sin(Math.min(1, P.bond) * Math.PI) * 26;
    g.save(); g.translate(x, y + saut); g.rotate(P.penche); g.drawImage(b, -q.px * e, -q.py * e, q.w * e, q.h * e); g.restore();
    const [a, c] = q.cr[q.derI || 0], ax = (a - q.px) * e, ay = (c - q.py) * e, co = Math.cos(P.penche), si = Math.sin(P.penche); P.cx = x + ax * co - ay * si; P.cy = y + saut + ax * si + ay * co;
  }

  // ---------- décor ----------
  let devant = 0, decorLa = "";
  const fichier = d => { const k = window.devicePixelRatio || 1; return "assets/mondes/" + (d.p && scene.offsetWidth * k <= 900 && innerHeight * k <= 1600 ? "p/" : "") + d.f + ".webp"; }; // petit écran : décor en 900 x 1600
  async function decor(m, k) {
    const d = MONDES[m].decors[k % MONDES[m].decors.length]; if (decorLa === d.f) return; decorLa = d.f; const i = $("d" + (1 - devant)); i.src = fichier(d); try { await i.decode(); } catch (e) { /* l'image arrive quand même */ }
    if (decorLa !== d.f) return; i.classList.add("la"); const vieux = $("d" + devant); vieux.classList.remove("la"); devant = 1 - devant; setTimeout(() => { if (decorLa === d.f) vieux.removeAttribute("src"); }, 800); // un seul décor en mémoire
    document.body.style.background = d.c; vie(MONDES[m].vie);
  }
  // Qualité automatique : si le téléphone peine, moins d'ambiance, puis 30 images régulières. Jamais de flou.
  const CLEQ = "demo-pitou-qualite"; let debutT = 0, etage = 0; const J = { n: 0, s: 0, lents: 0, bon: 0, fige: false, arret: false };
  try { etage = Math.max(0, Math.min(2, +localStorage.getItem(CLEQ) || 0)); } catch (e) { /* navigation privée */ } // un téléphone modeste démarre directement en allégé
  const noter = () => { try { localStorage.setItem(CLEQ, String(Math.min(2, etage))); } catch (e) { /* navigation privée */ } };
  function jauger(ms) { // ms : temps entre deux images, pendant une partie
    if (J.arret) return; if (ms > 400 || T - debutT < 1.5) { J.n = J.s = J.lents = 0; return; } J.n++; J.s += ms; if (ms > 26) J.lents++; if (J.n < 120) return; const m = J.s / J.n, l = J.lents / J.n; J.n = J.s = J.lents = 0;
    if (m > 31 && m < 36 && l > .94 && !etage) return; // iPhone en mode économie d'énergie : 30 images par seconde, régulières
    if (m > 19.5 || l > .12) { J.bon = 0; if (etage < 2) { etage++; V.forEach((v, i) => { if (etage > 1 || i % 2) v.fin = v.fin || 1; }); } else if (etage < 3 && m > 24) etage = 3; noter(); } else if (m < 17.6 && l < .02 && etage && !J.fige && ++J.bon >= 10) { J.fige = true; J.bon = 0; etage--; noter(); vie(genre); }
  }
  let V = [], genre = "";
  const al = (a, b) => a + Math.random() * (b - a);
  function vie(n) { // quelques éléments dessinés, lents
    genre = n; const nb = Math.round(({ nuage: 3, "nuage-nuit": 3, flocon: 12, petale: 8, braise: 8, etoile: 9 }[n] || 0) * [1, .5, 0, 0][etage]), un = l => l[Math.floor(Math.random() * l.length)];
    V = Array.from({ length: nb }, (_, i) => n.startsWith("nuage") ? { n: (n === "nuage" ? "nuage" : "nuit") + i, x: al(0, L), y: HAUT + 60 + i * 190 + al(-30, 30), w: un([210, 240, 270, 300]), vx: al(9, 17) * (i % 2 ? 1 : -1), vy: 0, r: 0, vr: 0 }
      : { n: n === "flocon" ? "flocon" + i % 3 : n === "petale" ? "petale" + i % 3 : n, x: al(0, L), y: al(0, H), w: n === "etoile" ? un([20, 28, 36]) : un([24, 30, 36, 42]), vx: al(-10, 10), vy: n === "braise" ? -al(34, 70) : n === "etoile" ? -al(6, 14) : al(34, 66), r: al(0, 6), vr: al(-.7, .7), ph: al(0, 6) });
  }
  function dessinerVie(dt) {
    for (const v of V) { if (v.fin) { v.fin -= dt * 1.5; if (v.fin <= 0) continue; g.globalAlpha = v.fin; } v.x += v.vx * dt; v.y += v.vy * dt; v.r += v.vr * dt; const m = v.w; if (v.x < -m) v.x = L + m; if (v.x > L + m) v.x = -m; if (v.y < -m) v.y = H + m; if (v.y > H + m) v.y = -m; pose(v.n, v.x + (v.ph ? Math.sin(T * .8 + v.ph) * 16 : 0), v.y, v.w, v.r); if (v.fin) g.globalAlpha = 1; }
    if (V.some(v => v.fin <= 0)) V = V.filter(v => !(v.fin <= 0)); // les éléments en trop s'effacent en douceur
  }

  // ---------- partie ----------
  const sauve = (() => { try { return JSON.parse(localStorage.getItem("demo-pitou")) || {}; } catch (e) { return {}; } })(); sauve.etoiles = sauve.etoiles || {};
  const garder = () => { try { localStorage.setItem("demo-pitou", JSON.stringify(sauve)); } catch (e) { /* navigation privée */ } };
  let p = null, niv = 0, etat = "accueil", T = 0, offV = 0, vol = null, chutes = [], eclats = [], textes = [], traits = [], pousses = new Map(), arrivee = null, vise = null, scoreV = 0, finT = 0, annonce = null, chargeV = 0, main = 0, echange = 0;
  const piedsY = () => H - 104, taille = () => Math.min(345, 262 + (H - MINI) * .3) * .916, origine = () => ({ x: L / 2, y: piedsY() - taille() - D * .36 });
  const ecranY = r => HAUT + cy(r) - offV * RH;
  const calme = () => p && !p.fini && !vol && !traits.length && !eclats.some(e => e.t < 0) && Math.abs(offV - p.off) < .02;

  // ---------- tutoriels ----------
  let tuto = null, tutoT = 0, offerte = ""; const etape = () => tuto && tuto.etapes[tuto.i];
  function tutoFait(quoi) { const e = etape(); if (!e || e.fin !== quoi) return; tuto.i++; tutoT = T; if (!etape()) { sauve.tutos = sauve.tutos || {}; sauve.tutos[niv] = 1; garder(); tuto = null; } }
  const attend = quoi => { const e = etape(); return !e || e.fin === quoi || (quoi === "tir" && e.fin === "pouvoir" && !!pv); }; // pendant une leçon, seul le bon geste répond
  const ouvert = id => Math.max(niv, dispo()) >= Pouvoirs.info(id).niveau; // un pouvoir apparaît à partir de son niveau tutoriel
  function dessinerTuto() {
    const e = etape(); if (!e || !calme()) return; const l = e.t.split("\n"), y = HAUT + D + (LIMITE - 1) * RH - 74, h = l.length > 1 ? 122 : 78, a = Math.min(1, (T - tutoT) / .18), z = Math.sin(T * 5) * .5 + .5;
    let c = null; if (e.montre === "apres") c = [104, H - 188, 58]; else if (e.montre === "pitou") c = [L / 2, piedsY() - taille() * .52, taille() * .52]; else if (e.montre === "pouvoir") { const q = PV.find(x => x.id === tuto.pouvoir); c = [q.x, H - q.y, 55]; }
    if (c) { g.beginPath(); g.arc(c[0], c[1], c[2] + z * 10, 0, 7); g.lineWidth = 15; g.strokeStyle = ENCRE; g.stroke(); g.lineWidth = 8; g.strokeStyle = "#ffd23c"; g.stroke(); }
    g.save(); g.translate(L / 2, y); g.scale(a, a); g.beginPath(); g.moveTo(-26, h / 2 - 4); g.lineTo(26, h / 2 - 4); g.lineTo(4, h / 2 + 40); g.closePath(); g.fillStyle = CREME; g.lineWidth = 12; g.strokeStyle = ENCRE; g.stroke(); boite(-324, -h / 2, 648, h, 36, CREME); g.beginPath(); g.moveTo(-22, h / 2 - 6); g.lineTo(22, h / 2 - 6); g.lineTo(4, h / 2 + 32); g.closePath(); g.fillStyle = CREME; g.fill();
    g.font = "35px Lilita,Arial Black"; const s = Math.min(35, 35 * 590 / Math.max(...l.map(x => g.measureText(x).width))); l.forEach((x, i) => texte(x, 0, (i - (l.length - 1) / 2) * 46, s, ENCRE, null)); g.restore();
  }

  let mondeLa = -1;
  function commencer(n, revoir = false) {
    if (Vies.n <= 0) return plusDeVies();
    // l'éruption et la boule de la leçon reviennent à chaque essai, pas seulement au premier
    niv = n; p = new Partie(n, TIRS[n - 1][0], Date.now() & 0xffffff, TIRS[n - 1][3]); p.total = TIRS[n - 1][0]; p.seuils = TIRS[n - 1]; vol = null; chutes = []; eclats = []; textes = []; traits = []; pousses.clear(); arrivee = null; vise = null; pv = null; foudre = null; tuto = TUTOS[n] && (revoir || !(sauve.tutos && sauve.tutos[n])) ? { ...TUTOS[n], i: 0 } : null; tutoT = T; if (TUTOS[n] && TUTOS[n].charge) p.charge = 1; offerte = (TUTOS[n] && TUTOS[n].pouvoir) || "";
    scoreV = 0; finT = 0; debutT = T; annonce = null; chargeV = 0; offV = p.off + 6; main = 1;
    const m = mondeDe(n); Son.couperFanfare(); Son.musique(m); if (m !== mondeLa) { if (mondeLa >= 0) Son.monde(); mondeLa = m; } decor(m, n - debutMonde(m)); sauve.dernier = n; garder(); ecran("jeu"); pitou("repos");
  }
  function ajouterTexte(t, x, y, s, coul) { textes.push({ t, x: Math.max(90, Math.min(L - 90, x)), y, s, coul, a: 0 }); }
  function montrer(e, base = 0) { // transforme le résultat du moteur en animations
    for (const b of e.eclats) eclats.push({ ...b, t: -(b.long !== undefined ? b.long / 1500 : base + (b.ordre || 0) * .035) });
    const fin = e.eclats.reduce((m, b) => Math.max(m, b.long !== undefined ? b.long / 1500 : (b.ordre || 0) * .035), 0);
    for (const b of [...e.tombes, ...(e.roches || [])]) chutes.push({ k: b.k, r: b.r, x: cx(b.r, b.c), y: null, vx: al(-70, 70), vy: al(-190, -60), rot: 0, vr: al(-3, 3), t: -(fin + .06 + al(0, .1)) });
  }
  // ---------- boules à pouvoir ----------
  let pv = null, pvT = 0, foudre = null; const PV = POUVOIRS.liste.map((x, i) => ({ ...x, x: i % 2 ? L - 70 : 70, y: i < 2 ? 342 : 446 })); // y : depuis le bas de l'écran
  const gratuit = id => offerte === id; // la boule de la leçon est prêtée : une par essai, jamais ajoutée à la réserve
  const depenser = k => { if (gratuit(k)) { offerte = ""; return true; } return Pouvoirs.prendre(k); };
  function choisirPouvoir(q) { if (!calme() || !ouvert(q.id)) return; if (tuto) { if (tuto.pouvoir !== q.id || !attend("choix")) return; pv = q.id; Son.echange(); tutoFait("choix"); return; } if (!Pouvoirs.n(q.id) && !gratuit(q.id)) { pv = null; proposer(q.id); return; } pv = pv === q.id ? null : q.id; pvT = T; Son.echange(); }
  function tirerPouvoir(a, o) {
    const k = pv; if (k === "lave") {
      const t = p.perce(o.x, o.y - HAUT, a); if (!depenser(k)) return; pv = null; tutoFait("pouvoir"); main = 0; P.bond = P.bond || .001; Son.eruption(); const offAv = p.off, e = p.pouvoir(k, t); traits = [{ pts: t.pts, long: t.long, d: 0, off: offAv }]; montrer(e); fetePouvoir(e); return;
    }
    const tr = p.trajet(o.x, o.y - HAUT, a); if (!tr || !tr.case || !depenser(k)) return; pv = null; tutoFait("pouvoir"); vol = { k, pouvoir: k, tr, d: 0, off: p.off, dx: P.cx - o.x, dy: P.cy - D * .36 - o.y }; main = 0; P.bond = P.bond || .001; Son.tir();
  }
  function arriverPouvoir() {
    const [r, c] = vol.tr.case, k = vol.pouvoir, av = p.off; vol = null; if (k === "eclair") foudre = { r, t: 0 }; const e = p.pouvoir(k, [r, c]); eclats.push({ r, c, k, t: -.01 }); montrer(e, .04); if (k === "soleil") Son.eruption(); else Son.combinaison(Math.max(3, e.eclats.length), 2); if (k === "eclair") Son.bravo();
    fetePouvoir(e, cx(r, c), HAUT + cy(r) - av * RH);
  }
  function fetePouvoir(e, x = L / 2, y = HAUT + 330) { if (e.tombes.length) Son.chute(e.tombes.length); if (e.points) ajouterTexte("+" + e.points, x, y, 62, "#ffe14a"); if (e.pleine) { Son.pleine(); pitou("rouge", { apres: "rouge" }); } else if (P.geste === "repos" || P.geste === "espoir") pitou("sourire", { fois: 1 }); }
  function dessinerPouvoirs() {
    for (const q of PV) {
      if (!ouvert(q.id)) continue; const n = Pouvoirs.n(q.id) + (gratuit(q.id) ? 1 : 0), y = H - q.y, on = pv === q.id; g.save(); if (!n) g.globalAlpha = .55; pose("p-" + q.id, q.x, y + Math.sin(T * 1.6 + q.x) * 3, 84, Math.sin(T * 1.3 + q.y) * .09, on ? 1.14 : 1); g.restore();
      if (on) { g.beginPath(); g.arc(q.x, y, 55, 0, 7); g.lineWidth = 12; g.strokeStyle = ENCRE; g.stroke(); g.lineWidth = 6; g.strokeStyle = "#ffd23c"; g.stroke(); }
      texte(n ? String(n) : "+", q.x + 32, y + 30, 38, "#fff", ENCRE, .26);
    }
  }

  function tirer(a) {
    if (tuto && !attend("tir")) return; if (pv && calme()) return tirerPouvoir(a, origine());
    if (!calme() || p.tirs <= 0) return; const o = origine(), tr = p.trajet(o.x, o.y - HAUT, a); if (!tr || !tr.case) return;
    vol = { k: p.main, tr, d: 0, off: p.off, dx: P.cx - o.x, dy: P.cy - D * .36 - o.y }; main = 0; P.bond = P.bond || .001; Son.tir(); tutoFait("tir");
  }
  function pointDe(pts, d) { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, e] = pts[i], l = Math.hypot(c - a, e - b); if (d <= l || i === pts.length - 1) { const k = l ? Math.min(1, d / l) : 1; return [a + (c - a) * k, b + (e - b) * k]; } d -= l; } return pts[0]; }
  function arriver() {
    if (vol.pouvoir) return arriverPouvoir();
    const [r, c] = vol.tr.case, k = vol.k, av = p.off; arrivee = { r, c, x: vol.tr.x - cx(r, c), y: vol.tr.y - cy(r), t: 0 }; vol = null;
    for (const [a, b] of voisins(r, c)) { const dx = cx(a, b) - cx(r, c), dy = cy(a) - cy(r), l = Math.hypot(dx, dy); pousses.set(a * 10 + b, { x: dx / l * 13, y: dy / l * 13, t: 0 }); }
    const ordre = new Map(); { const q = [[r, c]]; ordre.set(r * 10 + c, 0); for (let i = 0; i < q.length; i++) for (const [a, b] of voisins(...q[i])) if (p.g[a][b] === k && !ordre.has(a * 10 + b)) { ordre.set(a * 10 + b, ordre.get(q[i][0] * 10 + q[i][1]) + 1); q.push([a, b]); } }
    const e = p.poser([r, c]); for (const b of e.eclats) b.ordre = ordre.get(b.r * 10 + b.c) || 0; montrer(e, .05);
    if (e.points) ajouterTexte("+" + e.points, cx(r, c), HAUT + cy(r) - av * RH, 52, e.mult > 1 ? "#ffe14a" : "#fff");
    const n = e.eclats.length + e.tombes.length; if (e.eclats.length) { Son.combinaison(e.eclats.length, p.suite); if (e.tombes.length) Son.chute(e.tombes.length); } else Son.pose(); if (e.pleine) Son.pleine();
    if (n >= 7) { Son.bravo(); annonce = { i: titreGain(n >= 18 ? "Énorme !" : n >= 11 ? "Génial !" : "Super !"), t: 0, y: HAUT + 430 }; const yp = HAUT + cy(r) - av * RH - 30; if (e.points && Math.abs(yp - annonce.y) < 135) annonce.y = yp + (yp < HAUT + 480 ? 150 : -150); if (P.geste === "repos" || P.geste === "espoir") pitou("sourire", { fois: 1 }); }
    if (e.pleine) pitou("rouge", { apres: "rouge" }); else humeur();
  }
  const gains = {}; const titreGain = t => gains[t] || (gains[t] = titre(t, 100 / (window.devicePixelRatio || 1) * ech * 1.3));
  function humeur() { if (p.fini || P.cible) return; if (p.charge >= 1) { if (P.geste !== "rouge") pitou("rouge", { apres: "rouge" }); } else if (p.tirs <= 3 && P.geste === "repos") pitou("espoir", { apres: "espoir" }); }
  function eruption() {
    if (!calme() || p.charge < 1 || (tuto && !attend("eruption"))) return; tutoFait("eruption"); const o = origine(); pitou("joie", { fois: 1, apres: "repos" }); vise = null; Son.eruption(); Son.boules();
    const offAv = p.off, e = p.eruption(o.x, o.y - HAUT); traits = e.traits.map(t => ({ ...t, d: -500, off: offAv })); // au départ, la boule sort du cratère ; ensuite elle suit la grille qui bouge
    for (const b of e.eclats) b.long += 500; montrer(e); setTimeout(() => { if (e.points) ajouterTexte("+" + e.points, L / 2, HAUT + 300, 84, "#ffe14a"); }, 900);
  }

  // ---------- doigt et souris ----------
  let appui = false;
  const lieu = e => { const b = toile.getBoundingClientRect(); return [(e.clientX - b.left) * L / b.width, (e.clientY - b.top) * H / b.height]; };
  const viser = ([x, y]) => { const o = origine(); if (y > o.y - 30) return null; return Math.max(-1.32, Math.min(1.32, Math.atan2(x - o.x, o.y - y))); };
  toile.addEventListener("pointerdown", e => {
    if (etat !== "jeu" || !p || p.fini) return; const q = lieu(e), o = origine();
    for (const x of PV) if (Math.abs(q[0] - x.x) < 58 && Math.abs(q[1] - H + x.y) < 51) { choisirPouvoir(x); return; }
    if (q[1] > H - 290 && q[0] < 210) { if (calme() && (!tuto || attend("echange"))) { p.echanger(); echange = 1; Son.echange(); tutoFait("echange"); } return; }
    if (q[1] > o.y - 30) { if (Math.abs(q[0] - L / 2) < 190 || q[1] > H - 100) eruption(); return; }
    appui = true; try { toile.setPointerCapture(e.pointerId); } catch (x) { /* pointeur déjà parti */ } vise = viser(q);
  });
  toile.addEventListener("pointermove", e => { if (etat === "jeu" && (appui || e.pointerType === "mouse")) vise = viser(lieu(e)); });
  toile.addEventListener("pointerup", e => { if (!appui) return; appui = false; const a = viser(lieu(e)); if (e.pointerType !== "mouse") vise = null; if (a !== null) tirer(a); });
  toile.addEventListener("pointercancel", () => { appui = false; vise = null; });
  document.addEventListener("contextmenu", e => e.preventDefault());

  // ---------- dessin ----------
  function boule(k, x, y, w, i = 0, z = 1) { if (typeof k === "string") { pose("p-" + k, x, y, w * 1.06, T * 1.2, z); return; } pose(k === ROCHE ? "roche" : "b" + k, x, y, w * (k === 3 || k === ROCHE ? .93 : 1.03), etage > 0 ? 0 : Math.sin(T * 1.5 + i * .7) * .07, z); }
  // Téléphone modeste : les boules au calme forment une seule image, refaite seulement quand la grille change. Elle flotte d'un bloc ; les boules bousculées restent dessinées à part.
  let couche = null, cleCouche = "", basCouche = 0;
  function dessinerCouche(a1) {
    const r0 = Math.max(0, Math.floor(Math.min(offV, p.off)) - 1); let cle = r0 + "/" + toile.width + "/", nb = 0, bas = r0; p.chaque((r, c, k) => { if (r < r0 || pousses.has(r * 10 + c) || r * 10 + c === a1) return; cle += r * 10 + c + ":" + k + ","; nb++; if (r > bas) bas = r; }); if (!nb) return;
    if (cle !== cleCouche) {
      cleCouche = cle; basCouche = r0; const h = Math.ceil((D * 1.5 + (bas - r0) * RH) * KY); if (!couche) couche = document.createElement("canvas"); if (couche.width !== toile.width || couche.height < h || couche.height > h * 2) { couche.width = toile.width; couche.height = h; }
      const x = couche.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, couche.width, couche.height); x.setTransform(KX, 0, 0, KY, 0, 0); x.imageSmoothingQuality = "high";
      p.chaque((r, c, k) => { if (r < r0 || pousses.has(r * 10 + c) || r * 10 + c === a1) return; const w = D * (k === 3 || k === ROCHE ? .93 : 1.03), i = net(k === ROCHE ? "roche" : "b" + k, w), hh = w * i.height / i.width; x.drawImage(i, cx(r, c) - w / 2, D * .75 + (r - r0) * RH - hh / 2, w, hh); });
    }
    g.drawImage(couche, 0, ecranY(basCouche) - D * .75 + Math.sin(T * 1.5) * 2.4, couche.width / KX, couche.height / KY);
  }
  function dessinerGrille(dt) {
    g.save(); g.beginPath(); g.rect(0, HAUT, L, H); g.clip();
    const yl = HAUT + D + (LIMITE - 1) * RH + 10; g.fillStyle = "rgba(43,20,38,.34)"; g.fillRect(0, HAUT, L, yl - HAUT);
    g.strokeStyle = CREME; g.lineWidth = 5; g.setLineDash([20, 16]); g.beginPath(); g.moveTo(10, yl); g.lineTo(L - 10, yl); g.stroke(); g.setLineDash([]);
    const seule = etage > 0, a1 = arrivee ? arrivee.r * 10 + arrivee.c : -1; if (seule) dessinerCouche(a1);
    p.chaque((r, c, k) => {
      if (seule && !pousses.has(r * 10 + c) && r * 10 + c !== a1) return; const y0 = ecranY(r); if (y0 < HAUT - D || y0 > H) return; let x = cx(r, c), y = y0 + Math.sin(seule ? T * 1.5 : T * 1.5 + c * .8 + r * .5) * 2.4; const q = pousses.get(r * 10 + c);
      if (q) { const f = Math.exp(-q.t * 9) * Math.cos(q.t * 22); x += q.x * f; y += q.y * f; }
      if (arrivee && arrivee.r === r && arrivee.c === c) { const f = 1 - Math.min(1, arrivee.t / .07); x += arrivee.x * f; y += arrivee.y * f; }
      boule(k, x, y, D, r * 3 + c);
    });
    for (const [k, q] of pousses) if ((q.t += dt) > .7) pousses.delete(k); if (arrivee && (arrivee.t += dt) > .1) arrivee = null;
    for (const e of eclats) { if (e.t < 0 && e.t + dt >= 0) Son.eclat(); e.t += dt; const x = cx(e.r, e.c), y = ecranY(e.r); if (e.t < 0) boule(e.k, x, y, D, e.r * 3 + e.c); else if (e.k === 0 || e.k === 2) { if (e.t < .26) pose("eclat", x, y, D * 1.35, e.r + e.c, Math.min(1, .5 + e.t * 5)); } else { const f = Math.floor(e.t / .055); if (f < 5) pose("pouf" + (f + 1), x, y, D * 1.7, e.r + e.c); } }
    eclats = eclats.filter(e => e.t < .3);
    if (foudre) { foudre.t += dt; const i = I["fx-eclair"], w = L * 1.02, y = ecranY(foudre.r) - RH / 2; if (foudre.t < .32) { const n = Math.floor(foudre.t / .08) % 2; g.save(); g.translate(L / 2, y); g.scale(n ? -1 : 1, 1); g.drawImage(i, -w / 2, -w * i.height / i.width / 2, w, w * i.height / i.width); g.restore(); } else foudre = null; }
    g.restore();
  }
  function dessinerVisee() {
    if (vise === null || !calme() || p.tirs <= 0) return; const o = origine(), t = pv === "lave" ? p.perce(o.x, o.y - HAUT, vise) : p.trajet(o.x, o.y - HAUT, vise); if (!t) return;
    const pas = 38; g.save(); g.beginPath(); g.rect(0, HAUT, L, H); g.clip();
    for (let d = 62 + (T * 90) % pas; d < t.long - 20; d += pas) { const [x, y] = pointDe(t.pts, d), e = HAUT + y - p.off * RH; g.beginPath(); g.arc(x, e, 9, 0, 7); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 4; g.strokeStyle = ENCRE; g.stroke(); }
    if (t.case) { const [r, c] = t.case; g.beginPath(); g.arc(cx(r, c), ecranY(r), D * .43, 0, 7); g.lineWidth = 11; g.strokeStyle = ENCRE; g.stroke(); g.lineWidth = 5; g.strokeStyle = "#fff"; g.stroke(); }
    g.restore();
  }
  function dessinerJeu(dt) {
    if (!(traits.length && eclats.some(e => e.t < 0))) offV += (p.off - offV) * Math.min(1, dt * 7); // la grille attend que la lave soit passée
    if (Math.abs(p.off - offV) < .01) offV = p.off;
    dessinerGrille(dt); dessinerVisee(); const o = origine();
    P.penche += (((vise !== null && calme()) ? vise * .09 : 0) - P.penche) * Math.min(1, dt * 10);
    // boules qui tombent, derrière Pitou
    for (const c of chutes) { c.t += dt; if (c.y === null) c.y = ecranY(c.r); if (c.t >= 0) { c.vy += 2300 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; } else c.y = ecranY(c.r); if (c.y > HAUT - D / 2) pose(c.k === ROCHE ? "roche" : "b" + c.k, c.x, c.y, D, c.rot); }
    chutes = chutes.filter(c => c.y < H + D);
    dessinerPitou(L / 2, piedsY(), taille());
    main = Math.min(1, main + dt * 5); echange = Math.max(0, echange - dt * 5);
    const sx = 104, sy = H - 188;
    pose("ui/carte", sx, H - 170, 164); texte("Après", sx, H - 108, 27, CREME, null);
    if (!p.fini && p.tirs > 1) boule(p.apres, sx + (P.cx - sx) * echange, sy + (P.cy - D * .36 - sy) * echange, D * .86, 2);
    if (!p.fini && p.tirs > 0 && !traits.length) { const k = main * (1 - echange), bx = P.cx, by = P.cy - D * .36; if (P.geste !== "joie") boule(pv || p.main, sx + (bx - sx) * k, sy + (by - sy) * k - Math.sin(k * Math.PI) * 60, D, 1); }
    pose("ui/carte", L - 104, H - 170, 164); texte(String(p.tirs), L - 104, H - 184, p.tirs > 99 ? 50 : 66, p.tirs <= 3 ? "#ff6a3c" : "#fff", null); texte(p.tirs > 1 ? "tirs" : "tir", L - 104, H - 108, 27, CREME, null);
    dessinerPouvoirs();
    // jauge d'éruption
    chargeV += (p.charge - chargeV) * Math.min(1, dt * 7); const jx = 206, jw = L - 412, jy = H - 84;
    boite(jx, jy, jw, 62, 31, ENCRE, CREME, 6); if (chargeV > .02) { g.save(); g.beginPath(); g.roundRect(jx + 8, jy + 8, jw - 16, 46, 23); g.clip(); g.fillStyle = p.charge >= 1 ? "#ee4824" : "#ff8c1e"; g.fillRect(jx + 8, jy + 8, (jw - 16) * chargeV, 46); g.fillStyle = "#ffd23c"; g.fillRect(jx + 8, jy + 8, (jw - 16) * chargeV, 10); g.restore(); }
    texte(p.charge >= 1 ? "Touche Pitou !" : "Éruption", L / 2, jy + 31, 30);
    // boule en vol, boules de lave
    if (vol) { vol.d += dt * 2500; const [x, y] = pointDe(vol.tr.pts, vol.d), f = Math.max(0, 1 - vol.d / 160); boule(vol.k, x + vol.dx * f, HAUT + y - vol.off * RH + vol.dy * f, D, 1); if (vol.d >= vol.tr.long) arriver(); }
    for (const t of traits) { t.d += dt * 1500; if (t.d > 0) { const [x, y] = pointDe(t.pts, t.d); const f = Math.min(1, t.d / 620); pose("lave", x, HAUT + y - (t.off + (offV - t.off) * f) * RH, D * 1.12, t.d * .008); } } if (traits.length && traits.every(t => t.d > t.long + 60)) { traits = []; }
    // textes
    for (const t of textes) { t.a += dt; const z = Math.min(1, t.a / .12); g.save(); g.globalAlpha = Math.min(1, (1 - t.a) * 4); g.translate(t.x, t.y - t.a * 70); g.scale(z, z); texte(t.t, 0, 0, t.s, t.coul); g.restore(); } textes = textes.filter(t => t.a < 1);
    if (annonce) { annonce.t += dt; const a = annonce.t, z = a < .16 ? a / .16 * 1.12 : a < .24 ? 1.12 - (a - .16) * 1.5 : 1, i = annonce.i, w = Math.min(620, i.width * .9 / ech * 1.1), h = w * i.height / i.width; g.save(); g.globalAlpha = Math.min(1, (1.15 - a) * 6); g.translate(L / 2, annonce.y); g.scale(z, z); g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); if (a >= 1.15) annonce = null; }
    // bandeau du haut
    g.fillStyle = ENCRE; g.fillRect(0, 0, L, HAUT); g.fillStyle = "#ff8c1e"; g.fillRect(0, HAUT - 7, L, 7);
    if (!traits.length) scoreV += (p.score - scoreV) * Math.min(1, dt * 9); if (p.score - scoreV < 1) scoreV = p.score;
    texte("Niveau", 104, 44, 32, CREME, null); texte(String(niv), 104, 90, 54, "#fff", null); (scoreV === p.score ? texte : ecrire)(Math.round(scoreV).toLocaleString("fr-FR"), L / 2, 70, 72, "#fff", null);
    dessinerTuto(); if (pv && !tuto && calme()) { const x = Pouvoirs.info(pv), y = HAUT + D + (LIMITE - 1) * RH - 58; boite(56, y - 44, L - 112, 88, 44, CREME); const t = x.nom + " : " + x.effet.toLowerCase(); g.font = "34px Lilita,Arial Black"; texte(t, L / 2, y, Math.min(34, 34 * (L - 180) / g.measureText(t).width), ENCRE, null); }
    // fin de partie
    if (p.fini && !vol && !traits.length && !eclats.length && !chutes.length) { if (!finT) { finT = .001; if (p.fini === "gagne") { pitou("danse"); Son.gagne(p.etoiles()); } else { pitou("dort"); Son.rate(); Vies.perdre(); } } finT += dt; if (finT > 1.1 && etat === "jeu") terminer(); }
    else if (!p.fini && calme()) humeur();
  }

  // ---------- écrans ----------
  let sous = "accueil", menuLa = "accueil";
  function ecran(n) { etat = sous = n; for (const i of ["accueil", "mondes", "boutique", "chemin"]) $(i).hidden = i !== n; $("pause").hidden = n !== "jeu"; scene.classList.toggle("enjeu", n === "jeu"); scene.classList.toggle("cache", n === "chemin" || n === "mondes"); $("fenetre").hidden = true; majVies(); }
  const fermer = () => { if (sous === "jeu") Son.pause(false); ecran(sous); };
  const bloc = (cl, t) => { const d = document.createElement("div"); d.className = cl; d.textContent = t || ""; return d; };
  const image = s => { const i = document.createElement("img"); i.src = "assets/" + s + ".webp"; i.alt = ""; i.draggable = false; return i; };
  function plaque(t, f, l, h, cl = "") { const b = document.createElement("button"); b.className = "plaque " + cl; b.append(titre(t, h, l)); b.setAttribute("aria-label", t); b.onclick = f; return b; }
  function rond(img, nom, f) { const b = document.createElement("button"); b.className = "rondi"; b.append(image("ui/" + img), bloc("", nom)); b.onclick = f; return b; }
  // Fenêtre : titre, contenu, grande plaque, petits boutons ronds
  function fenetre(t, corps, { grand, ronds = [], deux } = {}) {
    etat = "fenetre"; $("fenetre").hidden = false; $("pause").hidden = true; const w = $("carte").offsetWidth, a = [];
    mettre("f-titre", ...[].concat(t).map(x => [x, w * .115, w * .6])); $("f-corps").replaceChildren(...[].concat(corps));
    if (grand) a.push(plaque(grand[0], grand[1], w * .3, w * .062)); if (deux) { const l = bloc("deux"); for (const [n, f] of deux) { const b = document.createElement("button"); b.className = "plaque"; b.append(bloc("mot", n)); b.onclick = f; l.append(b); } a.push(l); }
    if (ronds.length) { const l = bloc("ronds"); for (const r of ronds) l.append(rond(...r)); a.push(l); } $("f-boutons").replaceChildren(...a); majVies();
  }
  const coeurs = (n, cl = "coeurs") => { const c = bloc(cl); for (let i = 0; i < n; i++) c.append(image("ui/coeur")); return c; };
  const nbVies = n => n + (n > 1 ? " vies" : " vie");
  let vuVies = -1;
  function majVies() {
    const n = Vies.n, q = Vies.pleines ? "Plein" : Vies.chrono(); for (const e of document.querySelectorAll(".n-vies")) if (e.textContent !== String(n)) e.textContent = n; for (const e of document.querySelectorAll(".chrono")) if (e.textContent !== q) e.textContent = q;
    for (const e of document.querySelectorAll(".prochaine")) e.textContent = Vies.pleines ? "Tes vies sont au complet." : "Prochaine vie dans " + Vies.chrono();
    if (vuVies >= 0 && n > vuVies && etat === "fenetre" && $("f-corps").querySelector(".vide")) fermer(); vuVies = n;
  }
  setInterval(majVies, 500);

  function reglages() { // deux barres à glisser, rien d'autre
    const d = bloc("sons"); for (const [k, nom] of [["musique", "Musique"], ["effets", "Effets"]]) {
      const l = document.createElement("label"), o = document.createElement("output"), i = document.createElement("input"); i.type = "range"; i.min = 0; i.max = 100; i.id = "vol-" + k; l.htmlFor = i.id;
      const voir = () => { o.textContent = i.value; i.style.setProperty("--v", 5 + i.value * .9 + "%"); }; i.value = Math.round(Son.R[k] * 100); voir(); i.oninput = () => { Son.R[k] = i.value / 100; Son.garder(); voir(); }; if (k === "effets") i.onchange = () => Son.tir(); l.append(nom, o); d.append(l, i);
    } return d;
  }
  function aide() {
    const d = bloc("aide"); for (const [i, t] of [["b0", "Glisse pour viser, lâche pour tirer."], ["b1", "Trois boules de la même couleur éclatent."], ["lave", "Quand Pitou devient rouge, touche-le : éruption !"], ["p-soleil", "Boules à pouvoir : touche-en une, puis vise et tire."], ["ui/coeur", "Raté ? Tu recommences autant que tu veux."]]) { const l = bloc(""); l.append(image(i), bloc("", t)); d.append(l); }
    fenetre("Aide", d, { ronds: [["btn-fermer", "Fermer", fermer]] });
  }
  document.addEventListener("click", e => { if (e.target.closest("button")) Son.clic(); });

  const MAXI = NIVEAUX, finMonde = m => (m + 1 < MONDES.length ? debutMonde(m + 1) - 1 : MAXI), parMonde = m => { const l = []; for (let n = debutMonde(m); n <= finMonde(m); n++) l.push(sauve.etoiles[n] || 0); return l; };
  const dispo = () => Math.min(MAXI, 1 + Math.max(0, ...Object.keys(sauve.etoiles).map(Number).filter(n => n <= MAXI && sauve.etoiles[n]))); // le plus haut niveau débloqué
  function accueil() { p = null; menuLa = "accueil"; Son.couperFanfare(); Son.pause(false); decor(0, 0); ecran("accueil"); construireMenu(); pitou("danse", { apres: "danse" }); P.penche = 0; }
  const NOM = (new URLSearchParams(location.search).get("nom") || "Bubble Pitou").split(" "); // titre du jeu ; ?nom= sert seulement aux essais
  function construireMenu() {
const u = scene.offsetWidth / L * RECUL, [un, deux] = NOM, avec = true; $("logo").replaceChildren(); let rang = 0; // deux lignes, lettre par lettre
    for (const [mot, h] of [[un, 88], [deux, avec ? 104 : 124]]) { const n = bloc("nom"), k = Math.min(1, 700 / ([...mot].length * h * .97)); [...mot].forEach((c, i) => { const x = titre(c, h * k * u); x.style.animationDelay = rang++ * .08 + "s"; x.style.marginLeft = i ? -2 * u + "px" : 0; x.removeAttribute("role"); n.append(x); }); $("logo").append(n); }
    if (avec) $("logo").append(titre("Démo", 46 * u));
    $("jouer").querySelector("i").replaceChildren(titre("Jouer", 66 * u, 262 * u)); $("jouer").querySelector("small").textContent = "Niveau " + dispo();
    $("voir").replaceChildren(titre("Carte", 37 * u, 188 * u)); $("acheter").replaceChildren(titre("Le site", 37 * u, 188 * u));
    $("n-etoiles").textContent = Object.values(sauve.etoiles).reduce((a, b) => a + b, 0);
  }
  function plusDeVies() { fenetre(["Plus de", "vies !"], [coeurs(1, "coeurs vide"), Object.assign(bloc("prochaine"), {}), bloc("petit", "Une vie revient toutes les heures.")], { grand: ["Boutique", boutique], ronds: [["btn-menu", "Menu", accueil]] }); pitou("dort"); }

  function terminer() {
    const m = mondeDe(niv), menu = ["btn-menu", "Carte", () => chemin()], encore = ["btn-spin", "Rejouer", () => commencer(niv)];
    if (p.fini === "gagne") {
      const deja = sauve.etoiles[niv], e = p.etoiles(); sauve.etoiles[niv] = Math.max(sauve.etoiles[niv] || 0, e); const der = niv === MAXI; if (!der) sauve.dernier = niv + 1; garder();
      const x = bloc("prix"); x.setAttribute("aria-label", e + " étoiles sur 3"); for (let i = 0; i < e; i++) { const s = image("prix"); s.style.animationDelay = .15 + i * .22 + "s"; x.append(s); }
      const change = dernierDuMonde(niv) && !der; let cadeau = null; if (dernierDEtape(niv) && !deja) { const c = POUVOIRS.liste[etapeDe(niv) % POUVOIRS.liste.length]; Pouvoirs.ajouter({ [c.id]: 1 }); cadeau = bloc("cadeau"); cadeau.append(image("p-" + c.id), bloc("", "Cadeau : 1 " + c.nom)); }
      if (der) { fenetre("Bravo !", [x, bloc("gras", "Tu as fini la démo !"), bloc("", "La suite : 250 niveaux et 12 mondes, bientôt sur Android.")], { grand: ["Le site", () => { location.href = "../bubble-pitou.html"; }], ronds: [encore, menu] }); return; }
      fenetre("Gagné !", [x, bloc("points", p.score.toLocaleString("fr-FR")), bloc("", change ? "Nouveau monde : " + MONDES[m + 1].nom : p.tirs > 1 ? p.tirs + " tirs en réserve" : ""), ...(cadeau ? [cadeau] : [])], { grand: der ? ["Carte", () => chemin()] : ["Suivant", () => chemin(niv)], ronds: [encore, menu] });
    } else {
      const n = Vies.n; fenetre("Raté !", [bloc("", p.fini === "plein" ? "Les boules ont dépassé la ligne." : "Il n’y a plus de tirs."), bloc("gras", "Recommence autant que tu veux !")],
        { grand: n ? ["Rejouer", () => commencer(niv)] : ["Boutique", boutique], ronds: [["btn-menu", "Carte", () => chemin()]] });
    }
  }

  // ---------- mondes et niveaux ----------
  function listeMondes() {
    p = null; menuLa = ""; Son.couperFanfare(); Son.pause(false); ecran("mondes"); const l = $("liste"); if (!l.childElementCount) MONDES.forEach((w, m) => { const b = document.createElement("button"); b.className = "monde"; let i; if (window.VIGNETTES) { i = bloc("vignette"); i.style.backgroundPosition = `${m % 6 * 20}% ${Math.floor(m / 6) * 20}%`; } else { i = image("mondes/v/" + w.decors[0].f); i.loading = "lazy"; } const s = document.createElement("span"), e = document.createElement("small"); s.append(w.nom, e); b.append(i, s); b.onclick = () => chemin(0, m); l.append(b); });
    MONDES.forEach((w, m) => { const E = parMonde(m); l.children[m].querySelector("small").textContent = debutMonde(m) <= dispo() ? E.reduce((a, b) => a + b, 0) + " / " + E.length * 3 + " étoiles" : "Niveaux " + debutMonde(m) + " à " + finMonde(m); });
  }

  // ---------- le chemin : trois étapes par monde, chacune avec son décor ; on monte de niveau en niveau ----------
  const ZONE = 1386, TOUT = ZONE * ETAPES * MONDES.length; let vues = null;
  function ou(n) { const k = etapeDe(n), d = debutEtape(k), nb = (n > MAXI ? 0 : (k + 1 < ETAPES * MONDES.length ? debutEtape(k + 1) - 1 : MAXI) - d), bas = k % ETAPES ? 130 : 235; return { x: 390 + Math.sin(n * .95) * 205, y: k * ZONE + bas + (n - d) * (ZONE - 135 - bas) / nb }; } // en bas d'un monde, on laisse la place de sa pancarte
  const placer = (e, x, y) => { e.style.left = `calc(var(--u)*${x.toFixed(1)})`; e.style.bottom = `calc(var(--u)*${y.toFixed(1)})`; };
  const etages = []; // la carte se fabrique étape par étape, quand on s'en approche ; loin de l'écran, elle ne coûte rien
  function construireChemin() {
    const piste = $("piste"); piste.style.height = `calc(var(--u)*${TOUT})`;
    vues = new IntersectionObserver(l => { for (const e of l) montrerEtage(+e.target.dataset.k, e.isIntersecting); }, { root: $("defile"), rootMargin: "60% 0px" }); // deux ou trois décors en mémoire, pas plus
    MONDES.forEach((w, m) => {
      for (let e = 0; e < ETAPES; e++) { const z = bloc("zone"), i = document.createElement("img"), f = w.decors[e % w.decors.length], k = m * ETAPES + e; z.dataset.k = k; i.dataset.f = fichier(f); i.alt = ""; i.decoding = "async"; z.style.background = f.c; z.style.bottom = `calc(var(--u)*${k * ZONE})`; z.append(i); piste.append(z); etages[k] = { zone: z, pan: null, pas: [], points: [] }; }
    });
    const a = bloc(""); a.id = "avatar"; a.append(image("pitou-mini")); piste.append(a); for (const e of etages) vues.observe(e.zone);
  }
  function montrerEtage(k, oui) {
    const e = etages[k]; if (!e) return; const i = e.zone.firstChild; if (oui) { if (!i.getAttribute("src")) i.src = i.dataset.f; if (!e.pan) batirEtage(k); e.pan.hidden = false; } else { i.removeAttribute("src"); if (e.pan) e.pan.hidden = true; }
  }
  function batirEtage(k) {
    const e = etages[k], pan = e.pan = bloc("pan"), fin = k + 1 < etages.length ? debutEtape(k + 1) - 1 : MAXI; if (k % ETAPES === 0) { const r = bloc("ruban"); r.append(bloc("mot", MONDES[k / ETAPES].nom)); placer(r, 390, k * ZONE + 72); pan.append(r); }
    for (let n = debutEtape(k); n <= fin; n++) {
      const o = ou(n); if (n < MAXI) { const q = ou(n + 1); for (const t of mondeDe(n) !== mondeDe(n + 1) ? [] : dernierDEtape(n) ? [.27, .39, .5, .61, .73] : [.36, .5, .64]) { const d = bloc("pt"); placer(d, o.x + (q.x - o.x) * t, o.y + (q.y - o.y) * t); e.points.push([n, d]); pan.append(d); } }
      const b = document.createElement("button"); b.dataset.n = n; b.append(bloc("", String(n)), document.createElement("em")); if (TUTOS[n]) { const i = image(TUTOS[n].image); i.className = "lecon"; b.prepend(i); } placer(b, o.x, o.y); b.onclick = () => fiche(n); e.pas.push([n, b]); pan.append(b);
    }
    rafraichirEtage(e); $("piste").insertBefore(pan, $("avatar"));
  }
  function rafraichirEtage(e) {
    const max = dispo(); for (const [n, d] of e.points) d.classList.toggle("vu", n < max);
    for (const [n, b] of e.pas) { const x = b.lastChild, et = sauve.etoiles[n] || 0; b.className = "pas " + (n > max ? "ferme" : n === max && !et ? "suite" : "fait"); b.setAttribute("aria-label", "Niveau " + n + (n > max ? ", à débloquer" : ", " + et + " étoiles")); if (x.childElementCount !== et) x.replaceChildren(...Array.from({ length: et }, () => image("prix"))); }
  }
  function chemin(avant = 0, monde = -1) { // avant : niveau qu'on vient de gagner, Pitou en part
    p = null; menuLa = ""; Son.couperFanfare(); Son.pause(false); ecran("chemin"); if (!etages.length) construireChemin(); const max = dispo(), but = avant ? Math.min(MAXI, avant + 1) : max;
    for (const e of etages) if (e.pan) rafraichirEtage(e); $("c-etoiles").textContent = Object.values(sauve.etoiles).reduce((a, b) => a + b, 0);
    const a = $("avatar"), d = $("defile"), u = scene.offsetWidth / L, vers = n => { const o = ou(n); placer(a, o.x, o.y + 37); }, centre = y => { d.scrollTop = TOUT * u - y * u - d.clientHeight * .56; }, la = monde >= 0 ? monde * ETAPES : etapeDe(avant || max);
    for (const k of [la - 1, la, la + 1]) montrerEtage(k, true); a.style.transition = "none"; vers(avant || max); centre(monde >= 0 ? monde * ETAPES * ZONE + 480 : ou(avant || max).y); void a.offsetWidth; a.style.transition = "";
    if (avant && avant < MAXI) { const moi = ++trajetNo; setTimeout(() => { if (sous !== "chemin" || moi !== trajetNo) return; vers(but); d.scrollTo({ top: TOUT * u - ou(but).y * u - d.clientHeight * .56, behavior: "smooth" }); Son.bravo(); setTimeout(() => { if (etat === "chemin" && moi === trajetNo) fiche(but); }, 1150); }, 420); } else trajetNo++;
  }
  let trajetNo = 0;
  function fiche(n) {
    if (n > dispo()) { fenetre("Fermé", [Object.assign(image("roche"), { className: "gros" }), bloc("", "Gagne le niveau " + dispo() + " pour continuer ton chemin.")], { ronds: [["btn-fermer", "Fermer", fermer]] }); return; }
    const e = sauve.etoiles[n] || 0, x = bloc("prix"); for (let i = 0; i < e; i++) x.append(image("prix"));
    const tu = TUTOS[n]; let le = []; if (tu) { const c = bloc("cadeau"); c.append(image(tu.image), bloc("", "Leçon : " + tu.nom)); le = [c]; }
    fenetre("Niveau " + n, [bloc("gras", MONDES[mondeDe(n)].nom), ...le, ...(e ? [x] : []), bloc("points", TIRS[n - 1][0] + " tirs"), bloc("", "Fais tomber toutes les boules."), bloc("petit", !difficile(n) ? "" : dernierDuMonde(n) ? "Dernier niveau du monde : plus difficile !" : "Niveau plus difficile !")], { grand: ["Jouer", () => commencer(n)], ronds: [...(tu && sauve.tutos && sauve.tutos[n] ? [["ico-infos", "Leçon", () => commencer(n, true)]] : []), ["btn-fermer", "Fermer", fermer]] });
  }

  // ---------- boutique ----------
  function boutique() {
    p = null; menuLa = "boutique"; Son.couperFanfare(); Son.pause(false); decor(0, 3); ecran("boutique"); pitou("espoir", { apres: "espoir" }); P.penche = 0; const u = scene.offsetWidth / L; mettre("t-boutique", ["Boutique", 70 * u, 460 * u]);
    const pilule = k => bloc("tarif", Achats.prix(k) || "…"), article = (k, cl, ...x) => { const b = document.createElement("button"), d = decrire(k); b.className = "article " + cl; b.setAttribute("aria-label", d.titre + " " + d.detail.replace("\n", " ") + " pour " + (Achats.prix(k) || "prix indisponible")); b.append(...x); b.disabled = !Achats.dispo(k); b.onclick = () => confirmer(k); return b; };
    const rayon = (t, cl, l) => { const x = bloc("titre rayon"), y = bloc("casier " + cl); x.append(titre(t, 42 * u, 500 * u)); y.append(...l); $("packs").append(x, y); };
    $("packs").replaceChildren(); $("etal").scrollTop = 0; if (Achats.etat === "ferme") { $("packs").append(bloc("avis", "La boutique est injoignable pour le moment. Vérifie ta connexion, puis reviens.")); Achats.charger(); }
    rayon("Vies", "trois", VIES.packs.map(k => article(k, "vie", decrire(k).tas(), bloc("nb", nbVies(k.vies)), pilule(k))));
    rayon("Pouvoirs", "deuxc", POUVOIRS.packs.map(k => { const d = decrire(k), bas = bloc("bas"), t = bloc("txt"); bas.append(bloc("nb", d.titre), pilule(k)); t.append(bloc("nom", d.detail), bas); return article(k, "pv", d.tas(), t); }));
    rayon("Grands packs", "un", POUVOIRS.grands.map(k => { const d = decrire(k), t = bloc("txt"); t.append(bloc("nom", d.titre), bloc("quoi", d.detail)); return article(k, "grand", d.tas(), t, pilule(k)); }));
  }
  function decrire(k) { // ce qu'on montre d'un pack
    const P1 = Object.keys(k.pouvoirs || {}), tas = l => () => { const c = bloc("tas t" + l.length); for (const x of l) c.append(image(x)); return c; };
    if (k.nom) return { titre: k.nom, detail: k.detail, long: 1, tas: tas([...P1.map(x => "p-" + x), ...(k.vies ? ["ui/coeur"] : [])]) };
    if (P1.length) return { titre: "x " + k.pouvoirs[P1[0]], detail: Pouvoirs.info(P1[0]).nom, tas: tas(["p-" + P1[0]]) };
    return { titre: nbVies(k.vies), detail: "", tas: tas(Array(k.coeurs).fill("ui/coeur")) };
  }
  function proposer(id) { const x = Pouvoirs.info(id), k = POUVOIRS.packs.find(q => q.pouvoirs[id]); vise = null; appui = false; Son.pause(true); fenetre(x.nom, [Object.assign(image("p-" + id), { className: "gros" }), bloc("gras", x.effet + "."), bloc("petit", Achats.dispo(k) ? "Tu n’en as plus." : "Tu n’en as plus. Tu en gagnes en avançant sur la carte.")], { ...(Achats.dispo(k) ? { grand: ["Acheter", () => confirmer(k)] } : {}), ronds: [["btn-fermer", "Fermer", fermer]] }); }
  function confirmer(k) {
    const d = decrire(k), lignes = [d.tas(), bloc("points", d.titre), ...(d.detail ? [bloc("gras", d.detail)] : [])];
    fenetre("Acheter", [...lignes, bloc("gras", Achats.prix(k)), bloc("petit", VIES.essai ? "Version d’essai : rien n’est payé." : "")], { deux: [["Annuler", fermer], ["Confirmer", async e => {
      for (const b of $("f-boutons").querySelectorAll("button")) b.disabled = true; const r = await Achats.acheter(k), fin = { ronds: [["btn-fermer", "Fermer", fermer]] };
      if (r === "annule") { fermer(); return; } if (r === "attente") { fenetre("Patience", [d.tas(), bloc("", "Ton paiement est en attente. Ton achat arrivera tout seul dès qu’il sera validé.")], fin); return; }
      if (r !== "ok") { fenetre("Oups !", bloc("", "L’achat n’a pas abouti. Si un paiement a quand même été pris, ton achat arrivera au prochain lancement du jeu."), fin); return; }
      vuVies = Vies.n; Son.bravo(); const enJeu = sous === "jeu"; if (!enJeu) pitou("sourire", { fois: 2, apres: "espoir" });
      fenetre("Merci !", [d.tas(), bloc("points", d.titre), ...(d.detail ? [bloc("gras", d.detail)] : []), bloc("petit", "C’est à toi !")], { grand: enJeu ? ["Reprendre", fermer] : ["Jouer", continuer], ronds: [["btn-fermer", "Fermer", fermer]] });
    }]] });
  }

  const suivreAchats = () => Achats.ecouter(x => { // prix reçus du store, ou achat livré plus tard
    if (x.type === "prix") { if (etat === "boutique") boutique(); return; }
    vuVies = Vies.n; majVies(); if (etat === "jeu" && p && !p.fini) { ajouterTexte("Achat reçu !", L / 2, HAUT + 330, 62, "#ffe14a"); Son.bravo(); return; }
    const d = decrire(x.pack); Son.bravo(); fenetre("Merci !", [d.tas(), bloc("points", d.titre), ...(d.detail ? [bloc("gras", d.detail)] : []), bloc("petit", "Ton achat est arrivé !")], { ronds: [["btn-fermer", "Fermer", fermer]] });
  });

  const continuer = () => chemin(), entame = () => p && !p.fini && p.tirs < p.total;
  $("jouer").onclick = continuer; $("voir").onclick = () => chemin(); $("acheter").onclick = () => { location.href = "../bubble-pitou.html"; }; $("retour").onclick = $("b-retour").onclick = $("c-menu").onclick = accueil; $("aide").onclick = aide;
  $("croix").onclick = () => {
    const partir = () => { location.href = "../bubble-pitou.html"; }; if (etat !== "jeu" || !p || p.fini || !entame()) return partir();
    vise = null; appui = false; Son.pause(true); fenetre("Quitter ?", [bloc("gras", "Tes niveaux gagnés sont gardés."), bloc("petit", "Seule la partie en cours sera perdue.")], { deux: [["Continuer", () => { Son.pause(false); ecran("jeu"); }], ["Quitter", partir]] });
  };
  $("son").onclick = () => fenetre("Réglages", reglages(), { ronds: [["btn-fermer", "Fermer", fermer]] });
  const quitter = f => () => { if (entame()) Vies.perdre(); f(); };
  const pauser = () => { if (etat !== "jeu" || !p || p.fini) return; vise = null; appui = false; Son.pause(true); fenetre("Pause", [bloc("", MONDES[mondeDe(niv)].nom + ", niveau " + niv), reglages(), bloc("petit", entame() ? "" : "")], { grand: ["Reprendre", () => { Son.pause(false); ecran("jeu"); }], ronds: [["btn-spin", "Rejouer", quitter(() => commencer(niv))], ["btn-menu", "Carte", quitter(() => chemin())]] }); };
  $("pause").onclick = pauser; document.addEventListener("visibilitychange", () => { if (document.hidden) pauser(); });

  // Bouton retour d'Android : renvoie false quand il faut quitter l'application
  function retour() {
    if (etat === "fenetre") { if (sous === "jeu") { if (p && !p.fini) { Son.pause(false); ecran("jeu"); } else chemin(); } else fermer(); return true; }
    if (etat === "jeu") { if (p && !p.fini) pauser(); return true; } if (etat === "accueil") return false; accueil(); return true;
  }

  // ---------- taille et boucle ----------
  function tailler() {
    const vw = innerWidth, vh = toile.getBoundingClientRect().height || innerHeight, w = Math.min(vw, vh * L / MINI); scene.style.width = w + "px"; dpr = Math.min(window.devicePixelRatio || 1, 2.5); H = Math.max(MINI, L * vh / w);
    const W = Math.round(w * dpr), h = Math.round(vh * dpr); if (toile.width !== W || toile.height !== h) { toile.width = W; toile.height = h; cache.clear(); mots.clear(); for (const k in gains) delete gains[k]; } ech = W / L; KX = toile.width / L; KY = toile.height / H; preparer(); scene.style.setProperty("--u", w / L + "px");
    $("accueil").style.setProperty("--u", w / L * RECUL + "px"); scene.style.setProperty("--l", w + "px"); scene.style.setProperty("--hh", vh + "px"); mettre("t-mondes", ["Les mondes", 66 * w / L, 480 * w / L]); construireMenu(); if (sous === "boutique" && etat === "boutique") boutique();
  }
  // Ce qui sert pendant un tir est préparé avant, un morceau par image : aucun arrêt au premier éclat ni à la première annonce
  let aFaire = [];
  function preparer() {
    const l = []; for (const n of ["b0", "b1", "b2", "b3", "roche"]) { const f = n === "b3" || n === "roche" ? .93 : 1.03; l.push([n, D * f], [n, D * .86 * f], [n, D]); }
    for (let i = 1; i < 6; i++) l.push(["pouf" + i, D * 1.7]); for (const x of POUVOIRS.liste) l.push(["p-" + x.id, 84], ["p-" + x.id, D * 1.06]); l.push(["eclat", D * 1.35], ["lave", D * 1.12], ["ui/carte", 164]);
    aFaire = [...l.map(([n, w]) => () => net(n, w)), ...["Super !", "Génial !", "Énorme !"].map(t => () => titreGain(t))];
  }
  // La carte graphique prépare chaque type de dessin la première fois qu'il sert (jusqu'à 120 ms). On les lui montre au menu, un par image, cachés derrière la plaque « Jouer ».
  const cadre = f => (x, y) => { g.save(); f(x, y); g.restore(); }, aChauffer = [
    cadre((x, y) => pose("b0", x, y, 60, .1)), cadre((x, y) => { g.globalAlpha = .5; pose("b1", x, y, 60, .1, 1.1); }), cadre((x, y) => pose("roche", x, y, 60)),
    cadre((x, y) => { g.beginPath(); g.rect(x - 40, y - 30, 80, 60); g.clip(); pose("b2", x, y, 60, .2); g.fillStyle = "rgba(43,20,38,.34)"; g.fillRect(x - 40, y - 30, 80, 60); g.strokeStyle = CREME; g.lineWidth = 5; g.setLineDash([20, 16]); g.beginPath(); g.moveTo(x - 40, y); g.lineTo(x + 40, y); g.stroke(); g.setLineDash([]); }),
    cadre((x, y) => { boite(x - 60, y - 25, 120, 50, 24, ENCRE, CREME, 6); g.beginPath(); g.roundRect(x - 50, y - 18, 100, 36, 18); g.clip(); g.fillStyle = "#ff8c1e"; g.fillRect(x - 50, y - 18, 40, 36); }),
    cadre((x, y) => { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 4; g.strokeStyle = ENCRE; g.stroke(); g.beginPath(); g.arc(x, y, 38, 0, 7); g.lineWidth = 11; g.stroke(); }),
    cadre((x, y) => ecrire("+120", x, y, 40, "#ffe14a")), cadre((x, y) => ecrire("0123", x, y, 50, "#fff", null)),
    cadre((x, y) => { g.globalAlpha = .7; g.translate(x, y); g.scale(.6, .6); texte("+50", 0, 0, 52); const i = titreGain("Super !"); g.drawImage(i, -90, -20, 180, 180 * i.height / i.width); }),
    cadre((x, y) => { g.translate(x, y); g.scale(.4, .4); g.beginPath(); g.moveTo(-26, 0); g.lineTo(26, 0); g.lineTo(4, 40); g.closePath(); g.fillStyle = CREME; g.lineWidth = 12; g.strokeStyle = ENCRE; g.stroke(); g.fill(); }),
    ...[.12, .45, .8, 1].map(z => cadre((x, y) => { g.globalAlpha = z < 1 ? 1 : .6; g.translate(x, y); g.scale(z, z); texte("+50", 0, 0, 52); const i = titreGain("Super !"); g.drawImage(i, -90, -20, 180, 180 * i.height / i.width); })),
    ...[.5, .8, 1].map(z => cadre((x, y) => { g.beginPath(); g.rect(x - 60, y - 40, 120, 80); g.clip(); pose("eclat", x, y, D * 1.35, 1, z); pose("pouf2", x, y, D, 2, z); pose("p-arc", x, y, 60, 1, z); })),
    cadre((x, y) => { g.translate(x, y); g.scale(-1, 1); g.drawImage(I["fx-eclair"], -80, -20, 160, 40); }), cadre((x, y) => { pose("eclat", x, y, 70, 1); pose("pouf3", x, y, 70, 2); pose("lave", x, y, 60, 3); }),
  ];
  addEventListener("resize", tailler); tailler();
  let avant = performance.now(), dernier = avant;
  function image1(t) {
    requestAnimationFrame(image1); if (aFaire.length) aFaire.shift()(); if (etat === "jeu" && p) jauger(t - dernier); dernier = t; if (etage > 2 && t - avant < 30) return; // 30 images régulières plutôt que 40 qui sautent
    const dt = Math.min(.05, Math.max(0, (t - avant) / 1000)); avant = t; T += dt; if (sous === "mondes" || sous === "chemin") return;
    g.setTransform(KX, 0, 0, KY, 0, 0); g.clearRect(0, 0, L, H); g.imageSmoothingQuality = "medium"; /* « high » coûte 10 images par seconde sur un petit Android, sans différence visible : les pièces sont déjà à leur taille */ vivrePitou(dt); dessinerVie(dt);
    if (p) dessinerJeu(etat === "fenetre" && !p.fini ? 0 : dt);
    else if (menuLa === "accueil") { const b = $("jouer").getBoundingClientRect(), t = $("logo").getBoundingClientRect(), y = enUnites(b.top) + 30, z = y - enUnites(t.bottom); if (b.height) { dessinerPitou(L / 2 + 14, y, Math.max(150, Math.min(400 * RECUL, z * .69))); if (aChauffer.length && !aFaire.length) aChauffer.shift()(L / 2, enUnites(b.top + b.height * .52)); } }
    else if (menuLa === "boutique") { const y0 = enUnites($("packs").getBoundingClientRect().bottom), z = H - 20 - y0; if (z > 190) dessinerPitou(L / 2 + 14, H - 26, Math.min(360, z * .66)); }
  }
  window.JEU = { get p() { return p; }, get etat() { return etat; }, P, tirer, eruption, commencer, calme, origine, get H() { return H; }, get niv() { return niv; }, accueil, boutique, listeMondes, chemin, dispo, fiche, retour, pauser, get qualite() { return etage; }, get vue() { return { score: scoreV, eclats: eclats.length, chutes: chutes.length, textes: textes.length, ambiance: V.length, fin: finT, grille: offV - (p ? p.off : 0), fond: document.body.style.background }; }, figer(n) { etage = n; J.arret = true; if (genre) vie(genre); }, lave() { const t = traits[0]; if (!t || t.d <= 0) return null; const [, y] = pointDe(t.pts, t.d), f = Math.min(1, t.d / 620); return { d: t.d, y: HAUT + y - (t.off + (offV - t.off) * f) * RH }; }, carteEntiere() { etages.forEach((e, k) => { if (!e.pan) batirEtage(k); e.pan.hidden = false; }); },
    memoire() { // Mo d'images gardées par le jeu, pour les contrôles
      const mo = o => +(o / 1048576).toFixed(1), t = i => (i.width || 0) * (i.height || 0) * 4; let a = 0, b = 0, c = 0; for (const n in G) { for (const v of G[n].bits.values()) a += t(v); } for (const v of [...cache.values(), ...mots.values(), ...Object.values(gains)]) b += t(v);
      for (const i of document.querySelectorAll(".decor[src],.zone img[src]")) c += i.naturalWidth * i.naturalHeight * 4; return { pitou: mo(a), pieces: mo(b), decors: mo(c), toile: mo(t(toile)), total: mo(a + b + c + t(toile) + (couche ? t(couche) : 0)) };
    }, sansLecon() { sauve.tutos = Object.fromEntries(Object.keys(TUTOS).map(n => [n, 1])); garder(); }, get tuto() { return tuto && { i: tuto.i, fin: etape().fin }; } };
  for (let i = 0; i < 5 && !G.danse.b; i++) { await G.danse.charger(); if (!G.danse.b) await new Promise(ok => setTimeout(ok, 1600)); } G.repos.charger(); $("attente").remove(); accueil(); suivreAchats(); requestAnimationFrame(image1);
  for (const n of ["rouge", "joie", "sourire", "espoir", "dort"]) await G[n].charger();
})().catch(e => { document.getElementById("attente").textContent = "Le jeu n’a pas pu se charger : " + e.message; console.error(e); });
