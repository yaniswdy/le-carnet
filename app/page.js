"use client";

import { useEffect, useRef, useState } from "react";
import Annonce from "../components/Annonce";
import { FenetreAction, FenetreRemise } from "../components/Fenetre";
import { ignorerDoubleClic, relancerGarde } from "../components/garde";
import Icone from "../components/Icone";
import ListeCommandes from "../components/ListeCommandes";
import NouvelleCommande from "../components/NouvelleCommande";
import VueLabo from "../components/VueLabo";
import {
  appliquerChangementStatut,
  calculerTotal,
  libellesStatuts,
  normaliserTelephone,
  statutsPossibles,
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

const titresAcces = {
  occupe: "Application déjà ouverte",
  incompatible: "Navigateur non compatible",
};

const ONGLET_LABO = '.labo-onglet[aria-pressed="true"]';

// Les vues et les onglets masqués restent montés : leurs éléments ne doivent pas recevoir le focus.
function estVisible(element) {
  return element?.getClientRects().length > 0 && getComputedStyle(element).visibility === "visible";
}

function premierVisible(selecteur, zone = document) {
  return [...zone.querySelectorAll(selecteur)].find(estVisible);
}

// L'accès même à localStorage peut lever une exception : null est alors traité comme un échec.
function ouvrirStockage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

// La zone reste montée, même vide : un lecteur d'écran n'annonce que les changements d'une zone
// existante.
function Avertissement({ texte }) {
  return (
    <div role="status">
      {texte && (
        <div className="alerte-sauvegarde">
          <Icone>
            <path d="M12 3 22 20H2Z" />
            <path d="M12 10v4M12 17v.2" />
          </Icone>
          <span>{texte}</span>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  const [acces, setAcces] = useState("attente");
  const [session, setSession] = useState(sessionVide);
  // Toujours à jour, même pour une action lancée avant le dernier affichage.
  const sessionCourante = useRef(sessionVide);
  const { commandes } = session;
  const [vue, setVue] = useState("comptoir");
  const [onglet, setOnglet] = useState("saisie");
  // Ici et non dans VueLabo, démontée à chaque passage au comptoir : le filtre choisi est conservé.
  // jour null : suit le jour courant. "" : tous les jours.
  const [filtreLabo, setFiltreLabo] = useState({ jour: null, categorie: "tout" });
  // Titre de la rubrique du labo affichée quand l'écran n'en montre qu'une.
  const [rubriqueLabo, setRubriqueLabo] = useState("À valider");
  // Numéros des bons du labo dépliés.
  const [bonsDeplies, setBonsDeplies] = useState([]);
  // Numéro de la commande affichée en détail au comptoir.
  const [choisie, setChoisie] = useState(null);
  // Au-dessus des deux vues : l'actualisation du labo n'efface pas un texte en cours de saisie.
  const [fenetre, setFenetre] = useState(null);
  const [annonce, setAnnonce] = useState(null);
  // Où placer le focus au prochain affichage sans fenêtre : { origine, numero, bonOrigine, titres,
  // preventScroll }.
  const retourFocus = useRef(null);
  const dernierFocus = useRef(null);
  const nombreAValider = commandes.filter((commande) => commande.statut === "recue").length;
  const nombreAConfirmer = commandes.filter((commande) => commande.statut === "acceptee").length;

  // Le bouton d'origine disparaît après un changement : le bon de la commande (labo) ou son détail
  // (comptoir) prend alors le focus, ou à défaut le titre de sa rubrique ou la liste.
  useEffect(() => {
    if (fenetre || !retourFocus.current) return;
    const { origine, numero, bonOrigine, titres = [], preventScroll } = retourFocus.current;
    retourFocus.current = null;
    const bon = premierVisible(`[data-numero="${numero}"]`);
    const cible = [origine, bon, ...titres].find(estVisible);
    // Un bon resté dans sa colonne est déjà sous les yeux : la colonne ne doit pas bouger.
    cible?.focus({ preventScroll: preventScroll || cible === bonOrigine });
  });

  // Une rotation ou un changement de largeur peut masquer l'élément qui a le focus : il passe alors au
  // plus proche voisin prévu pour le recevoir, ou à défaut à un bouton. Jamais à un champ, qui
  // ouvrirait le clavier virtuel, ni à un bouton d'enregistrement.
  useEffect(() => {
    function replacerFocus() {
      if (!dernierFocus.current || estVisible(dernierFocus.current)) return;
      for (let zone = dernierFocus.current.parentElement; zone; zone = zone.parentElement) {
        const cible =
          premierVisible('[tabindex="-1"]', zone) ??
          premierVisible('button:enabled:not([type="submit"]), select', zone);
        if (cible) return cible.focus({ preventScroll: true });
      }
    }
    window.addEventListener("resize", replacerFocus);
    return () => window.removeEventListener("resize", replacerFocus);
  }, []);

  // Focus quitté volontairement, par un clic à côté : une rotation ne doit pas le ramener. Un élément
  // masqué par la rotation, ou un changement de fenêtre, ne compte pas.
  function oublierFocus({ target, relatedTarget }) {
    if (!relatedTarget && document.hasFocus() && estVisible(target)) dernierFocus.current = null;
  }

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

  // Renvoie le numéro attribué.
  function enregistrerCommande(infos, lignes) {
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
    return commande.numero;
  }

  // Renvoie { ok: true }, ou { ok: false, erreur, transitionPermise }. Si la transition est permise,
  // l'erreur porte sur le message.
  function changerStatut(numero, statut, role, message) {
    const stockage = ouvrirStockage();
    const relue = relire(sessionCourante.current, stockage);
    // {} : une commande disparue de la sauvegarde n'autorise aucun changement.
    const commande = relue.commandes.find((c) => c.numero === numero) ?? {};
    const erreur = verifierChangementStatut(commande, statut, role, message);
    if (erreur) {
      actualiser(relue);
      const transitionPermise = statutsPossibles(commande.statut, role).includes(statut);
      return { ok: false, erreur, transitionPermise };
    }
    const modifiee = appliquerChangementStatut(commande, statut, role, message);
    const nouvelles = relue.commandes.map((c) => (c.numero === numero ? modifiee : c));
    actualiser(enregistrer({ ...relue, commandes: nouvelles }, stockage));
    return { ok: true };
  }

  function annoncerStatut(numero, statut) {
    const libelle = libellesStatuts[statut].toLowerCase();
    const suite = statut === "confirmee" ? " au client" : "";
    setAnnonce({ texte: `Commande ${numero} ${libelle}${suite}` });
  }

  // Clic sur une commande : ouvre une fenêtre ou change le statut tout de suite.
  function demanderStatut(commande, statut, role, bouton) {
    const { numero } = commande;
    // Au labo, un petit écran remplace les titres des colonnes par des onglets.
    const titres =
      role === "vendeur"
        ? [document.querySelector(".liste")]
        : [bouton.closest(".colonne").querySelector("h2"), document.querySelector(ONGLET_LABO)];
    retourFocus.current = { origine: bouton, numero, bonOrigine: bouton.closest(".bon"), titres };
    if (["acceptee", "refusee", "annulee"].includes(statut)) {
      setFenetre({ commande, statut, role });
      return;
    }
    const resultat = changerStatut(numero, statut, role);
    // Même en cas d'erreur : la relecture a pu déplacer les boutons.
    relancerGarde();
    if (!resultat.ok) {
      setAnnonce({ texte: resultat.erreur, erreur: true });
    } else if (statut === "retiree") {
      setChoisie(null);
      setFenetre({ commande, statut });
    } else {
      annoncerStatut(numero, statut);
    }
  }

  function validerFenetre(message) {
    const { commande, statut, role } = fenetre;
    const resultat = changerStatut(commande.numero, statut, role, message);
    if (resultat.ok) {
      if (statut === "annulee") setChoisie(null);
      setFenetre(null);
      annoncerStatut(commande.numero, statut);
    }
    return resultat;
  }

  function fermerDetail() {
    // preventScroll : après une confirmation, le rang a changé de groupe. La liste reste où elle était.
    const rang = document.getElementById(`rang-${choisie}`);
    retourFocus.current = { origine: rang, preventScroll: true };
    setChoisie(null);
    relancerGarde();
  }

  function fermerAnnonce(detientFocus, focusPrecedent) {
    if (detientFocus) {
      const titre = premierVisible(
        `.catalogue, .fermer-carnet, .liste, .retour, .colonne h2, ${ONGLET_LABO}`,
      );
      retourFocus.current = { origine: focusPrecedent, titres: [titre] };
    }
    setAnnonce(null);
  }

  return (
    <div
      className="lc app"
      onMouseDownCapture={ignorerDoubleClic}
      onClickCapture={ignorerDoubleClic}
      onFocus={({ target }) => (dernierFocus.current = target)}
      onBlur={oublierFocus}
    >
      <header className="barre">
        <span className="marque">Le Carnet</span>
        {acces === "actif" && (
          <nav className="postes" aria-label="Interface">
            <button
              className="poste"
              aria-pressed={vue === "comptoir"}
              onClick={() => setVue("comptoir")}
            >
              Comptoir
            </button>
            <button className="poste" aria-pressed={vue === "labo"} onClick={() => setVue("labo")}>
              Labo{" "}
              {nombreAValider > 0 && (
                <>
                  <span className="pastille">{nombreAValider}</span>
                  <span className="sr"> à valider</span>
                </>
              )}
            </button>
          </nav>
        )}
        <span className="demo">Démonstration : n'entrez pas de vraies données clients</span>
      </header>
      <Avertissement texte={session.incident} />
      <Avertissement texte={avertissementSauvegarde(session)} />
      {acces === "actif" ? (
        <main className="vue">
          {/* Masqué et non démonté : la saisie en cours est conservée pendant le passage au labo. */}
          <div className="vue" hidden={vue !== "comptoir"}>
            <nav className="sous-barre" aria-label="Comptoir">
              <button
                className="onglet"
                aria-pressed={onglet === "saisie"}
                onClick={() => setOnglet("saisie")}
              >
                Nouvelle commande
              </button>
              <button
                className="onglet"
                aria-pressed={onglet === "suivi"}
                onClick={() => setOnglet("suivi")}
              >
                Commandes{" "}
                {nombreAConfirmer > 0 && (
                  <>
                    <span className="pastille pastille-rep">{nombreAConfirmer}</span>
                    <span className="sr"> à confirmer au client</span>
                  </>
                )}
              </button>
            </nav>
            <div className="vue" hidden={onglet !== "saisie"}>
              <NouvelleCommande
                onEnregistrer={(infos, lignes) => {
                  const numero = enregistrerCommande(infos, lignes);
                  setAnnonce({ texte: `La commande ${numero} a été ajoutée` });
                }}
              />
            </div>
            <div className="vue" hidden={onglet !== "suivi"}>
              <ListeCommandes
                commandes={commandes}
                choisie={choisie}
                onChoisir={setChoisie}
                onFermerDetail={fermerDetail}
                onDemanderStatut={demanderStatut}
              />
            </div>
          </div>
          {/* Monté à l'ouverture : le jour par défaut est ainsi calculé dans le navigateur. */}
          {vue === "labo" && (
            <VueLabo
              commandes={commandes}
              nombreAValider={nombreAValider}
              filtre={filtreLabo}
              onFiltrer={setFiltreLabo}
              rubrique={rubriqueLabo}
              onChangerRubrique={setRubriqueLabo}
              deplies={bonsDeplies}
              onDeplier={setBonsDeplies}
              onDemanderStatut={demanderStatut}
              onSignaler={(texte) => setAnnonce({ texte })}
            />
          )}
        </main>
      ) : (
        <main className="acces">
          <div className="vide" role="status">
            {titresAcces[acces] && <strong>{titresAcces[acces]}</strong>}
            <span>{messagesAcces[acces]}</span>
          </div>
        </main>
      )}
      <Annonce annonce={annonce} onFermer={fermerAnnonce} />
      {acces === "actif" &&
        fenetre &&
        (fenetre.statut === "retiree" ? (
          <FenetreRemise commande={fenetre.commande} onFermer={() => setFenetre(null)} />
        ) : (
          <FenetreAction
            commande={fenetre.commande}
            statut={fenetre.statut}
            onValider={validerFenetre}
            onFermer={() => setFenetre(null)}
          />
        ))}
    </div>
  );
}
