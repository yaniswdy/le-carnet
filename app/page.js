"use client";

import { useState } from "react";
import Catalogue from "../components/Catalogue";
import FormulaireCommande from "../components/FormulaireCommande";
import ListeCommandes from "../components/ListeCommandes";
import {
  appliquerChangementStatut,
  calculerTotal,
  normaliserTelephone,
  verifierChangementStatut,
} from "../lib/regles";

const PREMIER_NUMERO = 142;

export default function Page() {
  const [lignes, setLignes] = useState([]);
  const [commandes, setCommandes] = useState([]);

  function ajouterProduit(produit) {
    const dejaPresente = lignes.find((ligne) => ligne.nomProduit === produit.nom);
    if (dejaPresente) {
      // Number : la quantité vaut "" quand le champ est vide.
      modifierQuantite(produit.nom, Number(dejaPresente.quantite) + 1);
    } else {
      setLignes([...lignes, { nomProduit: produit.nom, quantite: 1, prixUnitaire: produit.prix }]);
    }
  }

  function modifierQuantite(nomProduit, quantite) {
    setLignes(
      lignes.map((ligne) => (ligne.nomProduit === nomProduit ? { ...ligne, quantite } : ligne)),
    );
  }

  function retirerProduit(nomProduit) {
    setLignes(lignes.filter((ligne) => ligne.nomProduit !== nomProduit));
  }

  function enregistrerCommande(infos) {
    const commande = {
      ...infos,
      nomClient: infos.nomClient.trim(),
      telephoneClient: normaliserTelephone(infos.telephoneClient),
      numero: (PREMIER_NUMERO + commandes.length).toString().padStart(4, "0"),
      total: calculerTotal(lignes),
      lignes,
      statut: "recue",
      messagePatissier: null,
    };
    setCommandes([...commandes, commande]);
    setLignes([]);
  }

  // Renvoie true si le changement a eu lieu.
  function changerStatut(numero, statut, role, message) {
    const commande = commandes.find((c) => c.numero === numero);
    const erreur = verifierChangementStatut(commande, statut, role, message);
    if (erreur) {
      alert(erreur);
      return false;
    }
    const modifiee = appliquerChangementStatut(commande, statut, role, message);
    setCommandes(commandes.map((c) => (c.numero === numero ? modifiee : c)));
    return true;
  }

  return (
    <main>
      <Catalogue onAjouter={ajouterProduit} />
      <FormulaireCommande
        lignes={lignes}
        onModifierQuantite={modifierQuantite}
        onRetirer={retirerProduit}
        onEnregistrer={enregistrerCommande}
      />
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
