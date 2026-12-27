// Cékaché : trouver les objets cachés dans le décor, un niveau après l'autre.
"use strict";
const $ = i => document.getElementById(i), OUVERTS = window.OUVERTS || 3, N = window.NIVEAUX || {}, DEMO = OUVERTS < 30;
const LIEUX = [["Le phare", "phare"], ["Le manoir", "manoir"], ["Le château", "chateau"], ["La forêt", "foret"], ["L'atelier", "atelier"], ["La cuisine", "cuisine"], ["Le galion", "galion"], ["L'école", "ecole"], ["La gare", "gare"], ["Le village", "village"]];
const CLE = "objets-perdus-" + (!DEMO ? "complet" : "demo"); // ancien nom gardé ici : le changer effacerait les parties déjà commencées
let S; try { S = JSON.parse(localStorage.getItem(CLE)); } catch { /* stockage refusé */ } S = Object.assign({ finis: [], cours: null }, S);
if (S.rang !== 10) { const r = n => n + 5 * Math.floor((n - 1) / 5); S.finis = S.finis.map(r); if (S.cours) S.cours.n = r(S.cours.n); S.rang = 10; } // parties d'avant les lieux à dix niveaux : même niveau, nouveau numéro
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch { /* stockage refusé */ } };
const ouvert = n => n <= OUVERTS && !!N[n] && (n === 1 || window.LIBRE || S.finis.includes(n - 1) || S.finis.includes(n));
const prochain = () => { for (let n = 1; n <= OUVERTS; n++) if (N[n] && !S.finis.includes(n)) return n; return null; };
const dossier = n => "niveaux/" + String(n).padStart(2, "0") + "/";
const image = (src, cl) => { const i = new Image(); i.alt = ""; i.draggable = false; i.decoding = "async"; if (cl) i.className = cl; i.src = src; return i; };
const prete = i => i.decode ? i.decode().catch(() => {}) : new Promise(r => { i.onload = i.onerror = r; });
const placer = (i, r) => { i.style.left = r[0] * 100 + "%"; i.style.top = r[1] * 100 + "%"; i.style.width = r[2] * 100 + "%"; i.style.height = r[3] * 100 + "%"; };
function decor(boite, n) { // décor complet + ce qui bouge
  const D = N[n], f = dossier(n), d = image(f + "decor.webp"); placer(d, [0, 0, 1, 1]); boite.append(d); const l = [d];
  D.mobiles.forEach((m, k) => { const i = image(f + "m" + k + ".webp", m.t); placer(i, m.r); i.style.transformOrigin = m.o[0] + "% " + m.o[1] + "%"; i.style.setProperty("--a", m.a + "deg"); i.style.setProperty("--d", m.d + "s"); i.style.zIndex = 4; boite.append(i); l.push(i); });
  return Promise.all(l.map(prete));
}
function montrer(id) { for (const e of ["accueil", "liste", "partie"]) $(e).hidden = e !== id; const e = $(id); e.classList.remove("entre"); void e.offsetWidth; e.classList.add("entre"); if (id !== "accueil" && !(history.state && history.state.jeu)) history.pushState({ jeu: 1 }, ""); if (id !== "partie") { P = null; $("monde").replaceChildren(); $("vol").replaceChildren(); } }

function ajuster(e, max, min, haut) { // la plus grande taille qui tient dans la case, jamais sous le minimum lisible
  const L = e.clientWidth, H = haut ?? e.clientHeight; let t = max; if (!L) return; for (; t >= min; t -= .5) { e.style.fontSize = t + "px"; if (e.scrollWidth <= L && e.scrollHeight <= H) break; }
}

