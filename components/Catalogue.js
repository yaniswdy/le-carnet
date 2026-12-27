import { useState } from "react";
import { categories, produits } from "../lib/produits";

export default function Catalogue({ onAjouter }) {
  const [categorie, setCategorie] = useState("tout");
  const produitsAffiches = produits.filter(
    (produit) => categorie === "tout" || produit.categorie === categorie,
  );

  return (
    <section>
      {categories.map(({ valeur, libelle }) => (
        <button key={valeur} onClick={() => setCategorie(valeur)}>
          {libelle}
        </button>
      ))}
      <ul>
        {produitsAffiches.map((produit) => (
          <li key={produit.nom}>
            {produit.nom} {produit.prix.toFixed(2)}€ {!produit.disponible && "(indisponible) "}
            <button
              aria-label={`Ajouter ${produit.nom}`}
              disabled={!produit.disponible}
              onClick={() => onAjouter(produit)}
            >
              ajouter
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
