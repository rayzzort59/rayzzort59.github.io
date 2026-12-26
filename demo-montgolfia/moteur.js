// Règles du jeu, sans affichage : utilisé par la page et par l'essai automatique (outils/essai-niveaux.mjs).
// Une pièce : { id, k, s, pv }. k : 0 à 5 = couleur, ARC, PIERRE ou OEUF. s : "h" (ligne), "v" (colonne), "b" (3 x 3), "p" (braise qui vise un objectif), "" (simple).
// Chaque action renvoie une liste de phases (échange, casse, chute, mélange) que l'affichage joue l'une après l'autre.
(function (racine) {
  "use strict";
  const N = 8, L = 780, ARC = 7, PIERRE = 8, OEUF = 9, CHARGE = 75, VOL = .42;
  function hasard(graine) { // tirage reproductible
    let a = graine >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const MONDES_NB = 1, PAR_MONDE = 15, NIVEAUX = 15; // demo : le premier monde
  const debutMonde = m => m * PAR_MONDE + 1, mondeDe = n => Math.min(MONDES_NB - 1, Math.floor((n - 1) / PAR_MONDE));
  const dernierDuMonde = n => n === NIVEAUX || mondeDe(n + 1) !== mondeDe(n);

  // Formes des grilles : moitié gauche, l'autre moitié est son reflet. « . » = trou
  const FORMES = [
    "#### #### #### #### #### #### #### ####", ".### #### #### #### #### #### #### .###", "..## .### #### #### #### #### .### ..##", "#### #### ###. ###. ###. ###. #### ####",
    "#### #### #### .### .### #### #### ####", "###. #### #### #### #### #### #### ###.", "#### #### #### ##.. ##.. #### #### ####", ".### .### #### #### #### #### .### .###",
    "#### #### #### #### .### .### ..## ..##", "..## ..## .### .### #### #### #### ####", "##.# #### #### #### #### #### #### ##.#", "#### #### #.## #### #### #.## #### ####",
    "###. ###. #### #### #### #### ###. ###.", "#### .### .### #### #### .### .### ####", "#### #### ##.# ##.# ##.# ##.# #### ####", "..## #### #### #### .### #### #### ..##",
    "#### #### #### ###. ##.. ##.. ###. ####", "#.## #### #### #### #### #### #### #.##", ".### #### ##.# #### #### ##.# #### .###", "#### ###. #### #### ###. #### #### ###.",
    "##.. ###. #### #### #### #### ###. ##..", "#### #.## #.## #### #### #.## #.## ####", "..## .### #### ###. ###. #### .### ..##", "#### #### .### #.## ##.# ###. #### ####",
  ].map(f => f.split(" ").map(l => [...l, ...[...l].reverse()].map(x => x === "#")));

  // Tutoriels : d'abord tous les pouvoirs et bonus, un par niveau, de 1 à 15 ; ensuite seulement les nouveautés des niveaux. pose : gemmes placées d'avance, coup : l'échange montré
  const TUTOS = {
    1: { nom: "a", pose: [[4, 2], [4, 3], [3, 4]], coup: [3, 4, 4, 4] }, 2: { nom: "h", pose: [[4, 1], [4, 2], [3, 3], [4, 4]], coup: [3, 3, 4, 3] }, 3: { nom: "p", pose: [[4, 3], [5, 3], [5, 4], [3, 4]], coup: [3, 4, 4, 4] },
    4: { nom: "b", pose: [[4, 3], [4, 4], [3, 2], [5, 2], [6, 2]], coup: [3, 2, 4, 2] }, 5: { nom: "arc", pose: [[4, 1], [4, 2], [3, 3], [4, 4], [4, 5]], coup: [3, 3, 4, 3] }, 6: { nom: "melange", pose: [[4, 3, "h"], [4, 4, "b"]], coup: [4, 3, 4, 4] }, 7: { nom: "jauge" },
    8: { nom: "marteau" }, 9: { nom: "eruption" }, 10: { nom: "coups" }, 11: { nom: "arcbonus" }, 12: { nom: "comete" }, 13: { nom: "ballon" }, 14: { nom: "explosion" }, 15: { nom: "echange" },
    16: { nom: "pierre" }, 18: { nom: "oeuf" }, 20: { nom: "trou" }, 22: { nom: "dure" },
  }, APPRIS = 25, PIERRES = 16, OEUFS = 18, TROUS = 20, DURES = 22;
  const OUVERT = { h: 2, v: 2, p: 3, b: 4, a: 5 }, JAUGE = 7; // niveau où chaque pouvoir arrive

  // Ce que chaque niveau demande. f : quantité, réglée par l'essai automatique
  function reglages(n, f = 1) {
    const p = (n - 1) / 509, h = hasard(n * 7919 + 13); h();
    const T = n < PIERRES ? ["c"] : n < OEUFS || n === DURES ? ["p"] : n < TROUS ? ["o"] : n < 26 ? ["c", "p", "o", "cp"] : n < 60 ? ["c", "p", "o", "cp", "co", "cp"] : ["c", "cp", "co", "po", "cpo", "p", "cp", "o", "cpo"];
    const type = T[(n * 5 + Math.floor(n / T.length)) % T.length], couleurs = n < 40 ? 5 : n < 110 ? (n % 3 ? 5 : 6) : n < 170 ? (n % 2 ? 6 : 5) : (n % 3 ? 6 : 5);
    const part = [1, .72, .55][type.length - 1], buts = [], ordre = [0, 1, 2, 3, 4, 5].slice(0, couleurs); for (let i = couleurs - 1; i > 0; i--) { const j = Math.floor(h() * (i + 1)); [ordre[i], ordre[j]] = [ordre[j], ordre[i]]; }
    let pierres = 0, dures = 0, oeufs = 0;
    if (type.includes("c")) { const nb = type === "c" ? (n < 6 ? 1 : n < 25 ? 2 : 2 + (n % 2)) : 1; for (let i = 0; i < nb; i++) buts.push({ t: "c", k: ordre[i], n: Math.max(5, Math.min(60, Math.round((15 + h() * 6) * f * (type === "c" ? 1 : part + .1)))) }); }
    if (type.includes("p")) { pierres = Math.max(3, Math.min(26, Math.round((9 + h() * 4) * f * part))); dures = n < DURES ? 0 : n === DURES ? 4 : Math.round(pierres * Math.min(.8, .15 + p * .75) * (.7 + .5 * h())); dures = Math.min(dures, pierres); buts.push({ t: "p", n: pierres }); }
    if (type.includes("o")) { oeufs = Math.max(1, Math.min(8, Math.round(3 * f * (part + .1)))); buts.push({ t: "o", n: oeufs }); }
    const forme = n < TROUS || n === DURES ? 0 : n === TROUS ? 13 : (n * 11 + Math.floor(n / FORMES.length) * 5) % FORMES.length;
    return { type, couleurs, buts, pierres, dures, oeufs, ensemble: n < 20 ? 1 : n < 90 ? 2 : 3, forme, motif: Math.floor(h() * 5) };
  }

  class Partie {
    constructor(n, coups, graine, f = 1) {
      const R = reglages(n, f), h = hasard(n * 104729 + 7); this.n = n; this.R = R; this.r = hasard(graine === undefined ? n * 31337 : graine); this.no = 0; this.nk = R.couleurs; this.jauge = n >= JAUGE; const tuto = TUTOS[n] || {};
      this.M = FORMES[R.forme]; this.cols = Array.from({ length: N }, (_, c) => { const l = []; for (let r = 0; r < N; r++) if (this.M[r][c]) l.push(r); return l; });
      this.buts = R.buts.map(b => ({ ...b, reste: b.n })); this.coups = this.total = coups; this.joues = 0; this.score = 0; this.charge = 0; this.fini = null; this.restant = 0; this.attente = R.oeufs;
      this.g = Array.from({ length: N }, () => Array(N).fill(null));
      // pierres : placées par motif, toujours sous les deux premières rangées
      const L0 = []; for (let c = 0; c < N; c++) this.cols[c].forEach((r, i) => { if (i < 2) return; const bas = this.cols[c].length - 1 - i; L0.push({ r, c, o: h() * 1.5 + [0, bas * 1.2, Math.abs(c - 3.5) * .9, (3.5 - Math.abs(c - 3.5)) * .9, ((r + c) % 2) * 2][R.motif] }); });
      L0.sort((a, b) => a.o - b.o).slice(0, R.pierres).forEach(({ r, c }, i) => { this.g[r][c] = this.piece(PIERRE, "", i < R.dures ? 2 : 1); });
      for (let i = 0, l = [0, 1, 2, 3, 4, 5, 6, 7]; i < R.ensemble && this.attente > 0; i++) { const c = l.splice(Math.floor(h() * l.length), 1)[0]; this.g[this.cols[c][0]][c] = this.piece(OEUF); this.attente--; }
      const fixe = this.g.map(l => l.slice());
      for (let e = 0; e < 500; e++) { this.g = fixe.map(l => l.slice()); this.chaqueCase((r, c) => { if (this.g[r][c]) return; let k, t = 0; do k = Math.floor(this.r() * this.nk); while (t++ < 30 && ((this.k(r, c - 1) === k && this.k(r, c - 2) === k) || (this.k(r - 1, c) === k && (this.k(r - 2, c) === k || (this.k(r, c - 1) === k && this.k(r - 1, c - 1) === k) || (this.k(r, c + 1) === k && this.k(r - 1, c + 1) === k))))); this.g[r][c] = this.piece(k); }); if (tuto.pose) { const K = R.buts.find(b => b.t === "c").k; tuto.pose.forEach(([r, c, s], i) => { const q = this.g[r][c]; q.k = s ? (K + i) % this.nk : K; q.s = s || ""; }); } // la leçon : le bon échange est déjà prêt
        if (this.alignements().length || !this.possibles(1).length) continue; if (!tuto.coup) break;
        const [r1, c1, r2, c2] = tuto.coup, a = this.g[r1][c1], b = this.g[r2][c2]; if (tuto.nom === "melange") { this.guide = tuto.coup; break; }
        if (!this.genre(r1, c1, r2, c2)) continue; this.g[r1][c1] = b; this.g[r2][c2] = a; const G = this.alignements([r2 * N + c2]), veut = { a: "", h: "v", p: "p", b: "b", arc: "a" }[tuto.nom]; this.g[r1][c1] = a; this.g[r2][c2] = b; if (G.length === 1 && G[0].cree === veut) { this.guide = tuto.coup; break; } }
      if (tuto.nom === "jauge") this.charge = 1;
    }
    piece(k, s = "", pv = 0) { return { id: ++this.no, k, s, pv }; }
    chaqueCase(f) { for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (this.M[r][c]) f(r, c, this.g[r][c]); }
    dedans(r, c) { return r >= 0 && r < N && c >= 0 && c < N && this.M[r][c]; }
    k(r, c) { if (r < 0 || r >= N || c < 0 || c >= N) return -1; const q = this.g[r][c]; return q ? q.k : -1; }
    couleur(r, c) { const k = this.k(r, c); return k < 6 ? k : -1; }

    // ---------- alignements ----------
    alignements(pref = []) {
      const l = [], par = new Map(); // suites d'au moins trois
      for (let sens = 0; sens < 2; sens++) for (let a = 0; a < N; a++) for (let b = 0; b < N;) {
        const k = sens ? this.couleur(b, a) : this.couleur(a, b); let e = b + 1; if (k < 0) { b++; continue; } while (e < N && (sens ? this.couleur(e, a) : this.couleur(a, e)) === k) e++;
        if (e - b >= 3) { const s = { sens, k, cases: [] }; for (let i = b; i < e; i++) s.cases.push(sens ? i * N + a : a * N + i); l.push(s); } b = e;
      }
      const G = []; // suites qui se croisent = un seul groupe
      for (const s of l) { const t = [...new Set(s.cases.map(x => par.get(x)).filter(Boolean))]; let g = t[0]; if (!g) { g = { k: s.k, cases: new Set(), suites: [] }; G.push(g); } for (const o of t.slice(1)) { for (const x of o.cases) { g.cases.add(x); par.set(x, g); } g.suites.push(...o.suites); G.splice(G.indexOf(o), 1); } g.suites.push(s); for (const x of s.cases) { g.cases.add(x); par.set(x, g); } }
      for (const g of G) {
        const long = g.suites.reduce((a, s) => s.cases.length > a.cases.length ? s : a), croix = g.suites.some(s => s.sens) && g.suites.some(s => !s.sens);
        g.cree = long.cases.length >= 5 ? "a" : croix ? "b" : long.cases.length === 4 ? (long.sens ? "h" : "v") : ""; if (this.n < OUVERT[g.cree]) g.cree = long.cases.length >= 4 && this.n >= OUVERT.h ? (long.sens ? "h" : "v") : "";
        if (g.cree) { let x = pref.find(y => g.cases.has(y)); if (x === undefined && croix) x = [...g.cases].find(y => g.suites.some(s => s.sens && s.cases.includes(y)) && g.suites.some(s => !s.sens && s.cases.includes(y))); g.ou = x === undefined ? long.cases[Math.floor(long.cases.length / 2)] : x; }
      }
      for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) { // carrés de quatre : une braise, sauf si une spéciale plus forte se forme déjà là
        const k = this.couleur(r, c); if (k < 0 || this.couleur(r, c + 1) !== k || this.couleur(r + 1, c) !== k || this.couleur(r + 1, c + 1) !== k) continue;
        const q = [r * N + c, r * N + c + 1, r * N + N + c, r * N + N + c + 1], t = [...new Set(q.map(x => par.get(x)).filter(Boolean))]; if (t.length > 1 || (t[0] && t[0].cree) || this.n < OUVERT.p) { if (t.length || this.n >= OUVERT.p) continue; }
        const g = t[0] || { k, cases: new Set(), suites: [] }; if (!t[0]) G.push(g); for (const x of q) { g.cases.add(x); par.set(x, g); } g.cree = this.n < OUVERT.p ? "" : "p"; const x = pref.find(y => g.cases.has(y)); g.ou = x === undefined ? q[3] : x;
      }
      return G;
    }
    ligneIci(r, c) { // cette case fait-elle partie d'un alignement ?
      const k = this.couleur(r, c); if (k < 0) return 0; let a = 1, b = 1, i;
      for (i = c - 1; this.couleur(r, i) === k; i--) a++; for (i = c + 1; this.couleur(r, i) === k; i++) a++; for (i = r - 1; this.couleur(i, c) === k; i--) b++; for (i = r + 1; this.couleur(i, c) === k; i++) b++;
      if (Math.max(a, b) >= 3) return a + b;
      for (const y of [-1, 1]) for (const x of [-1, 1]) if (this.couleur(r + y, c) === k && this.couleur(r, c + x) === k && this.couleur(r + y, c + x) === k) return 4; return 0;
    }
    genre(r1, c1, r2, c2) { // "" : rien ; "l" : alignement ; "s" : une spéciale déplacée, qui part aussitôt ; "c" : combinaison de deux spéciales
      if (!this.dedans(r1, c1) || !this.dedans(r2, c2) || Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return "";
      const a = this.g[r1][c1], b = this.g[r2][c2]; if (!a || !b || a.k === PIERRE || b.k === PIERRE) return "";
      if (a.k === ARC || b.k === ARC) return a.k === OEUF || b.k === OEUF ? "s" : "c"; if (a.s && b.s) return "c"; if (a.s || b.s) return "s"; if (a.k === b.k) return "";
      this.g[r1][c1] = b; this.g[r2][c2] = a; const v = this.ligneIci(r1, c1) || this.ligneIci(r2, c2); this.g[r1][c1] = a; this.g[r2][c2] = b; return v ? "l" : "";
    }
    possibles(max = 999) { const l = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { if (this.genre(r, c, r, c + 1)) l.push([r, c, r, c + 1]); if (this.genre(r, c, r + 1, c)) l.push([r, c, r + 1, c]); if (l.length >= max) return l; } return l; }

    // ---------- destruction : les spéciales touchées se déclenchent à leur tour ----------
    viser(file) { // la case la plus utile : pierre, dessous d'un œuf, couleur demandée
      let m = null; this.chaqueCase((r, c, q) => { if (!q || q.k === OEUF || file.some(f => f.r === r && f.c === c)) return; let v = this.r(); if (this.buts.some(b => b.reste > 0 && (b.t === "p" ? q.k === PIERRE : b.t === "c" && b.k === q.k))) v += 3; if (this.k(r - 1, c) === OEUF) v += 4; if (!m || v > m.v) m = { v, r, c }; }); return m;
    }
    braise(r, c, t, file, effets, puis = "") { // elle s'envole, touche sa cible, et y porte parfois le pouvoir de l'autre spéciale
      const m = this.viser(file); if (!m) return; const a = t + VOL; effets.push({ type: "p", r, c, t, vers: [m.r, m.c], puis }); file.push({ r: m.r, c: m.c, t: a });
      if (puis === "b") { effets.push({ type: "b", r: m.r, c: m.c, t: a, rayon: 1 }); for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) file.push({ r: m.r + y, c: m.c + x, t: a + .07 }); }
      else if (puis) { effets.push({ type: puis, r: m.r, c: m.c, t: a }); for (let i = 0; i < N; i++) file.push(puis === "h" ? { r: m.r, c: i, t: a + Math.abs(i - m.c) * .035 } : { r: i, c: m.c, t: a + Math.abs(i - m.r) * .035 }); }
    }
    declencher(q, r, c, t, file, effets) {
      const s = q.k === ARC ? "a" : q.s; q.s = "";
      if (s === "h" || s === "v") { effets.push({ type: s, r, c, t }); for (let i = 0; i < N; i++) file.push(s === "h" ? { r, c: i, t: t + Math.abs(i - c) * .035 } : { r: i, c, t: t + Math.abs(i - r) * .035 }); }
      else if (s === "b") { effets.push({ type: "b", r, c, t, rayon: 1 }); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) file.push({ r: r + a, c: c + b, t: t + .07 }); }
      else if (s === "p") this.braise(r, c, t, file, effets);
      else if (s === "a") { const n = Array(6).fill(0); this.chaqueCase((a, b, p) => { if (p && p.k < 6) n[p.k]++; }); this.arc(r, c, n.indexOf(Math.max(...n)), t, file, effets); }
    }
    arc(r, c, k, t, file, effets) { const l = []; this.chaqueCase((a, b, p) => { if (p && p.k === k) l.push([a, b]); }); l.forEach(([a, b], i) => file.push({ r: a, c: b, t: t + .32 + i * .018 })); effets.push({ type: "a", r, c, t, cibles: l }); }
    detruire(file, { crees = [], effets = [], suite = 1, change = [] } = {}) {
      const vu = new Set(), eclats = [], fentes = new Map();
      for (let i = 0; i < file.length; i++) {
        const { r, c, t, m, vers } = file[i]; if (!this.dedans(r, c)) continue; const q = this.g[r][c], x = r * N + c; if (!q || q.k === OEUF) continue;
        if (q.k === PIERRE) { if (!fentes.has(x)) fentes.set(x, t); continue; } if (vu.has(x)) continue; vu.add(x);
        eclats.push({ id: q.id, r, c, k: q.k, t, vers });
        if (m) for (const [a, b] of [[r, c - 1], [r, c + 1], [r - 1, c], [r + 1, c]]) if (this.k(a, b) === PIERRE) file.push({ r: a, c: b, t: t + .05 });
        if (q.s || q.k === ARC) this.declencher(q, r, c, t, file, effets);
      }
      const fissures = []; for (const [x, t] of fentes) { const r = Math.floor(x / N), c = x % N, q = this.g[r][c]; if (--q.pv > 0) fissures.push({ id: q.id, r, c, t }); else eclats.push({ id: q.id, r, c, k: PIERRE, t }); }
      for (const e of eclats) { this.g[e.r][e.c] = null; const b = this.buts.findIndex(b => b.reste > 0 && (b.t === "p" ? e.k === PIERRE : b.t === "c" && b.k === e.k)); if (b >= 0) { this.buts[b].reste--; e.but = b; } }
      for (const x of crees) { x.p = this.piece(x.s === "a" ? ARC : x.k, x.s === "a" ? "" : x.s); this.g[x.r][x.c] = x.p; x.p = { ...x.p }; }
      const mult = Math.min(5, suite), points = (eclats.length * 20 + crees.length * 60) * mult; this.score += points;
      return { type: "casse", eclats, fissures, crees, effets, change, points, suite };
    }
    casserGroupes(G, suite, plus = []) { const f = [...plus], crees = []; for (const g of G) { const o = g.cree ? g.ou : -1; for (const x of g.cases) f.push({ r: Math.floor(x / N), c: x % N, t: 0, m: 1, vers: o >= 0 ? [Math.floor(o / N), o % N] : undefined }); if (o >= 0) crees.push({ r: Math.floor(o / N), c: o % N, k: g.k, s: g.cree }); } return this.detruire(f, { crees, suite }); }

    // ---------- chute ----------
    tomber() {
      const chutes = []; let oeufs = 0; this.chaqueCase((r, c, q) => { if (q && q.k === OEUF) oeufs++; }); const vides = [];
      for (let c = 0; c < N; c++) { const R = this.cols[c]; let w = R.length - 1; for (let i = w; i >= 0; i--) { const q = this.g[R[i]][c]; if (!q) continue; if (i !== w) { this.g[R[w]][c] = q; this.g[R[i]][c] = null; chutes.push({ p: { ...q }, c, de: R[i], a: R[w] }); } w--; } if (w >= 0) vides.push([c, w]); }
      let ponte = this.attente > 0 && oeufs < this.R.ensemble && vides.length ? vides[Math.floor(this.r() * vides.length)][0] : -1;
      for (const [c, w] of vides) for (let j = w; j >= 0; j--) { let q; if (c === ponte) { q = this.piece(OEUF); ponte = -1; this.attente--; } else q = this.piece(Math.floor(this.r() * this.nk)); this.g[this.cols[c][j]][c] = q; chutes.push({ p: { ...q }, c, de: this.cols[c][0] - 1 - (w - j), a: this.cols[c][j], neuf: true }); }
      return { type: "chute", chutes };
    }
    sorties() { const l = []; for (let c = 0; c < N; c++) { const r = this.cols[c][this.cols[c].length - 1], q = this.g[r][c]; if (q && q.k === OEUF) { const b = this.buts.findIndex(b => b.t === "o"); this.buts[b].reste = Math.max(0, this.buts[b].reste - 1); l.push({ id: q.id, r, c, k: OEUF, t: 0, but: b }); this.g[r][c] = null; } } return l; }
    derouler(ph, suite = 1) { // chute, nouveaux alignements, et ainsi de suite
      for (let i = 0; i < 80; i++) {
        ph.push(this.tomber()); const s = this.sorties(), G = this.alignements(); if (!G.length && !s.length) break; if (G.length) suite++;
        const e = this.casserGroupes(G, suite); if (s.length) { e.eclats.push(...s); e.points += s.length * 500; this.score += s.length * 500; } ph.push(e);
      } return ph;
    }
    charger(ph) { if (!this.jauge) return false; const avant = this.charge; let n = 0; for (const e of ph) if (e.eclats) n += e.eclats.length; this.charge = Math.min(1, this.charge + n / CHARGE); return avant < 1 && this.charge >= 1; }

    // ---------- actions du joueur ----------
    casserEchange(r1, c1, r2, c2) { // après l'échange : alignements éventuels, et toute spéciale déplacée se déclenche là où elle arrive
      const G = this.alignements([r2 * N + c2, r1 * N + c1]), dans = new Set(G.flatMap(g => [...g.cases])), plus = [[r2, c2], [r1, c1]].filter(([r, c]) => { const q = this.g[r][c]; return q && (q.s || q.k === ARC) && !dans.has(r * N + c); }).map(([r, c]) => ({ r, c, t: .02 })); return this.casserGroupes(G, 1, plus);
    }
    echanger(r1, c1, r2, c2) {
      const G = this.genre(r1, c1, r2, c2), a = this.dedans(r1, c1) && this.g[r1][c1], b = this.dedans(r2, c2) && this.g[r2][c2]; if (!a || !b || this.fini || this.coups <= 0) return null;
      const ech = { type: "echange", a: { id: a.id, r: r1, c: c1 }, b: { id: b.id, r: r2, c: c2 } }; if (!G) return { refus: true, phases: a.k === PIERRE || b.k === PIERRE ? [] : [{ ...ech, refus: true }] };
      this.coups--; this.joues++; this.g[r1][c1] = b; this.g[r2][c2] = a; const ph = [ech]; ph.push(G === "c" ? this.combiner(r1, c1, r2, c2, b, a) : this.casserEchange(r1, c1, r2, c2));
      this.derouler(ph); const pleine = this.charger(ph); this.conclure(ph); return { phases: ph, pleine, combi: G === "c" };
    }
    combiner(r1, c1, r2, c2, p1, p2) { // p1 est maintenant en (r1, c1), p2 en (r2, c2), là où le doigt est allé
      const f = [{ r: r1, c: c1, t: 0 }, { r: r2, c: c2, t: 0 }], effets = [], change = [], A = p1.k === ARC, B = p2.k === ARC, s1 = p1.s, s2 = p2.s;
      const neutre = p => { p.s = ""; if (p.k === ARC) p.k = 6; }; // 6 : boule déjà utilisée
      const ligne = (r, c, s, t) => { effets.push({ type: s, r, c, t }); for (let i = 0; i < N; i++) f.push(s === "h" ? { r, c: i, t: t + Math.abs(i - c) * .035 } : { r: i, c, t: t + Math.abs(i - r) * .035 }); };
      if (A && B) { neutre(p1); neutre(p2); effets.push({ type: "b", r: r2, c: c2, t: 0, rayon: 4 }); this.chaqueCase((r, c) => f.push({ r, c, t: .1 + Math.hypot(r - r2, c - c2) * .06 })); }
      else if (A || B) {
        const x = A ? p1 : p2, y = A ? p2 : p1, [r, c] = A ? [r1, c1] : [r2, c2], k = y.k, s = y.s; neutre(x);
        if (s) { let i = 0; this.chaqueCase((a, b, p) => { if (p && p.k === k) { if (p !== y) p.s = s === "b" || s === "p" ? s : this.r() < .5 ? "h" : "v"; change.push({ id: p.id, s: p.s, t: .25 + i * .02 }); f.push({ r: a, c: b, t: .75 + i++ * .05 }); } }); effets.push({ type: "a", r, c, t: 0, cibles: change.map(q => { let v; this.chaqueCase((a, b, p) => { if (p && p.id === q.id) v = [a, b]; }); return v; }) }); f.splice(0, 2, { r, c, t: 0 }); }
        else { this.arc(r, c, k, 0, f, effets); f.splice(0, 2, { r, c, t: 0 }); }
      } else {
        neutre(p1); neutre(p2);
        if (s1 === "p" && s2 === "p") for (let i = 0; i < 3; i++) this.braise(r2, c2, i * .08, f, effets);
        else if (s1 === "p" || s2 === "p") this.braise(r2, c2, 0, f, effets, s1 === "p" ? s2 : s1);
        else if (s1 !== "b" && s2 !== "b") { ligne(r2, c2, "h", 0); ligne(r2, c2, "v", 0); }
        else if (s1 === "b" && s2 === "b") { effets.push({ type: "b", r: r2, c: c2, t: 0, rayon: 2 }); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) f.push({ r: r2 + a, c: c2 + b, t: .05 + Math.max(Math.abs(a), Math.abs(b)) * .06 }); }
        else for (const d of [0, -1, 1]) { if (this.dedans(r2 + d, c2) || (r2 + d >= 0 && r2 + d < N)) ligne(r2 + d, c2, "h", d ? .12 : 0); if (c2 + d >= 0 && c2 + d < N) ligne(r2, c2 + d, "v", d ? .12 : 0); }
      }
      return this.detruire(f, { effets, change });
    }
    eruption() { // cinq boules de lave tombent, chacune touche une case et ses quatre voisines
      if (this.charge < 1 || this.fini) return null; this.charge = 0; const l = [];
      this.chaqueCase((r, c, q) => { if (!q || q.k === OEUF) return; let v = this.r() * 2; if (q.k === PIERRE) v += 3 + q.pv; if (this.k(r - 1, c) === OEUF) v += 5; if (this.buts.some(b => b.t === "c" && b.reste > 0 && b.k === q.k)) v += 1.5; l.push({ r, c, v }); }); l.sort((a, b) => b.v - a.v);
      const T = []; for (const x of l) if (T.length < 5 && T.every(y => Math.abs(x.r - y.r) + Math.abs(x.c - y.c) > 2)) T.push(x);
      const f = [], effets = []; T.forEach(({ r, c }, i) => { const t = 1.05 + i * .11; effets.push({ type: "lave", r, c, t }); for (const [a, b] of [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]]) f.push({ r: r + a, c: c + b, t }); });
      const ph = [this.detruire(f, { effets })]; this.derouler(ph); this.conclure(ph); return { phases: ph };
    }
    // Bonus de la boutique : aucun ne coûte de coup
    marteau(r, c) { const q = this.dedans(r, c) && this.g[r][c]; if (!q || q.k === OEUF || this.fini) return null; this.joues++; if (q.k === PIERRE) q.pv = 1; const ph = [this.detruire([{ r, c, t: .34 }], { effets: [{ type: "m", r, c, t: 0 }] })]; this.derouler(ph); const pleine = this.charger(ph); this.conclure(ph); return { phases: ph, pleine }; }
    changerEn(r, c, s) { // pose un pouvoir sur une pièce simple : "h", "p" ou "b"
      const q = this.dedans(r, c) && this.g[r][c]; if (!q || q.k >= 6 || q.s || this.fini) return null; this.joues++; q.s = s; return { phases: [{ type: "casse", eclats: [], fissures: [], crees: [], effets: [], change: [{ id: q.id, s, t: .1 }], points: 0, suite: 1 }] }; }
    echangeLibre(r1, c1, r2, c2) { // deux voisins changent de place, avec ou sans alignement, sans coûter de coup
      if (!this.dedans(r1, c1) || !this.dedans(r2, c2) || Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1 || this.fini) return null; const a = this.g[r1][c1], b = this.g[r2][c2]; if (!a || !b || a.k === PIERRE || b.k === PIERRE) return null;
      const G = this.genre(r1, c1, r2, c2), ph = [{ type: "echange", a: { id: a.id, r: r1, c: c1 }, b: { id: b.id, r: r2, c: c2 } }]; this.joues++; this.g[r1][c1] = b; this.g[r2][c2] = a; let pleine = false;
      if (G) { ph.push(G === "c" ? this.combiner(r1, c1, r2, c2, b, a) : this.casserEchange(r1, c1, r2, c2)); this.derouler(ph); pleine = this.charger(ph); } else if (this.sorties0()) this.derouler(ph); this.conclure(ph); return { phases: ph, pleine }; }
    sorties0() { return this.cols.some((R, c) => { const q = this.g[R[R.length - 1]][c]; return q && q.k === OEUF; }); }
    changerEnArc(r, c) { const q = this.dedans(r, c) && this.g[r][c]; if (!q || q.k >= 6 || this.fini) return null; this.joues++; q.k = ARC; q.s = ""; return { phases: [{ type: "casse", eclats: [], fissures: [], crees: [], effets: [], change: [{ id: q.id, k: ARC, s: "", t: .1 }], points: 0, suite: 1 }] }; }
    ajouterCoups(n) { this.coups += n; this.joues++; if (this.fini === "coups") this.fini = null; const ph = []; if (!this.possibles(1).length) ph.push(this.melanger()); return { phases: ph }; }
    vider(ph) { // partie gagnée : tous les pouvoirs restants partent, puis ceux que les cascades ont créés, jusqu'au dernier
      for (let tour = 0; tour < 60; tour++) {
        const f = []; this.chaqueCase((r, c, q) => { if (q && (q.s || q.k === ARC)) f.push({ r, c, t: .12 + f.length * .1 }); }); if (!f.length) return;
        ph.push({ ...this.detruire(f), bonus: true }); this.derouler(ph);
      }
    }
    conclure(ph) {
      if (this.buts.every(b => !b.reste)) { // gagné : les coups gardés deviennent des gemmes de feu
        this.fini = "gagne"; this.restant = this.coups; if (this.muet) return;
        this.vider(ph); // d'abord les pouvoirs déjà sur la grille
        const l = []; this.chaqueCase((r, c, q) => { if (q && q.k < 6 && !q.s) l.push([r, c, q]); }); const f = [], change = [];
        for (let i = 0; i < Math.min(8, this.coups) && l.length; i++) { const [r, c, q] = l.splice(Math.floor(this.r() * l.length), 1)[0]; q.s = this.r() < .5 ? "h" : "v"; change.push({ id: q.id, s: q.s, t: i * .09 }); f.push({ r, c, t: 1 + i * .12 }); }
        if (f.length) { ph.push({ ...this.detruire(f, { change }), bonus: true }); this.derouler(ph); this.vider(ph); } this.score += this.restant * 300; return;
      }
      if (this.coups <= 0 && this.charge < 1) { this.fini = "coups"; return; }
      if (!this.possibles(1).length) ph.push(this.melanger());
    }
    melanger() {
      const C = []; this.chaqueCase((r, c, q) => { if (q && q.k < 8) C.push([r, c]); }); let bon = false; const base = C.map(([r, c]) => this.g[r][c]);
      for (let e = 0; e < 400 && !bon; e++) { const l = base.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } C.forEach(([r, c], i) => { this.g[r][c] = l[i]; }); if (e > 200) for (const q of l) if (q.k < 6) q.k = Math.floor(this.r() * this.nk); bon = !this.alignements().length && this.possibles(1).length > 0; }
      if (!bon) { const q = base.find(q => q.k < 6) || base[0]; if (q) { q.k = ARC; q.s = ""; } } // dernier recours : une boule arc-en-ciel rend toujours un coup possible
      return { type: "melange", places: C.map(([r, c]) => ({ p: { ...this.g[r][c] }, r, c })) };
    }
    etoiles() { const [, trois, deux] = this.seuils || [0, this.total * .34, this.total * .14]; return this.fini !== "gagne" ? 0 : this.restant >= trois ? 3 : this.restant >= deux ? 2 : 1; }
  }
  racine.Moteur = { NIVEAUX, PAR_MONDE, debutMonde, mondeDe, dernierDuMonde, Partie, N, L, ARC, PIERRE, OEUF, FORMES, TUTOS, APPRIS, JAUGE, reglages };
})(typeof window !== "undefined" ? window : globalThis);