// ---------- accueil et liste ----------
function accueil() { const f = $("fond-accueil"); if (!f.firstChild && N[0]) { const m = document.createElement("div"); m.className = "monde"; f.append(m); decor(m, 0); } const c = S.cours && S.cours.t.length; $("b-jouer").firstChild.src = c || S.finis.length ? "ui/continuer.webp" : "ui/jouer.webp"; $("b-jouer").setAttribute("aria-label", c || S.finis.length ? "Continuer" : "Jouer"); montrer("accueil"); }
function liste() {
  const L = $("lieux"), suite = prochain(); L.replaceChildren(); let vise = null; LIEUX.forEach(([nom, img], g) => {
    if (![...Array(10)].some((_, k) => N[g * 10 + k + 1])) return;
    const s = document.createElement("div"); s.className = "lieu"; s.innerHTML = `<div class="vue" style="background-image:url(ui/lieu-${img}.webp)"></div><img class="cadre" src="ui/cadre-${img}.webp" alt="${nom}" draggable="false"><div class="jetons"></div>`;
    for (let k = 1; k <= 10; k++) { const n = g * 10 + k; if (!N[n]) continue; const o = ouvert(n), fini = S.finis.includes(n), b = document.createElement("button"); b.className = "jeton"; b.disabled = !o; b.append(image(`ui/j-${!o ? "ferme" : fini ? "fait" : "ouvert"}.webp`)); b.setAttribute("aria-label", `Niveau ${n}${o ? fini ? ", terminé" : "" : ", fermé"}`); if (o) { const t = document.createElement("b"); t.textContent = n; b.append(t); b.onclick = () => jouer(n); } if (n === suite) vise = s; s.lastChild.append(b); }
    L.append(s);
  }); montrer("liste"); L.scrollTop = vise ? Math.max(0, vise.offsetTop - L.offsetTop - (L.clientHeight - vise.offsetHeight) / 2) : 0;
}

