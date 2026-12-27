// Cékaché, l'aventure : téléphone couché, un décor large après l'autre, reliés par l'histoire (histoire.js).
"use strict";
const $ = i => document.getElementById(i), N = window.NIVEAUX || {}, CH = window.CHAPITRES, RECITS = window.RECITS || {}, RATIO = 2.4, COUPE = .09; // RATIO : largeur / hauteur du décor ; COUPE : part du haut (toujours du mur vide) qui peut sortir de l'écran
const typo = t => t.replace(/'/g, "’"), typoTout = o => { for (const k in o) if (typeof o[k] === "string") o[k] = typo(o[k]); else if (o[k] && typeof o[k] === "object") typoTout(o[k]); }; typoTout(CH); typoTout(RECITS); for (const d of Object.values(N)) for (const o of d.objets) { o.nom = typo(o.nom); if (o.enigme) o.enigme = typo(o.enigme); }
const CLE = "cekache-aventure";
let S; try { S = JSON.parse(localStorage.getItem(CLE)); } catch { /* stockage refusé */ } S = Object.assign({ finis: [], lus: [], cours: null }, S);
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch { /* stockage refusé */ } };
const LIBRE = window.LIBRE || location.port === "8465"; // toutes les pièces construites sont ouvertes (essais et démo du site) ; dans le jeu publié, elles s'ouvrent l'une après l'autre
const ouvert = n => !!N[n] && (LIBRE || n === 1 || S.finis.includes(n - 1) || S.finis.includes(n));
const prochain = () => Object.keys(N).map(Number).sort((a, b) => a - b).find(n => !S.finis.includes(n)) ?? null;
const etape = n => (CH[Math.floor((n - 1) / 10)].etapes || [])[(n - 1) % 10] || "";
const dossier = n => "niveaux/" + String(n).padStart(2, "0") + "/";
const POLICES = Promise.all(["600 16px 'Playfair Display'", "600 16px Lora", "italic 500 16px Lora"].map(f => document.fonts.load(f, "éœ«»"))).catch(() => {});
const image = (src, cl) => { const i = new Image(); i.alt = ""; i.draggable = false; i.decoding = "async"; if (cl) i.className = cl; i.src = src; return i; };
const prete = i => i.decode ? i.decode().catch(() => {}) : new Promise(r => { i.onload = i.onerror = r; });
const placer = (i, r) => { i.style.left = r[0] * 100 + "%"; i.style.top = r[1] * 100 + "%"; i.style.width = r[2] * 100 + "%"; i.style.height = r[3] * 100 + "%"; };
const bouton = (b, texte) => { b.innerHTML = '<i></i><i class="survol"></i><i class="appui"></i>'; b.append(texte); return b; };
function decor(boite, n) { // décor complet + ce qui bouge
  const D = N[n], f = dossier(n), d = image(f + "decor.webp"); placer(d, [0, 0, 1, 1]); boite.append(d); const l = [d];
  D.mobiles.forEach((m, k) => { const i = image(f + "m" + k + ".webp", m.t); placer(i, m.r); i.style.transformOrigin = m.o[0] + "% " + m.o[1] + "%"; i.style.setProperty("--a", m.a + "deg"); i.style.setProperty("--d", m.d + "s"); i.style.zIndex = 4; boite.append(i); l.push(i); });
  return Promise.all(l.map(prete));
}
function montrer(id) { for (const e of ["accueil", "carte", "partie"]) $(e).hidden = e !== id; if (id !== "accueil") $("mer").pause(); const e = $(id); e.classList.remove("entre"); void e.offsetWidth; e.classList.add("entre"); if (id !== "accueil" && !(history.state && history.state.jeu)) history.pushState({ jeu: 1 }, ""); if (id !== "partie") { P = null; $("monde").replaceChildren(); $("vol").replaceChildren(); $("recit").hidden = true; } }
function ajuster(e, max, min, haut) { // la plus grande taille qui tient dans la case, jamais sous le minimum lisible
  const L = e.clientWidth, H = haut ?? e.clientHeight, g = document.createRange(); if (!L) return true; g.selectNodeContents(e); for (let t = max; t >= min; t -= .5) { e.style.fontSize = t + "px"; const r = g.getBoundingClientRect(); if (r.width <= L + .5 && r.height <= H + .5) return true; } return false;
}

