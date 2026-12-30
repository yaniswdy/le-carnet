import { produits, trouverProduit } from "./produits";

const DELAI_HEURES = 48;
export const QUANTITE_MAX = 500;
export const POIDS_MIN = 50;
export const POIDS_MAX = 10_000;
// Poids cumulé des pains au poids d'une commande à partir duquel le délai s'applique.
const SEUIL_PAINS_48H = 3_000;

export function estQuantiteValide(quantite) {
  return Number.isInteger(quantite) && quantite >= 1 && quantite <= QUANTITE_MAX;
}

// Toujours en grammes. Espaces insécables (U+00A0) : 1 250 g reste sur une ligne.
export function formaterPoids(poids) {
  return `${String(poids).replace(/\B(?=(\d{3})+$)/g, "\u00a0")}\u00a0g`;
}

// Fin commune des messages d'erreur sur un poids.
export const PLAGE_POIDS = `un nombre entier de ${POIDS_MIN} à ${formaterPoids(POIDS_MAX)}`;

export function estPoidsValide(poids) {
  return Number.isInteger(poids) && poids >= POIDS_MIN && poids <= POIDS_MAX;
}

export function estAuPoids({ poids, prixKilo }) {
  return poids !== undefined || prixKilo !== undefined;
}

export function estLigneValide(ligne) {
  return estAuPoids(ligne) ? estPoidsValide(ligne.poids) : estQuantiteValide(ligne.quantite);
}

// En centimes entiers, arrondi au plus proche (demi vers le haut).
export function calculerMontantPoids(poids, prixKilo) {
  return Math.round((poids * Math.round(prixKilo * 100)) / 1000) / 100;
}

// quantite vaut 1 et prixUnitaire le montant : une ancienne version de l'appli, qui ignore poids et
// prixKilo, affiche et additionne ainsi le bon montant.
export function creerLignePoids(nomProduit, prixKilo, poids) {
  const prixUnitaire = calculerMontantPoids(poids, prixKilo);
  return { nomProduit, quantite: 1, prixUnitaire, poids, prixKilo };
}

// Renvoie le message d'erreur à afficher, ou null si la ligne correspond au mode de vente du produit.
function verifierVente(ligne, { libelle, vente }) {
  const auPoids = vente === "poids";
  if (auPoids !== estAuPoids(ligne)) {
    return `Le produit ${libelle} est vendu ${auPoids ? "au poids" : "à l'unité"}`;
  }
  if (!auPoids) {
    return estQuantiteValide(ligne.quantite)
      ? null
      : `La quantité du produit ${libelle} doit être un nombre entier de 1 à ${QUANTITE_MAX}`;
  }
  if (!estPoidsValide(ligne.poids)) {
    return `Le poids du produit ${libelle} doit être ${PLAGE_POIDS}`;
  }
  const montant = calculerMontantPoids(ligne.poids, ligne.prixKilo);
  if (ligne.quantite !== 1 || ligne.prixUnitaire !== montant) {
    return `Le montant du produit ${libelle} ne correspond pas à son poids`;
  }
  return null;
}

// Renvoie le numéro sur 10 chiffres, ou null s'il est invalide.
export function normaliserTelephone(telephone) {
  const compact = String(telephone).replace(/[\s.-]/g, "");
  return /^(0|\+33)[1-9]\d{8}$/.test(compact) ? compact.replace("+33", "0") : null;
}

// Renvoie le message d'erreur à afficher, ou null si le client est valide.
export function verifierClient(nomClient, telephoneClient) {
  if (!nomClient?.trim()) {
    return "Veuillez indiquer le nom du client";
  }
  if (!normaliserTelephone(telephoneClient)) {
    return "Le numéro de téléphone est invalide (exemple : 06 12 34 56 78)";
  }
  return null;
}

// JavaScript décale une date impossible (30 février → 2 mars) : le jour doit rester celui saisi.
export function estRetraitReel(dateRetrait, heureRetrait) {
  const retrait = new Date(`${dateRetrait}T${heureRetrait}`);
  return retrait.getDate() === Number(String(dateRetrait).slice(8));
}

