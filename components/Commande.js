import { libellesStatuts, statutsPossibles } from "../lib/regles";
import { ignorerEntreeMaintenue } from "./garde";

const libellesActions = {
  acceptee: "Accepter",
  refusee: "Refuser",
  confirmee: "Confirmer",
  "en-preparation": "Mettre en préparation",
  prete: "Marquer prête",
  retiree: "Remettre",
  annulee: "Annuler",
};

function libelleAction(commande, statut) {
  if (statut === "retiree" && commande.reglement === "a-payer") {
    return "Encaisser et remettre";
  }
  return libellesActions[statut];
}

export default function Commande({ commande, role, enRetard, onDemanderStatut }) {
  const { numero } = commande;

  return (
    // data-numero et tabIndex : app/page.js y place le focus après un changement.
    <li data-numero={numero} tabIndex={-1} onKeyDown={ignorerEntreeMaintenue}>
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
          onClick={({ currentTarget }) => onDemanderStatut(commande, statut, role, currentTarget)}
        >
          {libelleAction(commande, statut)}
        </button>
      ))}
    </li>
  );
}
