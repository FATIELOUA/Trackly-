
const cleStockage = "candidatures";
const libellesStatut = {
  envoyee: "Envoyée",
  entretien: "Entretien",
  acceptee: "Acceptée",
  refusee: "Refusée"
};
let candidatures = [];
let sequenceIdentifiants = 0;
let corpsTableau;
let zoneMessages;
let badgeCompteur;

function genererIdentifiant() {
  let id;
  do {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      id = crypto.randomUUID();
    } else {
      sequenceIdentifiants += 1;
      id = `candidature-${Date.now().toString(36)}-${sequenceIdentifiants}`;
    }
  } while (candidatures.some(function (candidature) {
    return candidature.id === id;
  }));
  return id;
}

function afficherMessage(zoneMessages, texte, type) {
  const message = document.createElement("p");
  message.className = `message message-${type}`;
  message.textContent = texte;
  zoneMessages.replaceChildren(message);
}

function formaterDate(dateIso) {
  const [annee, mois, jour] = dateIso.split("-");
  return `${jour}/${mois}/${annee}`;
}

function creerCelluleTexte(libelle, texte) {
  const cellule = document.createElement("td");
  cellule.dataset.label = libelle;
  cellule.textContent = texte;
  return cellule;
}

function creerBadgeStatut(candidature) {
  const classesStatut = {
    envoyee: "status-sent",
    entretien: "status-interview",
    acceptee: "status-accepted",
    refusee: "status-refused"
  };
  const badge = document.createElement("span");
  const point = document.createElement("span");

  badge.className = `status-badge ${classesStatut[candidature.statut] || ""}`.trim();
  point.className = "status-dot";
  point.setAttribute("aria-hidden", "true");
  badge.appendChild(point);
  badge.appendChild(document.createTextNode(candidature.statutLabel));

  if (candidature.statut === "refusee") {
    badge.style.backgroundColor = "var(--red-soft)";
    badge.style.color = "var(--red)";
  }

  return badge;
}

function creerBoutonAction(libelle, classe) {
  const bouton = document.createElement("button");
  bouton.className = `button ${classe}`;
  bouton.type = "button";
  bouton.textContent = libelle;
  return bouton;
}

function creerLigneCandidature(candidature) {
  const ligne = document.createElement("tr");
  const celluleEntreprise = document.createElement("td");
  const entreprise = document.createElement("div");
  const initiale = document.createElement("span");
  const nomEntreprise = document.createElement("span");
  const celluleStatut = document.createElement("td");
  const celluleActions = document.createElement("td");
  const actions = document.createElement("div");

  ligne.dataset.id = candidature.id;

  celluleEntreprise.dataset.label = "Entreprise";
  entreprise.className = "company-cell";
  initiale.className = "company-avatar avatar-blue";
  initiale.setAttribute("aria-hidden", "true");
  initiale.textContent = candidature.entreprise.slice(0, 1).toLocaleUpperCase("fr");
  nomEntreprise.className = "company-name";
  nomEntreprise.textContent = candidature.entreprise;
  entreprise.appendChild(initiale);
  entreprise.appendChild(nomEntreprise);
  celluleEntreprise.appendChild(entreprise);

  celluleStatut.dataset.label = "Statut";
  celluleStatut.appendChild(creerBadgeStatut(candidature));

  celluleActions.dataset.label = "Actions";
  actions.className = "row-actions";
  actions.appendChild(creerBoutonAction("Modifier", "button-quiet"));
  actions.appendChild(creerBoutonAction("Supprimer", "button-delete"));
  celluleActions.appendChild(actions);

  ligne.appendChild(celluleEntreprise);
  ligne.appendChild(creerCelluleTexte("Poste visé", candidature.poste));
  ligne.appendChild(creerCelluleTexte("Date de candidature", formaterDate(candidature.date)));
  ligne.appendChild(celluleStatut);
  ligne.appendChild(celluleActions);

  return ligne;
}

function mettreAJourCompteur(nombre, badgeCompteur) {
  badgeCompteur.textContent = `${nombre} au total`;

  const nombreResume = document.querySelector(".summary-number");
  const resume = document.querySelector(".welcome-summary");

  if (nombreResume) {
    nombreResume.textContent = String(nombre).padStart(2, "0");
  }
  if (resume) {
    resume.setAttribute(
      "aria-label",
      `${nombre} candidature${nombre === 1 ? "" : "s"} au total`
    );
  }
}