// Renvoie le message d'erreur à afficher, ou null si la date et l'heure de retrait sont valides.
export function verifierRetrait(dateRetrait, heureRetrait, maintenant = new Date()) {
  if (!estRetraitReel(dateRetrait, heureRetrait)) {
    return "La date ou l'heure de retrait est invalide";
  }
  if (new Date(`${dateRetrait}T${heureRetrait}`) < maintenant) {
    return "La date de retrait est déjà passée";
  }
  return null;
}

// Renvoie le message d'erreur à afficher, ou null si le produit est vendu ce jour-là (week-end et
// saison, bornes comprises).
export function verifierDisponibilite(produit, dateRetrait) {
  const jour = new Date(`${dateRetrait}T12:00`).getDay();
  if (produit.disponibilite === "week-end" && jour !== 0 && jour !== 6) {
    return `Le produit ${produit.libelle} n'est disponible que le week-end`;
  }
  if (
    produit.disponibilite === "saison" &&
    (dateRetrait < produit.dateDebut || dateRetrait > produit.dateFin)
  ) {
    return `Le produit ${produit.libelle} est indisponible hors saison`;
  }
  return null;
}

// Renvoie le message d'erreur à afficher, ou null si la commande est valide.
export function verifierCommande(lignes, dateRetrait, heureRetrait, maintenant = new Date()) {
  if (lignes.length === 0) {
    return "Veuillez sélectionner au moins un produit";
  }

  const erreurRetrait = verifierRetrait(dateRetrait, heureRetrait, maintenant);
  if (erreurRetrait) {
    return erreurRetrait;
  }

  const retrait = new Date(`${dateRetrait}T${heureRetrait}`);
  const delaiTropCourt = retrait - maintenant < DELAI_HEURES * 60 * 60 * 1000;

  let poidsPains = 0;

  for (const ligne of lignes) {
    const produit = produits.find((p) => p.nom === ligne.nomProduit);
    if (!produit) {
      return `Le produit ${ligne.nomProduit} n'est pas au catalogue`;
    }
    if (!produit.disponible) {
      return `Le produit ${produit.libelle} est indisponible`;
    }
    const erreurVente = verifierVente(ligne, produit);
    if (erreurVente) {
      return erreurVente;
    }
    const erreurDisponibilite = verifierDisponibilite(produit, dateRetrait);
    if (erreurDisponibilite) {
      return erreurDisponibilite;
    }
    if (produit.commande48h && delaiTropCourt) {
      return `Le produit ${produit.libelle} doit être commandé au moins ${DELAI_HEURES} h à l'avance`;
    }
    if (produit.vente === "poids" && produit.categorie === "pains") {
      poidsPains += ligne.poids;
    }
  }

  if (poidsPains >= SEUIL_PAINS_48H && delaiTropCourt) {
    return `À partir de ${SEUIL_PAINS_48H / 1000} kg de pains au poids, la commande doit être passée au moins ${DELAI_HEURES} h à l'avance`;
  }

  return null;
}

// Calcul en centimes entiers : les additions de nombres à virgule dérivent (0,1 + 0,2).
export function calculerTotal(lignes) {
  const centimes = lignes.reduce(
    (somme, ligne) => somme + ligne.quantite * Math.round(ligne.prixUnitaire * 100),
    0,
  );
  return centimes / 100;
}

export const libellesStatuts = {
  recue: "Reçue",
  acceptee: "Acceptée",
  confirmee: "Confirmée",
  "en-preparation": "En préparation",
  prete: "Prête",
  retiree: "Retirée",
  refusee: "Refusée",
  annulee: "Annulée",
};

// Un statut absent de la colonne « de » est définitif.
const transitions = [
  { de: "recue", vers: "acceptee", role: "patissier" },
  { de: "recue", vers: "refusee", role: "patissier" },
  { de: "recue", vers: "annulee", role: "vendeur" },
  { de: "acceptee", vers: "confirmee", role: "vendeur" },
  { de: "acceptee", vers: "annulee", role: "vendeur" },
  { de: "confirmee", vers: "en-preparation", role: "patissier" },
  { de: "confirmee", vers: "annulee", role: "vendeur" },
  { de: "en-preparation", vers: "prete", role: "patissier" },
  { de: "en-preparation", vers: "annulee", role: "vendeur" },
  { de: "prete", vers: "retiree", role: "vendeur" },
  { de: "prete", vers: "annulee", role: "vendeur" },
];

