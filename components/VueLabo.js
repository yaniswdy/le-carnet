import { useEffect, useState } from "react";
import { categories } from "../lib/produits";
import { estEnRetard, jourLocal, repartirCommandesLabo } from "../lib/regles";
import Commande from "./Commande";

// Moins de 30 s : délai maximal attendu pour signaler un retard.
const ACTUALISATION_MS = 15_000;

export default function VueLabo({ commandes, filtre, onFiltrer, onDemanderStatut }) {
  const [maintenant, setMaintenant] = useState(() => new Date());
  const { categorie } = filtre;
  const jour = filtre.jour ?? jourLocal(maintenant);

  useEffect(() => {
    const minuterie = setInterval(() => setMaintenant(new Date()), ACTUALISATION_MS);
    return () => clearInterval(minuterie);
  }, []);

  return (
    <section>
      <h3 tabIndex={-1}>Labo : commandes</h3>
      <div>
        <label htmlFor="jourLabo">Jour de retrait (vide : tous les jours) : </label>
        <input
          type="date"
          id="jourLabo"
          value={jour}
          onChange={({ target }) => onFiltrer({ ...filtre, jour: target.value })}
        />
      </div>
      <div>
        <label htmlFor="categorieLabo">Catégorie : </label>
        <select
          id="categorieLabo"
          value={categorie}
          onChange={({ target }) => onFiltrer({ ...filtre, categorie: target.value })}
        >
          {categories.map(({ valeur, libelle }) => (
            <option key={valeur} value={valeur}>
              {libelle}
            </option>
          ))}
        </select>
      </div>
      {repartirCommandesLabo(commandes, jour, categorie, maintenant).map((bloc) => (
        <section key={bloc.titre}>
          <h4 tabIndex={-1}>{bloc.titre}</h4>
          {bloc.commandes.length === 0 && <p>Aucune commande à afficher</p>}
          <ul>
            {bloc.commandes.map((commande) => (
              <Commande
                key={commande.numero}
                commande={commande}
                role="patissier"
                enRetard={estEnRetard(commande, maintenant)}
                onDemanderStatut={onDemanderStatut}
              />
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
