import { useEffect, useState } from "react";
import { formaterMontant } from "../lib/affichage";
import { augmenterQuantite } from "../lib/catalogue";
import { calculerTotal, estQuantiteValide, jourLocal } from "../lib/regles";
import Catalogue from "./Catalogue";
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

  const valides = lignes.filter((ligne) => estQuantiteValide(ligne.quantite));
  const nombreArticles = valides.reduce((somme, ligne) => somme + ligne.quantite, 0);
  // null : une quantité est à corriger.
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

  function afficher(changements) {
    setAffichage((actuel) => ({ ...actuel, focus: [], ...changements }));
  }

  // Mises à jour à partir de l'état courant : des clics rapides comptent tous.
  function ajouterProduit({ nom, prix }) {
    setLignes((actuelles) =>
      actuelles.some((ligne) => ligne.nomProduit === nom)
        ? remplacerQuantite(actuelles, nom, augmenterQuantite)
        : [...actuelles, { nomProduit: nom, quantite: 1, prixUnitaire: prix }],
    );
  }

  function modifierQuantite(nomProduit, calculer) {
    setLignes((actuelles) => remplacerQuantite(actuelles, nomProduit, calculer));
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
        onRetirer={retirerProduit}
        onAfficher={afficher}
        onEnregistrer={enregistrer}
      />
    </div>
  );
}

function remplacerQuantite(lignes, nomProduit, calculer) {
  return lignes.map((ligne) =>
    ligne.nomProduit === nomProduit ? { ...ligne, quantite: calculer(ligne.quantite) } : ligne,
  );
}