// ---------- réserve d'indices : 5 gratuits au plus, un de plus toutes les 30 minutes (jeu fermé compris) ; les indices achetés s'ajoutent sans limite ----------
const MAXI = 5, ATTENTE = 30 * 60000;
function reserve() { // remet la réserve à l'heure et la rend : n gratuits, p achetés, t = début de l'attente en cours
  const R = S.ind ??= { n: MAXI, p: 0, t: 0 }, m = Date.now(); if (R.n >= MAXI) { R.n = MAXI; R.t = 0; return R; } if (!R.t || R.t > m) R.t = m; const g = Math.floor((m - R.t) / ATTENTE); if (g) { R.n = Math.min(MAXI, R.n + g); R.t = R.n < MAXI ? R.t + g * ATTENTE : 0; garder(); } return R;
}
const resteIndices = () => { const R = reserve(); return R.n + R.p; };
function depenser() { const R = reserve(); if (R.n) { if (R.n === MAXI) R.t = Date.now(); R.n--; } else if (R.p) R.p--; else return false; garder(); majIndices(); return true; }
function ajouter(k) { reserve().p += k; garder(); majIndices(); }
const attente = () => { const R = reserve(); if (R.n >= MAXI) return ""; const s = Math.max(1, Math.ceil((R.t + ATTENTE - Date.now()) / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
function majIndices() {
  const k = resteIndices(), t = attente(), src = "ui/b-indice" + (k ? "" : "-attente") + ".webp", i = $("b-indice").firstChild; if (!i.src.endsWith(src)) i.src = src; $("i-nb").textContent = k; $("i-nb").hidden = !k; $("i-temps").textContent = t; $("i-temps").hidden = !!k || !t; $("b-indice").setAttribute("aria-label", k ? `Indice, il en reste ${k}` : "Plus d'indice");
  if ($("boutique").hidden) return; const R = reserve(); [...$("loupes").children].forEach((e, j) => { const v = "ui/loupe-" + (j < R.n ? "pleine" : "vide") + ".webp"; if (!e.src.endsWith(v)) e.src = v; }); $("r-achetes").textContent = R.p ? `et ${R.p} indice${R.p > 1 ? "s" : ""} en plus` : ""; $("r-achetes").hidden = !R.p; $("r-temps").textContent = t ? `Prochain indice gratuit dans ${t}` : "Ta réserve gratuite est pleine.";
}
setInterval(() => { if (P || !$("boutique").hidden) majIndices(); }, 1000);

// ---------- boutique ----------
// Prix provisoires. À la sortie, la version Android fournira window.ACHETER(id) et window.PUBLICITE(), deux fonctions qui rendent une promesse « vrai » quand l'achat ou la publicité est allé au bout.
const PACKS = [["indices_10", 10, "0,99 €", "pack-1"], ["indices_30", 30, "2,49 €", "pack-2"], ["indices_80", 80, "4,99 €", "pack-3"]];
function boutique() {
  if (!$("rayon").children.length) {
    for (let k = 0; k < MAXI; k++) $("loupes").append(image("ui/loupe-vide.webp"));
    for (const [id, k, prix, img] of PACKS) { const b = document.createElement("button"); b.className = "fiche"; b.setAttribute("aria-label", `${k} indices pour ${prix}`); b.append(image("ui/" + img + ".webp", "lot")); const t = document.createElement("b"); t.textContent = k + " indices"; const e = document.createElement("span"); e.className = "prix"; e.textContent = prix; b.append(t, e); b.onclick = () => acheter(id, k); $("rayon").append(b); }
  }
  $("b-pub").hidden = !window.PUBLICITE; $("b-note").hidden = !!window.ACHETER; $("voile").hidden = true; $("boutique").hidden = false; $("rayons").scrollTop = 0; majIndices(); if (!(history.state && history.state.jeu)) history.pushState({ jeu: 1 }, "");
}
function quitterBoutique() { $("boutique").hidden = true; $("partie").classList.remove("fige"); }
async function acheter(id, k) { if (!window.ACHETER) return carton("Bientôt !", "La boutique ouvrira à la sortie du jeu sur Google Play.", [["fermer", "Fermer", () => {}]]); if (await window.ACHETER(id).catch(() => false)) ajouter(k); }
async function publicite() { if (window.PUBLICITE && await window.PUBLICITE().catch(() => false)) ajouter(1); }

// ---------- partie ----------
let P = null, V = { s: 1, x: 0, y: 0, w: 0, h: 0, zw: 0, zh: 0 };
const nommes = () => P.D.objets.map((o, k) => k).filter(k => !P.D.objets[k].enigme), enigmes = () => P.D.objets.map((o, k) => k).filter(k => P.D.objets[k].enigme);
async function jouer(n) {
  $("voile").hidden = true; const D = N[n], v = D.objets.map(o => o.nom).join(), t = S.cours && S.cours.n === n && S.cours.v === v ? S.cours.t : []; montrer("partie"); const moi = P = { n, D, t, cases: [], vol: new Set(), pret: false }; majIndices(); S.cours = { n, t, v }; garder();
  const m = $("monde"); m.replaceChildren(); $("partie").classList.remove("fige"); $("attente").hidden = false; $("c-nom").textContent = D.nom; V.zw = $("zone").clientWidth; tour(); cadrer(true);
  await Promise.all([decor(m, n), ...D.objets.map((o, k) => { const i = o.i = image(dossier(n) + "r" + k + ".webp"); placer(i, o.r); i.style.zIndex = 2; i.style.visibility = t.includes(k) ? "visible" : "hidden"; m.append(i); return prete(i); })]);
  if (P !== moi) return; $("attente").hidden = true; moi.pret = true; if (t.length === D.objets.length) fin();
}
function tour() { // remplit les cases et l'énigme
  const reste = nommes().filter(k => !P.t.includes(k)), C = $("cases");
  if (!C.children.length) for (let k = 0; k < 6; k++) { const d = document.createElement("div"); d.className = "case"; C.append(d); }
  P.cases = P.cases.length ? P.cases : reste.slice(0, 6); while (P.cases.length < 6) P.cases.push(null);
  P.cases = P.cases.map(k => k !== null && (!P.t.includes(k) || P.vol.has(k)) ? k : (reste.find(j => !P.cases.includes(j)) ?? k));
  [...C.children].forEach((d, i) => { const k = P.cases[i]; d.className = "case" + (k === null ? " vide" : P.t.includes(k) && !P.vol.has(k) ? " fait" : ""); d.textContent = k === null ? "" : P.D.objets[k].nom; ajuster(d, Math.max(13, V.zw * .034), 12); });
  const e = enigmes().find(k => !P.t.includes(k) || P.vol.has(k)); P.enigme = e ?? null; $("e-nom").hidden = e === undefined; $("enigme").textContent = e === undefined ? "Toutes les énigmes sont résolues !" : "« " + P.D.objets[e].enigme + " »"; ajuster($("enigme"), Math.max(14, V.zw * .036), 12, $("cadre-enigme").clientHeight - 18 - $("e-nom").offsetHeight); $("c-nb").textContent = P.t.length + " / " + P.D.objets.length;
}
function cadrer(neuf) { // le décor couvre toujours la zone
  const z = $("zone"), m = $("monde"); V.zw = z.clientWidth; V.zh = z.clientHeight; const w = Math.max(V.zw, V.zh * 2 / 3); if (!neuf && V.w) { V.x *= w / V.w; V.y *= w / V.w; } V.w = w; V.h = w * 1.5; m.style.width = w + "px"; m.style.height = V.h + "px"; V.haut = $("compte").offsetTop + $("compte").offsetHeight; if (neuf) { V.s = 1; V.x = (V.zw - V.w) / 2; V.y = (V.haut + V.zh - V.h) / 2; } vue();
}
function vue() { V.s = Math.min(3.2, Math.max(1, V.s)); V.x = Math.min(0, Math.max(V.zw - V.w * V.s, V.x)); V.y = Math.min(0, Math.max(V.zh - V.h * V.s, V.y)); $("monde").style.transform = `translate(${V.x}px,${V.y}px) scale(${V.s})`; }
function grossir(f, cx, cy) { const s = Math.min(3.2, Math.max(1, V.s * f)); V.x = cx - (cx - V.x) * s / V.s; V.y = cy - (cy - V.y) * s / V.s; V.s = s; vue(); }
let glisse = 0; function aller(s, x, y) { cancelAnimationFrame(glisse); const a = { ...V }, t0 = performance.now(); (function pas(t) { const k = Math.min(1, Math.max(0, (t - t0) / 320)), e = k * k * (3 - 2 * k); V.s = a.s + (s - a.s) * e; V.x = a.x + (x - a.x) * e; V.y = a.y + (y - a.y) * e; vue(); if (k < 1) glisse = requestAnimationFrame(pas); })(t0); }
function dist(P0, x, y) { // distance (en points d'écran) entre le doigt et la silhouette
  let best = 1e9; for (const p of P0) { let dedans = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const ax = p[j][0] * V.w * V.s, ay = p[j][1] * V.h * V.s, bx = p[i][0] * V.w * V.s, by = p[i][1] * V.h * V.s; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) dedans = !dedans; const dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(x - ax - dx * k, y - ay - dy * k)); } if (dedans) return 0; } return best;
}
function toucher(x, y) { if (!P || !P.pret) return; const vus = [...P.cases, P.enigme].filter(k => k !== null && !P.t.includes(k)); let b = null, bd = 16; for (const k of vus) { const d = dist(P.D.objets[k].p, x - V.x, y - V.y); if (d < bd) { bd = d; b = k; } } if (b !== null) trouve(b); }
function trouve(k) {
  const o = P.D.objets[k], moi = P, col = $("col").getBoundingClientRect(), z = $("zone").getBoundingClientRect(), estE = !!o.enigme, but = (estE ? $("enigme") : $("cases").children[P.cases.indexOf(k)]).getBoundingClientRect();
  if ($("anneau") && P.vise === k) $("anneau").remove(); P.t.push(k); P.vol.add(k); garder(); $("c-nb").textContent = P.t.length + " / " + P.D.objets.length;
  const i = image(dossier(P.n) + "o" + k + ".webp"), w = o.c[2] * V.w * V.s, h = o.c[3] * V.h * V.s, x0 = z.left - col.left + V.x + o.c[0] * V.w * V.s, y0 = z.top - col.top + V.y + o.c[1] * V.h * V.s; i.style.width = w + "px"; i.style.height = h + "px"; i.style.transform = `translate(${x0}px,${y0}px)`;
  prete(i).then(() => {
    if (P !== moi) return; $("vol").append(i); o.i.style.visibility = "visible"; const s = Math.min(but.width * .8 / w, but.height * .82 / h), x1 = but.left - col.left + (but.width - w * s) / 2, y1 = but.top - col.top + (but.height - h * s) / 2, g = Math.min(1.25, 170 / Math.max(w, h)) || 1, gg = Math.max(1, g), mx = x0 - w * (gg - 1) / 2, my = y0 - h * (gg - 1) / 2 - 14;
    i.animate([{ transform: `translate(${x0}px,${y0}px) scale(1)`, easing: "ease-out" }, { transform: `translate(${mx}px,${my}px) scale(${gg})`, offset: .32, easing: "ease-in-out" }, { transform: `translate(${x1}px,${y1}px) scale(${s})` }], { duration: 780, fill: "forwards" }).onfinish = () => {
      i.remove(); moi.vol.delete(k); if (P !== moi) return; if (estE) { $("e-nom").hidden = true; $("enigme").textContent = "Trouvé : " + o.nom.toLowerCase() + " !"; setTimeout(() => P === moi && tour(), 1100); } else { const c = $("cases").children[P.cases.indexOf(k)]; if (c) c.className = "case fait"; setTimeout(() => P === moi && tour(), 650); }
      if (P.t.length === P.D.objets.length) setTimeout(() => P === moi && fin(), 1000);
    };
  });
}
function indice() {
  if (!P || !P.pret || $("anneau")) return; const vus = [...P.cases, P.enigme].filter(k => k !== null && !P.t.includes(k)); if (!vus.length) return;
  if (!depenser()) return carton("Plus d'indice", `Le prochain indice gratuit arrive dans ${attente()}.`, [["fermer", "Fermer", () => {}]]);
  const k = vus[Math.floor(Math.random() * vus.length)], c = P.D.objets[k].c, d = Math.max(96, Math.max(c[2] * V.w, c[3] * V.h) * 1.7) / V.w, cx = c[0] + c[2] / 2, cy = c[1] + c[3] / 2; P.vise = k;
  const a = image("ui/anneau.webp"); a.id = "anneau"; placer(a, [cx - d / 2, cy - d / 3, d, d / 1.5]); $("monde").append(a); a.animate([{ opacity: 0, transform: "scale(1.5)" }, { opacity: 1, transform: "scale(1)" }], { duration: 380, easing: "ease-out" }); aller(1, V.zw / 2 - cx * V.w, (V.haut + V.zh) / 2 - cy * V.h);
  setTimeout(() => { if (a.isConnected) a.remove(); }, 9000);
}
function carton(titre, texte, boutons) { $("k-titre").textContent = titre; $("k-texte").textContent = texte; $("k-boutons").replaceChildren(...boutons.map(([img, lib, f]) => { const b = document.createElement("button"); b.className = "plaque"; b.setAttribute("aria-label", lib); b.append(image("ui/" + img + ".webp")); b.onclick = () => { $("voile").hidden = true; $("partie").classList.remove("fige"); f(); }; return b; })); $("partie").classList.add("fige"); $("voile").hidden = false; }
function pause() { if (!P) return; const n = P.n; carton("Pause", P.D.nom, [["continuer", "Continuer", () => {}], ["rejouer", "Rejouer", () => { S.cours = null; jouer(n); }], ["les-niveaux", "Les niveaux", liste]]); }
function fin() {
  if (P.fini) return; P.fini = true; const n = P.n; if (!S.finis.includes(n)) S.finis.push(n); S.cours = null; garder(); const s = n + 1 <= OUVERTS && N[n + 1] ? n + 1 : null;
  if (s) { carton("Niveau " + n + " terminé !", "Les " + P.D.objets.length + " objets sont retrouvés. Direction : " + N[s].nom.replace(/^./, c => c.toLowerCase()) + ".", [["suivant", "Niveau suivant", () => jouer(s)], ["les-niveaux", "Les niveaux", liste]]); image(dossier(s) + "decor.webp"); }
  else carton(!DEMO ? "Tout est retrouvé !" : "Démo terminée !", !DEMO ? "Bravo, tu as fini les " + n + " niveaux." : "Bravo ! Le jeu complet t'attend : dix lieux à fouiller et cent niveaux.", [["les-niveaux", "Les niveaux", liste], ["b-accueil", "Accueil", accueil]]);
}

