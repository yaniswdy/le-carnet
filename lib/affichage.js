import { trouverProduit } from "./produits";
import { estAuPoids, estEnRetard, formaterPoids, jourLocal, simplifier } from "./regles";

// Espace insécable (U+00A0) : le symbole reste sur la ligne du montant.
export function formaterMontant(montant) {
  return `${montant.toFixed(2).replace(".", ",")}\u00a0€`;
}

// ligne d'une commande. Renvoie « 3 × » ou « 350 g ».
export function formaterQuantite(ligne) {
  return estAuPoids(ligne) ? formaterPoids(ligne.poids) : `${ligne.quantite} ×`;
}

// Créé une seule fois : toLocaleDateString le recrée à chaque appel, ce qui ralentit une longue liste.
const jourCourt = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

// date au format AAAA-MM-JJ. Renvoie « Aujourd'hui », « Demain » ou « jeu. 31 déc. ».
export function formaterJour(date, maintenant = new Date()) {
  if (date === jourLocal(maintenant)) return "Aujourd'hui";
  // Jour suivant du calendrier : + 24 h serait faux lors d'un changement d'heure.
  const demain = new Date(
    maintenant.getFullYear(),
    maintenant.getMonth(),
    maintenant.getDate() + 1,
  );
  if (date === jourLocal(demain)) return "Demain";
  return jourCourt.format(new Date(`${date}T12:00`));
}

// Par paires de chiffres. Un numéro qui n'a pas 10 chiffres est rendu tel quel.
export function formaterTelephone(telephone) {
  return /^\d{10}$/.test(telephone) ? telephone.replace(/\d\d(?=\d)/g, "$& ") : telephone;
}

// Renvoie { aPayer, libelle }. Une commande refusée ou annulée n'est plus à payer.
export function etatReglement({ statut, reglement }) {
  if (["refusee", "annulee"].includes(statut)) {
    return { aPayer: false, libelle: "Montant de la commande" };
  }
  const aPayer = reglement === "a-payer";
  return { aPayer, libelle: aPayer ? "À payer au retrait" : "Payée" };
}

const groupesComptoir = [
  { titre: "Prêtes à remettre", statuts: ["prete"] },
  { titre: "À confirmer au client", statuts: ["acceptee"] },
  { titre: "Refusées, client à prévenir", statuts: ["refusee"] },
  { titre: "En cours au laboratoire", statuts: ["recue", "confirmee", "en-preparation"] },
];

// commandes : résultat de rechercherCommandes, dont l'ordre est conservé. Renvoie les groupes non
// vides, ou un seul groupe « Résultats » pendant une recherche.
export function grouperCommandes(commandes, recherche = "") {
  const groupes = simplifier(recherche).trim()
    ? [{ titre: "Résultats", commandes }]
    : groupesComptoir.map(({ titre, statuts }) => ({
        titre,
        commandes: commandes.filter(({ statut }) => statuts.includes(statut)),
      }));
  return groupes.filter((groupe) => groupe.commandes.length > 0);
}

// Durée réellement écoulée depuis l'heure de retrait, changement d'heure compris : un jour vaut 24 h.
// Renvoie null si la commande n'est pas en retard.
export function formaterRetard(commande, maintenant = new Date()) {
  if (!estEnRetard(commande, maintenant)) return null;
  const retrait = new Date(`${commande.dateRetrait}T${commande.heureRetrait}`);
  const minutes = Math.floor((maintenant - retrait) / 60_000);
  const heures = Math.floor(minutes / 60);
  if (minutes < 1) return "En retard de moins d'une minute";
  if (heures < 1) return `En retard de ${minutes} min`;
  if (heures < 24) return `En retard de ${heures} h ${String(minutes % 60).padStart(2, "0")}`;
  return `En retard de ${Math.floor(heures / 24)} j`;
}

const LIGNES_SANS_REPLI = 8;
const LIGNES_REPLIEES = 6;

// Produits à afficher sur un bon du labo, dans l'ordre de la commande. Replié, un bon long montre tous
// les produits de la catégorie choisie, complétés par les autres jusqu'à LIGNES_REPLIEES.
// Renvoie { visibles, cachees, horsCategorie, repliable } : visibles contient les lignes avec leur
// libelle et horsFiltre ; horsCategorie compte toute la commande, lignes cachées comprises.
export function repartirLignes(lignes, categorie = "tout", deplie = false) {
  const detaillees = lignes.map((ligne) => {
    const produit = trouverProduit(ligne.nomProduit);
    return {
      ...ligne,
      libelle: produit?.libelle ?? ligne.nomProduit,
      horsFiltre: categorie !== "tout" && produit?.categorie !== categorie,
    };
  });
  const horsCategorie = detaillees.filter(({ horsFiltre }) => horsFiltre).length;

  const prioritaires =
    categorie === "tout" ? [] : detaillees.filter(({ horsFiltre }) => !horsFiltre);
  const complement = detaillees
    .filter((ligne) => !prioritaires.includes(ligne))
    .slice(0, Math.max(0, LIGNES_REPLIEES - prioritaires.length));
  const repliees =
    lignes.length > LIGNES_SANS_REPLI
      ? detaillees.filter((ligne) => prioritaires.includes(ligne) || complement.includes(ligne))
      : detaillees;

  const visibles = deplie ? detaillees : repliees;
  return {
    visibles,
    cachees: lignes.length - visibles.length,
    horsCategorie,
    repliable: repliees.length < lignes.length,
  };
}

// Présentation de chaque bloc de repartirCommandesLabo, retrouvée par son titre.
export const presentationsLabo = {
  "À valider": {
    classe: "c-valider",
    court: "À valider",
    vide: "Les nouvelles commandes du comptoir arrivent ici.",
  },
  "En attente de confirmation": {
    classe: "c-attente",
    court: "En attente",
    vide: "Les commandes acceptées restent ici jusqu’à la confirmation du client.",
  },
  "À préparer": {
    classe: "c-preparer",
    court: "À préparer",
    vide: "Les commandes confirmées par le client arrivent ici.",
  },
  Prêtes: {
    classe: "c-pretes",
    court: "Prêtes",
    vide: "Les commandes prêtes restent ici jusqu’à leur remise.",
  },
};
