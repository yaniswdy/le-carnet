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

// Seul l'état "actif" affiche l'appli : lui seul détient le verrou.
const messagesAcces = {
  attente: "Ouverture de l'application…",
  occupe: "L'application est déjà ouverte dans un autre onglet. Fermez-le pour continuer ici.",
  incompatible:
    "Ce navigateur ne permet pas de protéger les commandes. Utilisez un navigateur récent, en HTTPS et avec les cookies autorisés.",
  actif: null,
};

// L'accès même à localStorage peut lever une exception : null est alors traité comme un échec.
function ouvrirStockage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export default function Page() {
  const [acces, setAcces] = useState("attente");
  const [lignes, setLignes] = useState([]);
  const [session, setSession] = useState(sessionVide);
  // Toujours à jour, même pour une action lancée avant le dernier affichage.
  const sessionCourante = useRef(sessionVide);
  const { commandes } = session;
  const [vue, setVue] = useState("comptoir");
  const nombreAValider = commandes.filter((commande) => commande.statut === "recue").length;

  function actualiser(nouvelleSession) {
    sessionCourante.current = nouvelleSession;
    setSession(nouvelleSession);
  }

  // Un seul onglet actif : le verrou est gardé jusqu'à ce que la page soit quittée.
  useEffect(() => {
    const controleur = new AbortController();
    const { signal } = controleur;
    let actif = false;

    const relireStockage = () => actualiser(relire(sessionCourante.current, ouvrirStockage()));
    // La dernière écriture de l'onglet précédent peut arriver après le verrou. null : stockage vidé.
    const surStockage = ({ key }) => actif && (key === CLE || key === null) && relireStockage();
    function rendreVerrou() {
      actif = false;
      controleur.abort();
      setAcces("attente");
    }
    // Page quittée mais gardée en mémoire par le navigateur : elle rend le verrou, puis se recharge
    // si l'on y revient.
    const surRetour = ({ persisted }) => persisted && window.location.reload();

    async function demanderVerrou() {
      try {
        // Mode strict : le premier montage est annulé avant d'avoir demandé le verrou.
        await null;
        await Promise.all([
          // En attente tant que l'onglet garde le verrou.
          navigator.locks.request(CLE, { signal }, () => {
            // Verrou accordé juste avant l'annulation : il est aussitôt rendu.
            if (signal.aborted) return;
            actif = true;
            relireStockage();
            setAcces("actif");
            return new Promise((resolve) => signal.addEventListener("abort", resolve));
          }),
          navigator.locks.query().then(({ pending }) => {
            if (signal.aborted || !pending.some(({ name }) => name === CLE)) return;
            setAcces((actuel) => (actuel === "attente" ? "occupe" : actuel));
          }),
        ]);
      } catch {
        // Une annulation n'est pas une incompatibilité.
        if (!signal.aborted) setAcces("incompatible");
      }
    }

    window.addEventListener("storage", surStockage);
    window.addEventListener("pagehide", rendreVerrou);
    window.addEventListener("pageshow", surRetour);
    demanderVerrou();
    return () => {
      window.removeEventListener("storage", surStockage);
      window.removeEventListener("pagehide", rendreVerrou);
      window.removeEventListener("pageshow", surRetour);
      rendreVerrou();
    };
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
  function changerStatut(numero, statut, role, message) {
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
      {/* Toujours présentes : un lecteur d'écran n'annonce que les changements d'une zone existante. */}
      <p role="status">{messagesAcces[acces]}</p>
      <p role="status">{session.incident}</p>
      <p role="status">{avertissementSauvegarde(session)}</p>
      {acces === "actif" && (
        <>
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
        </>
      )}
    </main>
  );
}
