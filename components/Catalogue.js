import { useEffect, useRef, useState } from "react";
import { formaterMontant } from "../lib/affichage";
import { etatProduit, rechercherProduits } from "../lib/catalogue";
import { categories, produits } from "../lib/produits";
import Icone from "./Icone";

function Tuile({ produit, quantite, dateRetrait, aujourdhui, onAjouter }) {
  const { bloque, note } = etatProduit(produit, dateRetrait, aujourdhui);
  const auPanier = quantite !== undefined && !bloque;

  return (
    <button
      className={`tuile ${auPanier ? "au-panier" : ""}`}
      disabled={bloque}
      onClick={() => onAjouter(produit)}
    >
      <span className="tuile-nom">
        <span className="sr">Ajouter </span>
        {produit.libelle}
      </span>{" "}
      {auPanier && (
        <span className="tuile-qte">
          <span className="sr">Au panier : </span>
          {Number.isFinite(quantite) ? quantite : "…"}
        </span>
      )}{" "}
      <span className="tuile-bas">
        <span className="tuile-prix">{formaterMontant(produit.prix)}</span>{" "}
        {note && <span className="tuile-note">{note}</span>}
      </span>
    </button>
  );
}

export default function Catalogue({ lignes, dateRetrait, aujourdhui, onAjouter }) {
  const [recherche, setRecherche] = useState("");
  const [categorie, setCategorie] = useState("tout");
  const champ = useRef(null);
  const liste = useRef(null);

  const retenus = rechercherProduits(produits, recherche, categorie);
  // « Tout » n'est la catégorie d'aucun produit : son rayon, vide, est écarté.
  const rayons = categories
    .map(({ valeur, libelle }) => ({
      libelle,
      contenu: retenus.filter((produit) => produit.categorie === valeur),
    }))
    .filter(({ contenu }) => contenu.length > 0);

  useEffect(() => {
    liste.current.scrollTop = 0;
  }, [recherche, categorie]);

  return (
    // tabIndex : reçoit le focus après un enregistrement, sans ouvrir le clavier virtuel.
    <section className="catalogue" aria-label="Catalogue" tabIndex={-1}>
      <div className="cat-tete">
        <div className="recherche-boite">
          <Icone>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </Icone>
          <input
            ref={champ}
            type="search"
            aria-label="Rechercher un produit"
            placeholder="Rechercher un produit"
            autoComplete="off"
            value={recherche}
            onChange={({ target }) => {
              setRecherche(target.value);
              setCategorie("tout");
            }}
          />
          {recherche && (
            <button
              aria-label="Effacer la recherche"
              onClick={() => {
                setRecherche("");
                champ.current.focus();
              }}
            >
              <Icone>
                <path d="M6 6l12 12M18 6 6 18" />
              </Icone>
            </button>
          )}
        </div>
        <div className="filtres" role="group" aria-label="Catégorie">
          {categories.map(({ valeur, libelle }) => (
            <button
              key={valeur}
              className="filtre"
              aria-pressed={categorie === valeur}
              onClick={() => setCategorie(valeur)}
            >
              {libelle}
            </button>
          ))}
        </div>
        <span className="sr" role="status">
          {retenus.length} {retenus.length > 1 ? "produits" : "produit"}
        </span>
      </div>
      <div className="cat-liste" ref={liste}>
        {rayons.map(({ libelle, contenu }) => (
          <section key={libelle}>
            <h2 className="titre-2 rayon-titre">
              {libelle} <small>{contenu.length}</small>
            </h2>
            <div className="tuiles">
              {contenu.map((produit) => (
                <Tuile
                  key={produit.nom}
                  produit={produit}
                  quantite={lignes.find((ligne) => ligne.nomProduit === produit.nom)?.quantite}
                  dateRetrait={dateRetrait}
                  aujourdhui={aujourdhui}
                  onAjouter={onAjouter}
                />
              ))}
            </div>
          </section>
        ))}
        {retenus.length === 0 && (
          <div className="vide">
            <strong>Aucun produit trouvé</strong>
            <span>Vérifiez l’orthographe ou choisissez une catégorie.</span>
          </div>
        )}
      </div>
    </section>
  );
}
