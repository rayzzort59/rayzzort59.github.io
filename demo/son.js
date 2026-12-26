"use strict";
// Sons du jeu : uniquement des enregistrements déjà générés (assets/audio), jamais de son fabriqué en code.
// Rien ne joue avant le premier geste du joueur ; la musique commence avec le premier niveau.
window.Son = (() => {
  const SR = 44100, AIRS = ["music_base", "music_super", "music_orbite", "music_supernova"], CLE = "demo-pitou-son", R = { musique: .5, effets: .8 };
  try { Object.assign(R, JSON.parse(localStorage.getItem(CLE) || "{}")); } catch (e) { /* navigation privée */ }
  let ac = null, gM, gE, infos = null, tonique = 5, baisse = 1; const sons = {}, attente = {}, FAM = {};

  function reveiller() { // appelé à chaque geste : l'iPhone n'autorise le son qu'à ce moment
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC();
      const doux = ac.createDynamicsCompressor(); doux.threshold.value = -9; doux.ratio.value = 6; doux.connect(ac.destination); // évite toute saturation quand beaucoup de boules éclatent
      gM = ac.createGain(); gE = ac.createGain(); gM.connect(doux); gE.connect(doux); gM.gain.value = 0; gE.gain.value = R.effets; regler();
      fetch("assets/audio/sons.json").then(r => r.json()).then(j => {
        infos = j; for (const n in j) { const k = /^note_([a-z]+)_/.exec(n); if (k && j[n].hz) (FAM[k[1]] = FAM[k[1]] || []).push({ n, hz: j[n].hz }); if (!n.startsWith("music")) charger(n); }
      }).catch(() => { /* pas de son plutôt qu'un jeu bloqué */ });
      setInterval(suivre, 400);
    }
    if (ac.state !== "running" && !document.hidden) ac.resume().catch(() => 0);
  }
  for (const e of ["pointerup", "touchend", "click", "keydown"]) document.addEventListener(e, reveiller, true);
  document.addEventListener("visibilitychange", () => { if (ac) (document.hidden ? ac.suspend() : ac.resume()).catch(() => 0); });
  function regler() { if (!ac) return; gM.gain.setTargetAtTime(R.musique * baisse, ac.currentTime, .12); gE.gain.setTargetAtTime(R.effets, ac.currentTime, .03); }
  function charger(n) {
    if (sons[n]) return Promise.resolve(sons[n]);
    return attente[n] || (attente[n] = fetch("assets/audio/" + n + ".mp3").then(r => r.arrayBuffer()).then(b => new Promise((ok, non) => ac.decodeAudioData(b, ok, non))).then(b => (sons[n] = b)).catch(() => null).finally(() => { delete attente[n]; }));
  }

  // ---------- musique : chaque air passe deux fois, puis le suivant ----------
  let voulu = null, joue = null, prepare = null;
  const long = n => infos[n].echantillons / SR, debut = n => (infos[n].decalageEncodeur || 0) / SR;
  function lancer(n, t, fondu) {
    const s = ac.createBufferSource(), g = ac.createGain(), d = debut(n), l = long(n); s.buffer = sons[n]; s.loop = true; s.loopStart = d; s.loopEnd = d + l; s.connect(g); g.connect(gM);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + fondu); s.start(t, d); joue = { n, s, g, fin: t + 2 * l }; tonique = infos[n].tonique || 0;
    for (const a of AIRS) if (a !== n) delete sons[a]; // un seul air gardé en mémoire
  }
  function eteindre(j, t, fondu) { j.g.gain.cancelScheduledValues(t); j.g.gain.setValueAtTime(1, t); j.g.gain.linearRampToValueAtTime(0, t + fondu); j.s.stop(t + fondu + .05); }
  function suivre() {
    if (!infos || !voulu || ac.state !== "running") return; const t = ac.currentTime;
    if (!joue) { const n = voulu; if (sons[n]) lancer(n, t + .05, 1.2); else charger(n); return; }
    if (joue.force) { const n = joue.force; if (sons[n]) { const j = joue; eteindre(j, t, 1); lancer(n, t + .5, .8); } else charger(n); return; }
    const reste = joue.fin - t; if (reste < 9) { const n = AIRS[(AIRS.indexOf(joue.n) + 1) % AIRS.length]; if (!sons[n]) charger(n); else if (reste < .9) { const j = joue, q = Math.max(t, j.fin); eteindre(j, q - .02, .3); lancer(n, q, .12); } }
  }
  function musique(monde) { const n = AIRS[monde % AIRS.length]; if (prepare === monde) return; prepare = monde; voulu = n; if (joue) joue.force = joue.n === n ? null : n; if (ac) suivre(); }

  // ---------- bruitages ----------
  const der = {};
  function fx(n, vol = 1, vitesse = 1, quand = 0) {
    if (!ac || !infos || !sons[n] || ac.state !== "running" || !R.effets) return null; const t = ac.currentTime + quand; if (Math.abs(t - (der[n] || -1)) < .03) return null; der[n] = t;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = sons[n]; s.playbackRate.value = vitesse; g.gain.value = vol; s.connect(g); g.connect(gE); s.start(t); return { s, g };
  }
  const GAMME = [0, 2, 4, 7, 9]; // notes toujours justes avec l'air qui joue
  function note(fam, k, vol, quand = 0) {
    const l = FAM[fam]; if (!l) return; let base = 523.25 * 2 ** (tonique / 12); if (base >= 800) base /= 2; k = Math.max(0, Math.min(8, k)); const f = base * 2 ** ((12 * Math.floor(k / 5) + GAMME[k % 5]) / 12);
    const b = l.reduce((a, x) => Math.abs(Math.log(f / x.hz)) < Math.abs(Math.log(f / a.hz)) ? x : a); der[b.n] = -1; fx(b.n, vol, f / b.hz, quand);
  }
  const varie = () => .96 + Math.random() * .08; let fanfare = null;
  function jingle(n) { if (fanfare) { fanfare.g.gain.setTargetAtTime(0, ac.currentTime, .12); } fanfare = fx(n, 1); if (!fanfare) return; const f = fanfare; baisse = .15; regler(); f.s.onended = () => { if (fanfare === f) { fanfare = null; baisse = 1; regler(); } }; }
  return {
    R, musique, note, regler,
    garder() { try { localStorage.setItem(CLE, JSON.stringify(R)); } catch (e) { /* navigation privée */ } regler(); },
    clic: () => fx("sfx_clic", .6, varie()),
    tir: () => fx("sfx_bloup", .55, .95 * varie()),
    pose: () => fx("sfx_tock", .5, varie() * 1.12),
    echange: () => fx("sfx_tic", .6, varie()),
    combinaison(n, suite) { for (let i = 0; i < Math.min(5, Math.ceil(n / 1.5)); i++) note("kalimba", Math.min(4, suite - 1) + i, .85, .05 + i * .075); },
    eclat: () => fx("sfx_bloup", .32, 1.5 * varie()),
    chute: n => note("marimba", Math.min(6, 1 + Math.floor(n / 3)), .75, .28),
    bravo: () => fx("sfx_glisse", .75, 1, .12),
    pleine: () => { note("cloche", 2, .7, .2); note("cloche", 4, .6, .42); },
    eruption: () => { fx("sfx_bloup", .95, .8); fx("sfx_souffle", .75, 1, .28); },
    boules: () => { for (let i = 0; i < 5; i++) { der.sfx_bloup = -1; fx("sfx_bloup", .45, 1.1 + i * .06, .33 + i * .045); } },
    gagne: e => jingle(["jingle_gain_big", "jingle_gain_big", "jingle_gain_mega", "jingle_gain_epic"][e]),
    rate: () => { note("marimba", 3, .7); note("marimba", 1, .65, .2); note("marimba", 0, .6, .4); },
    monde: () => fx("sfx_etoiles", .6),
    pause(oui) { if (fanfare) return; baisse = oui ? .4 : 1; regler(); },
    couperFanfare() { if (fanfare) { const f = fanfare; fanfare = null; f.g.gain.setTargetAtTime(0, ac.currentTime, .1); f.s.stop(ac.currentTime + .6); } baisse = 1; regler(); },
    get etat() { return { ctx: ac && ac.state, air: joue && joue.n, reste: joue && joue.fin - ac.currentTime, musique: gM && gM.gain.value, effets: gE && gE.gain.value, tonique }; },
    get noeuds() { return { ac, gM, gE }; }, avancer() { if (joue) joue.fin = ac.currentTime + 2; },
  };
})();
