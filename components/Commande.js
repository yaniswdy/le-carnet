import { libellesStatuts, statutsPossibles } from "../lib/regles";

const libellesActions = {
  acceptee: "Accepter",
  refusee: "Refuser",
  confirmee: "Confirmer",
  "en-preparation": "Mettre en préparation",
  prete: "Marquer prête",
  retiree: "Remettre",
  annulee: "Annuler",
};

// Après un changement, un autre bouton peut prendre la même place : le second clic d'un double clic
// ne doit pas le déclencher. Commun à toutes les commandes, car ce peut être celui de la suivante.
const DELAI_DOUBLE_CLIC_MS = 500;
let dernierChangement = -Infinity;

function libelleAction(commande, statut) {
  if (statut === "retiree" && commande.reglement === "a-payer") {
    return "Encaisser et remettre";
  }
  return libellesActions[statut];
}

export default function Commande({ commande, role, enRetard, onChangerStatut }) {
  const { numero } = commande;

  function demanderChangement(statut, heureClic) {
    if (heureClic - dernierChangement < DELAI_DOUBLE_CLIC_MS) return;
    let message;
    if (statut === "acceptee" || statut === "refusee") {
      message = prompt(
        statut === "refusee"
          ? `Motif du refus de la commande ${numero}`
          : `Message facultatif pour la commande ${numero}`,
      );
      if (message === null) return;
    }
    if (statut === "annulee" && !confirm(`Annuler définitivement la commande ${numero} ?`)) {
      return;
    }
    onChangerStatut(numero, statut, role, message);
    dernierChangement = performance.now();
  }

  return (
    <li>
      {enRetard && <strong>En retard - </strong>}
      {numero} - {commande.nomClient} - {role === "vendeur" && `${commande.telephoneClient} - `}
      {commande.dateRetrait} à {commande.heureRetrait} - {commande.total.toFixed(2)}€ -{" "}
      {commande.reglement === "payee" ? "Payée" : "À payer"} - {libellesStatuts[commande.statut]}
      {commande.messagePatissier && ` - ${commande.messagePatissier}`}
      <ul>
        {commande.lignes.map((ligne) => (
          <li key={ligne.nomProduit}>
            {ligne.quantite} × {ligne.nomProduit}
          </li>
        ))}
      </ul>
      {commande.remarque?.trim() && <p>Remarque : {commande.remarque}</p>}
      {statutsPossibles(commande.statut, role).map((statut) => (
        <button
          key={statut}
          aria-label={`${libelleAction(commande, statut)} la commande ${numero}`}
          onClick={({ timeStamp }) => demanderChangement(statut, timeStamp)}
        >
          {libelleAction(commande, statut)}
        </button>
      ))}
    </li>
  );
}
