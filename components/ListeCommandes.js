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

export default function ListeCommandes({ titre, role, commandes, onChangerStatut }) {
  function demanderChangement(numero, statut) {
    let message;
    if (statut === "refusee") {
      message = prompt(`Motif du refus de la commande ${numero}`);
      if (message === null) return;
    }
    if (statut === "annulee" && !confirm(`Annuler définitivement la commande ${numero} ?`)) {
      return;
    }
    onChangerStatut(numero, statut, role, message);
  }

  return (
    <section>
      <h3>{titre}</h3>
      <ul>
        {commandes.map((commande) => (
          <li key={commande.numero}>
            {commande.numero} - {commande.nomClient} - {commande.dateRetrait} à{" "}
            {commande.heureRetrait} - {commande.total.toFixed(2)}€ -{" "}
            {commande.reglement === "payee" ? "Payée" : "À payer"} -{" "}
            {libellesStatuts[commande.statut]}
            {commande.messagePatissier && ` - ${commande.messagePatissier}`}{" "}
            {statutsPossibles(commande.statut, role).map((statut) => (
              <button
                key={statut}
                aria-label={`${libelleAction(commande, statut)} la commande ${commande.numero}`}
                onClick={() => demanderChangement(commande.numero, statut)}
              >
                {libelleAction(commande, statut)}
              </button>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}
