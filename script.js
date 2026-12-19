
const cleStockage = "candidatures";
const libellesStatut = {
  envoyee: "Envoyée",
  entretien: "Entretien",
  acceptee: "Acceptée",
  refusee: "Refusée"
};
let candidatures = [];
let sequenceIdentifiants = 0;
let identifiantEnEdition = null;
let statutFiltreActif = "tous";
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

function creerBoutonAction(libelle, classe, action) {
  const bouton = document.createElement("button");
  bouton.className = `button ${classe}`;
  bouton.type = "button";
  bouton.dataset.action = action;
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
  actions.appendChild(creerBoutonAction("Modifier", "button-quiet", "modifier"));
  actions.appendChild(creerBoutonAction("Supprimer", "button-delete", "supprimer"));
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
  const candidaturesAffichees = candidatures.filter(function (candidature) {
    return statutFiltreActif === "tous" || candidature.statut === statutFiltreActif;
  });
  candidaturesAffichees.forEach(function (candidature) {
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
      "La sauvegarde dans ce navigateur a échoué. Les changements ne seront pas conservés après rechargement.",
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
  const actionsFormulaire = formulaire && formulaire.querySelector(".form-actions");
  const titreFormulaire = document.querySelector("#form-title");
  const descriptionFormulaire = formulaire && formulaire.parentElement.querySelector(".section-heading p");
  const zoneFiltres = document.querySelector(".filters");
  const boutonsFiltres = zoneFiltres && zoneFiltres.querySelectorAll(".filter-button");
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
    !actionsFormulaire ||
    !titreFormulaire ||
    !descriptionFormulaire ||
    !zoneFiltres ||
    !boutonsFiltres ||
    boutonsFiltres.length !== 5 ||
    !corpsTableau ||
    !zoneMessages ||
    !badgeCompteur
  ) {
    throw new Error("Les éléments nécessaires au suivi des candidatures sont introuvables.");
  }

  boutonAjout.type = "submit";

  const boutonAnnuler = document.createElement("button");
  boutonAnnuler.className = "button button-quiet button-cancel-edit";
  boutonAnnuler.type = "button";
  boutonAnnuler.textContent = "Annuler";
  boutonAnnuler.hidden = true;
  actionsFormulaire.appendChild(boutonAnnuler);

  const dialogueSuppression = document.createElement("dialog");
  const messageConfirmation = document.createElement("p");
  const actionsConfirmation = document.createElement("div");
  const boutonAnnulerSuppression = document.createElement("button");
  const boutonConfirmerSuppression = document.createElement("button");

  dialogueSuppression.className = "confirmation-dialog";
  dialogueSuppression.setAttribute("aria-labelledby", "confirmation-message");
  messageConfirmation.className = "confirmation-message";
  messageConfirmation.id = "confirmation-message";
  messageConfirmation.textContent = "Êtes-vous sûr de vouloir supprimer cette candidature ?";
  actionsConfirmation.className = "confirmation-actions";
  boutonAnnulerSuppression.className = "button button-quiet";
  boutonAnnulerSuppression.type = "button";
  boutonAnnulerSuppression.textContent = "Annuler";
  boutonConfirmerSuppression.className = "button button-delete";
  boutonConfirmerSuppression.type = "button";
  boutonConfirmerSuppression.textContent = "Confirmer";
  actionsConfirmation.appendChild(boutonAnnulerSuppression);
  actionsConfirmation.appendChild(boutonConfirmerSuppression);
  dialogueSuppression.appendChild(messageConfirmation);
  dialogueSuppression.appendChild(actionsConfirmation);
  document.body.appendChild(dialogueSuppression);

  const definitionsFiltres = [
    { libelle: "Tous", statut: "tous" },
    { libelle: "Envoyée", statut: "envoyee" },
    { libelle: "Entretien", statut: "entretien" },
    { libelle: "Acceptée", statut: "acceptee" },
    { libelle: "Refusée", statut: "refusee" }
  ];

  definitionsFiltres.forEach(function (filtre, index) {
    const bouton = boutonsFiltres[index];
    bouton.textContent = filtre.libelle;
    bouton.dataset.statut = filtre.statut;
    bouton.setAttribute("aria-pressed", String(filtre.statut === statutFiltreActif));
    if (filtre.statut === statutFiltreActif) {
      bouton.classList.add("is-active");
    } else {
      bouton.classList.remove("is-active");
    }

    bouton.addEventListener("click", function () {
      statutFiltreActif = filtre.statut;
      boutonsFiltres.forEach(function (autreBouton) {
        const estActif = autreBouton === bouton;
        autreBouton.classList.toggle("is-active", estActif);
        autreBouton.setAttribute("aria-pressed", String(estActif));
      });
      afficherCandidatures();
    });
  });

  function quitterModeEdition() {
    identifiantEnEdition = null;
    formulaire.reset();
    boutonAjout.textContent = "Ajouter la candidature";
    boutonAnnuler.hidden = true;
    titreFormulaire.textContent = "Ajouter une candidature";
    descriptionFormulaire.textContent = "Renseignez les informations de votre candidature.";
  }

  function commencerModification(candidature) {
    identifiantEnEdition = candidature.id;
    champEntreprise.value = candidature.entreprise;
    champPoste.value = candidature.poste;
    champDate.value = candidature.date;
    champStatut.value = candidature.statut;
    boutonAjout.textContent = "Enregistrer les modifications";
    boutonAnnuler.hidden = false;
    titreFormulaire.textContent = "Modifier une candidature";
    descriptionFormulaire.textContent = "Modifiez les informations de votre candidature.";
    champEntreprise.focus();
  }

  formulaire.addEventListener("submit", function (evenement) {
    evenement.preventDefault();
    const entreprise = champEntreprise.value.trim();
    const poste = champPoste.value.trim();
    const date = champDate.value;
    const statut = champStatut.value;
    const optionStatut = champStatut.selectedOptions[0];

    if (!entreprise || !poste || !date || !statut || !optionStatut) {
      afficherMessage(zoneMessages, "Veuillez remplir tous les champs", "error");
      return;
    }

    const estModification = identifiantEnEdition !== null;
    const candidatureModifiee = {
      id: identifiantEnEdition || genererIdentifiant(),
      entreprise: entreprise,
      poste: poste,
      date: date,
      statut: statut,
      statutLabel: optionStatut.textContent.trim()
    };

    if (estModification) {
      const index = candidatures.findIndex(function (candidature) {
        return candidature.id === identifiantEnEdition;
      });
      if (index === -1) {
        afficherMessage(zoneMessages, "Cette candidature n’existe plus et ne peut pas être modifiée.", "error");
        quitterModeEdition();
        return;
      }
      candidatures[index] = candidatureModifiee;
    } else {
      candidatures.push(candidatureModifiee);
    }

    afficherCandidatures();
    quitterModeEdition();

    if (sauvegarderCandidatures()) {
      afficherMessage(
        zoneMessages,
        estModification ? "Candidature modifiée" : "Candidature ajoutée avec succès.",
        "success"
      );
    }
  });

  boutonAnnuler.addEventListener("click", function () {
    quitterModeEdition();
    afficherMessage(zoneMessages, "La modification a été annulée.", "info");
  });

  let identifiantASupprimer = null;

  corpsTableau.addEventListener("click", function (evenement) {
    if (!(evenement.target instanceof Element)) {
      return;
    }
    const bouton = evenement.target.closest("button[data-action]");
    const ligne = bouton && bouton.closest("tr");
    if (!ligne || !corpsTableau.contains(bouton)) {
      return;
    }

    const candidature = candidatures.find(function (element) {
      return element.id === ligne.dataset.id;
    });
    if (!candidature) {
      afficherMessage(zoneMessages, "Cette candidature est introuvable.", "error");
      return;
    }

    if (bouton.dataset.action === "modifier") {
      commencerModification(candidature);
    } else if (bouton.dataset.action === "supprimer") {
      identifiantASupprimer = candidature.id;
      dialogueSuppression.showModal();
    }
  });

  boutonAnnulerSuppression.addEventListener("click", function () {
    dialogueSuppression.close();
  });

  boutonConfirmerSuppression.addEventListener("click", function () {
    const index = candidatures.findIndex(function (candidature) {
      return candidature.id === identifiantASupprimer;
    });
    dialogueSuppression.close();

    if (index === -1) {
      afficherMessage(zoneMessages, "Cette candidature n’existe plus et ne peut pas être supprimée.", "error");
      return;
    }

    const idSupprime = candidatures[index].id;
    candidatures.splice(index, 1);
    if (identifiantEnEdition === idSupprime) {
      quitterModeEdition();
    }
    afficherCandidatures();

    if (sauvegarderCandidatures()) {
      afficherMessage(zoneMessages, "Candidature supprimée", "success");
    }
  });

  dialogueSuppression.addEventListener("close", function () {
    identifiantASupprimer = null;
  });

  chargerCandidatures();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialiserAjoutCandidature);
} else {
  initialiserAjoutCandidature();
}