function candidatureValide(candidature) {
  return (
    candidature !== null &&
    typeof candidature === "object" &&
    !Array.isArray(candidature) &&
    typeof candidature.id === "string" &&
    candidature.id.trim() !== "" &&
    typeof candidature.entreprise === "string" &&
    candidature.entreprise.trim() !== "" &&
    typeof candidature.poste === "string" &&
    candidature.poste.trim() !== "" &&
    typeof candidature.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(candidature.date) &&
    Object.prototype.hasOwnProperty.call(libellesStatut, candidature.statut) &&
    candidature.statutLabel === libellesStatut[candidature.statut]
  );
}

function listeCandidaturesValide(liste) {
  if (!Array.isArray(liste)) {
    return false;
  }

  const identifiants = new Set();
  return liste.every(function (candidature) {
    if (!candidatureValide(candidature) || identifiants.has(candidature.id)) {
      return false;
    }
    identifiants.add(candidature.id);
    return true;
  });
}

function afficherCandidatures() {
  corpsTableau.replaceChildren();
  candidatures.forEach(function (candidature) {
    corpsTableau.appendChild(creerLigneCandidature(candidature));
  });
  mettreAJourCompteur(candidatures.length, badgeCompteur);
}

function sauvegarderCandidatures() {
  try {
    localStorage.setItem(cleStockage, JSON.stringify(candidatures));
    return true;
  } catch (erreur) {
    afficherMessage(
      zoneMessages,
      "La candidature a été ajoutée, mais sa sauvegarde dans ce navigateur a échoué.",
      "error"
    );
    return false;
  }
}

function chargerCandidatures() {
  let donnees;

  try {
    donnees = localStorage.getItem(cleStockage);
  } catch (erreur) {
    candidatures = [];
    afficherCandidatures();
    afficherMessage(
      zoneMessages,
      "Le stockage du navigateur est inaccessible. Les candidatures ne pourront pas être conservées.",
      "error"
    );
    return;
  }

  if (donnees === null) {
    candidatures = [];
    afficherCandidatures();
    afficherMessage(zoneMessages, "Aucune candidature enregistrée pour le moment.", "info");
    return;
  }

  let liste;
  try {
    liste = JSON.parse(donnees);
  } catch (erreur) {
    liste = null;
  }

  if (!listeCandidaturesValide(liste)) {
    candidatures = [];
    afficherCandidatures();

    try {
      localStorage.removeItem(cleStockage);
      afficherMessage(
        zoneMessages,
        "Les données sauvegardées étaient invalides et ont été réinitialisées.",
        "error"
      );
    } catch (erreur) {
      afficherMessage(
        zoneMessages,
        "Les données sauvegardées sont invalides et n’ont pas pu être réinitialisées.",
        "error"
      );
    }
    return;
  }

  candidatures = liste;
  afficherCandidatures();
  afficherMessage(zoneMessages, "Les candidatures sauvegardées ont été chargées.", "info");
}

function initialiserAjoutCandidature() {
  const formulaire = document.querySelector(".application-form");
  const champEntreprise = document.querySelector("#company");
  const champPoste = document.querySelector("#position");
  const champDate = document.querySelector("#application-date");
  const champStatut = document.querySelector("#status");
  const boutonAjout = formulaire && formulaire.querySelector(".button-primary");
  corpsTableau = document.querySelector(".application-table tbody");
  zoneMessages = document.querySelector(".message-area");
  badgeCompteur = document.querySelector(".count-badge");

  if (
    !formulaire ||
    !champEntreprise ||
    !champPoste ||
    !champDate ||
    !champStatut ||
    !boutonAjout ||
    !corpsTableau ||
    !zoneMessages ||
    !badgeCompteur
  ) {
    throw new Error("Les éléments nécessaires à l’ajout d’une candidature sont introuvables.");
  }

  boutonAjout.addEventListener("click", function () {
    const entreprise = champEntreprise.value.trim();
    const poste = champPoste.value.trim();
    const date = champDate.value;
    const statut = champStatut.value;
    const optionStatut = champStatut.selectedOptions[0];

    if (!entreprise || !poste || !date || !statut || !optionStatut) {
      afficherMessage(
        zoneMessages,
        "Veuillez renseigner tous les champs obligatoires avant d’ajouter la candidature.",
        "error"
      );
      return;
    }

    const candidature = {
      id: genererIdentifiant(),
      entreprise: entreprise,
      poste: poste,
      date: date,
      statut: statut,
      statutLabel: optionStatut.textContent.trim()
    };

//Sauvegarde des candidat
    candidatures.push(candidature);
    afficherCandidatures();
    formulaire.reset();

    if (sauvegarderCandidatures()) {
      afficherMessage(zoneMessages, "La candidature a bien été ajoutée.", "success");
    }
  });

  chargerCandidatures();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialiserAjoutCandidature);
} else {
  initialiserAjoutCandidature();
}
