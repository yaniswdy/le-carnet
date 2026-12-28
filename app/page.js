"use client";

import { useEffect, useRef, useState } from "react";
import Catalogue from "../components/Catalogue";
import FormulaireCommande from "../components/FormulaireCommande";
import ListeCommandes from "../components/ListeCommandes";
import VueLabo from "../components/VueLabo";
import {
  appliquerChangementStatut,
  calculerTotal,
  normaliserTelephone,
  verifierChangementStatut,
} from "../lib/regles";
import { avertissementSauvegarde, CLE, enregistrer, relire, sessionVide } from "../lib/sauvegarde";

// Imperceptible, mais laisse arriver les écritures en attente.
const DELAI_RELECTURE_MS = 50;

// L'accès même à localStorage peut lever une exception : null est alors traité comme un échec.
function ouvrirStockage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export default function Page() {
  const [lignes, setLignes] = useState([]);
  const [session, setSession] = useState(sessionVide);
  // Toujours à jour, même pour une action lancée avant le dernier affichage.
  const sessionCourante = useRef(sessionVide);
  const changementsEnCours = useRef(new Set());
  const { commandes } = session;
  const [vue, setVue] = useState("comptoir");
  const nombreAValider = commandes.filter((commande) => commande.statut === "recue").length;

  function actualiser(nouvelleSession) {
    sessionCourante.current = nouvelleSession;
    setSession(nouvelleSession);
  }

  // Après le montage : la page est pré-rendue sans accès au stockage.
  useEffect(() => {
    const relireStockage = () => actualiser(relire(sessionCourante.current, ouvrirStockage()));
    // null : tout le stockage a été vidé.
    const surStockage = ({ key }) => (key === CLE || key === null) && relireStockage();
    relireStockage();
    window.addEventListener("storage", surStockage);
    return () => window.removeEventListener("storage", surStockage);
  }, []);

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
    const stockage = ouvrirStockage();
    const relue = relire(sessionCourante.current, stockage);
    const commande = {
      ...infos,
      nomClient: infos.nomClient.trim(),
      telephoneClient: normaliserTelephone(infos.telephoneClient),
      numero: relue.prochainNumero.toString().padStart(4, "0"),
      total: calculerTotal(lignes),
      lignes,
      statut: "recue",
      messagePatissier: null,
    };
    const modifiee = {
      ...relue,
      commandes: [...relue.commandes, commande],
      prochainNumero: relue.prochainNumero + 1,
    };
    actualiser(enregistrer(modifiee, stockage));
    setLignes([]);
  }

  // Renvoie true si le changement a eu lieu.
  async function changerStatut(numero, statut, role, message) {
    // Double clic : le second est ignoré, sans message d'erreur trompeur.
    if (changementsEnCours.current.has(numero)) return false;
    changementsEnCours.current.add(numero);
    // prompt et confirm bloquent l'onglet : le navigateur doit d'abord recevoir les écritures des
    // autres onglets, sinon la relecture serait périmée et effacerait leurs commandes.
    await new Promise((resolve) => setTimeout(resolve, DELAI_RELECTURE_MS));
    changementsEnCours.current.delete(numero);

    const stockage = ouvrirStockage();
    const relue = relire(sessionCourante.current, stockage);
    // {} : une commande disparue de la sauvegarde n'autorise aucun changement.
    const commande = relue.commandes.find((c) => c.numero === numero) ?? {};
    const erreur = verifierChangementStatut(commande, statut, role, message);
    if (erreur) {
      actualiser(relue);
      alert(erreur);
      return false;
    }
    const modifiee = appliquerChangementStatut(commande, statut, role, message);
    const nouvelles = relue.commandes.map((c) => (c.numero === numero ? modifiee : c));
    actualiser(enregistrer({ ...relue, commandes: nouvelles }, stockage));
    return true;
  }

  return (
    <main>
      <p>Démonstration : n'entrez pas de vraies données clients.</p>
      {/* Toujours présents : un lecteur d'écran n'annonce que les changements d'une zone existante. */}
      <p role="status">{session.incident}</p>
      <p role="status">{avertissementSauvegarde(session)}</p>
      <button aria-pressed={vue === "comptoir"} onClick={() => setVue("comptoir")}>
        Comptoir
      </button>
      <button aria-pressed={vue === "labo"} onClick={() => setVue("labo")}>
        Labo ({nombreAValider} à valider)
      </button>
      {/* Masqué et non démonté : la saisie en cours est conservée pendant le passage au labo. */}
      <div hidden={vue !== "comptoir"}>
        <Catalogue onAjouter={ajouterProduit} />
        <FormulaireCommande
          lignes={lignes}
          onModifierQuantite={modifierQuantite}
          onRetirer={retirerProduit}
          onEnregistrer={enregistrerCommande}
        />
        <ListeCommandes commandes={commandes} onChangerStatut={changerStatut} />
      </div>
      {/* Monté à l'ouverture : le jour par défaut est ainsi calculé dans le navigateur. */}
      {vue === "labo" && <VueLabo commandes={commandes} onChangerStatut={changerStatut} />}
    </main>
  );
}
