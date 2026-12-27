import { useState } from "react";
import { libellesStatuts, rechercherCommandes, statutsPossibles } from "../lib/regles";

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
  const [recherche, setRecherche] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const estComptoir = role === "vendeur";
  const commandesAffichees = rechercherCommandes(commandes, recherche);

  function demanderChangement(numero, statut) {
    let message;
    if (statut === "refusee") {
      message = prompt(`Motif du refus de la commande ${numero}`);
      if (message === null) return;
    }
    if (statut === "annulee" && !confirm(`Annuler définitivement la commande ${numero} ?`)) {
      return;
    }
    if (onChangerStatut(numero, statut, role, message)) {
      setConfirmation(statut === "retiree" ? `La commande ${numero} a été remise au client` : "");
    }
  }

  return (
    <section>
      <h3>{titre}</h3>
      {estComptoir && (
        <div>
          <label htmlFor="recherche">Rechercher (numéro, nom ou téléphone) : </label>
          <input
            type="search"
            id="recherche"
            value={recherche}
            onChange={({ target }) => setRecherche(target.value)}
          />
        </div>
      )}
      {/* Toujours présent : un lecteur d'écran n'annonce que les changements d'une zone existante. */}
      {estComptoir && <p role="status">{confirmation}</p>}
      <p role="status">
        {commandesAffichees.length === 0 &&
          (recherche.trim()
            ? "Aucune commande ne correspond à cette recherche"
            : "Aucune commande à afficher")}
      </p>
      <ul>
        {commandesAffichees.map((commande) => (
          <li key={commande.numero}>
            {commande.numero} - {commande.nomClient} -{" "}
            {estComptoir && `${commande.telephoneClient} - `}
            {commande.dateRetrait} à {commande.heureRetrait} - {commande.total.toFixed(2)}€ -{" "}
            {commande.reglement === "payee" ? "Payée" : "À payer"} -{" "}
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