// ---------- accueil et carte ----------
function accueil() {
  $("b-jouer").textContent = S.cours || S.finis.length ? "Continuer" : "Commencer l’aventure"; $("b-carte").textContent = "Les chapitres"; $("b-boutique").textContent = "La boutique"; montrer("accueil");
  const p = $("paysage"), m = $("mer"); Promise.all([prete($("ciel")), prete($("terre"))]).then(() => p.classList.add("pret")); m.onplaying = () => m.classList.add("joue"); m.play().catch(() => {}); // sans vidéo, la mer peinte reste en place
}
document.addEventListener("visibilitychange", () => { if (!$("accueil").hidden) document.hidden ? $("mer").pause() : $("mer").play().catch(() => {}); });
function carte() {
  const L = $("chemin"), suite = prochain(); L.replaceChildren(); let vise = null;
  CH.forEach((c, g) => {
    const s = document.createElement("div"), ici = suite !== null ? Math.floor((suite - 1) / 10) === g : g === 0, libre = g === 0 || (!!N[g * 10 + 1] && (LIBRE || S.finis.includes(g * 10))); s.className = "lieu" + (libre ? "" : " ferme"); s.innerHTML = `<div class="vue"><div style="background-image:url(ui/lieu-${c.img}.webp)"></div></div><small>Chapitre ${g + 1}</small><h3>${c.nom}</h3><p>${c.texte}</p><div class="pas"></div>`;
    for (let k = 1; k <= 10; k++) { const n = g * 10 + k, o = libre && ouvert(n), b = document.createElement("button"), fait = S.finis.includes(n); b.className = "point" + (fait ? " fait" : o ? " ouvert" : ""); b.disabled = !o; b.setAttribute("aria-label", `Étape ${n}${fait ? ", terminée" : o ? "" : ", fermée"}`); b.append(image("ui/pas" + (fait ? "-fait" : o ? "" : "-ferme") + ".webp")); if (!fait) { const t = document.createElement("b"); t.textContent = k; b.append(t); } if (o) b.onclick = () => jouer(n); s.lastChild.append(b); }
    if (ici) vise = s; L.append(s);
  });
  montrer("carte"); L.scrollLeft = vise ? Math.max(0, vise.offsetLeft - (L.clientWidth - vise.offsetWidth) / 2) : 0;
}

// ---------- le récit : pages du carnet ----------
function recit(pages, apres) { // enchaîne les pages puis appelle la suite
  let i = 0; const page = () => { const p = pages[i]; $("p-sur").textContent = p.sur || ""; $("p-titre").textContent = p.titre; $("p-texte").textContent = p.texte; $("p-lettre").textContent = p.lettre || ""; $("p-lettre").hidden = !p.lettre; const z = $("p-image"); z.replaceChildren(); if (p.image) z.append(image(p.image)); $("page").classList.toggle("seule", !p.image);
    $("p-boutons").replaceChildren(...(p.boutons || [["Continuer", null]]).map(([t, f], j) => { const b = bouton(document.createElement("button"), t); b.className = "bt" + (j ? " second" : ""); b.onclick = () => { if (f) { $("recit").hidden = true; f(); } else if (++i < pages.length) page(); else { $("recit").hidden = true; $("partie").classList.remove("fige"); apres && apres(); } }; return b; })); $("page").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" }); };
  $("recit").hidden = false; $("partie").classList.add("fige"); page();
}
function carnet() { // relit les pages déjà reçues, la plus récente d'abord
  if (!P) return; const l = []; for (let n = P.n; n >= 1; n--) { const r = RECITS[n]; if (!r) continue; if (S.finis.includes(n) && n !== P.n && r.apres) l.push({ ...r.apres, de: n }); if (r.avant) l.push(...(n === P.n ? r.avant : [])); } if (!l.length) return; const n = P.n, r = RECITS[n]; recit(l.map((p, i) => ({ ...p, image: p.objet ? vignette(p.de) : null, boutons: [[i < l.length - 1 ? "Page suivante" : "Reprendre", null]] })));
}
const vignette = n => "recits/" + String(n).padStart(2, "0") + ".webp"; // l'objet de l'histoire, photographié en grand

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
  const k = resteIndices(), t = attente(), src = "ui/jeu-indice" + (k ? "" : "-vide") + ".webp", i = $("b-indice").firstChild; if (!i.src.endsWith(src)) i.src = src; $("i-nb").textContent = k; $("i-nb").hidden = !k; $("i-temps").textContent = t; $("i-temps").hidden = !!k || !t; $("b-indice").setAttribute("aria-label", k ? `Indice, il en reste ${k}` : "Plus d'indice");
  if ($("boutique").hidden) return; const R = reserve(); [...$("loupes").children].forEach((e, j) => { const v = "ui/loupe-" + (j < R.n ? "pleine" : "vide") + ".webp"; if (!e.src.endsWith(v)) e.src = v; }); $("r-achetes").textContent = R.p ? `et ${R.p} indice${R.p > 1 ? "s" : ""} en plus` : ""; $("r-achetes").hidden = !R.p; $("r-temps").textContent = t ? `Prochain indice gratuit dans ${t}` : "Ta réserve gratuite est pleine.";
}
setInterval(() => { if (P || !$("boutique").hidden) majIndices(); }, 1000);

