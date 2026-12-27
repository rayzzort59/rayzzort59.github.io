// L'aventure : dix chapitres qui se suivent, dix étapes par chapitre. Chaque étape donne l'indice qui mène à la suivante.
window.CHAPITRES = [
  { nom: "Le phare", img: "phare", texte: "Anselme a disparu. Tout commence dans son bureau.", etapes: ["Le bureau du gardien", "La chambre du gardien", "La cuisine du gardien", "La réserve de vivres", "La remise du phare", "La salle des machines", "Le poste de radio", "La salle de la lanterne", "La terrasse du phare", "Le hangar à bateaux"] },
  { nom: "Le galion", img: "galion", texte: "Sa barque mène à l'épave échouée sous le phare." },
  { nom: "Le village", img: "village", texte: "Un ticket retrouvé à bord vient d'une boutique du port." },
  { nom: "L'école", img: "ecole", texte: "L'antiquaire reconnaît la photo : trois amis de classe." },
  { nom: "La gare", img: "gare", texte: "Odile, la deuxième, a pris le train de 8 h 12." },
  { nom: "Le manoir", img: "manoir", texte: "Le train s'arrête devant le manoir d'Odile." },
  { nom: "La cuisine", img: "cuisine", texte: "La porte de service cache la recette codée." },
  { nom: "L'atelier", img: "atelier", texte: "Basile, le troisième, y a fabriqué une clé." },
  { nom: "La forêt", img: "foret", texte: "La clé ouvre une cabane, au bout du sentier." },
  { nom: "Le château", img: "chateau", texte: "Là où les trois amis ont enterré leur trésor." },
];
// avant : pages lues en arrivant ; apres : page lue quand tout est retrouvé (objet = l'objet du décor qui cache l'indice) ; suite : page de fin de chapitre
window.RECITS = {
  1: {
    avant: [
      { sur: "Chapitre 1 · Le phare", titre: "La lampe éteinte", texte: "Depuis quarante ans, ton grand-père Anselme garde le phare. Cette nuit, pour la première fois, la lampe ne s'est pas allumée." },
      { sur: "Chapitre 1 · Le phare", titre: "Le bureau vide", texte: "La porte est ouverte. Le bureau est sens dessus dessous, et Anselme n'est plus là. Sur la table, un mot de sa main :", lettre: "« Je t'ai laissé le chemin. Cherche bien. »" },
    ],
    apres: { objet: "Coquillage", sur: "Un indice", titre: "Dans le coquillage", texte: "Un papier roulé en tombe. C'est l'écriture d'Anselme :", lettre: "« Nous étions trois, et nous avions promis de revenir. La suite dort sous mon oreiller. »" },
  },
  2: { apres: { objet: "Coussin", sur: "Un indice", titre: "Sous l'oreiller", texte: "Une vieille photo y dormait : trois enfants devant le phare, bras dessus, bras dessous. Au dos, l'écriture d'Anselme :", lettre: "« Nous trois, l'été du trésor. J'ai laissé la bouilloire sur le feu… »" } },
  3: { apres: { objet: "Bouilloire", sur: "Un indice", titre: "Dans la bouilloire", texte: "Pas une goutte d'eau. À la place, une petite clé de fer, avec une étiquette :", lettre: "« Elle ouvre la réserve. Là-bas, c'est le chat qui garde la suite. »" } },
  4: { apres: { objet: "Chat de pierre", sur: "Un indice", titre: "Le chat était creux", texte: "Dedans, une liste : des provisions pour trois jours en mer. Et une ligne soulignée deux fois :", lettre: "« Arroser les fleurs avant de partir. L'arrosoir est dans la remise. »" } },
  5: { apres: { objet: "Arrosoir", sur: "Un indice", titre: "Au fond de l'arrosoir", texte: "Il est sec depuis longtemps. Une manette de cuivre y est cachée, enveloppée dans un mot :", lettre: "« La lampe n'est pas en panne. C'est moi qui l'ai éteinte, dans la salle des machines. »" } },
  6: { apres: { objet: "Thermos", sur: "Un indice", titre: "Le café est encore tiède", texte: "Anselme était ici cette nuit ! Sous le bouchon, un message griffonné à la hâte :", lettre: "« À 8 h 12, quelqu'un va appeler. Monte au poste de radio et décroche le téléphone rouge. »" } },
  7: { apres: { objet: "Téléphone rouge", sur: "Un indice", titre: "Une voix au bout du fil", texte: "Tu décroches. Une voix de femme, très douce, murmure avant de couper :", lettre: "« Une lampe éteinte, c'était notre signal. Monte à la lanterne, tu comprendras. »" } },
  8: { apres: { objet: "Ukulélé", sur: "Un indice", titre: "Trois prénoms gravés", texte: "Sur le bois, trois prénoms. Seul celui d'Anselme se lit encore. Un papier est glissé sous les cordes :", lettre: "« Le soir, nous chantions tous les trois sur la terrasse. Le nain s'en souvient. »" } },
  9: { apres: { objet: "Nain de jardin", sur: "Un indice", titre: "Le secret du nain", texte: "Il était assis sur une grosse clé rouillée : celle du hangar. Sous ses pieds, une phrase :", lettre: "« Ne prends pas la vieille barque, elle prend l'eau. Moi, j'ai pris l'autre. »" } },
  10: {
    apres: { objet: "Gilet de sauvetage", sur: "Un indice", titre: "Le ponton est vide", texte: "La barque d'Anselme est partie. Il a oublié son gilet et, dans la poche, une dernière lettre :", lettre: "« Je vais chercher ce que nous avons caché. Suis la côte jusqu'à l'épave. Ton grand-père. »" },
    suite: { sur: "Fin du chapitre 1", titre: "Le phare a parlé", texte: "Au pied de la falaise, la marée descend. Peu à peu, elle découvre la coque d'un vieux galion.", lettre: "Bientôt : chapitre 2, Le galion." },
  },
};
