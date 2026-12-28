import { jourLocal } from "./regles";

// Espace insécable (U+00A0) : le symbole reste sur la ligne du montant.
export function formaterMontant(montant) {
  return `${montant.toFixed(2).replace(".", ",")}\u00a0€`;
}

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
  return new Date(`${date}T12:00`).toLocaleDateString("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}