// ---------- boutique ----------
// Prix provisoires. À la sortie, la version Android fournira window.ACHETER(id) et window.PUBLICITE(), deux fonctions qui rendent une promesse « vrai » quand l'achat ou la publicité est allé au bout.
const PACKS = [["indices_10", 10, "0,99 €", "pack-1"], ["indices_30", 30, "2,49 €", "pack-2"], ["indices_80", 80, "4,99 €", "pack-3"]];
function boutique() {
  if (!$("rayon").children.length) {
    for (let k = 0; k < MAXI; k++) $("loupes").append(image("ui/loupe-vide.webp"));
    const fiche = (img, nom, prix, f) => { const b = document.createElement("button"); b.className = "fiche"; b.setAttribute("aria-label", `${nom}, ${prix}`); b.append(image("ui/" + img + ".webp", "lot")); const t = document.createElement("b"); t.textContent = nom; const e = document.createElement("span"); e.className = "prix"; e.textContent = prix; b.append(t, e); b.onclick = f; $("rayon").append(b); };
    if (window.PUBLICITE) fiche("loupe-pleine", "1 indice", "Voir une pub", publicite); for (const [id, k, prix, img] of PACKS) fiche(img, k + " indices", prix, () => acheter(id, k));
  }
  $("b-note").hidden = !!window.ACHETER; $("voile").hidden = true; $("boutique").hidden = false; majIndices(); if (!(history.state && history.state.jeu)) history.pushState({ jeu: 1 }, "");
}
function quitterBoutique() { $("boutique").hidden = true; $("partie").classList.remove("fige"); }
async function acheter(id, k) { if (!window.ACHETER) return carton("Bientôt !", "La boutique ouvrira à la sortie du jeu sur Google Play.", [["Fermer", () => {}]]); if (await window.ACHETER(id).catch(() => false)) ajouter(k); }
async function publicite() { if (window.PUBLICITE && await window.PUBLICITE().catch(() => false)) ajouter(1); }

