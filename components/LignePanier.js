import { useId } from "react";
import { formaterMontant } from "../lib/affichage";
import { augmenterQuantite, diminuerQuantite, etatProduit } from "../lib/catalogue";
import { produits } from "../lib/produits";
import {
  calculerTotal,
  estLigneValide,
  PLAGE_POIDS,
  POIDS_MAX,
  POIDS_MIN,
  QUANTITE_MAX,
} from "../lib/regles";
import { relancerGarde } from "./garde";
import Icone from "./Icone";

export default function LignePanier({
  ligne,
  dateRetrait,
  aujourdhui,
  enFrappe,
  onFrapper,
  onModifierQuantite,
  onFixerPoids,
  onRetirer,
}) {
  const idErreur = useId();
  const { nomProduit, quantite } = ligne;
  const produit = produits.find((p) => p.nom === nomProduit);
  const { libelle } = produit;
  const auPoids = produit.vente === "poids";
  const { bloque, note } = etatProduit(produit, dateRetrait, aujourdhui);
  const valide = estLigneValide(ligne);
  const signalee = !valide && !enFrappe;

  function retirer({ currentTarget }) {
    const element = currentTarget.closest("li");
    const voisine = element.nextElementSibling ?? element.previousElementSibling;
    // Avant le retrait : le bouton qui a le focus va disparaître.
    (voisine?.querySelector(".lien") ?? element.closest("section")).focus();
    onRetirer(nomProduit);
    relancerGarde();
  }

  return (
    <li className={`ligne ${signalee || bloque ? "en-erreur" : ""}`}>
      <span className="ligne-nom">{libelle}</span>
      <span className="ligne-prix">{valide && formaterMontant(calculerTotal([ligne]))}</span>
      <span className={`ligne-regle ${auPoids ? "au-poids" : ""}`}>
        {!auPoids && (
          <button
            type="button"
            className="pas"
            aria-label={`Diminuer la quantité de ${libelle}`}
            disabled={quantite < 2}
            onClick={() => onModifierQuantite(nomProduit, diminuerQuantite)}
          >
            <Icone>
              <path d="M5 12h14" />
            </Icone>
          </button>
        )}
        <input
          type="number"
          min={auPoids ? POIDS_MIN : 1}
          max={auPoids ? POIDS_MAX : QUANTITE_MAX}
          step="1"
          inputMode="numeric"
          aria-label={auPoids ? `Poids de ${libelle} en grammes` : `Quantité de ${libelle}`}
          aria-invalid={signalee}
          aria-describedby={idErreur}
          value={auPoids ? ligne.poids : quantite}
          onFocus={({ target }) => target.select()}
          // Safari replacerait le curseur après la sélection : taper 3 dans 12 donnerait 123.
          onMouseDown={(event) => {
            if (event.target === document.activeElement) return;
            event.preventDefault();
            event.target.focus();
          }}
          // Sinon, Entrée enregistrerait la commande pendant la correction d'une quantité.
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            onFrapper(false);
          }}
          onBlur={() => onFrapper(false)}
          onChange={({ target }) => {
            const saisie = target.value === "" ? "" : Number(target.value);
            if (auPoids) {
              onFixerPoids(produit, saisie);
              onFrapper(true);
            } else onModifierQuantite(nomProduit, () => saisie);
          }}
        />
        {!auPoids && (
          <button
            type="button"
            className="pas"
            aria-label={`Augmenter la quantité de ${libelle}`}
            disabled={quantite >= QUANTITE_MAX}
            onClick={() => onModifierQuantite(nomProduit, augmenterQuantite)}
          >
            <Icone>
              <path d="M12 5v14M5 12h14" />
            </Icone>
          </button>
        )}
        {auPoids && <span aria-hidden>g</span>}
      </span>
      <button type="button" className="lien" aria-label={`Retirer ${libelle}`} onClick={retirer}>
        Retirer
      </button>
      {/* Toujours présent : un lecteur d'écran n'annonce que les changements d'une zone existante. */}
      <span id={idErreur} className="champ-erreur" role="status">
        {!signalee
          ? bloque && note
          : auPoids
            ? `Poids invalide : entrez ${PLAGE_POIDS}`
            : `Quantité invalide : entrez un nombre entier de 1 à ${QUANTITE_MAX}`}
      </span>
    </li>
  );
}
