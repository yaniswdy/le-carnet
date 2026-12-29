import { libellesStatuts, statutsPossibles } from "../lib/regles";
import { ignorerEntreeMaintenue } from "./garde";

const libellesActions = {
  acceptee: "Accepter",
  refusee: "Refuser",
  "en-preparation": "Mettre en préparation",
  prete: "Marquer prête",
};

export default function Commande({ commande, role, enRetard, onDemanderStatut }) {
  const { numero } = commande;

  return (
    // data-numero et tabIndex : app/page.js y place le focus après un changement.
    <li data-numero={numero} tabIndex={-1} onKeyDown={ignorerEntreeMaintenue}>
      {enRetard && <strong>En retard - </strong>}
      {numero} - {commande.nomClient} - {commande.dateRetrait} à {commande.heureRetrait} -{" "}
      {commande.total.toFixed(2)}€ - {commande.reglement === "payee" ? "Payée" : "À payer"} -{" "}
      {libellesStatuts[commande.statut]}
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
          aria-label={`${libellesActions[statut]} la commande ${numero}`}
          onClick={({ currentTarget }) => onDemanderStatut(commande, statut, role, currentTarget)}
        >
          {libellesActions[statut]}
        </button>
      ))}
    </li>
  );
}
