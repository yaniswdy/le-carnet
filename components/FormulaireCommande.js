import { useEffect, useRef, useState } from "react";
import {
  estAuPoids,
  estLigneValide,
  verifierClient,
  verifierCommande,
  verifierRetrait,
} from "../lib/regles";
import { ignorerEntreeMaintenue, relancerGarde } from "./garde";
import Icone from "./Icone";
import LignePanier from "./LignePanier";

// Renvoie { nom du champ : message ou null }, pour tous les champs contrôlés.
function verifierChamps(infos, maintenant) {
  const { nomClient, telephoneClient, dateRetrait, heureRetrait, reglement } = infos;
  // verifierClient s'arrête à la première erreur : un nom correct isole celle du téléphone.
  const erreurClient = verifierClient(nomClient, telephoneClient);
  const erreurTelephone = verifierClient("Nom", telephoneClient);
  return {
    nomClient: erreurClient === erreurTelephone ? null : erreurClient,
    telephoneClient: erreurTelephone,
    // Sans heure, un jour déjà passé est signalé quand même.
    dateRetrait: dateRetrait
      ? verifierRetrait(dateRetrait, heureRetrait || "23:59", maintenant)
      : "Choisissez une date",
    heureRetrait: heureRetrait ? null : "Choisissez une heure",
    reglement: reglement ? null : "Choisissez le règlement",
  };
}

const lireInfos = (formulaire) => Object.fromEntries(new FormData(formulaire));

function Erreur({ champ, texte }) {
  return (
    texte && (
      <span id={`erreur-${champ}`} className="champ-erreur">
        {texte}
      </span>
    )
  );
}

function Champ({ nom, libelle, erreur, ...attributs }) {
  return (
    <div className={`champ ${erreur ? "en-erreur" : ""}`}>
      <label htmlFor={nom}>{libelle}</label>
      <input
        id={nom}
        name={nom}
        autoComplete="off"
        required
        aria-invalid={Boolean(erreur)}
        aria-describedby={erreur ? `erreur-${nom}` : undefined}
        {...attributs}
      />
      <Erreur champ={nom} texte={erreur} />
    </div>
  );
}

const sansErreur = { champs: {}, regle: null, lignes: null };

