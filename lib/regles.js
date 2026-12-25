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
