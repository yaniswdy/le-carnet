import { useEffect, useRef, useState } from "react";
import { formaterMontant } from "../lib/affichage";
import { augmenterQuantite } from "../lib/catalogue";
import { calculerTotal, creerLignePoids, estLigneValide, jourLocal } from "../lib/regles";
import Catalogue from "./Catalogue";
import { FenetrePoids } from "./Fenetre";
import FormulaireCommande from "./FormulaireCommande";
import { ignorerEntreeMaintenue, relancerGarde } from "./garde";

// onEnregistrer(infos, lignes) crée la commande.
export default function NouvelleCommande({ onEnregistrer }) {
  const [lignes, setLignes] = useState([]);
  const [dateRetrait, setDateRetrait] = useState("");
  // volet et ouvert ne changent l'affichage que sur les petites largeurs (voir ecrans.css).
  // focus : sélecteurs par priorité, le premier élément trouvé reçoit le focus.
  const [affichage, setAffichage] = useState({ volet: "panier", ouvert: false, focus: [] });
  const { volet, ouvert } = affichage;
  // Appli laissée ouverte la nuit : les saisons suivent le nouveau jour sans attendre un clic.
  const [aujourdhui, setAujourdhui] = useState(() => jourLocal());

  // Produit au poids dont la fenêtre est ouverte, et sa tuile.
  const [aPeser, setAPeser] = useState(null);
  const tuile = useRef(null);

  const valides = lignes.filter(estLigneValide);
  const nombreArticles = valides.reduce((somme, ligne) => somme + ligne.quantite, 0);
  // null : une quantité ou un poids est à corriger.
  const total = valides.length === lignes.length ? formaterMontant(calculerTotal(lignes)) : null;

  useEffect(() => {
    const minuterie = setInterval(() => setAujourdhui(jourLocal()), 60_000);
    return () => clearInterval(minuterie);
  }, []);

  useEffect(() => {
    affichage.focus
      .map((selecteur) => document.querySelector(selecteur))
      .find(Boolean)
      ?.focus();
  }, [affichage]);

  // À la fermeture de la fenêtre. Explicite : sous WebKit, un clic ne donne pas le focus à la tuile.
  useEffect(() => {
    if (!aPeser) tuile.current?.focus({ preventScroll: true });
  }, [aPeser]);

  function afficher(changements) {
    setAffichage((actuel) => ({ ...actuel, focus: [], ...changements }));
  }

  // Mises à jour à partir de l'état courant : des clics rapides comptent tous.
  function ajouterProduit(produit, bouton) {
    const { nom, prix, vente } = produit;
    if (vente === "poids") {
      tuile.current = bouton;
      setAPeser(produit);
      return;
    }
    setLignes((actuelles) =>
      actuelles.some((ligne) => ligne.nomProduit === nom)
        ? remplacerQuantite(actuelles, nom, augmenterQuantite)
        : [...actuelles, { nomProduit: nom, quantite: 1, prixUnitaire: prix }],
    );
  }

  function modifierQuantite(nomProduit, calculer) {
    setLignes((actuelles) => remplacerQuantite(actuelles, nomProduit, calculer));
  }

  // Le nouveau poids remplace l'ancien. poids vaut "" quand le champ du panier est vide.
  function fixerPoids({ nom, prix }, poids) {
    const pesee = creerLignePoids(nom, prix, poids);
    setLignes((actuelles) =>
      actuelles.some((ligne) => ligne.nomProduit === nom)
        ? actuelles.map((ligne) => (ligne.nomProduit === nom ? pesee : ligne))
        : [...actuelles, pesee],
    );
  }

  function retirerProduit(nomProduit) {
    setLignes((actuelles) => actuelles.filter((ligne) => ligne.nomProduit !== nomProduit));
  }

  function enregistrer(infos) {
    onEnregistrer(infos, lignes);
    setLignes([]);
    setDateRetrait("");
    afficher({ volet: "panier", ouvert: false, focus: [".catalogue"] });
    relancerGarde();
  }

  return (
    <div className="vente">
      <Catalogue
        lignes={lignes}
        dateRetrait={dateRetrait}
        aujourdhui={aujourdhui}
        onAjouter={ajouterProduit}
        onAllerCommande={() => {
          afficher({ volet: "panier", ouvert: true, focus: [".page-panier"] });
          relancerGarde();
        }}
      />
      <button
        className="rappel"
        onKeyDown={ignorerEntreeMaintenue}
        onClick={() => {
          afficher({ ouvert: true, focus: [".fermer-carnet"] });
          relancerGarde();
        }}
      >
        <span className="pastille">{nombreArticles}</span>{" "}
        <span>
          <span className="sr">{nombreArticles > 1 ? "articles" : "article"}, </span>
          Voir la commande
        </span>{" "}
        <strong>{total ?? "…"}</strong>
      </button>
      <FormulaireCommande
        classe={`en-${volet} ${ouvert ? "ouvert" : ""}`}
        volet={volet}
        lignes={lignes}
        nombreArticles={nombreArticles}
        total={total}
        dateRetrait={dateRetrait}
        aujourdhui={aujourdhui}
        onDater={setDateRetrait}
        onModifierQuantite={modifierQuantite}
        onFixerPoids={fixerPoids}
        onRetirer={retirerProduit}
        onAfficher={afficher}
        onEnregistrer={enregistrer}
      />
      {aPeser && (
        <FenetrePoids
          produit={aPeser}
          ligne={lignes.find((ligne) => ligne.nomProduit === aPeser.nom)}
          onValider={(poids) => {
            fixerPoids(aPeser, poids);
            setAPeser(null);
          }}
          onFermer={() => setAPeser(null)}
        />
      )}
    </div>
  );
}

function remplacerQuantite(lignes, nomProduit, calculer) {
  return lignes.map((ligne) =>
    ligne.nomProduit === nomProduit ? { ...ligne, quantite: calculer(ligne.quantite) } : ligne,
  );
}
