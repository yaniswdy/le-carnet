import { useEffect, useRef } from "react";
import {
  etatReglement,
  formaterJour,
  formaterMontant,
  formaterQuantite,
  formaterTelephone,
} from "../lib/affichage";
import { trouverProduit } from "../lib/produits";
import { calculerTotal, estAuPoids, statutsPossibles } from "../lib/regles";
import { Fanion } from "./Fenetre";
import { relancerGarde } from "./garde";
import Icone from "./Icone";

const consignes = {
  recue: "En attente de la réponse du laboratoire.",
  acceptee: "Le laboratoire a accepté. Prévenez le client, puis confirmez.",
  confirmee: "Confirmée au client. Le laboratoire va la préparer.",
  "en-preparation": "En cours de préparation au laboratoire.",
};

function libelleAction({ reglement, total }, statut) {
  if (statut === "confirmee") return "Confirmer au client";
  return reglement === "a-payer"
    ? `Encaisser ${formaterMontant(total)} et remettre`
    : "Remettre au client";
}

function Contenu({ commande, maintenant, onDemanderStatut }) {
  const { numero, statut, telephoneClient } = commande;
  const message = commande.messagePatissier?.trim();
  const reglement = etatReglement(commande);
  const possibles = statutsPossibles(statut, "vendeur");
  // L'annulation est placée en haut, loin de l'action qui fait avancer la commande.
  const suivants = possibles.filter((suivant) => suivant !== "annulee");

  return (
    <>
      <div className="detail-haut">
        <Fanion commande={commande} />
        {possibles.includes("annulee") && (
          <button
            className="btn btn-danger"
            aria-label={`Annuler la commande ${numero}`}
            onClick={({ currentTarget }) =>
              onDemanderStatut(commande, "annulee", "vendeur", currentTarget)
            }
          >
            Annuler la commande
          </button>
        )}
      </div>
      {/* key : le défilement repart en haut quand on change de commande. */}
      <div className="detail-corps" key={numero}>
        <div className="detail-tete">
          <div>
            {/* data-numero et tabIndex : app/page.js y place le focus après une confirmation. */}
            <h2 className="titre-1" data-numero={numero} tabIndex={-1}>
              {commande.nomClient}
            </h2>
            <a className="tel" href={`tel:${telephoneClient}`}>
              {formaterTelephone(telephoneClient)}
            </a>
          </div>
          <div>
            <div className="heure">{commande.heureRetrait}</div>
            <div className="bon-jour">{formaterJour(commande.dateRetrait, maintenant)}</div>
          </div>
        </div>
        {consignes[statut] && <p className="message">{consignes[statut]}</p>}
        {message && (
          <p className={`message ${statut === "refusee" ? "message-erreur" : ""}`}>
            {statut === "refusee" ? "Motif du refus" : "Message du laboratoire"} : {message}
          </p>
        )}
        <ul className="facture">
          {commande.lignes.map((ligne, rang) => (
            <li key={rang} className={estAuPoids(ligne) ? "au-poids" : ""}>
              <b>{formaterQuantite(ligne)}</b>{" "}
              <span>
                {trouverProduit(ligne.nomProduit)?.libelle ?? ligne.nomProduit}
                {estAuPoids(ligne) && <small> {formaterMontant(ligne.prixKilo)}/kg</small>}
              </span>{" "}
              <b>{formaterMontant(calculerTotal([ligne]))}</b>
            </li>
          ))}
        </ul>
        {commande.remarque?.trim() && (
          <p className="remarque">Remarque : {commande.remarque.trim()}</p>
        )}
        <div className={`reglement ${reglement.aPayer ? "a-payer" : ""}`}>
          <span>{reglement.libelle}</span> <strong>{formaterMontant(commande.total)}</strong>
        </div>
      </div>
      {suivants.length > 0 && (
        <div className="detail-actions">
          {suivants.map((suivant) => (
            <button
              key={suivant}
              className={`btn btn-fort btn-large ${suivant === "retiree" ? "btn-pret" : "btn-principal"}`}
              aria-label={`${libelleAction(commande, suivant)} la commande ${numero}`}
              onClick={({ currentTarget }) =>
                onDemanderStatut(commande, suivant, "vendeur", currentTarget)
              }
            >
              {libelleAction(commande, suivant)}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

// commande : undefined si aucune n'est sélectionnée.
export default function DetailCommande({ commande, maintenant, onFermer, onDemanderStatut }) {
  const retour = useRef(null);

  // Sur mobile, le détail prend la place de la liste. Ailleurs, le bouton de retour n'est pas affiché :
  // focus() est sans effet.
  useEffect(() => {
    if (!commande) return;
    relancerGarde();
    retour.current.focus();
  }, [commande?.numero]);

  // Échap ramène à la commande dans la liste. Sur mobile, la liste est masquée : focus() est sans effet
  // et le détail se ferme. repeat : la touche encore enfoncée vient peut-être de fermer une fenêtre.
  function surTouche({ key, repeat }) {
    if (key !== "Escape" || repeat || !commande) return;
    const rang = document.getElementById(`rang-${commande.numero}`);
    rang.focus();
    if (document.activeElement !== rang) onFermer();
  }

  return (
    <section
      className={`detail ${commande ? "ouvert" : ""}`}
      aria-label="Détail de la commande"
      onKeyDown={surTouche}
    >
      {commande ? (
        <>
          <button ref={retour} className="lien retour" onClick={onFermer}>
            <Icone>
              <path d="M15 5l-7 7 7 7" />
            </Icone>{" "}
            Toutes les commandes
          </button>
          <Contenu
            commande={commande}
            maintenant={maintenant}
            onDemanderStatut={onDemanderStatut}
          />
        </>
      ) : (
        <div className="vide">
          <strong>Aucune commande sélectionnée</strong>
          <span>Choisissez une commande dans la liste pour voir son détail.</span>
        </div>
      )}
    </section>
  );
}