// ---------- partie ----------
let P = null, V = { s: 1, x: 0, y: 0, w: 0, h: 0, zw: 0, zh: 0 };
const nommes = () => P.D.objets.map((o, k) => k).filter(k => !P.D.objets[k].enigme), enigmes = () => P.D.objets.map((o, k) => k).filter(k => P.D.objets[k].enigme);
async function jouer(n) {
  $("voile").hidden = $("recit").hidden = true; const D = N[n], v = D.objets.map(o => o.nom).join(), t = S.cours && S.cours.n === n && S.cours.v === v ? S.cours.t : []; montrer("partie"); const moi = P = { n, D, t, cases: [], vol: new Set(), pret: false }; majIndices(); S.cours = { n, t, v }; garder();
  const m = $("monde"); m.replaceChildren(); $("partie").classList.remove("fige"); $("attente").hidden = false; disposer(); tour(); cadrer(true); new Image().src = vignette(n); POLICES.then(() => { if (P === moi) { disposer(); tour(); } });
  const r = RECITS[n], lire = r && r.avant && !S.lus.includes(n); if (lire) recit(r.avant, () => { S.lus.push(n); garder(); });
  await Promise.all([POLICES, decor(m, n), ...D.objets.map((o, k) => { const i = o.i = image(dossier(n) + "r" + k + ".webp"); placer(i, o.r); i.style.zIndex = 2; i.style.visibility = t.includes(k) ? "visible" : "hidden"; m.append(i); return prete(i); })]);
  if (P !== moi) return; $("attente").hidden = true; moi.pret = true; if (t.length === D.objets.length) fin();
}
function tour() { // la liste des objets demandés et l'énigme du moment
  const C = $("noms"), reste = nommes().filter(k => !P.t.includes(k)), grand = $("partie").classList.contains("grand"), deux = $("partie").classList.contains("deux"), max = grand || deux ? 6 : 5;
  if (P.cases.length) P.cases = P.cases.map(k => P.t.includes(k) && !P.vol.has(k) ? (reste.find(j => !P.cases.includes(j)) ?? null) : k).filter(k => k !== null); for (const k of reste) if (P.cases.length < max && !P.cases.includes(k)) P.cases.push(k);
  const dessiner = () => { for (const e of [...C.children]) if (!P.cases.includes(+e.dataset.k)) e.remove(); P.cases.forEach((k, i) => { let e = [...C.children].find(x => +x.dataset.k === k); if (!e) { e = document.createElement("span"); e.className = "nom"; e.dataset.k = k; e.innerHTML = "<i></i><b></b>"; e.lastChild.textContent = P.D.objets[k].nom; e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out" }); } if (C.children[i] !== e) C.insertBefore(e, C.children[i] || null); }); };
  dessiner(); if (grand) C.style.gridTemplateColumns = `repeat(${C.clientWidth / P.cases.length >= 158 ? P.cases.length : 3}, minmax(0, 200px))`;
  const g = document.createRange(), large = e => { g.selectNodeContents(e); return g.getBoundingClientRect().width; }, tient = () => { for (let t = grand ? 18 : C.clientHeight < 24 ? 16 : 17; t >= 13; t -= .5) { C.style.fontSize = t + "px"; if (grand ? [...C.children].every(e => large(e.querySelector("b")) <= e.clientWidth - 16) : deux ? C.scrollHeight <= C.clientHeight + 1 && [...C.children].every(e => e.offsetWidth <= C.clientWidth) : [...C.children].reduce((a, e) => a + e.offsetWidth, 0) <= C.clientWidth) return true; } return false; };
  while (!tient() && P.cases.length > 3) { P.cases.pop(); dessiner(); }
  const e = enigmes().find(k => !P.t.includes(k) || P.vol.has(k)); P.enigme = e ?? null; const q = $("enigme"), txt = e === undefined ? "Toutes les énigmes sont résolues." : "« " + P.D.objets[e].enigme + " »"; if (q.dataset.t !== txt) { q.dataset.t = txt; q.innerHTML = e === undefined ? "" : "<b>Énigme</b>"; q.append(txt); q.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out" }); } ajuster(q, grand ? 25 : 16, 12.5); progres();
}
const progres = () => { $("compteur").textContent = P.t.length + " / " + P.D.objets.length; $("fil-or").style.transform = `translateX(${(P.t.length / P.D.objets.length - 1) * 100}%)`; };
function disposer() { // décor entier sur toute la largeur, barre dessous ; s'il manque de la hauteur, seul un peu de mur du haut sort de l'écran, puis le décor rétrécit
  const c = $("col"), st = getComputedStyle(c), W = c.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight), H = c.clientHeight, G = parseFloat(st.paddingLeft), bmin = Math.max(56, Math.min(84, H * .155)); let dw = W, dh = W / RATIO, sh, bh, y = 0, cadre = 0;
  if (H - bmin >= dh) { bh = Math.min(H - dh, Math.max(bmin, Math.min(200, H * .25))); sh = dh; const r = H - dh - bh; if (r > 40) { cadre = 12; dw = W - 48; dh = sh = dw / RATIO; y = Math.round((H - sh - bh - 24) / 2) + 6; } }
  else { bh = bmin; sh = H - bh; if (sh < dh * (1 - COUPE)) { dh = sh / (1 - COUPE); dw = Math.round(dh * RATIO); cadre = 7; } }
  const p = $("partie"), z = (e, x, t, w, h) => { e.style.left = x + "px"; e.style.top = t + "px"; e.style.width = w + "px"; e.style.height = h + "px"; }; p.classList.toggle("cadre", !!cadre); p.classList.toggle("grand", bh >= 130); p.classList.toggle("deux", bh >= 82 && bh < 130); p.style.setProperty("--bois", cadre + "px"); p.style.setProperty("--bh", Math.round(bh) + "px");
  z($("scene"), G + Math.round((W - dw) / 2), y, dw, Math.round(sh)); const by = y ? y + sh + 18 : H - bh; z($("barre"), 0, by, c.clientWidth, y ? Math.min(bh, H - by) : bh); V.dh = dh;
}
function cadrer(neuf) { const z = $("zone"), m = $("monde"); V.zw = z.clientWidth; V.zh = z.clientHeight; const w = V.zw; if (!neuf && V.w) { V.x *= w / V.w; V.y *= w / V.w; } V.w = w; V.h = w / RATIO; m.style.width = w + "px"; m.style.height = V.h + "px"; if (neuf) { V.s = 1; V.x = 0; V.y = V.zh - V.h; } vue(); } // au repos, le bas du décor touche la barre
function vue() { V.s = Math.min(3.2, Math.max(1, V.s)); V.x = Math.min(0, Math.max(V.zw - V.w * V.s, V.x)); V.y = Math.min(0, Math.max(V.zh - V.h * V.s, V.y)); $("monde").style.transform = `translate(${V.x}px,${V.y}px) scale(${V.s})`; }
function grossir(f, cx, cy) { const s = Math.min(3.2, Math.max(1, V.s * f)); V.x = cx - (cx - V.x) * s / V.s; V.y = cy - (cy - V.y) * s / V.s; V.s = s; vue(); }
let glisse = 0; function aller(s, x, y) { cancelAnimationFrame(glisse); const a = { ...V }, t0 = performance.now(); (function pas(t) { const k = Math.min(1, Math.max(0, (t - t0) / 320)), e = k * k * (3 - 2 * k); V.s = a.s + (s - a.s) * e; V.x = a.x + (x - a.x) * e; V.y = a.y + (y - a.y) * e; vue(); if (k < 1) glisse = requestAnimationFrame(pas); })(t0); }
function dist(P0, x, y) { // distance (en points d'écran) entre le doigt et la silhouette
  let best = 1e9; for (const p of P0) { let dedans = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const ax = p[j][0] * V.w * V.s, ay = p[j][1] * V.h * V.s, bx = p[i][0] * V.w * V.s, by = p[i][1] * V.h * V.s; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) dedans = !dedans; const dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(x - ax - dx * k, y - ay - dy * k)); } if (dedans) return 0; } return best;
}
function toucher(x, y) { if (!P || !P.pret) return; const vus = [...P.cases, P.enigme].filter(k => k !== null && !P.t.includes(k)); let b = null, bd = 16; for (const k of vus) { const d = dist(P.D.objets[k].p, x - V.x, y - V.y); if (d < bd) { bd = d; b = k; } } if (b !== null) trouve(b); else $("noms").animate([0, -3, 3, -2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 260, easing: "ease-in-out" }); } // rien à cet endroit : la liste fait un petit « non »
function trouve(k) {
  const o = P.D.objets[k], moi = P, col = $("col").getBoundingClientRect(), z = $("zone").getBoundingClientRect(), estE = !!o.enigme, nom = [...$("noms").children].find(e => +e.dataset.k === k), but = (estE ? $("enigme") : nom).getBoundingClientRect();
  if ($("anneau") && P.vise === k) $("anneau").remove(); P.t.push(k); P.vol.add(k); garder(); progres();
  const i = image(dossier(P.n) + "o" + k + ".webp"), w = o.c[2] * V.w * V.s, h = o.c[3] * V.h * V.s, x0 = z.left - col.left + V.x + o.c[0] * V.w * V.s, y0 = z.top - col.top + V.y + o.c[1] * V.h * V.s; i.style.width = w + "px"; i.style.height = h + "px"; i.style.transform = `translate(${x0}px,${y0}px)`;
  prete(i).then(() => {
    if (P !== moi) return; $("vol").append(i); o.i.style.visibility = "visible"; const s = Math.min(but.width * .8 / w, Math.max(but.height, 34) * .95 / h), x1 = but.left - col.left + (but.width - w * s) / 2, y1 = but.top - col.top + (but.height - h * s) / 2, g = Math.max(1, Math.min(1.5, 150 / Math.max(w, h))), mx = Math.max(6, Math.min(col.width - w * g - 6, x0 - w * (g - 1) / 2)), my = Math.max(6, y0 - h * (g - 1) / 2 - 14);
    i.animate([{ transform: `translate(${x0}px,${y0}px) scale(1)`, easing: "ease-out" }, { transform: `translate(${mx}px,${my}px) scale(${g})`, offset: .34, easing: "ease-in-out" }, { transform: `translate(${x1}px,${y1}px) scale(${s})` }], { duration: 820, fill: "forwards" }).onfinish = () => {
      i.remove(); moi.vol.delete(k); if (P !== moi) return; if (estE) { const q = $("enigme"); q.dataset.t = ""; q.innerHTML = '<img class="coche" src="ui/coche.webp" alt="">'; q.append(o.nom); setTimeout(() => P === moi && tour(), 1100); } else { nom.classList.add("fait"); nom.append(image("ui/coche.webp", "coche")); setTimeout(() => P === moi && tour(), 900); }
      if (P.t.length === P.D.objets.length) setTimeout(() => P === moi && fin(), 1000);
    };
  });
}
function indice() {
  if (!P || !P.pret || $("anneau")) return; const vus = [...P.cases, P.enigme].filter(k => k !== null && !P.t.includes(k)); if (!vus.length) return;
  if (!depenser()) return carton("Plus d'indice", `Le prochain indice gratuit arrive dans ${attente()}.`, [["Fermer", () => {}]]);
  const k = vus[Math.floor(Math.random() * vus.length)], c = P.D.objets[k].c, d = Math.max(84, Math.max(c[2] * V.w, c[3] * V.h) * 1.6) / V.w, cx = c[0] + c[2] / 2, cy = c[1] + c[3] / 2; P.vise = k;
  const a = image("ui/anneau.webp"); a.id = "anneau"; placer(a, [cx - d / 2, cy - d * RATIO / 2, d, d * RATIO]); $("monde").append(a); a.animate([{ opacity: 0, transform: "scale(1.5)" }, { opacity: 1, transform: "scale(1)" }], { duration: 380, easing: "ease-out" }); aller(1, 0, V.zh - V.h);
  setTimeout(() => { if (a.isConnected) a.remove(); }, 9000);
}
function carton(titre, texte, boutons) { $("k-titre").textContent = typo(titre); $("k-texte").textContent = typo(texte); $("k-boutons").replaceChildren(...boutons.map(([lib, f], j) => { const b = bouton(document.createElement("button"), lib); b.className = "bt" + (j ? " second" : ""); b.onclick = () => { $("voile").hidden = true; $("partie").classList.remove("fige"); f(); }; return b; })); $("partie").classList.add("fige"); $("voile").hidden = false; }
function pause() { if (!P) return; const n = P.n; carton("Pause", P.D.nom, [["Continuer", () => {}], ["Rejouer", () => { S.cours = null; jouer(n); }], ["Les chapitres", carte], ["Quitter la démo", quitter]]); }
function fin() { // tout est retrouvé : l'indice se dévoile et mène à l'étape suivante
  if (P.fini) return; P.fini = true; const n = P.n, r = (RECITS[n] || {}).apres || { titre: "Tout est retrouvé", texte: "" }; if (!S.finis.includes(n)) S.finis.push(n); S.cours = null; garder(); const s = N[n + 1] ? n + 1 : null, nom = etape(n + 1);
  const plus = (RECITS[n] || {}).suite, choix = s ? [[nom || "Continuer", () => jouer(s)], ["Les chapitres", carte]] : [["Les chapitres", carte], ["Rejouer", () => jouer(n)]], page = { ...r, image: r.objet ? vignette(n) : null };
  recit(plus ? [page, { ...plus, boutons: choix }] : [{ ...page, boutons: choix }]); if (s) image(dossier(s) + "decor.webp");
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
new ResizeObserver(() => { if (P) { disposer(); cadrer(false); tour(); } }).observe($("col"));
$("chemin").addEventListener("wheel", e => { if (!e.deltaX) $("chemin").scrollLeft += e.deltaY; }, { passive: true });
$("b-jouer").onclick = () => { const n = S.cours && N[S.cours.n] ? S.cours.n : prochain(); if (n) jouer(n); else carte(); };
$("b-carte").onclick = carte; $("b-retour").onclick = accueil; $("b-pause").onclick = pause; $("b-indice").onclick = indice; $("b-carnet").onclick = carnet; $("b-boutique").onclick = boutique; $("b-ferme").onclick = quitterBoutique;
// bouton « retour » du téléphone : ferme la fenêtre ouverte, met en pause, puis remonte d'un écran
addEventListener("popstate", () => { const rester = () => history.pushState({ jeu: 1 }, ""); if (!$("boutique").hidden) { if (!$("voile").hidden) { $("voile").hidden = true; rester(); } else { quitterBoutique(); if ($("accueil").hidden) rester(); } } else if (!$("partie").hidden) { rester(); if (P && P.fini) carte(); else if (!$("recit").hidden) { /* la page se lit avant de jouer */ } else if ($("voile").hidden) pause(); else { $("voile").hidden = true; $("partie").classList.remove("fige"); } } else if (!$("carte").hidden) accueil(); });
accueil();

function quitter() { garder(); location.href = "../cekache.html"; } // la croix ramène au site ; la partie en cours est gardée
for (const b of document.querySelectorAll(".croix")) b.onclick = quitter;
