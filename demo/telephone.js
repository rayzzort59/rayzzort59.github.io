"use strict";
// Ce qui dépend du téléphone : bouton retour d'Android, mise en veille, jeu hors connexion.
(() => {
  const C = window.Capacitor, App = C && C.Plugins && C.Plugins.App;
  if (App) { // application installée (iPhone, Android)
    App.addListener("backButton", () => { if (!window.JEU || !JEU.retour()) App.exitApp(); });
    App.addListener("pause", () => window.JEU && JEU.pauser());
  }
  for (const e of ["gesturestart", "dblclick"]) document.addEventListener(e, x => x.preventDefault(), { passive: false }); // pas de zoom accidentel sur iPhone
})();
