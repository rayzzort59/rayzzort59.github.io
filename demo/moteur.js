// Règles du jeu, sans affichage : utilisé par la page et par l'essai automatique (outils/essai-niveaux.mjs).
(function (racine) {
  "use strict";
  const COLS = 9, L = 780, D = L / COLS, RH = D * 0.866, PLEINE = 20, VUES = 7, LIMITE = 9; // 9 boules par rangée : recul « A » choisi par l'auteur le 26/12/2026 (8 avant)
  const VIDE = -1, ROCHE = 9;

  function hasard(graine) { // tirage reproductible
    let a = graine >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const larg = r => COLS - (r & 1);
  const cx = (r, c) => D / 2 + c * D + (r & 1 ? D / 2 : 0);
  const cy = r => D / 2 + r * RH; // depuis le plafond
  function voisins(r, c) {
    const s = r & 1 ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
    return s.map(([a, b]) => [r + a, c + b]).filter(([a, b]) => a >= 0 && a < PLEINE && b >= 0 && b < larg(a));
  }

  const NIVEAUX = 21, MONDES_NB = 1, ETAPES = 3; // demo : le premier monde
  const debutMonde = m => Math.round(m * NIVEAUX / MONDES_NB) + 1, mondeDe = n => { let m = 0; while (m < MONDES_NB - 1 && debutMonde(m + 1) <= n) m++; return m; };
  const dernierDuMonde = n => n === NIVEAUX || mondeDe(n + 1) !== mondeDe(n);
  const debutEtape = k => Math.round(k * NIVEAUX / (MONDES_NB * ETAPES)) + 1, etapeDe = n => { let k = 0; while (k < MONDES_NB * ETAPES - 1 && debutEtape(k + 1) <= n) k++; return k; };
  const dernierDEtape = n => n === NIVEAUX || etapeDe(n + 1) !== etapeDe(n), difficile = n => n > 5 && dernierDEtape(n) && !DESSINS[n]; // jamais une leçon

  // Formes des grilles. x : distance au milieu (-3,5 à 3,5) ; n : nombre de rangées
  const FORMES = [
    () => 1,
    (r, x, n) => Math.abs(x) <= 4 - Math.max(0, r - (n - 4)),
    (r, x, n, c) => r < 2 || (c + (r & 1)) % 4 !== 3,
    (r, x, n) => r < 2 || Math.abs(x) >= 1.6 - (r > n - 2 ? 1 : 0),
    (r, x, n) => r < 2 || Math.abs(x) + Math.abs(r - n / 2) * Math.min(.7, 4 / n) < 3.7,
    (r, x, n, c) => r < 1 || r % 3 !== 2 || c % 3 === 1,
    (r, x, n) => r < 2 || Math.abs(x) > .9 || r === n - 1,
    (r, x) => r < 1 || Math.abs(x - 1.6 * Math.sin(r * .9)) < 2.2,
    (r, x) => r < 1 || Math.abs(x) > 1.4,
    (r, x) => r < 2 || ((r + 8 - Math.abs(x) * 1.2) % 4) < 2.7,
    (r, x, n, c) => r < 1 || (c + r) % 4 !== 0,
    (r, x, n, c) => r < 2 || Math.sin((c + r * .7) * 1.1) > -.5,
    (r, x, n) => r < 1 || x + 3.6 >= (r - 2) * 5 / n,
    (r, x, n) => r < 1 || 3.6 - x >= (r - 2) * 5 / n,
    (r, x, n) => r < 1 || Math.abs(x) < 1.6 || Math.abs(r - n / 2) < 1.6,
    (r, x, n, c) => r < 1 || (Math.floor(r / 2) + Math.floor(c / 2)) % 2 === 0 || c % 4 === 1,
  ];

  function reglages(n) { // tout monte régulièrement du niveau 1 au niveau 250
    const p = (n - 1) / 249; // meme difficulte que dans le jeu entier
    return { rangs: Math.round((n <= 3 ? 5 : 6) + 9 * p ** .7), couleurs: n <= 8 ? 3 : 4, roches: n < 9 ? 0 : Math.round(1 + 8 * p), groupe: n <= 5 ? .5 : .36 - p * .24, forme: n <= 2 ? 0 : (n * 7 + 3) % FORMES.length };
  }

  // Niveaux tutoriels : grilles dessinées pour montrer un pouvoir (0 à 3 : couleurs, P : pierre, . : vide)
  const DESSINS = {
    2: { g: ["000111222", "00111222", ".0011122.", ".33....."], main: 3, apres: 1 },
    6: { g: ["001122330", "01122330", ".3012013.", ".213021.", "..03120..", "..1203.."], main: 0, apres: 2 },
    9: { g: ["001222100", "P..22..P", "..P222P..", "..P22P..", "...1.1..."], main: 2, apres: 0 }, // les pierres du milieu ne tiennent que par les boules jaunes
    10: { g: ["013201320", ".210312.", "..21032..", "..1320..", "..30213..", "..2130..", "..03120.."], main: 1, apres: 3 },
    14: { g: ["001122330", "33011220", "112233001", "21302130", "031203120"], main: 0, apres: 1 },
    18: { g: ["312003213", "20133102", "000001111", "00001111", "2222.3333"], main: 1, apres: 0 }, // le creux touche les quatre couleurs
  };

  class Partie {
    constructor(n, tirs, graine, v = 0) { // v : version de la grille retenue pour ce niveau
      this.n = n; const R = reglages(n), h = hasard(n * 7919 + 13 + v * 100003); this.r = hasard(graine === undefined ? n * 104729 + 7 : graine);
      this.g = Array.from({ length: PLEINE }, (_, r) => Array(larg(r)).fill(VIDE));
      for (let essai = 0; essai < FORMES.length; essai++) { // une forme qui laisserait trop peu de boules est remplacée par la suivante
      const F = FORMES[(R.forme + v * 5 + essai) % FORMES.length]; for (const l of this.g) l.fill(VIDE);
      for (let r = 0; r < R.rangs; r++) for (let c = 0; c < larg(r); c++) {
        if (!F(r, (c + (r & 1 ? .5 : 0) - (COLS - 1) / 2) * 7 / (COLS - 1), R.rangs, c)) continue;
        const v = voisins(r, c).map(([a, b]) => this.g[a][b]).filter(x => x >= 0);
        this.g[r][c] = v.length && h() < R.groupe ? v[Math.floor(h() * v.length)] : Math.floor(h() * R.couleurs);
      }
      this.detacher(); // retire ce qui flotte dès le départ
      let nb = 0; this.chaque(() => nb++); if (nb >= R.rangs * 4.7 && this.bas() >= R.rangs - 2) break; }
      const dessin = DESSINS[n]; if (dessin) { for (const l of this.g) l.fill(VIDE); dessin.g.forEach((l, r) => [...l].forEach((x, c) => { if (c < larg(r) && x !== ".") this.g[r][c] = x === "P" ? ROCHE : +x; })); this.detacher(); }
      const libres = []; if (!dessin) this.chaque((r, c) => { if (r > 0) libres.push([r, c]); });
      const parRang = {}; // jamais un mur : 3 pierres au plus par rangée
      for (let i = 0; i < R.roches && libres.length;) { const [r, c] = libres.splice(Math.floor(h() * libres.length), 1)[0]; if ((parRang[r] || 0) >= 3) continue; parRang[r] = (parRang[r] || 0) + 1; this.g[r][c] = ROCHE; i++; }
      this.tirs = tirs; this.score = 0; this.suite = 0; this.charge = 0; this.fini = null;
      this.off = Math.max(0, this.bas() + 1 - VUES);
      this.main = this.tirer(); this.apres = this.tirer(); if (dessin) { this.main = dessin.main; this.apres = dessin.apres; }
    }
    chaque(f) { for (let r = 0; r < PLEINE; r++) for (let c = 0; c < larg(r); c++) if (this.g[r][c] !== VIDE) f(r, c, this.g[r][c]); }
    bas() { let b = -1; this.chaque(r => { b = r; }); return b; }
    couleurs() { const s = new Set(); this.chaque((r, c, k) => { if (k !== ROCHE) s.add(k); }); return [...s].sort(); }
    tirer() { // surtout les couleurs atteignables, en bas de la grille
      const bas = this.bas(), l = []; this.chaque((r, c, k) => { if (k !== ROCHE) { l.push(k); if (r >= bas - 2) l.push(k, k); } });
      return l.length ? l[Math.floor(this.r() * l.length)] : 0;
    }
    echanger() { [this.main, this.apres] = [this.apres, this.main]; }

    // Trajet d'une boule partie de (x, y) (y depuis le plafond visible) avec l'angle a (0 = tout droit)
    trajet(x, y, a) {
      let dx = Math.sin(a), dy = -Math.cos(a); y += this.off * RH; const pts = [[x, y]], pas = 7, m = D / 2; let long = 0;
      for (let i = 0; i < 900; i++) {
        x += dx * pas; y += dy * pas; long += pas;
        if (x < m) { x = 2 * m - x; dx = -dx; pts.push([m, y]); } else if (x > L - m) { x = 2 * (L - m) - x; dx = -dx; pts.push([L - m, y]); }
        let touche = y <= m;
        if (!touche) { const r0 = Math.round((y - m) / RH);
          for (let r = Math.max(0, r0 - 1); r <= Math.min(PLEINE - 1, r0 + 1) && !touche; r++) for (let c = 0; c < larg(r); c++)
            if (this.g[r][c] !== VIDE && (cx(r, c) - x) ** 2 + (cy(r) - y) ** 2 < (D * .84) ** 2) { touche = true; break; } }
        if (touche) { pts.push([x, y]); return { pts, long, case: this.libre(x, y), x, y }; }
      }
      return null;
    }
    libre(x, y) {
      let m = null, d0 = 1e9; const r0 = Math.round((y - D / 2) / RH);
      for (let r = Math.max(0, r0 - 1); r <= Math.min(PLEINE - 1, r0 + 1); r++) for (let c = 0; c < larg(r); c++) {
        if (this.g[r][c] !== VIDE) continue;
        if (r > 0 && !voisins(r, c).some(([a, b]) => this.g[a][b] !== VIDE)) continue;
        const d = (cx(r, c) - x) ** 2 + (cy(r) - y) ** 2; if (d < d0) { d0 = d; m = [r, c]; }
      }
      return m;
    }
    groupe(r, c) {
      const k = this.g[r][c], vu = new Set([r * 10 + c]), l = [[r, c]];
      for (let i = 0; i < l.length; i++) for (const [a, b] of voisins(...l[i])) if (this.g[a][b] === k && !vu.has(a * 10 + b)) { vu.add(a * 10 + b); l.push([a, b]); }
      return l;
    }
    detacher() { // enlève et renvoie les boules qui ne tiennent plus au plafond
      const vu = new Set(), l = []; for (let c = 0; c < COLS; c++) if (this.g[0][c] !== VIDE) { l.push([0, c]); vu.add(c); }
      for (let i = 0; i < l.length; i++) for (const [a, b] of voisins(...l[i])) if (this.g[a][b] !== VIDE && !vu.has(a * 10 + b)) { vu.add(a * 10 + b); l.push([a, b]); }
      const t = []; this.chaque((r, c, k) => { if (!vu.has(r * 10 + c)) t.push({ r, c, k }); }); for (const b of t) this.g[b.r][b.c] = VIDE; return t;
    }
    // Pose la boule tenue ; renvoie ce qui s'est passé pour l'affichage
    poser([r, c]) {
      const k = this.main; this.g[r][c] = k; this.tirs--;
      const g = this.groupe(r, c); let eclats = [], tombes = [];
      if (g.length >= 3) { eclats = g.map(([a, b]) => ({ r: a, c: b, k })); for (const [a, b] of g) this.g[a][b] = VIDE; tombes = this.detacher(); this.suite++; } else this.suite = 0;
      const mult = Math.min(5, Math.max(1, this.suite)), points = (eclats.length * 10 + tombes.length * 20) * mult;
      this.score += points; const avant = this.charge; this.charge = Math.min(1, this.charge + (eclats.length + tombes.length * 1.2) / 52);
      return this.suivre({ eclats, tombes, points, mult, k, pleine: avant < 1 && this.charge >= 1 }, true);
    }
    suivre(e, tir) {
      if (tir) { this.main = this.apres; this.apres = this.tirer(); }
      const col = this.couleurs(); e.roches = [];
      if (!col.length) { this.chaque((r, c, k) => e.roches.push({ r, c, k })); for (const b of e.roches) this.g[b.r][b.c] = VIDE; this.score += e.roches.length * 20; e.bonus = this.tirs; this.score += this.tirs * 100; this.fini = "gagne"; }
      else {
        if (!col.includes(this.main)) this.main = this.tirer(); if (!col.includes(this.apres)) this.apres = this.tirer();
        const b = this.bas(); this.off = Math.min(this.off, Math.max(0, b + 1 - VUES));
        if (b - this.off >= LIMITE) this.fini = "plein"; else if (this.tirs <= 0 && this.charge < 1) this.fini = "tirs";
      }
      return e;
    }
    // Éruption : cinq boules de lave traversent tout ce qui est visible
    eruption(x, y) {
      this.charge = 0; const traits = [], vu = new Set(), eclats = [];
      for (const a of [-.62, -.31, 0, .31, .62]) {
        let px = x, py = y + this.off * RH, dx = Math.sin(a), dy = -Math.cos(a), long = 0; const pts = [[px, py]], haut = this.off * RH - D / 2, m = D / 2;
        while (py > haut && long < 4000) {
          px += dx * 7; py += dy * 7; long += 7;
          if (px < m) { px = 2 * m - px; dx = -dx; pts.push([m, py]); } else if (px > L - m) { px = 2 * (L - m) - px; dx = -dx; pts.push([L - m, py]); }
          this.chaque((r, c, k) => { if (r >= this.off && !vu.has(r * 10 + c) && (cx(r, c) - px) ** 2 + (cy(r) - py) ** 2 < (D * .62) ** 2) { vu.add(r * 10 + c); eclats.push({ r, c, k, long }); } });
        }
        pts.push([px, py]); traits.push({ pts, long });
      }
      for (const b of eclats) this.g[b.r][b.c] = VIDE;
      const tombes = this.detacher(), points = eclats.length * 15 + tombes.length * 20; this.score += points;
      return this.suivre({ eclats, tombes, points, traits }, false);
    }
    // Boule de lave tirée : trajet jusqu'en haut de l'écran, et tout ce qu'elle traverse
    perce(x, y, a) {
      const m = D / 2, haut = this.off * RH - m, vu = new Set(), touches = []; let px = x, py = y + this.off * RH, dx = Math.sin(a), dy = -Math.cos(a), long = 0; const pts = [[px, py]];
      while (py > haut && long < 4200) {
        px += dx * 7; py += dy * 7; long += 7; if (px < m) { px = 2 * m - px; dx = -dx; pts.push([m, py]); } else if (px > L - m) { px = 2 * (L - m) - px; dx = -dx; pts.push([L - m, py]); }
        this.chaque((r, c, k) => { if (r >= this.off && !vu.has(r * 10 + c) && (cx(r, c) - px) ** 2 + (cy(r) - py) ** 2 < (D * .7) ** 2) { vu.add(r * 10 + c); touches.push({ r, c, k, long }); } });
      }
      pts.push([px, py]); return { pts, long, touches };
    }
    // Boules à pouvoir : ne coûtent pas de tir
    pouvoir(type, ou) {
      let eclats = [];
      if (type === "lave") eclats = ou.touches;
      else {
        const [r, c] = ou, dist = (a, b) => Math.hypot(cx(a, b) - cx(r, c), cy(a) - cy(r)) / D;
        if (type === "soleil") this.chaque((a, b, k) => { if (dist(a, b) <= 2.1) eclats.push({ r: a, c: b, k, ordre: dist(a, b) * 1.6 }); });
        if (type === "eclair") this.chaque((a, b, k) => { if (a === r || a === r - 1) eclats.push({ r: a, c: b, k, ordre: dist(a, b) * .7 }); });
        if (type === "arc") {
          for (const k of new Set(voisins(r, c).map(([a, b]) => this.g[a][b]).filter(k => k !== VIDE && k !== ROCHE))) { this.g[r][c] = k; for (const [a, b] of this.groupe(r, c)) if (a !== r || b !== c) eclats.push({ r: a, c: b, k, ordre: dist(a, b) }); } this.g[r][c] = VIDE; // tous les groupes touchés, une couleur après l'autre
          for (const [a, b] of voisins(r, c)) if (this.g[a][b] === ROCHE) eclats.push({ r: a, c: b, k: ROCHE, ordre: 1 }); // les pierres touchées cassent aussi
        }
      }
      for (const b of eclats) this.g[b.r][b.c] = VIDE;
      const tombes = this.detacher(), points = eclats.length * 15 + tombes.length * 20, avant = this.charge; this.score += points; this.charge = Math.min(1, this.charge + (eclats.length + tombes.length) / 80);
      return this.suivre({ eclats, tombes, points, mult: 1, pleine: avant < 1 && this.charge >= 1 }, false);
    }
    etoiles() { const [, trois, deux] = this.seuils || [0, this.total * .34, this.total * .14]; return this.fini !== "gagne" ? 0 : this.tirs >= trois ? 3 : this.tirs >= deux ? 2 : 1; }
  }
  racine.Moteur = { NIVEAUX, MONDES_NB, ETAPES, debutMonde, mondeDe, dernierDuMonde, debutEtape, etapeDe, dernierDEtape, difficile, Partie, COLS, D, RH, L, VIDE, ROCHE, VUES, LIMITE, cx, cy, voisins, reglages, larg };
})(typeof window !== "undefined" ? window : globalThis);
