"use client";

import { useState } from "react";
import Catalogue from "../components/Catalogue";
import FormulaireCommande from "../components/FormulaireCommande";
import ListeCommandes from "../components/ListeCommandes";
import { appliquerChangementStatut, calculerTotal, verifierChangementStatut } from "../lib/regles";

const PREMIER_NUMERO = 142;

export default function Page() {
  const [lignes, setLignes] = useState([]);
  const [commandes, setCommandes] = useState([]);

  function ajouterProduit(produit) {
    const dejaPresent = lignes.some((ligne) => ligne.nomProduit === produit.nom);
    if (dejaPresent) {
      setLignes(
        lignes.map((ligne) =>
          ligne.nomProduit === produit.nom ? { ...ligne, quantite: ligne.quantite + 1 } : ligne,
        ),
      );
    } else {
      setLignes([...lignes, { nomProduit: produit.nom, quantite: 1, prixUnitaire: produit.prix }]);
    }
  }

  function enregistrerCommande(infos) {
    const commande = {
      ...infos,
      numero: (PREMIER_NUMERO + commandes.length).toString().padStart(4, "0"),
      total: calculerTotal(lignes),
      lignes,
      statut: "recue",
      messagePatissier: null,
    };
    setCommandes([...commandes, commande]);
    setLignes([]);
  }

  function changerStatut(numero, statut, role, message) {
    const commande = commandes.find((c) => c.numero === numero);
    const erreur = verifierChangementStatut(commande, statut, role, message);
    if (erreur) {
      alert(erreur);
      return;
    }
    const modifiee = appliquerChangementStatut(commande, statut, role, message);
    setCommandes(commandes.map((c) => (c.numero === numero ? modifiee : c)));
  }

  return (
    <main>
      <Catalogue onAjouter={ajouterProduit} />
      <FormulaireCommande lignes={lignes} onEnregistrer={enregistrerCommande} />
      <ListeCommandes
        titre="Comptoir : commandes"
        role="vendeur"
        commandes={commandes}
        onChangerStatut={changerStatut}
      />
      <ListeCommandes
        titre="Labo : commandes"
        role="patissier"
        commandes={commandes}
        onChangerStatut={changerStatut}
      />
    </main>
  );
}
