import { useState } from "react";
import { rechercherCommandes } from "../lib/regles";
import Commande from "./Commande";

export default function ListeCommandes({ commandes, onDemanderStatut }) {
  const [recherche, setRecherche] = useState("");
  const commandesAffichees = rechercherCommandes(commandes, recherche);

  return (
    <section>
      <h3 tabIndex={-1}>Comptoir : commandes</h3>
      <div>
        <label htmlFor="recherche">Rechercher (numéro, nom ou téléphone) : </label>
        <input
          type="search"
          id="recherche"
          value={recherche}
          onChange={({ target }) => setRecherche(target.value)}
        />
      </div>
      {/* Toujours présent : un lecteur d'écran n'annonce que les changements d'une zone existante. */}
      <p role="status">
        {commandesAffichees.length === 0 &&
          (recherche.trim()
            ? "Aucune commande ne correspond à cette recherche"
            : "Aucune commande à afficher")}
      </p>
      <ul>
        {commandesAffichees.map((commande) => (
          <Commande
            key={commande.numero}
            commande={commande}
            role="vendeur"
            onDemanderStatut={onDemanderStatut}
          />
        ))}
      </ul>
    </section>
  );
}
