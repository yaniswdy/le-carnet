import { produits } from "./produits";

// Renvoie le message d'erreur à afficher, ou null si la commande est valide.
export function verifierCommande(lignes, dateRetrait, heureRetrait, maintenant = new Date()) {
  if (lignes.length === 0) {
    return "Veuillez sélectionner au moins un produit";
  }

  const retrait = new Date(`${dateRetrait}T${heureRetrait}`);
  if (retrait < maintenant) {
    return "La date de retrait est déjà passée";
  }

  const jour = retrait.getDay();
  const estWeekEnd = jour === 0 || jour === 6;

  for (const ligne of lignes) {
    const produit = produits.find((p) => p.nom === ligne.nomProduit);
    if (produit.disponibilite === "week-end" && !estWeekEnd) {
      return `Le produit ${produit.nom} n'est disponible que le week-end`;
    }
    if (
      produit.disponibilite === "saison" &&
      (dateRetrait < produit.dateDebut || dateRetrait > produit.dateFin)
    ) {
      return `Le produit ${produit.nom} est indisponible hors saison`;
    }
  }

  return null;
}

export function calculerTotal(lignes) {
  return lignes.reduce((somme, ligne) => somme + ligne.quantite * ligne.prixUnitaire, 0);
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
  if (statut === "refusee") {
    return { ...commande, statut, messagePatissier: message.trim() };
  }
  if (statut === "retiree") {
    return { ...commande, statut, reglement: "payee" };
  }
  return { ...commande, statut };
}