export default function FormulaireCommande({
  classe,
  volet,
  lignes,
  nombreArticles,
  total,
  dateRetrait,
  aujourdhui,
  onDater,
  onModifierQuantite,
  onFixerPoids,
  onRetirer,
  onAfficher,
  onEnregistrer,
}) {
  const [erreurs, setErreurs] = useState(sansErreur);
  const { champs } = erreurs;
  // Le panier a changé depuis le contrôle : le message n'est peut-être plus vrai.
  const erreurRegle = erreurs.lignes === lignes ? erreurs.regle : null;
  // Produit dont le poids est en cours de frappe : son erreur attend la sortie du champ, Entrée ou
  // l'enregistrement.
  const [enFrappe, setEnFrappe] = useState(null);
  const appui = useRef(false);
  const signalees = lignes.filter(
    (ligne) => !estLigneValide(ligne) && ligne.nomProduit !== enFrappe,
  );
  // Avant le chargement du JavaScript, le navigateur enverrait le nom et le téléphone dans l'URL.
  const [pret, setPret] = useState(false);
  useEffect(() => setPret(true), []);

  // Le champ perd le focus dès l'appui : l'erreur affichée aussitôt déplacerait le bouton visé avant
  // le relâchement, et le clic serait perdu. Elle attend donc la fin du clic.
  function finirFrappe() {
    if (!appui.current) return setEnFrappe(null);
    window.addEventListener("mouseup", () => setTimeout(() => setEnFrappe(null)), { once: true });
  }

  // La perte de focus due à un appui a lieu dans la même tâche que lui.
  function noterAppui() {
    appui.current = true;
    setTimeout(() => (appui.current = false));
  }

  function envoyer(event) {
    event.preventDefault();
    setEnFrappe(null);
    const formulaire = event.currentTarget;
    const infos = lireInfos(formulaire);
    const { dateRetrait: date, heureRetrait: heure } = infos;
    // Le même instant pour tous les contrôles.
    const maintenant = new Date();

    const nouvelles = verifierChamps(infos, maintenant);
    const champFautif = Object.values(nouvelles).some(Boolean);
    let regle = verifierCommande(lignes, date, heure, maintenant);
    // Déjà affichée sous la date ou l'heure.
    if (regle === verifierRetrait(date, heure, maintenant)) regle = null;

    if (champFautif || regle) {
      setErreurs({ champs: nouvelles, regle, lignes });
      onAfficher({
        volet: champFautif ? "client" : "panier",
        focus: [
          ".page-client .en-erreur input",
          ".page-panier .en-erreur input",
          ".solde .message-erreur",
        ],
      });
      relancerGarde();
      return;
    }

    onEnregistrer(infos);
    setErreurs(sansErreur);
    formulaire.reset();
  }

  // Une erreur disparaît dès qu'elle est corrigée ; les nouvelles attendent l'enregistrement.
  function actualiserErreurs({ currentTarget }) {
    const restantes = verifierChamps(lireInfos(currentTarget), new Date());
    setErreurs((actuelles) => ({
      ...sansErreur,
      champs: Object.fromEntries(
        Object.entries(restantes).filter(([nom]) => actuelles.champs[nom]),
      ),
    }));
  }

  return (
    <form
      className={`carnet ${classe}`}
      noValidate
      onSubmit={envoyer}
      onChange={actualiserErreurs}
      onKeyDown={ignorerEntreeMaintenue}
      onMouseDownCapture={noterAppui}
    >
      <button
        type="button"
        className="lien fermer-carnet"
        onClick={() => {
          onAfficher({ ouvert: false, focus: [".rappel"] });
          relancerGarde();
        }}
      >
        <Icone>
          <path d="M15 5l-7 7 7 7" />
        </Icone>{" "}
        Retour au catalogue
      </button>
      <div className="volets">
        <button
          type="button"
          className="onglet"
          aria-pressed={volet === "panier"}
          onClick={() => onAfficher({ volet: "panier" })}
        >
          Panier <span className="pastille">{nombreArticles}</span>
          <span className="sr"> {nombreArticles > 1 ? "articles" : "article"}</span>
        </button>
        <button
          type="button"
          className="onglet"
          aria-pressed={volet === "client"}
          onClick={() => onAfficher({ volet: "client" })}
        >
          Client et retrait
        </button>
      </div>
      <div className="pages">
        {/* tabIndex : reçoit le focus quand le dernier produit est retiré. */}
        <section className="page page-panier" aria-label="Panier" tabIndex={-1}>
          <h2 className="titre-2">Panier</h2>
          {lignes.length === 0 && (
            <div className="vide">
              <strong>Aucun produit</strong>
              <span>Touchez un produit du catalogue pour l’ajouter.</span>
            </div>
          )}
          <ul>
            {lignes.map((ligne) => (
              <LignePanier
                key={ligne.nomProduit}
                ligne={ligne}
                dateRetrait={dateRetrait}
                aujourdhui={aujourdhui}
                enFrappe={enFrappe === ligne.nomProduit}
                onFrapper={(debut) => (debut ? setEnFrappe(ligne.nomProduit) : finirFrappe())}
                onModifierQuantite={onModifierQuantite}
                onFixerPoids={onFixerPoids}
                onRetirer={onRetirer}
              />
            ))}
          </ul>
        </section>
        <section className="page page-client" aria-label="Client et retrait">
          <h2 className="titre-2">Client et retrait</h2>
          <div className="page-champs">
            <Champ type="text" nom="nomClient" libelle="Nom" erreur={champs.nomClient} />
            <Champ
              type="tel"
              nom="telephoneClient"
              libelle="Téléphone"
              erreur={champs.telephoneClient}
            />
            <div className="deux">
              <Champ
                type="date"
                nom="dateRetrait"
                libelle="Date de retrait"
                erreur={champs.dateRetrait}
                value={dateRetrait}
                onChange={({ target }) => onDater(target.value)}
              />
              <Champ type="time" nom="heureRetrait" libelle="Heure" erreur={champs.heureRetrait} />
            </div>
            <div className="champ">
              <label htmlFor="remarque">Remarque (facultatif)</label>
              <textarea id="remarque" name="remarque" rows={2} />
            </div>
            <fieldset
              className={`champ ${champs.reglement ? "en-erreur" : ""}`}
              role="radiogroup"
              aria-required
              aria-invalid={Boolean(champs.reglement)}
              aria-describedby={champs.reglement ? "erreur-reglement" : undefined}
            >
              <legend>Règlement</legend>
              <div className="choix-groupe">
                <label className="choix">
                  <input type="radio" name="reglement" value="payee" />
                  <span>Payée</span>
                </label>
                <label className="choix">
                  <input type="radio" name="reglement" value="a-payer" />
                  <span>À payer au retrait</span>
                </label>
              </div>
              <Erreur champ="reglement" texte={champs.reglement} />
            </fieldset>
          </div>
        </section>
      </div>
      <div className="solde">
        {erreurRegle && (
          <p className="message message-erreur" role="alert" tabIndex={-1}>
            <Icone>
              <path d="M12 3 22 20H2Z" />
              <path d="M12 10v4M12 17v.2" />
            </Icone>
            <span>{erreurRegle}</span>
          </p>
        )}
        <p className="total">
          <span>Total</span>{" "}
          {signalees.length === 0 ? (
            <strong>{total ?? "…"}</strong>
          ) : (
            <em>
              Corrigez les quantités {signalees.some(estAuPoids) && "ou poids "}invalides pour
              l’afficher
            </em>
          )}
        </p>
        <div>
          <button
            type="button"
            className="btn btn-principal btn-fort btn-large vers-client"
            onClick={() => {
              onAfficher({ volet: "client", focus: ["#nomClient"] });
              relancerGarde();
            }}
          >
            Continuer : client et retrait
          </button>
          {/* autoComplete : sinon, Firefox réactive le bouton au rechargement avant que l'appli soit prête. */}
          <button
            type="submit"
            className="btn btn-principal btn-fort btn-large enregistrer"
            disabled={!pret}
            autoComplete="off"
          >
            Enregistrer la commande
          </button>
        </div>
      </div>
    </form>
  );
}
