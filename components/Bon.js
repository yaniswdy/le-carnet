import { formaterJour, formaterQuantite, formaterRetard, repartirLignes } from "../lib/affichage";
import { estAuPoids, statutsPossibles } from "../lib/regles";
import { Fanion } from "./Fenetre";
import Icone from "./Icone";

const actions = {
  acceptee: { libelle: "Accepter", classe: "btn-principal btn-fort btn-large" },
  refusee: { libelle: "Refuser", classe: "btn-danger" },
  "en-preparation": {
    libelle: "Mettre en préparation",
    classe: "btn-principal btn-fort btn-large",
  },
  prete: { libelle: "Marquer prête", classe: "btn-pret btn-fort btn-large" },
};

const consignes = {
  acceptee: "Le comptoir doit confirmer au client.",
  prete: "Attend le client au comptoir.",
};

// Avec un filtre, « autres » se confondrait avec les produits d'autres catégories déjà affichés.
function texteVoir(cachees, categorie) {
  if (categorie === "tout") return `Voir les ${cachees} autres produits`;
  return cachees > 1 ? `Voir les ${cachees} produits cachés` : "Voir le produit caché";
}

function Action({ commande, statut, onDemanderStatut }) {
  const { libelle, classe } = actions[statut];

  return (
    <button
      className={`btn ${classe}`}
      aria-label={`${libelle} la commande ${commande.numero}`}
      onClick={({ currentTarget }) =>
        onDemanderStatut(commande, statut, "patissier", currentTarget)
      }
    >
      {libelle}
    </button>
  );
}

// Une commande vue du laboratoire. categorie change seulement l'affichage des produits : une action
// porte toujours sur la commande entière.
export default function Bon({
  commande,
  categorie,
  maintenant,
  deplie,
  onBasculer,
  onDemanderStatut,
}) {
  const { numero, statut } = commande;
  const retard = formaterRetard(commande, maintenant);
  const { visibles, cachees, horsCategorie, repliable } = repartirLignes(
    commande.lignes,
    categorie,
    deplie,
  );
  const remarque = commande.remarque?.trim();
  const message = commande.messagePatissier?.trim();
  const possibles = statutsPossibles(statut, "patissier");

  return (
    // data-numero et tabIndex : app/page.js y place le focus après un changement.
    <article
      className={`bon ${retard ? "retard" : ""}`}
      aria-label={`Commande ${numero}`}
      data-numero={numero}
      tabIndex={-1}
    >
      <div className="bon-tete">
        <Fanion commande={commande} />
        {/* Le refus est placé en haut, loin de l'action qui fait avancer la commande. */}
        {possibles.includes("refusee") && (
          <Action commande={commande} statut="refusee" onDemanderStatut={onDemanderStatut} />
        )}
      </div>
      <div className="bon-corps">
        {retard && (
          <div className="bon-retard">
            <Icone taille={20}>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </Icone>
            <span>{retard}</span>
          </div>
        )}
        <div className="bon-quand">
          <span className="heure">{commande.heureRetrait}</span>{" "}
          <span className="bon-jour">
            {formaterJour(commande.dateRetrait, maintenant)}
            <br />
            {commande.nomClient}
          </span>
        </div>
        <ul className="bon-lignes">
          {visibles.map((ligne, rang) => (
            <li
              key={rang}
              className={`${ligne.horsFiltre ? "hors-filtre" : ""} ${estAuPoids(ligne) ? "au-poids" : ""}`}
            >
              <b>{formaterQuantite(ligne)}</b> <span>{ligne.libelle}</span>
            </li>
          ))}
        </ul>
        {horsCategorie > 0 && (
          <p className="annexe">
            {horsCategorie > 1
              ? `${horsCategorie} produits sur ${commande.lignes.length} sont d'autres catégories`
              : `1 produit sur ${commande.lignes.length} est d'une autre catégorie`}
          </p>
        )}
        {repliable && (
          <button
            className="bon-suite"
            aria-expanded={deplie}
            onClick={({ currentTarget }) => onBasculer(currentTarget)}
          >
            {deplie ? "Replier la liste" : texteVoir(cachees, categorie)}
            <span className="sr"> de la commande {numero}</span>
          </button>
        )}
        {remarque && <p className="remarque">Remarque : {remarque}</p>}
        {message && <p className="annexe">Votre message : {message}</p>}
        {consignes[statut] && <p className="annexe">{consignes[statut]}</p>}
        {possibles
          .filter((suivant) => suivant !== "refusee")
          .map((suivant) => (
            <Action
              key={suivant}
              commande={commande}
              statut={suivant}
              onDemanderStatut={onDemanderStatut}
            />
          ))}
      </div>
    </article>
  );
}
