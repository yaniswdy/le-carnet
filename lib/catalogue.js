import { jourLocal, QUANTITE_MAX, simplifier, verifierDisponibilite } from "./regles";

// Tous les mots doivent être trouvés dans le libellé ou la catégorie, dans n'importe quel ordre.
export function rechercherProduits(produits, recherche = "", categorie = "tout") {
  const mots = simplifier(recherche).split(/\s+/);
  return produits.filter(
    (produit) =>
      (categorie === "tout" || produit.categorie === categorie) &&
      mots.every((mot) => simplifier(`${produit.libelle} ${produit.categorie}`).includes(mot)),
  );
}

// date au format AAAA-MM-JJ, lue à midi heure locale. Renvoie par exemple ["1er", "janvier"].
function jourEtMois(date) {
  const lue = new Date(`${date}T12:00`);
  const jour = lue.getDate();
  return [jour === 1 ? "1er" : jour, lue.toLocaleDateString("fr-FR", { month: "long" })];
}

function noteSaison({ dateDebut, dateFin }, aujourdhui) {
  const [jourFin, moisFin] = jourEtMois(dateFin);
  if (dateDebut <= aujourdhui) return `Jusqu'au ${jourFin} ${moisFin}`;
  const [jourDebut, moisDebut] = jourEtMois(dateDebut);
  const debut = moisDebut === moisFin ? jourDebut : `${jourDebut} ${moisDebut}`;
  return `Du ${debut} au ${jourFin} ${moisFin}`;
}

// Pendant la saisie de l'année, le navigateur renvoie 0002, puis 0020 : la date est incomplète.
const DATE_COMPLETE = /^[1-9]\d{3}-\d\d-\d\d$/;

// Renvoie { bloque, note } : bloque si le produit ne peut pas être ajouté, note est le texte de la
// tuile. Le délai de 48 h est seulement signalé, il est contrôlé à l'enregistrement.
export function etatProduit(produit, dateRetrait, aujourdhui = jourLocal()) {
  const { disponibilite } = produit;
  if (!produit.disponible) return { bloque: true, note: "Indisponible" };
  if (disponibilite === "saison" && produit.dateFin < aujourdhui) {
    return { bloque: true, note: "Saison terminée" };
  }
  if (DATE_COMPLETE.test(dateRetrait) && verifierDisponibilite(produit, dateRetrait)) {
    const note = disponibilite === "saison" ? "Hors saison à cette date" : "Seulement le week-end";
    return { bloque: true, note };
  }

  const notes = [];
  if (produit.commande48h) notes.push("48 h à l'avance");
  if (disponibilite === "week-end") notes.push("Week-end");
  if (disponibilite === "ephemere") notes.push("Éphémère");
  if (disponibilite === "saison") notes.push(noteSaison(produit, aujourdhui));
  return { bloque: false, note: notes.join(" · ") };
}

// Une saisie déjà au plafond ou au-delà n'est pas modifiée. Number : un champ vide vaut "".
export function augmenterQuantite(quantite) {
  return Number(quantite) >= QUANTITE_MAX ? quantite : Number(quantite) + 1;
}

export function diminuerQuantite(quantite) {
  return Number(quantite) < 2 ? quantite : quantite - 1;
}