// ---------- doigts et souris ----------
const doigts = new Map(); let geste = null; const zone = $("zone");
const local = e => { const r = zone.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
zone.addEventListener("pointerdown", e => { if (e.button) return; try { zone.setPointerCapture(e.pointerId); } catch { /* pointeur déjà levé */ } cancelAnimationFrame(glisse); const p = local(e); doigts.set(e.pointerId, p); if (doigts.size === 1) geste = { x: p.x, y: p.y, bouge: false, t: performance.now() }; else if (geste) geste.bouge = true; });
zone.addEventListener("pointermove", e => {
  const a = doigts.get(e.pointerId); if (!a) return; const p = local(e);
  if (doigts.size === 1) { if (!geste.bouge && Math.hypot(p.x - geste.x, p.y - geste.y) > 9) geste.bouge = true; if (geste.bouge) { V.x += p.x - a.x; V.y += p.y - a.y; vue(); } else return; }
  else if (doigts.size === 2) { const b = [...doigts].find(([i]) => i !== e.pointerId)[1], d0 = Math.hypot(a.x - b.x, a.y - b.y) || 1, d1 = Math.hypot(p.x - b.x, p.y - b.y) || 1; V.x += (p.x - a.x) / 2; V.y += (p.y - a.y) / 2; grossir(d1 / d0, (p.x + b.x) / 2, (p.y + b.y) / 2); }
  doigts.set(e.pointerId, p);
});
const lever = e => { if (!doigts.delete(e.pointerId)) return; if (!doigts.size && geste) { if (!geste.bouge && e.type === "pointerup") toucher(geste.x, geste.y); geste = null; } };
zone.addEventListener("pointerup", lever); zone.addEventListener("pointercancel", lever);
zone.addEventListener("wheel", e => { e.preventDefault(); const p = local(e); grossir(Math.exp(-e.deltaY * .0016), p.x, p.y); }, { passive: false });
for (const t of ["contextmenu", "dblclick"]) document.addEventListener(t, e => e.preventDefault());
new ResizeObserver(() => { if (P) { cadrer(false); tour(); } }).observe(zone);
$("b-jouer").onclick = () => { const n = S.cours && N[S.cours.n] ? S.cours.n : prochain(); if (n) jouer(n); else liste(); };
$("b-liste").onclick = liste; $("b-retour").onclick = accueil; $("b-pause").onclick = pause; $("b-indice").onclick = indice;
$("b-boutique").onclick = boutique; $("b-ferme").onclick = quitterBoutique; $("b-pub").onclick = publicite;
// bouton « retour » du téléphone : ferme le carton, met en pause, puis remonte d'un écran
addEventListener("popstate", () => { const enJeu = !$("partie").hidden; if (!$("boutique").hidden) { if (!$("voile").hidden) { $("voile").hidden = true; history.pushState({ jeu: 1 }, ""); } else { quitterBoutique(); if ($("accueil").hidden) history.pushState({ jeu: 1 }, ""); } } else if (enJeu) { history.pushState({ jeu: 1 }, ""); if (P && P.fini) { $("voile").hidden = true; liste(); } else if ($("voile").hidden) pause(); else { $("voile").hidden = true; $("partie").classList.remove("fige"); } } else if (!$("liste").hidden) accueil(); });
accueil();

$("croix").onclick = () => { garder(); location.href = "../cekache.html"; }; // la croix ramène au site ; la partie en cours est gardée
