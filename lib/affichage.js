import { jourLocal, simplifier } from "./regles";

// Espace insécable (U+00A0) : le symbole reste sur la ligne du montant.
export function formaterMontant(montant) {
  return `${montant.toFixed(2).replace(".", ",")}\u00a0€`;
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
