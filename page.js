if (/^#(montgolfia|prochain)$/.test(location.hash) && document.querySelector(".duo")) location.replace("montgolfia.html"); // anciens liens

// Les mondes : une bande ouverte à la fois. Sur ordinateur elles défilent seules tant qu'on n'y touche pas.
const calme = matchMedia("(prefers-reduced-motion:reduce)").matches, large = matchMedia("(min-width:900px)"), frise = document.querySelector(".frise"), bandes = frise ? [...frise.children] : [];
let ici = 0, libre = !calme, vue = false;
const ouvre = n => { ici = n; bandes.forEach((b, i) => { b.classList.toggle("la", i === n); b.setAttribute("aria-expanded", i === n); }); };
bandes.forEach((b, i) => { b.addEventListener("click", () => { libre = false; ouvre(i); }); b.addEventListener("pointerenter", e => { if (e.pointerType === "mouse" && large.matches) { libre = false; ouvre(i); } }); b.addEventListener("focus", () => { if (b.matches(":focus-visible")) { libre = false; ouvre(i); } }); });
if (frise) frise.addEventListener("pointerleave", () => { libre = !calme; });
if (frise) new IntersectionObserver(e => { vue = e[0].isIntersecting; }, { threshold: .5 }).observe(frise);
if (frise) setInterval(() => { if (libre && vue && large.matches && !document.hidden) ouvre((ici + 1) % bandes.length); }, 3200);

// Le film du jeu : joue seulement quand on le voit ; un toucher l'arrête ou le relance.
for (const film of document.querySelectorAll("video")) {
  let voulu = !calme;
  new IntersectionObserver(e => { if (e[0].isIntersecting && voulu) film.play().catch(() => {}); else film.pause(); }, { threshold: .3 }).observe(film);
  film.addEventListener("click", () => { voulu = film.paused; voulu ? film.play().catch(() => {}) : film.pause(); });
}

// Menus de la barre : un seul ouvert à la fois, refermé dès qu'on touche ailleurs. À la souris, ils s'ouvrent au survol.
const menus = [...document.querySelectorAll(".barre details")], ferme = sauf => menus.forEach(d => { if (d !== sauf) d.open = false; });
document.addEventListener("click", e => { const d = e.target.closest(".barre details"); ferme(e.target.closest(".liste a") ? null : d); }); document.addEventListener("keydown", e => { if (e.key === "Escape") ferme(); });
if (matchMedia("(hover:hover) and (min-width:900px)").matches) for (const d of menus) { let t; d.addEventListener("pointerenter", () => { clearTimeout(t); ferme(d); d.open = true; }); d.addEventListener("pointerleave", () => { t = setTimeout(() => { d.open = false; }, 220); }); d.querySelector("summary").addEventListener("click", e => { if (e.detail) { e.preventDefault(); d.open = true; } }); }
