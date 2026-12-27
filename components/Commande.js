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

function libelleAction(commande, statut) {
  if (statut === "retiree" && commande.reglement === "a-payer") {
    return "Encaisser et remettre";
  }
  return libellesActions[statut];
}

export default function Commande({ commande, role, enRetard, onChangerStatut }) {
  const { numero } = commande;

  function demanderChangement(statut) {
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
          onClick={() => demanderChangement(statut)}
        >
          {libelleAction(commande, statut)}
        </button>
      ))}
    </li>
  );
}