export function statutsPossibles(statut, role) {
  return transitions.filter((t) => t.de === statut && t.role === role).map((t) => t.vers);
}

// Renvoie le message d'erreur à afficher, ou null si le changement est permis.
export function verifierChangementStatut(commande, statut, role, message) {
  if (!statutsPossibles(commande.statut, role).includes(statut)) {
    return "Ce changement de statut n'est pas autorisé";
  }
  if (statut === "refusee" && !message?.trim()) {
    return "Veuillez indiquer le motif du refus";
  }
  return null;
}

// Renvoie une nouvelle commande, ou la commande reçue telle quelle si le changement est interdit.
export function appliquerChangementStatut(commande, statut, role, message) {
  if (verifierChangementStatut(commande, statut, role, message)) {
    return commande;
  }
  if (statut === "refusee" || statut === "acceptee") {
    return { ...commande, statut, messagePatissier: message?.trim() || null };
  }
  if (statut === "retiree") {
    return { ...commande, statut, reglement: "payee" };
  }
  return { ...commande, statut };
}

// Texte sans majuscules ni accents, pour les recherches.
export function simplifier(texte) {
  return texte
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("œ", "oe")
    .replaceAll("’", "'");
}

function comparerRetraits(a, b) {
  return a.dateRetrait.localeCompare(b.dateRetrait) || a.heureRetrait.localeCompare(b.heureRetrait);
}

// Sans recherche, les commandes retirées et annulées sont masquées.
export function rechercherCommandes(commandes, recherche = "") {
  const texte = simplifier(recherche).trim();
  const chiffres = texte.replace(/[\s.-]/g, "").replace(/^\+33/, "0");
  const chercheTelephone = /^\d+$/.test(chiffres);
  // « 142 » désigne aussi exactement la commande 0142.
  const estNumeroExact = ({ numero }) => numero === texte.padStart(numero.length, "0");

  return commandes
    .filter((commande) =>
      texte
        ? commande.numero.includes(texte) ||
          simplifier(commande.nomClient).includes(texte) ||
          (chercheTelephone && commande.telephoneClient.includes(chiffres))
        : !["retiree", "annulee"].includes(commande.statut),
    )
    .sort(
      (a, b) =>
        // Le numéro exact passe en premier, puis la date et l'heure de retrait.
        estNumeroExact(b) - estNumeroExact(a) || comparerRetraits(a, b),
    );
}

// Jour au format AAAA-MM-JJ en heure locale (toISOString donnerait le jour UTC).
export function jourLocal(maintenant = new Date()) {
  const mois = String(maintenant.getMonth() + 1).padStart(2, "0");
  const jour = String(maintenant.getDate()).padStart(2, "0");
  return `${maintenant.getFullYear()}-${mois}-${jour}`;
}

export function estEnRetard(commande, maintenant = new Date()) {
  return new Date(`${commande.dateRetrait}T${commande.heureRetrait}`) < maintenant;
}

const blocsLabo = [
  { titre: "À valider", statuts: ["recue"] },
  { titre: "En attente de confirmation", statuts: ["acceptee"] },
  { titre: "À préparer", statuts: ["confirmee", "en-preparation"] },
  { titre: "Prêtes", statuts: ["prete"] },
];

// Renvoie les blocs du labo avec leurs commandes. Jour vide : tous les jours.
export function repartirCommandesLabo(commandes, jour, categorie, maintenant = new Date()) {
  const aLaCategorie = (ligne) => trouverProduit(ligne.nomProduit)?.categorie === categorie;
  // Une commande reçue ou en retard échappe aux filtres, pour ne jamais être oubliée.
  const estVisible = (commande) =>
    commande.statut === "recue" ||
    estEnRetard(commande, maintenant) ||
    ((!jour || commande.dateRetrait === jour) &&
      (categorie === "tout" || commande.lignes.some(aLaCategorie)));

  return blocsLabo.map(({ titre, statuts }) => ({
    titre,
    commandes: commandes
      .filter((commande) => statuts.includes(commande.statut) && estVisible(commande))
      .sort(comparerRetraits),
  }));
}
