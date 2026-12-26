"use strict";
(async () => {
  const { Partie, PAR_MONDE, N, L, ARC, PIERRE, OEUF, NIVEAUX, debutMonde, mondeDe, dernierDuMonde, reglages: demande, TUTOS, JAUGE } = Moteur, $ = i => document.getElementById(i);
  const ENCRE = "#2b1426", CREME = "#fff3da", HAUT = 142, MINI = 1330;
  const toile = $("jeu"), scene = $("scene"); let g = toile.getContext("2d");
  let H = MINI, ech = 1, dpr = 1;

  // ---------- images ----------
  const NOMS = ["ui/carte", "g0", "g1", "g2", "g3", "g4", "g5", "arc", "pierre1", "pierre2", "oeuf", "flamme", "anneau", "comete", "poche", ...(DA.bonbons ? [0, 1, 2, 3, 4, 5].flatMap(k => ["g" + k + "-cligne", "g" + k + "-joie"]).concat(["lave1", "lave2", "lave3"]) : DA.ciel ? ["ballon0", "ballon1", "ballon2", "ballon3"] : []), "marteau", "piece", "sacoche", "pitou-mini", "lave", "eclat", "braise", "etoile", "prix", "lettres", ...[1, 2, 3, 4, 5].map(i => "pouf" + i), ...["flocon", "nuage", "nuit", "petale"].flatMap(n => [0, 1, 2].map(i => n + i))];
  const I = {}, charger = s => new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => non(new Error(s)); i.src = s; });
  const json = u => fetch(u).then(r => r.json());
  const RENARD = "assets/ciel/" + (Math.min(innerWidth, innerHeight) * Math.min(devicePixelRatio || 1, 2.5) <= 820 ? "p/" : "");
  const [LET, PIT] = await Promise.all([json(DA.dossier + "lettres.json"), json(RENARD + "renard.json"), ...NOMS.map(async n => { I[n] = await charger(DA.img(n)); }), document.fonts.load("40px Lilita", "AÉ").catch(() => 0)]);

  // Image réduite une fois à sa taille d'affichage : nette et légère à dessiner
  let cache = new Map(), chauffe = null;
  function net(nom, w) {
    const px = Math.max(1, Math.round(w * ech)), cle = nom + px; let c = cache.get(cle);
    if (!c) { const i = I[nom]; c = document.createElement("canvas"); c.width = px; c.height = Math.max(1, Math.round(px * i.height / i.width)); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, c.width, c.height); cache.set(cle, c); }
    return c;
  }
  function pose(nom, x, y, w, rot = 0, z = 1) { const c = net(nom, w), h = w * c.height / c.width; if (!rot && z === 1) { g.drawImage(c, x - w / 2, y - h / 2, w, h); return; } g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (z !== 1) g.scale(z, z); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore(); }
  // Un texte dessiné à l'identique plusieurs images de suite est gardé en image ; un nombre qui défile est écrit directement
  const vus = new Map(), ecrits = new Map();
  function ecrire(c, t, x, y, s, coul, bord, ep) { c.font = s + "px Lilita,Arial Black"; c.textAlign = "center"; c.textBaseline = "middle"; if (bord) { c.lineJoin = "round"; c.lineWidth = s * ep; c.strokeStyle = bord; c.strokeText(t, x, y + s * .04); } c.fillStyle = coul; c.fillText(t, x, y + s * .04); }
  function texte(t, x, y, s, coul = "#fff", bord = ENCRE, ep = .2) {
    t = DA.mot(t); const cle = t + "|" + s + coul + bord; let q = ecrits.get(cle);
    if (!q) {
      const n = (vus.get(cle) || 0) + 1; if (n < 4) { if (vus.size > 200) vus.clear(); vus.set(cle, n); ecrire(g, t, x, y, s, coul, bord, ep); return; }
      if (ecrits.size > 60) ecrits.clear(); g.font = s + "px Lilita,Arial Black"; const w = Math.ceil((g.measureText(t).width + s * .5) * ech), h = Math.ceil(s * 1.6 * ech), c = document.createElement("canvas"), k = c.getContext("2d"); c.width = w; c.height = h; k.scale(ech, ech); ecrire(k, t, w / 2 / ech, h / 2 / ech, s, coul, bord, ep); ecrits.set(cle, q = c);
    }
    const w = q.width / ech, h = q.height / ech; g.drawImage(q, x - w / 2, y - h / 2, w, h);
  }
  function boite(x, y, w, h, r, fond, bord = ENCRE, ep = 6) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fond; g.fill(); if (bord) { g.lineWidth = ep; g.strokeStyle = bord; g.stroke(); } }

  // Titres : lettres dessinées de l'alphabet de lave
  function titre(t, h, large = 1e9) { // hauteur voulue, largeur à ne pas dépasser
    t = DA.mot(t); const f = LET.hauteur / 150, m = 44 * f; let w = 0; const l = [...t.toUpperCase()].map(c => { const q = LET.glyphes[c === "’" ? "'" : c]; const x = w; w += q ? q[2] - LET.chasse * .5 : 46 * f; return [q, x]; }); w += 6; const e = Math.min(h / LET.hauteur, large / w), haut = Math.min(41 * f, ...l.map(([q]) => q ? m + (q[4] || 0) : 41 * f)), bas = Math.max(198 * f, ...l.map(([q]) => q ? m + (q[4] || 0) + q[3] : 0)); // toile au plus près des lettres : centrée pour de vrai
    const c = document.createElement("canvas"), k = Math.min(3, window.devicePixelRatio || 1), e2 = Math.min(1, e * k); c.width = Math.ceil(w * e2); c.height = Math.ceil((bas - haut) * e2); c.style.width = c.width / k + "px"; c.setAttribute("role", "img"); c.setAttribute("aria-label", t);
    const x = c.getContext("2d"); x.imageSmoothingQuality = "high";
    for (const [q, p] of l) if (q) x.drawImage(I.lettres, q[0], q[1], q[2], q[3], p * e2, (m + (q[4] || 0) - haut) * e2, q[2] * e2, q[3] * e2);
    return c;
  }
  function etiquette(t, h, large = 1e9) { // libellé de bouton, dessiné au plus près de ses lettres
    if (!DA.ciel) return titre(t, h, large); t = DA.mot(t); const k = Math.min(3, window.devicePixelRatio || 1), c = document.createElement("canvas"), x = c.getContext("2d"); let s = h * .98; const police = () => { x.font = s * k + "px Lilita,Arial Black"; }; police(); const w0 = x.measureText(t).width / k + s * .24; if (w0 > large) { s *= large / w0; police(); }
    const m = x.measureText(t), b = s * k * .12, w = Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight + b * 2), ht = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + b * 2.6); c.width = w; c.height = ht; c.style.width = w / k + "px"; police(); x.textBaseline = "alphabetic"; x.lineJoin = "round"; const px = m.actualBoundingBoxLeft + b, py = m.actualBoundingBoxAscent + b;
    x.lineWidth = b * 2; x.strokeStyle = "#301440"; x.strokeText(t, px, py + b * .6); x.strokeText(t, px, py); x.fillStyle = "#fffaf0"; x.fillText(t, px, py); c.setAttribute("role", "img"); c.setAttribute("aria-label", t); return c;
  }
  const mettre = (id, ...t) => { const n = $(id); n.replaceChildren(...t.map(([s, h, l]) => titre(s, h, l))); };

  // ---------- Pitou : une image à la fois, décodée juste avant d'être vue ----------
  const G = {};
  let sansTaille = false; // certains anciens navigateurs ne savent pas réduire en décodant
  async function imageA(blob, w, h, hauteur) {
    const f = Math.min(1, taille() * (p ? 1 : 1.45) * ech / hauteur); if (f > .92 || sansTaille) return createImageBitmap(blob);
    try { return await createImageBitmap(blob, { resizeWidth: Math.round(w * f), resizeHeight: Math.round(h * f), resizeQuality: "high" }); } catch (e) { sansTaille = true; return createImageBitmap(blob); }
  }
  class Geste {
    constructor(nom) { this.nom = nom; Object.assign(this, PIT[nom]); this.n = this.im.length; this.bits = new Map(); this.der = null; }
    async charger() {
      if (DA.bonbons) return;
      if (this.planche) { this.b = true; this.lirePlanche(0); return; } // version à partager : 8 images par fichier
      if (!this.src) this.src = fetch(RENARD + "renard-" + this.nom + ".bin").then(r => r.blob()).then(b => { this.b = b; }); return this.src; }
    async lirePlanche(k) { // décodée hors du fil principal, puis coupée image par image, sans rien bloquer
      if (!this.pl) this.pl = new Map(); if (this.pl.has(k)) return; const l = []; this.pl.set(k, l);
      try {
        const S = await createImageBitmap(await (await fetch(`assets/pitou-${this.nom}-${k}.webp`)).blob());
        for (let i = 0; i < 8 && k * 8 + i < this.n; i++) { const b = await createImageBitmap(S, (i % 4) * this.pw, Math.floor(i / 4) * this.ph, this.pw, this.ph); if (this.pl.get(k) !== l) { b.close(); break; } l[i] = b; if (i % 2) await new Promise(requestAnimationFrame); } S.close();
      } catch (e) { this.pl.delete(k); }
    }
    avance(i) { // garde 5 images d'avance, libère les autres
      if (!this.b) { this.charger(); return; }
      if (this.planche) { const N = Math.ceil(this.n / 8), k = Math.floor(i / 8), s = (k + 1) % N; this.lirePlanche(k); if (i % 8 > 1 || N < 3) this.lirePlanche(s); for (const [x, v] of this.pl) if (x !== k && x !== s) { for (const b of v) if (b && b !== this.der) b.close(); this.pl.delete(x); } return; }
      const s = SUITES[this.nom], veut = new Set(); if (s) s.forEach(k => veut.add(k)); else for (let k = 0; k < 6; k++) veut.add((i + k) % this.n);
      for (const [k, v] of this.bits) if (!veut.has(k) && v !== this.der && v.close) { v.close(); this.bits.delete(k); }
      for (const k of veut) if (!this.bits.has(k)) { const [d, l] = this.im[k]; this.bits.set(k, {}); imageA(this.b.slice(d, d + l, "image/webp"), this.w, this.h, this.taille).then(b => this.bits.has(k) ? this.bits.set(k, b) : b.close(), () => this.bits.delete(k)); }
    }
    image(i) { if (this.planche) { const v = this.pl?.get(Math.floor(i / 8))?.[i % 8]; if (v) { this.der = v; this.derI = i; } return this.der; } const b = this.bits.get(i); if (b && b.width) { this.der = b; this.derI = i; } return this.der; }
    vider() { for (const v of this.bits.values()) if (v.close) v.close(); this.bits.clear(); if (this.pl) { for (const v of this.pl.values()) for (const b of v) if (b) b.close(); this.pl.clear(); } this.der = null; }
  }
  for (const n in PIT) G[n] = new Geste(n);
  // La colère n'utilise que ses premières images, en aller-retour (les suivantes ont des joues à lueur floue)
  // L'éruption : le jet monte, bouillonne, redescend (seulement les images où il est entier)
  const SUITES = DA.ciel ? {} : { rouge: [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1], joie: [41, 42, 43, 44, 45, 46, 47, 0, 1, 0, 47, 46, 47, 0, 1, 0, 47, 46, 47, 0, 1, 0, 47, 46, 45, 44, 43, 42, 41] };
  const P = { geste: "repos", t: 0, apres: null, bond: 0, cible: null, fois: 0, penche: 0, cx: 0, cy: 0 };
  // Habillage bonbons : Guimauve l'axolotl patine entre deux bonbons. Une seule bande dessinée de 88 images en boucle, parcourue sans jamais sauter
  const HUMEURS = { repos: [65, 89, 14, .03, 2.6, ""], espoir: [65, 98, 22, .03, 4, ""], sourire: [11, 62, 26, .1, 7, "-joie", 1.6], danse: [11, 62, 24, .1, 5.2, "-joie"], rouge: [11, 62, 36, .08, 8.5, "-joie"], joie: [11, 62, 30, .2, 6, "-joie", 2.1], dort: [3, 9, 4, 0, .8, "-cligne"] };
  const GUI = DA.bonbons ? await (async () => { const [m, b] = await Promise.all([json("assets/bonbons/guimauve.json"), fetch("assets/bonbons/guimauve.bin").then(r => r.blob())]); return { m, b, bits: new Map(), f: 70, sens: 1, der: null, amp: 0, ph: 0 }; })() : null, TAS = [["g0", -.52, 0], ["g2", .54, 2.4]];
  function vivreGuimauve(dt) {
    P.t += dt; const [a, b, ips, amp, vit, , dur = 1.4] = HUMEURS[P.geste], NB = GUI.m.im.length; GUI.amp += (amp - GUI.amp) * Math.min(1, dt * 6); GUI.ph += dt * vit;
    let x = GUI.f < a ? GUI.f + NB : GUI.f; if (x > b + .01 || x < a) { GUI.sens = 1; GUI.f = (GUI.f + dt * 44) % NB; } else { x += GUI.sens * ips * dt; if (x >= b) { x = b; GUI.sens = -1; } else if (x <= a) { x = a; GUI.sens = 1; } GUI.f = x % NB; }
    const i = Math.floor(GUI.f), veut = new Set(); for (let k = -2; k <= 5; k++) veut.add((i + k * GUI.sens + NB * 2) % NB);
    for (const [k, v] of GUI.bits) if (!veut.has(k) && v !== GUI.der && v.close) { v.close(); GUI.bits.delete(k); }
    for (const k of veut) if (!GUI.bits.has(k)) { const [d, l] = GUI.m.im[k]; GUI.bits.set(k, {}); createImageBitmap(GUI.b.slice(d, d + l, "image/webp")).then(v => GUI.bits.has(k) ? GUI.bits.set(k, v) : v.close(), () => GUI.bits.delete(k)); }
    const v = GUI.bits.get(i); if (v && v.width) GUI.der = v; if (P.fois && P.t >= dur * P.fois) pitou(P.apres);
  }
  function dessinerGuimauve(x, y, taille) {
    const h = taille * 1.04, w = h * GUI.m.w / GUI.m.h, tete = HUMEURS[P.geste][5]; P.cx = x; P.cy = y - h * .82;
    if (GUI.der) { g.save(); g.translate(x, y + 6); g.rotate(P.penche * .6); g.drawImage(GUI.der, -w * GUI.m.ax / GUI.m.w, -h, w, h); g.restore(); }
    for (const [n, dx, d] of TAS) { const c = (T + d * 1.7) % 4.3 < .13, nom = n + (tete || (c ? "-cligne" : "")), im = I[nom], l = (p ? Math.min(taille, 285) : taille) * .33, ht = l * im.height / im.width, s = Math.sin(GUI.ph + d); g.save(); g.translate(x + Math.sign(dx) * Math.min(Math.abs(dx) * taille, p ? 143 : 1e9), y + 10 - Math.abs(s) * GUI.amp * taille); g.rotate(s * .06); g.drawImage(net(nom, l), -l / 2, -ht, l, ht); g.restore(); }
  }
  function pitou(geste, { fois = 0, apres = "repos" } = {}) { if (DA.bonbons) { if (P.geste !== geste) P.t = 0; Object.assign(P, { geste, fois, apres }); return; } if (P.geste === geste && !P.cible) { P.fois = fois; P.apres = apres; return; } G[geste].charger(); G[geste].avance(0); P.cible = { geste, fois, apres }; if (!P.bond) P.bond = .001; }
  const numero = () => { const s = SUITES[P.geste], i = Math.floor(P.t * G[P.geste].ips); return s ? s[i % s.length] : i % G[P.geste].n; };
  function vivrePitou(dt) {
    if (DA.bonbons) return vivreGuimauve(dt);
    P.t += dt; const q = G[P.geste], lon = (SUITES[P.geste] || q.im).length / q.ips;
    if (P.fois && !P.cible && P.t >= lon * P.fois) pitou(P.apres);
    if (P.bond) { const av = P.bond; P.bond += dt / .24; if (av < .5 && P.bond >= .5 && P.cible) { if (G[P.cible.geste].image((SUITES[P.cible.geste] || [0])[0])) { const v = P.geste; Object.assign(P, P.cible, { t: 0, cible: null }); if (v !== P.geste) G[v].vider(); } else { G[P.cible.geste].avance(0); P.bond = .49; } } if (P.bond >= 1) P.bond = P.cible ? .001 : 0; }
    G[P.geste].avance(numero());
  }
  function dessinerPitou(x, y, taille) { // taille : du cratère aux pieds, la même pour tous les gestes
    if (DA.bonbons) return dessinerGuimauve(x, y, taille);
    const q = G[P.geste], i = numero(), b = q.image(i); if (!b) return; const e = taille / q.taille, saut = -Math.sin(Math.min(1, P.bond) * Math.PI) * 26;
    g.save(); g.translate(x, y + saut); g.rotate(P.penche); g.drawImage(b, -q.px * e, -q.py * e, q.w * e, q.h * e); g.restore();
    const [a, c] = q.cr[q.derI || 0], ax = (a - q.px) * e, ay = (c - q.py) * e, co = Math.cos(P.penche), si = Math.sin(P.penche); P.cx = x + ax * co - ay * si; P.cy = y + saut + ax * si + ay * co;
  }

  // ---------- décor ----------
  let devant = 0, decorLa = "";
  async function decor(m, k) {
    const d = MONDES[m].decors[k % MONDES[m].decors.length]; if (decorLa === d.f) return; decorLa = d.f; const i = $("d" + (1 - devant)); i.src = "assets/mondes/" + d.f + ".webp"; try { await i.decode(); } catch (e) { /* l'image arrive quand même */ }
    if (decorLa !== d.f) return; i.classList.add("la"); $("d" + devant).classList.remove("la"); devant = 1 - devant; document.body.style.background = d.c; vie(MONDES[m].vie);
  }
  let V = [], genre = "", leger = false;
  const al = (a, b) => a + Math.random() * (b - a);
  function vie(n) { // quelques éléments dessinés, lents
    genre = n; if (!leger) envol(n); else B4 = []; const nb = leger ? 3 : { nuage: 3, "nuage-nuit": 3, flocon: 12, petale: 8, braise: 8, etoile: 9 }[n] || 0;
    V = Array.from({ length: nb }, (_, i) => n.startsWith("nuage") ? { n: (n === "nuage" ? "nuage" : "nuit") + i, x: al(0, L), y: HAUT + 60 + i * 190 + al(-30, 30), w: al(210, 300), vx: al(9, 17) * (i % 2 ? 1 : -1), vy: 0, r: 0, vr: 0 }
      : { n: n === "flocon" ? "flocon" + i % 3 : n === "petale" ? "petale" + i % 3 : n, x: al(0, L), y: al(0, H), w: n === "etoile" ? al(20, 36) : al(24, 42), vx: al(-10, 10), vy: n === "braise" ? -al(34, 70) : n === "etoile" ? -al(6, 14) : al(34, 66), r: al(0, 6), vr: al(-.7, .7), ph: al(0, 6) });
  }
  let B4 = []; const envol = n => { B4 = DA.ciel && n.startsWith("nuage") ? [0, 1].map(i => ({ n: "ballon" + Math.floor(Math.random() * 4), x: i ? al(560, 700) : al(80, 220), y: al(300, 1200) + i * 320, w: al(84, 120), v: al(11, 17), ph: al(0, 6) })) : []; };
  function dessinerVie(dt) {
    for (const b of B4) { b.y -= b.v * dt; if (b.y < -b.w) { b.y = H + b.w; b.n = "ballon" + Math.floor(Math.random() * 4); } pose(b.n, b.x + Math.sin(T * .35 + b.ph) * 26, b.y, b.w, Math.sin(T * .7 + b.ph) * .05); }
    for (const v of V) { v.x += v.vx * dt; v.y += v.vy * dt; v.r += v.vr * dt; const m = v.w; if (v.x < -m) v.x = L + m; if (v.x > L + m) v.x = -m; if (v.y < -m) v.y = H + m; if (v.y > H + m) v.y = -m; pose(v.n, v.x + (v.ph ? Math.sin(T * .8 + v.ph) * 16 : 0), v.y, v.w, v.r); }
  }

  // ---------- partie ----------
  const sauve = (() => { try { return JSON.parse(localStorage.getItem("demo-montgolfia")) || {}; } catch (e) { return {}; } })(); sauve.etoiles = sauve.etoiles || {};
  const garder = () => { try { localStorage.setItem("demo-montgolfia", JSON.stringify(sauve)); } catch (e) { /* navigation privée */ } };
  const C = 94, GX = (L - N * C) / 2, cx = c => GX + (c + .5) * C, cy = r => GY() + (r + .5) * C;
  const piedsY = () => H - 104, taille = () => Math.min(345, 262 + (H - MINI) * .3), GY = () => HAUT + 14 + Math.max(0, piedsY() - taille() - (HAUT + 14 + N * C) - 56) * .5; // la grille se centre entre le bandeau et Pitou
  let p = null, niv = 0, etat = "accueil", T = 0, eclats = [], textes = [], vols = [], effets = [], scoreV = 0, scoreA = 0, finT = 0, annonce = null, chargeV = 0;
  let S = new Map(), file = [], ph = null, pt = 0, reste = [], oisif = 0, conseil = null, choix = null, arme = null, penV = 0, sommet = 0; // S : les pièces à l'écran
  const calme = () => !!p && !p.fini && !ph && !file.length;

  let mondeLa = -1;
  function commencer(n) {
    if (Vies.n <= 0) return plusDeVies();
    niv = n; p = new Partie(n, COUPS[n - 1][0], Date.now() & 0xffffff, COUPS[n - 1][3]); p.seuils = COUPS[n - 1]; eclats = []; textes = []; vols = []; effets = []; scoreV = scoreA = 0; finT = 0; annonce = null; chargeV = 0; oisif = 0; conseil = choix = arme = null; penV = 0; fond = null;
    S = new Map(); file = []; ph = null; reste = p.buts.map(b => b.n); const arrivee = []; p.chaqueCase((r, c, q) => { S.set(q.id, { ...q, r: r - 9 - (7 - r) * .35, c, z: 1 }); arrivee.push({ p: { ...q }, c, de: r - 9 - (7 - r) * .35, a: r }); }); jouer([{ type: "chute", chutes: arrivee }]);
    const m = mondeDe(n); Son.couperFanfare(); Son.musique(m); if (m !== mondeLa) { if (mondeLa >= 0) Son.monde(); mondeLa = m; } decor(m, Math.floor((n - debutMonde(m)) * MONDES[m].decors.length / PAR_MONDE)); sauve.dernier = n; garder(); ecran("jeu"); pitou("repos"); lecon(n);
  }

  // ---------- niveaux tutoriels : une fenêtre explique, puis le bon geste est montré et attendu ----------
  const LECONS = {
    a: ["Bienvenue !", [0, ""], "Glisse une gemme vers sa voisine. Trois pareilles alignées éclatent !", "Glisse la gemme comme ça"], h: ["Comètes", [0, "h"], "Aligne quatre gemmes : tu gagnes une gemme à flammes. Déplace-la : elle vide toute une ligne.", "Alignes-en quatre !"],
    p: ["La braise", [3, "p"], "Forme un carré de quatre : déplace la gemme obtenue, une braise s’envole vers un objectif.", "Forme un carré !"], b: ["Explosion", [4, "b"], "Aligne cinq gemmes en L ou en T. Déplace la gemme obtenue : tout explose autour.", "Forme un L !"],
    arc: ["Arc-en-ciel", [ARC, ""], "Aligne cinq gemmes : échange cette boule avec une gemme, toute sa couleur éclate.", "Alignes-en cinq !"], pierre: ["Les pierres", [PIERRE, ""], "Aligne des gemmes juste à côté d’une pierre pour la casser."],
    jauge: ["Éruption !", "pitou-mini", "Chaque gemme éclatée remplit la jauge de Pitou. Quand il est rouge, touche-le !", "Touche Pitou !"], oeuf: ["Les œufs", [OEUF, ""], "Fais éclater les gemmes sous les œufs pour les faire descendre tout en bas."],
    marteau: ["Marteau", "marteau", "Nouveau bonus ! Il casse la case que tu touches. En voilà deux.", "Touche le marteau"], eruption: ["Éruption", "pitou-mini", "Nouveau bonus ! Il remplit d’un coup la jauge de Pitou. En voilà deux.", "Touche le petit Pitou"], coups: ["5 coups", "lave", "Nouveau bonus ! Cinq coups de plus dans la partie. En voilà deux.", "Touche le bonus + 5"],
    melange: ["Mélanges", [ARC, ""], "Échange deux gemmes à pouvoir côte à côte : leurs pouvoirs s’ajoutent !", "Échange ces deux gemmes"], arcbonus: ["Arc-en-ciel", "arc", "Nouveau bonus ! Il change une gemme en boule arc-en-ciel. En voilà deux.", "Ouvre la sacoche"], comete: ["Comète", [0, "h"], "Nouveau bonus ! Il donne des flammes à une gemme. En voilà deux, dans ta sacoche.", "Ouvre la sacoche"], ballon: ["Braise", [3, "p"], "Nouveau bonus ! Il met une braise sur une gemme. En voilà deux, dans ta sacoche.", "Ouvre la sacoche"],
    explosion: ["Explosion", [1, "b"], "Nouveau bonus ! Il change une gemme en explosion. En voilà deux, dans ta sacoche.", "Ouvre la sacoche"], echange: ["Échange", "ui/btn-spin", "Nouveau bonus ! Il échange deux voisins, même sans alignement. En voilà deux, dans ta sacoche.", "Ouvre la sacoche"], trou: ["Les trous", "trou", "Certaines grilles ont des trous. Les gemmes passent derrière et tombent plus bas."], dure: ["Pierre dure", [PIERRE, "", 2], "La pierre grise se casse en deux fois : une fissure, puis elle éclate."],
  };
  let guide = null; // { coup } : échange attendu ; { bonus } : bonus attendu ; { pitou } : toucher Pitou
  function dessinTrou() { // une petite grille percée, avec les vraies pièces
    const c = document.createElement("canvas"), g0 = g, u = 78; c.width = c.height = Math.ceil(u * 3 * ech); c.className = "piece"; c.setAttribute("aria-label", "grille à trous"); g = c.getContext("2d"); g.scale(ech, ech);
    for (let i = 0; i < 9; i++) if (i !== 4) { const x = i % 3 * u, y = Math.floor(i / 3) * u; boite(x + 3, y + 3, u - 6, u - 6, 14, DA.cases[1 + i % 2], ENCRE, 4); dessinerPiece({ k: [0, 3, 1, 2, 0, 4, 1, 0, 3][i], s: "", id: 0, pv: 0 }, x + u / 2, y + u / 2, 1, u * .86); } g = g0; return c;
  }
  function cadeaux() { // les bonus des tutoriels déjà passés (ordre changé le 26/12/2026) sont offerts quand même
    sauve.dons = sauve.dons || {}; let n = 0; for (const b of VIES.bonus) if (sauve.etoiles[b.niveau] && !sauve.dons[b.id]) { sauve.dons[b.id] = 1; Bonus.ajouter(b.id, 2); n++; } if (n) garder();
  }
  function lecon(n) {
    const don = VIES.bonus.find(b => b.niveau === n); if (don) { sauve.dons = sauve.dons || {}; sauve.dons[don.id] = 1; garder(); if (Bonus.n(don.id) < 2) Bonus.ajouter(don.id, 2 - Bonus.n(don.id)); }
    guide = null; const t = TUTOS[n]; if (!t || sauve.etoiles[n] || JEU.sansTuto) return; const [nom, d, texteL, bande] = LECONS[t.nom], id = t.nom === "arcbonus" ? "arc" : t.nom, i = VIES.bonus.findIndex(b => b.id === id && b.niveau === n);
    sauve.dons = sauve.dons || {}; if (i >= 0 && !sauve.dons[id]) { sauve.dons[id] = 1; garder(); Bonus.ajouter(id, 2); }
    guide = t.coup ? { coup: p.guide, bande } : i >= 0 && Bonus.n(id) ? { bonus: i, bande } : t.nom === "jauge" ? { pitou: 1, bande } : null;
    const x = bloc("lecon"); x.append(d === "trou" ? dessinTrou() : typeof d === "string" ? signe(VIES.bonus[i] || { image: d }) : t.nom === "melange" ? dessinSpeciales([[0, "h"], [4, "b"]]) : dessinSpeciales([d]), bloc("", texteL)); if (t.nom === "melange") x.classList.add("deuxp"); fenetre(nom, x, { grand: ["Compris !", () => ecran("jeu")] });
  }
  const ouvert = b => (dispo() >= b.niveau || Bonus.recu(b.id)) && (!p || b.id !== "eruption" || p.jauge); // bonus débloqué ?
  const gains = {}; const titreGain = t => gains[t] || (gains[t] = titre(t, 100 / (window.devicePixelRatio || 1) * ech * 1.3));
  const annoncer = (t, rang) => { if (rang <= sommet) return; sommet = rang; annonce = { i: titreGain(t), t: 0 }; Son.bravo(); if (P.geste === "repos" || P.geste === "espoir") pitou("sourire", { fois: 1 }); };
  function humeur() { if (p.fini || P.cible) return; if (p.charge >= 1) { if (P.geste !== "rouge") pitou("rouge", { apres: "rouge" }); } else if (p.coups <= 3 && P.geste === "repos") pitou("espoir", { apres: "espoir" }); }

  // Le moteur donne la liste des phases ; l'écran les joue l'une après l'autre
  function jouer(l) { file.push(...l); if (!ph) suivante(); }
  function suivante() {
    ph = file.shift() || null; pt = 0; if (!ph) { if (p) { scoreA = p.score; oisif = 0; } return; }
    if (ph.type === "echange") { ph.dur = ph.refus ? .3 : .17; ph.refus ? Son.refus() : Son.echange(); }
    else if (ph.type === "chute") { ph.dur = 0; for (const x of ph.chutes) { let s = S.get(x.p.id); if (!s) S.set(x.p.id, s = { ...x.p, c: x.c, z: 1 }); s.r = x.de; x.tf = Math.sqrt(2 * (x.a - x.de) / 62); ph.dur = Math.max(ph.dur, x.tf); } }
    else if (ph.type === "melange") { ph.dur = .55; for (const x of ph.places) { const s = S.get(x.p.id); x.r0 = s.r; x.c0 = s.c; } annonce = { i: titreGain("Mélange !"), t: 0 }; Son.pose(); }
    else { // casse
      let f = .02; for (const e of [...ph.eclats, ...ph.fissures, ...ph.change]) f = Math.max(f, e.t); ph.dur = f + (ph.crees.length ? .2 : .12); ph.fait = new Set(); effets.push(...ph.effets.map(e => ({ ...e, a: -e.t })));
      if (ph.eclats.some(e => e.k < 6) && !ph.effets.some(e => e.type === "lave")) Son.combinaison(ph.eclats.length, ph.suite);
      if (ph.bonus) { if (!p.bravo) { p.bravo = 1; sommet = 0; annoncer("Bravo !", 9); } } else if (ph.suite >= 6) annoncer("Énorme !", 3); else if (ph.suite >= 4 || ph.eclats.length >= 26) annoncer("Génial !", 2); else if (ph.suite >= 3 || ph.eclats.length >= 14) annoncer("Super !", 1);
      const g1 = ph.eclats.filter(e => !e.vers || (e.r === e.vers[0] && e.c === e.vers[1])), m = g1.length ? g1 : ph.eclats; if (ph.points && m.length) { const moy = k => m.reduce((a, e) => a + e[k], 0) / m.length; ph.texte = { t: "+" + ph.points.toLocaleString("fr-FR"), x: Math.max(90, Math.min(L - 90, cx(moy("c")))), y: cy(moy("r")) - 34, s: ph.points >= 1000 ? 70 : 50, coul: ph.suite > 1 ? "#ffe14a" : "#fff", a: 0 }; }
    }
  }
  const lisse = k => k * k * (3 - 2 * k);
  function avancer(dt) {
    if (!ph) return; pt += dt;
    if (ph.type === "echange") { const k = Math.min(1, pt / ph.dur), f = ph.refus ? (k < 1 ? Math.sin(k * Math.PI) * .55 : 0) : lisse(k), { a, b } = ph, A = S.get(a.id), B = S.get(b.id); A.r = a.r + (b.r - a.r) * f; A.c = a.c + (b.c - a.c) * f; B.r = b.r + (a.r - b.r) * f; B.c = b.c + (a.c - b.c) * f; }
    else if (ph.type === "chute") { let n = 0; for (const x of ph.chutes) { const s = S.get(x.p.id); if (pt < x.tf) s.r = Math.min(x.a, x.de + 31 * pt * pt); else { s.r = x.a; if (!x.pose) { x.pose = 1; s.saut = .16; n++; } } } if (n) Son.pose(); }
    else if (ph.type === "melange") { const k = lisse(Math.min(1, pt / ph.dur)); for (const x of ph.places) { const s = S.get(x.p.id); s.r = x.r0 + (x.r - x.r0) * k; s.c = x.c0 + (x.c - x.c0) * k; if (k >= .5) { s.k = x.p.k; s.s = x.p.s; } } }
    else casser();
    if (pt >= ph.dur) { if (ph.type === "casse") { if (ph.texte) textes.push(ph.texte); scoreA += ph.points; } suivante(); }
  }
  function casser() {
    ph.change.forEach((x, i) => { if (pt >= x.t && !ph.fait.has("s" + i)) { ph.fait.add("s" + i); const s = S.get(x.id); if (s) { s.s = x.s; if (x.k !== undefined) { s.k = x.k; Son.speciale(); } s.pop = .2; } Son.eclat(); } });
    ph.fissures.forEach((x, i) => { if (pt >= x.t && !ph.fait.has("f" + i)) { ph.fait.add("f" + i); const s = S.get(x.id); s.pv = 1; s.choc = .3; eclats.push({ x: cx(x.c), y: cy(x.r), t: 0, w: C * 1.3 }); Son.pose(); } });
    ph.eclats.forEach((e, i) => {
      const s = S.get(e.id); if (!s || pt < e.t) return;
      if (e.vers) { s.rit = 1; const k = Math.min(1, (pt - e.t) / .13); s.r = e.r + (e.vers[0] - e.r) * k; s.c = e.c + (e.vers[1] - e.c) * k; if (k < 1) return; } // les gemmes se rejoignent pour créer la spéciale
      S.delete(e.id); s.rit = 1; if (e.but !== undefined) { const [x, y] = lieuBut(e.but); vols.push({ q: s, b: e.but, x0: cx(s.c), y0: cy(s.r), x, y, t: -vols.length * .012 }); } if (e.k === OEUF) Son.oeuf();
      if (!e.vers) { eclats.push({ x: cx(e.c), y: cy(e.r), t: 0, w: C * (e.k === PIERRE ? 1.6 : 1.35), rot: i }); if (e.t > .02) Son.eclat(); }
    });
    if (pt >= .13 || !ph.eclats.some(e => e.vers)) for (const x of ph.crees) if (!S.has(x.p.id)) { S.set(x.p.id, { ...x.p, r: x.r, c: x.c, z: 1, pop: .2 }); Son.speciale(); }
  }
  function echanger(r1, c1, r2, c2) {
    if (arme === "echange" && calme()) { choix = null; const e = p.echangeLibre(r1, c1, r2, c2); if (!e) return; arme = null; utiliser("echange", e); return; }
    if (!calme() || p.coups <= 0) return; if (guide) { const m = guide.coup, a = [r1, c1, r2, c2]; if (!m || !(m.every((v, i) => v === a[i]) || (m[0] === r2 && m[1] === c2 && m[2] === r1 && m[3] === c1))) { choix = null; return; } guide = null; } choix = null; oisif = 0; conseil = null; if (r2 < 0 || c2 < 0 || r2 >= N || c2 >= N) return; const e = p.echanger(r1, c1, r2, c2); if (!e) return; if (e.refus) { jouer(e.phases); return; }
    sommet = 0; penV = (c2 - 3.5) / 3.5 * .06; if (e.combi) annoncer("Super !", 1); jouer(e.phases); if (e.pleine) { Son.pleine(); pitou("rouge", { apres: "rouge" }); }
  }
  function eruption() {
    if (!calme() || p.charge < 1 || (guide && !guide.pitou)) return; guide = null; const e = p.eruption(); if (!e) return; choix = null; conseil = null; sommet = 0; pitou("joie", { fois: 1, apres: "repos" }); Son.eruption(); Son.boules(); jouer(e.phases);
  }

  // ---------- bonus : deux de chaque côté de Pitou, au-dessus des panneaux ----------
  const lieuBonus = i => [[54, 0], [154, 0], [L - 154, 0], [L - 54, 0]][i].map((v, k) => k ? H - 338 : v);
  const RAPIDES = 3, place = i => Math.min(i, RAPIDES), visible = i => i < RAPIDES ? ouvert(VIES.bonus[i]) : VIES.bonus.slice(RAPIDES).some(ouvert); // trois bonus sous le doigt, les autres dans la sacoche
  const bonusIci = ([x, y]) => [0, 1, 2, 3].find(i => { if (!visible(i)) return false; const [a, c] = lieuBonus(i); return Math.abs(x - a) < 50 && Math.abs(y - c) < 50; }) ?? -1;
  function utiliser(k, e) { guide = null; Bonus.prendre(k); choix = conseil = null; oisif = 0; sommet = 0; jouer(e.phases); if (e.pleine) { Son.pleine(); pitou("rouge", { apres: "rouge" }); } }
  function toucherBonus(i) {
    if (!calme() || (guide && (guide.bonus === undefined || place(guide.bonus) !== i))) return; choix = null; if (arme) { const meme = place(VIES.bonus.findIndex(b => b.id === arme)) === i; arme = null; if (meme) return; }
    Son.clic(); i === RAPIDES ? sacoche() : prendreBonus(VIES.bonus[i]);
  }
  function prendreBonus(b) {
    if (!Bonus.n(b.id)) { Son.pause(true); acheterBonus(b, () => { Son.pause(false); ecran("jeu"); }); return; }
    if (b.id === "coups") { utiliser("coups", p.ajouterCoups(5)); annonce = { i: titreGain("+ 5 coups"), t: 0 }; Son.bravo(); }
    else if (b.id === "eruption") { if (p.charge < 1) { p.charge = 1; p.joues++; guide = null; Bonus.prendre("eruption"); Son.pleine(); pitou("rouge", { apres: "rouge" }); } }
    else arme = b.id;
  }
  function sacoche() { // tous les autres bonus, à choisir d'un doigt
    const d = bloc("sacoche"); VIES.bonus.slice(RAPIDES).forEach((b, k) => { const o = ouvert(b), n = Bonus.n(b.id), x = document.createElement("button"); x.className = "choix" + (o ? "" : " ferme") + (guide && guide.bonus === k + RAPIDES ? " montre" : ""); x.setAttribute("aria-label", b.nom); x.append(signe(b), bloc("", b.nom), bloc("fois", o ? "x " + n : "Niv. " + b.niveau)); x.onclick = () => { if (!o || (guide && guide.bonus !== k + RAPIDES)) return; ecran("jeu"); prendreBonus(b); }; d.append(x); });
    fenetre("Sacoche", d, { ronds: [["btn-fermer", "Fermer", () => ecran("jeu")]] });
  }
  function frapper([r, c]) { const k = arme, e = k === "marteau" ? p.marteau(r, c) : k === "arc" ? p.changerEnArc(r, c) : p.changerEn(r, c, { comete: "h", ballon: "p", explosion: "b" }[k]); if (!e) return; arme = null; utiliser(k, e); }
  function dessinerBonus() {
    for (let i = 0; i <= RAPIDES; i++) {
      if (!visible(i)) continue; const sac = i === RAPIDES, b = VIES.bonus[i], [x, y0] = lieuBonus(i), y = y0 - (guide && guide.bonus !== undefined && place(guide.bonus) === i && !arme ? Math.abs(Math.sin(T * 4)) * 16 : 0), a = arme && (sac ? VIES.bonus.findIndex(q => q.id === arme) >= RAPIDES : arme === b.id), n = sac ? VIES.bonus.slice(RAPIDES).reduce((t, q) => t + (ouvert(q) ? Bonus.n(q.id) : 0), 0) : Bonus.n(b.id);
      boite(x - 43, y - 43, 86, 86, 24, a ? "#ee4824" : ENCRE, a ? "#ffd23c" : CREME, 5); const nom = sac ? "sacoche" : b.image; pose(nom, x, y - 2, { marteau: 66, lave: DA.ciel ? 58 : 68, "pitou-mini": DA.ciel ? 46 : 70, sacoche: 68 }[nom], a ? Math.sin(T * 5) * .14 : Math.sin(T * 1.4 + i) * .05); if (!sac && b.signe) texte(b.signe, x, y - 2, 36);
      boite(x + 13, y + 15, 38, 38, 19, n ? DA.accent : "#3f9e4d", ENCRE, 4); texte(n ? String(Math.min(99, n)) : "+", x + 32, y + 34, n > 9 ? 24 : 28, "#fff", null);
    }
    if (!arme && guide && guide.bande && calme() && etat === "jeu") { const y = GY() + N * C + 26; boite(62, y - 34, L - 124, 68, 34, CREME); texte(guide.bande, L / 2, y, 34, ENCRE, null); }
    if (arme) { const y = GY() + N * C + 26; boite(62, y - 34, L - 124, 68, 34, CREME); texte(arme === "marteau" ? "Touche la case à casser" : arme === "echange" ? "Échange deux voisins, au choix" : "Touche la gemme à transformer", L / 2, y, 34, ENCRE, null); }
  }

  // ---------- doigt et souris : on glisse une gemme vers sa voisine, ou on touche l'une puis l'autre ----------
  let prise = null;
  const lieu = e => { const b = toile.getBoundingClientRect(); return [(e.clientX - b.left) * L / b.width, (e.clientY - b.top) * H / b.height]; };
  const caseDe = ([x, y]) => { const c = Math.floor((x - GX) / C), r = Math.floor((y - GY()) / C); return p.dedans(r, c) ? [r, c] : null; };
  const mobile = q => { const x = q && p.g[q[0]][q[1]]; return x && x.k !== PIERRE; };
  toile.addEventListener("pointerdown", e => {
    if (etat === "jeu" && p && p.fini === "gagne") { p.vite = 1; return; } // toucher pendant la fête finale l'accélère
    if (etat !== "jeu" || !p || p.fini || prise) return; const q = lieu(e), k = caseDe(q);
    const bo = bonusIci(q); if (bo >= 0 && !k) { toucherBonus(bo); return; } if (arme && calme() && !(arme === "echange" && k)) { if (k) frapper(k); else arme = null; return; }
    if (!k) { choix = null; if (q[1] > GY() + N * C && Math.abs(q[0] - L / 2) < 200) eruption(); return; } if (!calme()) return;
    if (choix && Math.abs(choix[0] - k[0]) + Math.abs(choix[1] - k[1]) === 1) { const v = choix; echanger(v[0], v[1], k[0], k[1]); return; }
    if (!mobile(k)) { choix = null; return; } prise = { id: e.pointerId, k, q, deja: choix && choix[0] === k[0] && choix[1] === k[1] }; choix = k; oisif = 0; conseil = null; try { toile.setPointerCapture(e.pointerId); } catch (x) { /* pointeur déjà parti */ }
  });
  toile.addEventListener("pointermove", e => {
    if (!prise || e.pointerId !== prise.id) return; const q = lieu(e), dx = q[0] - prise.q[0], dy = q[1] - prise.q[1]; if (Math.max(Math.abs(dx), Math.abs(dy)) < C * .34) return;
    const [r, c] = prise.k; prise = null; choix = null; if (etat === "jeu") Math.abs(dx) > Math.abs(dy) ? echanger(r, c, r, c + Math.sign(dx)) : echanger(r, c, r + Math.sign(dy), c);
  });
  const lacher = e => { if (!prise || e.pointerId !== prise.id) return; if (prise.deja) choix = null; prise = null; };
  toile.addEventListener("pointerup", lacher); toile.addEventListener("pointercancel", e => { lacher(e); choix = null; });
  document.addEventListener("contextmenu", e => e.preventDefault());

  // ---------- dessin ----------
  const LARGE = DA.ciel ? { 0: .9, 1: .84, 2: .86, 3: .82, 4: .9, 5: .67, [ARC]: .78, [PIERRE]: .76, [OEUF]: .86 } : DA.bonbons ? { 0: .88, 1: .97, 2: .82, 3: .93, 4: .84, 5: .74, [ARC]: .92, [PIERRE]: .86, [OEUF]: .8 } : { 0: .9, 1: .84, 2: .67, 3: .69, 4: .88, 5: .94, [ARC]: .97, [PIERRE]: .92, [OEUF]: .73 }, nomDe = q => q.k < 6 ? "g" + q.k + (!DA.bonbons ? "" : q.rit ? "-joie" : (T + q.id * 1.37) % 5.9 < .14 ? "-cligne" : "") : q.k === ARC ? "arc" : q.k === OEUF ? "oeuf" : q.pv > 1 ? "pierre2" : "pierre1";
  function dessinerPiece(q, x, y, z = 1, w = C) { // les spéciales : flammes du côté où partent les comètes, ou anneau de lave
    let k = 1; const b = Math.sin(T * 1.6 + q.id * 1.7) * .05;
    if (q.s === "h" || q.s === "v") { const d = w * (.37 + Math.sin(T * 5 + q.id) * .018) * z; if (q.s === "h") { pose("flamme", x - d, y, w * .36, -Math.PI / 2, z); pose("flamme", x + d, y, w * .36, Math.PI / 2, z); } else { pose("flamme", x, y - d, w * .36, 0, z); pose("flamme", x, y + d, w * .36, Math.PI, z); } k = .78; }
    else if (q.s === "p") { pose("poche", x, y - Math.sin(T * 3 + q.id) * w * .02, w * .98, 0, z); k = .62; y += w * .06 * z; }
    else if (q.s === "b") { pose("anneau", x, y, w * 1.2, T * .5 + q.id, z); k = .72; }
    pose(nomDe(q), x, y, w * LARGE[q.k] * k, q.k === ARC ? T * .6 : b, z);
  }
  let fond = null; // la grille, dessinée une fois par niveau
  function dessinerFond() {
    if (!fond || fond.e !== ech) {
      const m = 14, w = N * C + 2 * m, c = document.createElement("canvas"), d = document.createElement("canvas"); c.width = c.height = d.width = d.height = Math.ceil(w * ech); const x = c.getContext("2d"), y = d.getContext("2d"); x.scale(ech, ech); y.scale(ech, ech); x.translate(m, m); y.translate(m, m);
      const tout = (a, b, r) => { a.beginPath(); p.chaqueCase((i, j) => a.roundRect(j * C - b, i * C - b, C + 2 * b, C + 2 * b, r)); a.fill(); }; x.fillStyle = ENCRE; tout(x, 13, 22); x.fillStyle = DA.accent; tout(x, 9, 18); x.fillStyle = ENCRE; tout(x, 4, 12);
      x.globalCompositeOperation = "destination-out"; tout(x, 0, 6); x.globalCompositeOperation = "source-over"; y.fillStyle = DA.cases[0]; tout(y, 0, 6); p.chaqueCase((i, j) => { y.fillStyle = (i + j) % 2 ? DA.cases[1] : DA.cases[2]; y.beginPath(); y.roundRect(j * C + 3, i * C + 3, C - 6, C - 6, 16); y.fill(); });
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = .86; x.drawImage(d, 0, 0); fond = { c, e: ech, m, w };
    }
    g.drawImage(fond.c, GX - fond.m, GY() - fond.m, fond.w, fond.w);
  }
  function couper() { g.beginPath(); for (let c = 0; c < N; c++) { const R = p.cols[c]; for (let i = 0; i < R.length;) { let j = i; while (j + 1 < R.length && R[j + 1] === R[j] + 1) j++; g.rect(GX + c * C, GY() + R[i] * C, C, (j - i + 1) * C); i = j + 1; } } g.clip(); }
  function dessinerGrille(dt) {
    dessinerFond(); if (choix) { g.lineWidth = 7; g.strokeStyle = CREME; g.beginPath(); g.roundRect(GX + choix[1] * C + 4, GY() + choix[0] * C + 4, C - 8, C - 8, 16); g.stroke(); }
    let nudge = 0; if (calme() && etat === "jeu" && p.coups > 0) { oisif += dt; if (guide) { conseil = guide.coup || null; if (conseil) { nudge = Math.sin(T * 4) ** 2 * .3; g.lineWidth = 7; g.strokeStyle = CREME; for (const k of [0, 2]) { g.beginPath(); g.roundRect(GX + conseil[k + 1] * C + 4, GY() + conseil[k] * C + 4, C - 8, C - 8, 16); g.stroke(); } } } else if (oisif > 5) { if (!conseil) { const l = p.possibles(); conseil = l[Math.floor(Math.random() * l.length)] || null; } const t = (oisif - 5) % 4; if (t < 1.4) nudge = Math.sin(t / .7 * Math.PI) ** 2 * .13; } }
    const chute = ph && (ph.type === "chute"); if (chute) { g.save(); couper(); }
    let ha = null, hb = null; if (nudge && conseil) { ha = p.g[conseil[0]][conseil[1]].id; hb = p.g[conseil[2]][conseil[3]].id; }
    for (const s of S.values()) {
      let r = s.r, c = s.c, z = s.z; if (s.saut > 0) { s.saut -= dt; r -= Math.sin(Math.max(0, s.saut) / .16 * Math.PI) * .07; } if (s.pop > 0) { s.pop -= dt; z = 1 + Math.sin(Math.max(0, s.pop) / .2 * Math.PI) * .22; } if (s.choc > 0) { s.choc -= dt; c += Math.sin(s.choc * 60) * .05 * s.choc / .3; }
      if (s.id === ha) { r += (conseil[2] - conseil[0]) * nudge; c += (conseil[3] - conseil[1]) * nudge; } else if (s.id === hb) { r -= (conseil[2] - conseil[0]) * nudge; c -= (conseil[3] - conseil[1]) * nudge; }
      const y = cy(r); if (y > HAUT - C) dessinerPiece(choix && s.r === choix[0] && s.c === choix[1] || nudge && (s.id === ha || s.id === hb) ? { ...s, rit: 1 } : s, cx(c), y, z);
    }
    if (chute) g.restore();
  }
  function dessinerEffets(dt) {
    for (const e of effets) {
      const av = e.a; e.a += dt; const x = cx(e.c), y = cy(e.r);
      if (e.type === "lave") { const d = e.a + .55; if (d >= 0 && e.a < 0) { if (e.x0 === undefined) { e.x0 = P.cx; e.y0 = P.cy; } const k = d / .55; pose("lave" + (DA.bonbons && e.c % 4 || ""), e.x0 + (x - e.x0) * k, e.y0 + (y - e.y0) * k - Math.sin(k * Math.PI) * 150, C * .95, k * 5); } else if (e.a >= 0) { if (av < 0) Son.bombe(); if (e.a < .3) pose("eclat", x, y, C * 2.7, e.c, Math.min(1, .45 + e.a * 5)); } if (e.a > .3) e.fini = 1; continue; }
      if (e.a < 0) continue; if (av < 0 || !e.vu) { e.vu = 1; e.type === "a" ? Son.arc() : e.type === "b" ? Son.bombe() : Son.comete(); }
      if (e.type === "p") { const k = e.a / .42, [r, c] = e.vers; if (k < 1) pose("poche", x + (cx(c) - x) * lisse(k), y + (cy(r) - y) * lisse(k) - Math.sin(k * Math.PI) * 90, C * .8, k * 6.28); else e.fini = 1; continue; }
      if (e.type === "m") { const k = Math.min(1, e.a / .34); if (e.a < .5) pose("marteau", x + C * .55, y - C * .35, C * 1.25, k < .6 ? k / .6 * .7 : .7 - (k - .6) / .4 * 1.5); else e.fini = 1; if (av < .3 && e.a >= .3) Son.bombe(); continue; }
      if (e.type === "b") { if (e.a < .3) pose("eclat", x, y, C * (e.rayon * 2 + 1.1), e.c, Math.min(1, .4 + e.a * 5)); else e.fini = 1; }
      else if (e.type === "a") { if (e.a < .45) pose("arc", x, y, C, e.a * 9, 1 + Math.sin(e.a / .45 * Math.PI) * .3); e.cibles.forEach(([r, c], i) => { const k = (e.a - i * .018) / .32; if (k > 0 && k < 1) pose("etoile", x + (cx(c) - x) * k, y + (cy(r) - y) * k, C * .5, k * 4); }); if (e.a > 1.2) e.fini = 1; }
      else { const d = e.a / .035 * C; if (d > N * C + C) { e.fini = 1; continue; } g.save(); g.beginPath(); g.rect(0, GY() - 14, L, N * C + 28); g.clip(); for (const s of [-1, 1]) e.type === "h" ? pose("comete", x + s * d, y, C * 1.5, s < 0 ? 0 : Math.PI) : pose("comete", x, y + s * d, C * 1.5, s < 0 ? Math.PI / 2 : -Math.PI / 2); g.restore(); }
    } if (effets.some(e => e.fini)) effets = effets.filter(e => !e.fini);
    for (const e of eclats) { const f = Math.floor(e.t / .05); if (f < 5) pose("pouf" + (f + 1), e.x, e.y, e.w, e.rot || 0); e.t += dt; } eclats = eclats.filter(e => e.t < .25);
  }
  const lieuBut = i => { const n = p.buts.length; return [408 + (i - (n - 1) / 2) * 148 - 36, HAUT / 2 - 4]; };
  function dessinerJeu(dt) {
    if (p.vite) dt *= 3; else if (p.fini === "gagne" && (ph || file.length)) { p.fete = (p.fete || 0) + dt; dt *= Math.min(3, 1 + Math.max(0, p.fete - 3) * .5); } // la fête finale accélère d'elle-même si elle dure
    avancer(dt); const jet = P.geste === "joie"; if (!jet) dessinerPitou(L / 2, piedsY(), taille()); dessinerGrille(dt); penV *= Math.exp(-dt * 1.6); P.penche += (penV - P.penche) * Math.min(1, dt * 8);
    if (jet) dessinerPitou(L / 2, piedsY(), taille()); // la fumée passe derrière la grille, le jet de lave devant
    pose("ui/carte", 104, H - 170, 164); { const t = Math.round(scoreV).toLocaleString("fr-FR"); texte(t, 104, H - 182, t.length > 6 ? 26 : t.length > 5 ? 31 : t.length > 3 ? 38 : 50, "#fff", null); } texte("Score", 104, H - 108, 27, CREME, null);
    pose("ui/carte", L - 104, H - 170, 164); texte(String(p.coups), L - 104, H - 184, 66, p.coups <= 3 ? "#ff6a3c" : "#fff", null); texte(p.coups > 1 ? "coups" : "coup", L - 104, H - 108, 27, CREME, null);
    // jauge d'éruption, à partir de son niveau tutoriel
    if (p.jauge) { chargeV += (p.charge - chargeV) * Math.min(1, dt * 5); const jx = 206, jw = L - 412, jy = H - 84;
    boite(jx, jy, jw, 62, 31, ENCRE, CREME, 6); if (chargeV > .02) { g.save(); g.beginPath(); g.roundRect(jx + 8, jy + 8, jw - 16, 46, 23); g.clip(); g.fillStyle = p.charge >= 1 ? "#ee4824" : DA.accent; g.fillRect(jx + 8, jy + 8, (jw - 16) * chargeV, 46); g.fillStyle = "#ffd23c"; g.fillRect(jx + 8, jy + 8, (jw - 16) * chargeV, 10); g.restore(); }
    texte(p.charge >= 1 && calme() ? "Touche Pitou !" : "Éruption", L / 2, jy + 31, 30); }
    dessinerBonus(); dessinerEffets(dt);
    // bandeau du haut : niveau et objectifs
    g.fillStyle = ENCRE; g.fillRect(0, 0, L, HAUT); g.fillStyle = DA.accent; g.fillRect(0, HAUT - 7, L, 7); scoreV += (scoreA - scoreV) * Math.min(1, dt * 9); if (Math.abs(scoreA - scoreV) < 1) scoreV = scoreA;
    texte("Niveau", 104, 44, 32, CREME, null); texte(String(niv), 104, 90, 54, "#fff", null);
    p.buts.forEach((b, i) => { const [x, y] = lieuBut(i); dessinerPiece({ k: b.t === "c" ? b.k : b.t === "p" ? PIERRE : OEUF, id: i, s: "" }, x, y, 1, 88); if (reste[i] > 0) texte(String(reste[i]), x + 72, y, 50, "#fff", null); else pose("prix", x + 72, y, 60, Math.sin(T * 2 + i) * .1); });
    // gemmes récoltées, en route vers leur compteur
    for (const v of vols) { v.t += dt; const k = Math.max(0, Math.min(1, v.t / .5)), f = k * k; dessinerPiece({ ...v.q, s: "" }, v.x0 + (v.x - v.x0) * f, v.y0 + (v.y - v.y0) * f, 1 - f * .1); if (k >= 1) { v.fini = 1; reste[v.b] = Math.max(p.buts[v.b].reste, reste[v.b] - 1); } } if (vols.some(v => v.fini)) vols = vols.filter(v => !v.fini);
    // textes
    for (const t of textes) { t.a += dt; const z = Math.min(1, t.a / .12); g.save(); g.globalAlpha = Math.min(1, (1 - t.a) * 4); g.translate(t.x, t.y - t.a * 70); g.scale(z, z); texte(t.t, 0, 0, t.s, t.coul); g.restore(); } textes = textes.filter(t => t.a < 1);
    if (annonce) { annonce.t += dt; const a = annonce.t, z = a < .16 ? a / .16 * 1.12 : a < .24 ? 1.12 - (a - .16) * 1.5 : 1, i = annonce.i, w = Math.min(620, i.width * .9 / ech * 1.1), h = w * i.height / i.width; g.save(); g.globalAlpha = Math.max(0, Math.min(1, (1.15 - a) * 6)); g.translate(L / 2, cy(3.5)); g.scale(z, z); g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); if (a >= 1.15) annonce = null; }
    // fin de partie
    if (p.fini === "coups" && !p.abandon && chance()) { if (calmeFin() && etat === "jeu") plusDeCoups(); }
    else if (p.fini && !ph && !file.length && !vols.length && !eclats.length && !effets.length) { if (!finT) { finT = .001; if (p.fini === "gagne") { pitou("danse"); Son.gagne(p.etoiles()); } else { pitou("dort"); Son.rate(); Vies.perdre(); } } finT += dt; if (finT > 1.1 && etat === "jeu") terminer(); }
    else if (calme()) humeur();
  }

  // ---------- écrans ----------
  let sous = "accueil", menuLa = "accueil";
  function ecran(n) { etat = sous = n; for (const i of ["accueil", "mondes", "boutique", "chemin"]) $(i).hidden = i !== n; $("pause").hidden = n !== "jeu"; scene.classList.toggle("enjeu", n === "jeu"); $("fenetre").hidden = true; majVies(); }
  const fermer = () => ecran(sous);
  const bloc = (cl, t) => { const d = document.createElement("div"); d.className = cl; d.textContent = DA.mot(t) || ""; return d; };
  const image = s => { const i = document.createElement("img"); i.src = s.startsWith("mondes/") ? "assets/" + s + ".webp" : DA.img(s); i.alt = ""; i.draggable = false; return i; };
  function plaque(t, f, l, h, cl = "") { const b = document.createElement("button"); b.className = "plaque " + cl; b.append(etiquette(t, h, l)); b.setAttribute("aria-label", t); b.onclick = f; return b; }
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
    const d = bloc("aide"); for (const [i, t] of [["g0", "Glisse une gemme : trois pareilles alignées éclatent."], ["pierre1", "Casse les pierres en alignant juste à côté."], ["oeuf", "Fais descendre les œufs tout en bas."], ["lave", "Pitou devient rouge ? Touche-le : éruption !"]]) { const l = bloc(""); l.append(image(i), bloc("", t)); d.append(l); }
    fenetre("Aide", d, { deux: [["Fermer", fermer], ["Pouvoirs", pouvoirs]] });
  }
  function dessinSpeciales(l) { // les vraies pièces du jeu, côte à côte
    const n = l.length, c = document.createElement("canvas"), g0 = g; c.width = Math.ceil(C * 1.3 * n * ech); c.height = Math.ceil(C * 1.3 * ech); c.className = "piece"; c.setAttribute("aria-label", "gemme spéciale"); g = c.getContext("2d"); g.scale(ech, ech); l.forEach(([k, s, pv], i) => dessinerPiece({ k, s, id: 0, pv: pv || 1 }, C * 1.3 * (i + .5), C * .65)); g = g0; return c;
  }
  const lignes = (cl, l) => { const d = bloc("aide " + cl); for (const [q, t] of l) { const x = bloc(""); x.append(dessinSpeciales(q), bloc("", t)); d.append(x); } return d; };
  function pouvoirs() { fenetre("Pouvoirs", lignes("un", [[[[0, "h"]], "Quatre en ligne : deux comètes vident la ligne."], [[[3, "p"]], "Un carré : une braise vole vers un objectif."], [[[4, "b"]], "En L ou en T : tout explose autour."], [[[ARC, ""]], "Cinq en ligne : elle détruit toute une couleur."], [[[1, "v"]], "Déplace une gemme à pouvoir : elle part aussitôt !"]]), { deux: [["Retour", aide], ["Mélanges", melanges]] }); }
  function melanges() { fenetre("Mélanges", lignes("paire", [[[[0, "h"], [1, "v"]], "Une grande croix"], [[[0, "h"], [4, "b"]], "Trois lignes, trois colonnes"], [[[4, "b"], [1, "b"]], "Énorme explosion"], [[[3, "p"], [4, "b"]], "La braise porte le pouvoir"], [[[ARC, ""], [0, "h"]], "Toute la couleur a le pouvoir"], [[[ARC, ""], [ARC, ""]], "Toute la grille éclate !"]]), { deux: [["Retour", pouvoirs], ["Fermer", fermer]] }); }
  document.addEventListener("click", e => { if (e.target.closest("button")) Son.clic(); });

  const MAXI = NIVEAUX, finMonde = m => (m + 1 < MONDES.length ? debutMonde(m + 1) - 1 : MAXI), parMonde = m => { const l = []; for (let n = debutMonde(m); n <= finMonde(m); n++) l.push(sauve.etoiles[n] || 0); return l; };
  const dispo = () => Math.min(MAXI, 1 + Math.max(0, ...Object.keys(sauve.etoiles).map(Number).filter(n => n <= MAXI && sauve.etoiles[n]))); // le plus haut niveau débloqué
  function accueil() { p = null; menuLa = "accueil"; Son.couperFanfare(); Son.pause(false); decor(0, 0); ecran("accueil"); construireMenu(); pitou("danse", { apres: "danse" }); P.penche = 0; }
  function construireMenu() {
    const u = scene.offsetWidth / L; mettre("logo", ["Démo", 54 * u, 400 * u]); let rang = 0; // les lettres sautent l'une après l'autre, d'un mot à l'autre
    $("logo").prepend(...DA.titre.split("|").map((mot, k, l) => { const n = bloc("nom"); [...mot].forEach((c, i) => { const x = titre(c, (l.length > 1 ? 78 : DA.ciel ? 74 : 81) * u); x.style.animationDelay = rang++ * .09 + "s"; x.style.marginLeft = i ? -2 * u + "px" : 0; x.removeAttribute("role"); n.append(x); }); return n; }));
    $("jouer").querySelector("i").replaceChildren(etiquette("Jouer", (DA.ciel ? 86 : 66) * u, (DA.ciel ? 330 : 262) * u)); $("jouer").querySelector("small").textContent = "Niveau " + dispo();
    $("voir").replaceChildren(etiquette("Carte", (DA.ciel ? 48 : 37) * u, (DA.ciel ? 220 : 188) * u)); $("acheter").replaceChildren(etiquette("Le site", (DA.ciel ? 48 : 37) * u, (DA.ciel ? 220 : 188) * u));
    document.querySelectorAll(".n-pieces").forEach(e => { e.textContent = Bonus.pieces; }); $("n-etoiles").textContent = Object.values(sauve.etoiles).reduce((a, b) => a + b, 0);
  }
  function plusDeVies() { fenetre(["Plus de", "vies !"], [coeurs(1, "coeurs vide"), Object.assign(bloc("prochaine"), {}), bloc("petit", "Une vie revient toutes les heures.")], { grand: ["Boutique", boutiqueVies], ronds: [["btn-menu", "Menu", accueil]] }); pitou("dort"); }

  // Objectifs en images : ce qu'il faut récolter, ou ce qui manque
  function objectifs(l) { const d = bloc("objectifs"); for (const b of l) { const x = bloc(""); x.append(image(b.t === "c" ? "g" + b.k : b.t === "p" ? "pierre1" : "oeuf"), Object.assign(document.createElement("b"), { textContent: b.nb })); d.append(x); } return d; }
  const calmeFin = () => !ph && !file.length && !vols.length && !eclats.length && !effets.length;
  const chance = () => { const b = VIES.bonus.find(b => b.id === "coups"); return ouvert(b) && (Bonus.n("coups") > 0 || Bonus.pieces >= b.pieces); };
  function plusDeCoups() { // comme dans le modèle : une dernière chance avant de perdre une vie
    const b = VIES.bonus.find(b => b.id === "coups"); fenetre(["Plus de", "coups !"], [signe(b), bloc("", "Il te manque :"), objectifs(p.buts.filter(b => b.reste).map(b => ({ ...b, nb: b.reste }))), bloc("petit", Bonus.n("coups") ? "Tu as " + Bonus.n("coups") + " bonus de 5 coups." : "5 coups pour " + b.pieces + " pièces : tu en as " + Bonus.pieces + ".")], { grand: ["+ 5 coups", () => { if (!Bonus.n("coups")) { if (!Bonus.payer(b.pieces)) return; Bonus.ajouter("coups", 1); } ecran("jeu"); utiliser("coups", p.ajouterCoups(5)); pitou("sourire", { fois: 1 }); }], deux: [["Abandonner", () => { p.abandon = true; ecran("jeu"); }]] });
  }
  function terminer() {
    const m = mondeDe(niv), menu = ["btn-menu", "Carte", () => chemin()], encore = ["btn-spin", "Rejouer", () => commencer(niv)];
    if (p.fini === "gagne") {
      const e = p.etoiles(); sauve.etoiles[niv] = Math.max(sauve.etoiles[niv] || 0, e); const der = niv === MAXI; if (!der) sauve.dernier = niv + 1; garder(); Bonus.ajouter("pieces", VIES.gain);
      const x = bloc("prix"); x.setAttribute("aria-label", e + " étoiles sur 3"); for (let i = 0; i < e; i++) { const s = image("prix"); s.style.animationDelay = .15 + i * .22 + "s"; x.append(s); }
      if (der) { fenetre("Bravo !", [x, bloc("gras", "Tu as fini la démo !"), bloc("", "La suite du tour du monde arrive bientôt sur Android.")], { grand: ["Le site", () => { location.href = "../montgolfia.html"; }], ronds: [encore, menu] }); return; }
      const change = dernierDuMonde(niv) && !der;
      fenetre("Gagné !", [x, bloc("points", p.score.toLocaleString("fr-FR")), gainPieces("+ " + VIES.gain + " pièces"), bloc("", change ? "Nouveau monde : " + MONDES[m + 1].nom : p.restant > 1 ? p.restant + " coups en réserve" : "")], { grand: der ? ["Carte", () => chemin()] : ["Suivant", () => chemin(niv)], ronds: [encore, menu] });
    } else {
      const n = Vies.n; fenetre("Raté !", [bloc("", "Plus de coups ! Il manquait :"), objectifs(p.buts.filter(b => b.reste).map(b => ({ ...b, nb: b.reste }))), bloc("gras", "Recommence autant que tu veux !")],
        { grand: n ? ["Rejouer", () => commencer(niv)] : ["Boutique", boutiqueVies], ronds: [["btn-menu", "Carte", () => chemin()]] });
    }
  }

  // ---------- mondes et niveaux ----------
  function listeMondes() {
    p = null; menuLa = ""; Son.couperFanfare(); Son.pause(false); ecran("mondes"); const l = $("liste"); if (!l.childElementCount) MONDES.forEach((w, m) => { const b = document.createElement("button"); b.className = "monde"; let i; if (window.VIGNETTES) { i = bloc("vignette"); i.style.backgroundPosition = `${m % 6 * 20}% ${Math.floor(m / 6) * 20}%`; } else { i = image("mondes/v/" + w.decors[0].f); i.loading = "lazy"; } const s = document.createElement("span"), e = document.createElement("small"); s.append(w.nom, e); b.append(i, s); b.onclick = () => chemin(0, m); l.append(b); });
    MONDES.forEach((w, m) => { const E = parMonde(m); l.children[m].querySelector("small").textContent = debutMonde(m) <= dispo() ? E.reduce((a, b) => a + b, 0) + " / " + E.length * 3 + " étoiles" : "Niveaux " + debutMonde(m) + " à " + finMonde(m); });
  }

  // ---------- le chemin : un décor par monde, on monte de niveau en niveau ----------
  const PAN = 1386, ZONE = PAN * 2, boutons = [], points = []; let vues = null;
  function ou(n) { const m = mondeDe(n), nb = finMonde(m) - debutMonde(m); return { x: 390 + Math.sin(n * .95) * 205, y: m * ZONE + 235 + (n - debutMonde(m)) * (ZONE - 420) / nb }; }
  const placer = (e, x, y) => { e.style.left = `calc(var(--u)*${x.toFixed(1)})`; e.style.bottom = `calc(var(--u)*${y.toFixed(1)})`; };
  function construireChemin() {
    const piste = $("piste"); piste.style.height = `calc(var(--u)*${ZONE * MONDES.length})`;
    vues = new IntersectionObserver(l => { for (const e of l) { const i = e.target.firstChild; if (e.isIntersecting) { if (!i.src) i.src = i.dataset.f; } else if (i.src) i.removeAttribute("src"); } }, { root: $("defile"), rootMargin: "45% 0px" }); // deux ou trois décors en mémoire, pas plus
    const proches = new IntersectionObserver(l => { for (const e of l) e.target.firstChild.hidden = !e.isIntersecting; }, { root: $("defile"), rootMargin: "60% 0px" }), M = []; // les autres mondes ne sont pas affichés du tout
    MONDES.forEach((w, m) => { const e = bloc("tranche"), t = bloc(""); e.style.bottom = `calc(var(--u)*${m * ZONE})`; t.hidden = true; e.append(t); M.push(t); proches.observe(e); piste.append(e); // deux paysages par monde, l'un au-dessus de l'autre
      for (let k = 0; k < 2; k++) { const d = w.decors[k], z = bloc("zone" + (k ? " haute" : "")), i = document.createElement("img"); i.dataset.f = "assets/mondes/" + d.f + ".webp"; i.alt = ""; z.style.background = d.c; z.style.bottom = `calc(var(--u)*${k * PAN})`; i.decoding = "async"; z.append(i); t.append(z); vues.observe(z); }
      const r = bloc("ruban"); r.append(bloc("mot", w.nom)); placer(r, 390, 72); t.append(r); });
    for (let n = 1; n <= MAXI; n++) {
      const o = ou(n), m = mondeDe(n), y0 = m * ZONE; if (n < MAXI) { const q = ou(n + 1); for (const t of mondeDe(n) === mondeDe(n + 1) ? [.31, .44, .57, .7] : []) { const d = bloc("pt"); placer(d, o.x + (q.x - o.x) * t, o.y + (q.y - o.y) * t - y0); points.push([n, d]); M[m].append(d); } }
      const b = document.createElement("button"); b.append(bloc("", String(n)), document.createElement("em")); placer(b, o.x, o.y - y0); b.onclick = () => fiche(n); boutons.push(b); M[m].append(b);
    }
    const a = bloc(""); a.id = "avatar"; a.append(image("pitou-mini")); piste.append(a);
  }
  function chemin(avant = 0, monde = -1) { // avant : niveau qu'on vient de gagner, Pitou en part
    if (!JEU.sansTuto) cadeaux(); p = null; menuLa = ""; Son.couperFanfare(); Son.pause(false); ecran("chemin"); if (!boutons.length) construireChemin(); const max = dispo(), but = avant ? Math.min(MAXI, avant + 1) : max;
    boutons.forEach((b, i) => { const n = i + 1, e = sauve.etoiles[n] || 0; b.className = "pas " + (n > max ? "ferme" : n === max && !e ? "suite" : "fait"); b.setAttribute("aria-label", "Niveau " + n + (n > max ? ", à débloquer" : ", " + e + " étoiles")); const x = b.lastChild; if (x.childElementCount !== e) x.replaceChildren(...Array.from({ length: e }, () => image("prix"))); });
    for (const [n, d] of points) d.classList.toggle("vu", n < max); $("c-etoiles").textContent = Object.values(sauve.etoiles).reduce((a, b) => a + b, 0);
    const a = $("avatar"), d = $("defile"), u = scene.offsetWidth / L, vers = n => { const o = ou(n); placer(a, o.x, o.y + 42); }, centre = y => { d.scrollTop = ZONE * MONDES.length * u - y * u - d.clientHeight * .56; };
    a.style.transition = "none"; vers(avant || max); centre(monde >= 0 ? monde * ZONE + 480 : ou(avant || max).y); void a.offsetWidth; a.style.transition = "";
    if (avant && avant < MAXI) { const moi = ++trajetNo; setTimeout(() => { if (sous !== "chemin" || moi !== trajetNo) return; vers(but); d.scrollTo({ top: ZONE * MONDES.length * u - ou(but).y * u - d.clientHeight * .56, behavior: "smooth" }); Son.bravo(); setTimeout(() => { if (etat === "chemin" && moi === trajetNo) fiche(but); }, 1150); }, 420); } else trajetNo++;
  }
  let trajetNo = 0;
  const NOUVEAU = n => TUTOS[n] && !sauve.etoiles[n] ? "Tutoriel : " + LECONS[TUTOS[n].nom][0].replace(" !", "") : "";
  function fiche(n) {
    if (n > dispo()) { fenetre("Fermé", [Object.assign(image("pierre1"), { className: "gros" }), bloc("", "Gagne le niveau " + dispo() + " pour continuer ton chemin.")], { ronds: [["btn-fermer", "Fermer", fermer]] }); return; }
    const e = sauve.etoiles[n] || 0, x = bloc("prix"); for (let i = 0; i < e; i++) x.append(image("prix"));
    fenetre("Niveau " + n, [bloc("gras", MONDES[mondeDe(n)].nom), ...(e ? [x] : []), objectifs(demande(n, COUPS[n - 1][3]).buts.map(b => ({ ...b, nb: b.n }))), bloc("points", COUPS[n - 1][0] + " coups"), bloc("petit", NOUVEAU(n) || (dernierDuMonde(n) && n > 5 ? "Dernier niveau du monde : plus difficile !" : ""))], { grand: ["Jouer", () => commencer(n)], ronds: [["btn-fermer", "Fermer", fermer]] });
  }

  // ---------- boutique ----------
  const signe = b => { const x = bloc("signe"); x.append(b.piece ? dessinSpeciales([b.piece]) : image(b.image)); if (b.signe) x.append(Object.assign(document.createElement("b"), { textContent: b.signe })); return x; };
  let onglet = "vies"; const boutiqueVies = () => { onglet = "vies"; boutique(); };
  $("o-vies").onclick = boutiqueVies; for (const k of ["bonus", "lots"]) $("o-" + k).onclick = () => { onglet = k; boutique(); };
  function acheterBonus(b, retour) {
    fenetre(b.nom, [signe(b), bloc("", b.texte), bloc("gras", "1 pour " + b.pieces + " pièces"), gainPieces("Tu as " + Bonus.pieces)], { ronds: [["btn-fermer", "Fermer", retour]], deux: [[b.pieces + " pièces", () => {
      if (!Bonus.payer(b.pieces)) { fenetre("Pas assez", [Object.assign(image("piece"), { className: "gros" }), bloc("", "Il te manque " + (b.pieces - Bonus.pieces) + " pièces. Chaque niveau gagné en donne " + VIES.gain + ".")], { grand: ["Retour", () => acheterBonus(b, retour)] }); return; }
      Bonus.ajouter(b.id, 1); Son.bravo(); if (sous === "boutique") boutique(); fenetre("Merci !", [signe(b), bloc("points", "+ 1"), bloc("gras", "Tu en as maintenant " + Bonus.n(b.id) + ".")], { grand: ["Continuer", retour] });
    }]] });
  }
  const prixPieces = n => { const x = bloc("tarif"); x.append(document.createTextNode(n), image("piece")); return x; }, gainPieces = t => { const x = bloc("gain"); x.append(document.createTextNode(t), image("piece")); return x; };
  const contenu = k => { const l = Object.entries(k.contenu).map(([id, n]) => { const x = bloc("objet"); x.append(signe(VIES.bonus.find(b => b.id === id)), bloc("fois", "x " + n)); return x; }); for (const [n, im] of [[k.vies, "ui/coeur"], [k.bourse, "piece"]]) if (n) { const x = bloc("objet"); x.append(signe({ image: im }), bloc("fois", "x " + n)); l.push(x); } return l; };
  function acheterLot(k) {
    const g = bloc("contenu grand"); g.append(...contenu(k)); const recu = () => { for (const id in k.contenu) Bonus.ajouter(id, k.contenu[id]); if (k.bourse) Bonus.ajouter("pieces", k.bourse); if (k.vies) vuVies = Vies.ajouter(k.vies); Son.bravo(); boutique(); const c = bloc("contenu grand"); c.append(...contenu(k)); fenetre("Merci !", [bloc("gras", "Tout est dans ta réserve."), c], { grand: ["Continuer", fermer] }); };
    fenetre("Pack", [bloc("gras", k.nom), g, bloc("", "Tous utilisables tout de suite."), k.pieces ? gainPieces("Tu as " + Bonus.pieces) : bloc("petit", VIES.essai ? "Version d’essai : aucun euro n’est payé." : "")], { deux: [["Annuler", fermer], [k.pieces ? k.pieces + " pièces" : k.prix, async e => {
      if (k.pieces) { if (Bonus.payer(k.pieces)) recu(); else fenetre("Pas assez", [Object.assign(image("piece"), { className: "gros" }), bloc("", "Il te manque " + (k.pieces - Bonus.pieces) + " pièces. Chaque niveau gagné en donne " + VIES.gain + ".")], { grand: ["Retour", () => acheterLot(k)] }); return; }
      e.currentTarget.disabled = true; let ok = false; try { ok = await VIES.payer(k); } catch (x) { ok = false; } if (ok) recu(); else fenetre("Oups !", bloc("", "L’achat n’a pas abouti. Rien n’a été débité."), { deux: [["Fermer", fermer]] });
    }]] });
  }
  function boutique() {
    p = null; menuLa = "boutique"; Son.couperFanfare(); Son.pause(false); decor(0, 3); ecran("boutique"); pitou("espoir", { apres: "espoir" }); P.penche = 0; const u = scene.offsetWidth / L; mettre("t-boutique", ["Boutique", 70 * u, 460 * u]); for (const [k, n] of [["vies", "Vies"], ["bonus", "Bonus"], ["lots", "Packs"]]) { $("o-" + k).replaceChildren(etiquette(n, (DA.ciel ? 40 : 32) * u, 146 * u)); $("o-" + k).classList.toggle("autre", onglet !== k); }
    document.querySelector(".reste").hidden = onglet !== "vies"; $("bourse").hidden = onglet === "vies"; $("packs").scrollTop = 0; $("packs").classList.toggle("defile", onglet !== "vies"); document.querySelectorAll(".n-pieces").forEach(e => { e.textContent = Bonus.pieces; }); $("packs").classList.toggle("grille", onglet === "bonus");
    if (onglet === "bonus") { $("packs").replaceChildren(...VIES.bonus.map(k => { const b = document.createElement("button"); const o = ouvert(k); b.className = "bonus" + (o ? "" : " ferme"); b.setAttribute("aria-label", k.nom); b.append(signe(k), bloc("", k.nom), bloc("fois", o ? "Tu en as " + Bonus.n(k.id) : "Fermé"), o ? prixPieces(k.pieces) : bloc("tarif", "Niv. " + k.niveau)); b.onclick = () => o ? acheterBonus(k, fermer) : fenetre("Fermé", [signe(k), bloc("", "Ce bonus s’ouvre au niveau " + k.niveau + ".")], { ronds: [["btn-fermer", "Fermer", fermer]] }); return b; })); return; }
    if (onglet === "lots") { $("packs").replaceChildren(...VIES.lots.map(k => { const b = document.createElement("button"), c = bloc("contenu"); b.className = "lot"; b.setAttribute("aria-label", k.nom); c.append(...contenu(k)); b.append(bloc("nomlot", k.nom), c, k.pieces ? prixPieces(k.pieces) : bloc("tarif", k.prix)); b.onclick = () => acheterLot(k); return b; })); return; }
    $("packs").replaceChildren(...VIES.packs.map(k => { const b = document.createElement("button"); b.className = "plaque pack"; b.setAttribute("aria-label", k.vies + " vies pour " + k.prix); b.append(coeurs(k.coeurs, "tas t" + k.coeurs), bloc("combien", nbVies(k.vies)), bloc("tarif", k.prix)); b.onclick = () => confirmer(k); return b; }));
  }
  function confirmer(k) {
    fenetre("Acheter", [coeurs(k.coeurs, "tas t" + k.coeurs), bloc("points", nbVies(k.vies)), bloc("gras", k.prix), bloc("petit", VIES.essai ? "Version d’essai : rien n’est payé." : "")], { deux: [["Annuler", fermer], ["Confirmer", async e => {
      e.currentTarget.disabled = true; let ok = false; try { ok = await VIES.payer(k); } catch (x) { ok = false; }
      if (ok) { const n = Vies.ajouter(k.vies); vuVies = n; Son.bravo(); pitou("sourire", { fois: 2, apres: "espoir" }); fenetre("Merci !", [coeurs(k.coeurs, "tas t" + k.coeurs), bloc("points", "+ " + nbVies(k.vies)), bloc("gras", "Tu as maintenant " + nbVies(n) + ".")], { grand: ["Jouer", continuer], ronds: [["btn-fermer", "Fermer", fermer]] }); } else fenetre("Oups !", bloc("", "L’achat n’a pas abouti. Rien n’a été débité."), { ronds: [["btn-fermer", "Fermer", fermer]] });
    }]] });
  }

  const continuer = () => chemin(), entame = () => p && !p.fini && p.joues > 0;
  $("jouer").onclick = continuer; $("voir").onclick = () => chemin(); $("acheter").onclick = () => { location.href = "../montgolfia.html"; }; $("retour").onclick = $("b-retour").onclick = $("c-menu").onclick = accueil; $("aide").onclick = aide;
  $("croix").onclick = () => {
    const partir = () => { location.href = "../montgolfia.html"; }; if (etat !== "jeu" || !p || p.fini || !entame()) return partir();
    prise = choix = arme = null; Son.pause(true); fenetre("Quitter ?", [bloc("gras", "Tes niveaux gagnés sont gardés."), bloc("petit", "Seule la partie en cours sera perdue.")], { deux: [["Continuer", () => { Son.pause(false); ecran("jeu"); }], ["Quitter", partir]] });
  };
  $("son").onclick = () => fenetre("Réglages", reglages(), { ronds: [["btn-fermer", "Fermer", fermer]] });
  const quitter = f => () => { if (entame()) Vies.perdre(); f(); };
  const pauser = () => { if (etat !== "jeu" || !p || p.fini) return; prise = choix = arme = null; Son.pause(true); fenetre("Pause", [bloc("", MONDES[mondeDe(niv)].nom + ", niveau " + niv), reglages(), bloc("petit", entame() ? "" : "")], { grand: ["Reprendre", () => { Son.pause(false); ecran("jeu"); }], ronds: [["btn-spin", "Rejouer", quitter(() => commencer(niv))], ["btn-menu", "Carte", quitter(() => chemin())]] }); };
  $("pause").onclick = pauser; document.addEventListener("visibilitychange", () => { if (document.hidden) pauser(); });

  function retour() { // bouton retour d'Android ; renvoie false quand il faut quitter l'application
    if (etat === "fenetre") { if (sous !== "jeu") fermer(); else if (p && p.fini === "coups" && !p.abandon) { p.abandon = true; ecran("jeu"); } else if (p && !p.fini) { Son.pause(false); ecran("jeu"); } else chemin(); return true; }
    if (etat === "jeu") { if (p && !p.fini) pauser(); return true; } if (etat === "accueil") return false; accueil(); return true;
  }

  // ---------- taille et boucle ----------
  function tailler() {
    const vw = innerWidth, vh = toile.getBoundingClientRect().height || innerHeight, w = Math.min(vw, vh * L / MINI); scene.style.width = w + "px"; dpr = Math.min(window.devicePixelRatio || 1, 2.5); H = Math.max(MINI, L * vh / w);
    const W = Math.round(w * dpr), h = Math.round(vh * dpr); if (toile.width !== W || toile.height !== h) { toile.width = W; toile.height = h; cache.clear(); ecrits.clear(); vus.clear(); chauffe = null; for (const k in gains) delete gains[k]; annonce = null; } ech = W / L; scene.style.setProperty("--u", w / L + "px");
    scene.style.setProperty("--l", w + "px"); scene.style.setProperty("--hh", vh + "px"); mettre("t-mondes", ["Les mondes", 66 * w / L, 480 * w / L]); construireMenu(); if (sous === "boutique" && etat === "boutique") boutique();
  }
  addEventListener("resize", tailler); tailler();
  let avant = performance.now(), avant0 = avant, lente = 0;
  function* aPreparer() {
    for (const w of [1.35, 1.6, 1.3]) for (let i = 1; i < 6; i++) yield () => net("pouf" + i, C * w);
    for (const w of [2.7, 3.1, 5.1]) yield () => net("eclat", C * w);
    for (const [n, w] of [["comete", 1.5], ["lave", .95], ["poche", .8], ["poche", .98], ["flamme", .36], ["anneau", 1.2], ["arc", 1], ["etoile", .5], ["marteau", 1.25], ["ui/carte", 164 / C]]) yield () => net(n, C * w);
    for (const k of [1, .78, .72, .62]) for (let q = 0; q < 6; q++) yield () => net("g" + q, C * LARGE[q] * k);
    for (const k of [ARC, PIERRE, OEUF]) yield () => net(nomDe({ k, pv: 1, id: 0 }), C * LARGE[k]);
    const essai = document.createElement("canvas").getContext("2d"); for (const [z, b] of [[32, 0], [54, 0], [50, 0], [66, 0], [38, 0], [31, 0], [27, 0], [28, 0], [30, 1], [34, 0], [36, 1], [50, 1], [70, 1]]) yield () => ecrire(essai, "Niveau 0123456789 coups +", 100, 50, z, "#fff", b ? ENCRE : null, .2);
    for (const t of ["Super !", "Génial !", "Énorme !", "Bravo !", "Mélange !", "+ 5 coups"]) yield () => titreGain(t);
  }
  function image1(t) {
    const dt = Math.min(.05, Math.max(0, (t - avant) / 1000)); avant = t; T += dt; requestAnimationFrame(image1); if (chauffe === null) chauffe = aPreparer(); if (chauffe) { const q = chauffe.next(); q.done ? chauffe = false : q.value(); } if (etat === "mondes" || sous === "chemin") return;
    g.setTransform(toile.width / L, 0, 0, toile.height / H, 0, 0); g.clearRect(0, 0, L, H); g.imageSmoothingQuality = "medium"; vivrePitou(dt); lente += ((t - avant0 > 24 ? 1 : 0) - lente) * .01; avant0 = t; if (!leger && lente > .6) { leger = true; V = V.filter((_, i) => i % 3 === 0); B4 = []; } dessinerVie(dt);
    if (p) dessinerJeu(etat === "fenetre" && !p.fini ? 0 : dt);
    else if (menuLa === "accueil") { const b = $("jouer").getBoundingClientRect(), t = $("logo").getBoundingClientRect(), ty = toile.getBoundingClientRect(), y = (b.top - ty.top) * H / ty.height + (DA.pitou ? 30 : -12), z = y - (t.bottom - ty.top) * H / ty.height; if (b.height) dessinerPitou(L / 2 + 14, y, Math.max(150, Math.min(400, z * .69))); }
    else if (menuLa === "boutique") { const ty = toile.getBoundingClientRect(), y0 = ($("packs").getBoundingClientRect().bottom - ty.top) * H / ty.height, z = H - 20 - y0; if (z > 190) dessinerPitou(L / 2 + 14, H - 26, Math.min(360, z * .66)); }
  }
  const memoire = () => { // images gardées en mémoire, en Mo (4 octets par point)
    const m = i => (i.naturalWidth || i.width || 0) * (i.naturalHeight || i.height || 0) * 4 / 1e6, t = l => +[...l].reduce((x, y) => x + m(y), 0).toFixed(1); return { pieces: t(Object.values(I)), reduites: t(cache.values()), mascotte: t(Object.values(G).flatMap(q => [...q.bits.values()])), titres: t(Object.values(gains)), page: t(document.querySelectorAll("canvas")), decors: t([...document.querySelectorAll("img")].filter(i => i.src.includes("/mondes/") && i.complete)), reste: t(new Map([...document.querySelectorAll("img")].filter(i => !i.src.includes("/mondes/")).map(i => [i.src, i])).values()) };
  };
  const JEU = window.JEU = { memoire, accord() { let n = 0; p.chaqueCase((r, c, q) => { const s = S.get(q.id); if (s && s.r === r && s.c === c && s.k === q.k && s.s === q.s && s.pv === q.pv) n++; else n -= 999; }); return n === S.size; }, get p() { return p; }, get etat() { return etat; }, P, echanger, eruption, commencer, calme, get S() { return S; }, get arme() { return arme; }, get guide() { return guide; }, lieuBonus, get GY() { return GY(); }, get H() { return H; }, get niv() { return niv; }, accueil, boutique, listeMondes, chemin, dispo, fiche, retour, pauser };
  await G.repos.charger(); await G.danse.charger(); $("attente").remove(); accueil(); requestAnimationFrame(image1);
  for (const n of ["rouge", "joie", "sourire", "espoir", "dort"]) { await new Promise(r => setTimeout(r, 450)); await G[n].charger(); } // un geste après l'autre, sans gêner le jeu
})().catch(e => { document.getElementById("attente").textContent = "Le jeu n’a pas pu se charger : " + e.message; console.error(e); });
