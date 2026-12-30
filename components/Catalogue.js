import { useEffect, useRef, useState } from "react";
import { formaterMontant, formaterQuantite } from "../lib/affichage";
import { etatProduit, rechercherProduits } from "../lib/catalogue";
import { categories, produits } from "../lib/produits";
import { ignorerEntreeMaintenue } from "./garde";
import Icone from "./Icone";

function Tuile({ produit, ligne, dateRetrait, aujourdhui, onAjouter }) {
  const { bloque, note } = etatProduit(produit, dateRetrait, aujourdhui);
  const auPanier = ligne && !bloque;
  const auPoids = produit.vente === "poids";
  const quantite = auPoids ? ligne?.poids : ligne?.quantite;

  return (
    <button
      className={`tuile ${auPanier ? "au-panier" : ""} ${auPoids ? "au-poids" : ""}`}
      disabled={bloque}
      aria-haspopup={auPoids ? "dialog" : undefined}
      // Sinon, Entrée maintenue pour valider le poids rouvrirait aussitôt la fenêtre.
      onKeyDown={auPoids ? ignorerEntreeMaintenue : undefined}
      onClick={({ currentTarget }) => onAjouter(produit, currentTarget)}
    >
      <span className="tuile-nom">
        <span className="sr">{auPoids && auPanier ? "Modifier le poids de " : "Ajouter "}</span>
        {produit.libelle}
      </span>{" "}
      {auPanier && (
        <span className="tuile-qte">
          <span className="sr">Au panier : </span>
          {Number.isFinite(quantite) ? (auPoids ? formaterQuantite(ligne) : quantite) : "…"}
        </span>
      )}{" "}
      <span className="tuile-bas">
        <span className="tuile-prix">
          {formaterMontant(produit.prix)}
          {auPoids && "/kg"}
        </span>{" "}
        {note && <span className="tuile-note">{note}</span>}
      </span>
    </button>
  );
}

export default function Catalogue({ lignes, dateRetrait, aujourdhui, onAjouter, onAllerCommande }) {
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
        {/* Au clavier, évite de parcourir toutes les tuiles. Visible seulement avec le focus. */}
        <button className="btn btn-principal vers-commande" onClick={onAllerCommande}>
          Aller à la commande
        </button>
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
                  ligne={lignes.find((ligne) => ligne.nomProduit === produit.nom)}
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
