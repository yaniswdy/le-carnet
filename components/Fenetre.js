import { useEffect, useRef, useState } from "react";
import { formaterJour, formaterMontant } from "../lib/affichage";
import {
  calculerMontantPoids,
  estPoidsValide,
  libellesStatuts,
  PLAGE_POIDS,
  POIDS_MAX,
  POIDS_MIN,
} from "../lib/regles";
import { ignorerEntreeMaintenue, relancerGarde } from "./garde";
import Icone from "./Icone";

// Fenêtre native : le navigateur bloque l'arrière-plan, gère Échap et place le focus sur le premier
// élément utilisable. Le retour du focus est géré par app/page.js,
// ou par NouvelleCommande.js pour un poids.
function Fenetre({ classe = "", onFermer, children }) {
  const reference = useRef(null);

  useEffect(() => {
    const fenetre = reference.current;
    fenetre.showModal();
    relancerGarde();
    return () => {
      fenetre.close();
      relancerGarde();
    };
  }, []);

  return (
    <dialog
      ref={reference}
      className={`fenetre ${classe}`}
      aria-labelledby="titre-fenetre"
      onKeyDown={ignorerEntreeMaintenue}
      // Mode strict : la fenêtre a pu être rouverte avant l'arrivée de cet événement.
      onClose={({ currentTarget }) => !currentTarget.open && onFermer()}
    >
      {children}
    </dialog>
  );
}

export function Fanion({ commande }) {
  return (
    <span className={`fanion s-${commande.statut}`}>
      <b>{commande.numero}</b> <span>{libellesStatuts[commande.statut]}</span>
    </span>
  );
}

const actions = {
  acceptee: { titre: "Accepter la commande", valider: "Accepter la commande", neutre: "Retour" },
  refusee: { titre: "Refuser la commande", valider: "Refuser la commande", neutre: "Retour" },
  annulee: {
    titre: "Annuler définitivement la commande",
    valider: "Annuler la commande",
    neutre: "Garder",
  },
};

// onValider renvoie le résultat de changerStatut ; la fenêtre reste ouverte en cas d'erreur.
export function FenetreAction({ commande, statut, onValider, onFermer }) {
  const [message, setMessage] = useState("");
  const [echec, setEchec] = useState(null);
  const champ = useRef(null);
  const { titre, valider, neutre } = actions[statut];
  const erreurMotif = statut === "refusee" && echec?.transitionPermise ? echec.erreur : null;

  // Après l'affichage de l'erreur, pour qu'elle soit lue avec le champ.
  useEffect(() => {
    if (erreurMotif) champ.current.focus();
  }, [echec]);

  function envoyer(event) {
    event.preventDefault();
    const resultat = onValider(message);
    if (!resultat.ok) setEchec(resultat);
  }

  function ecrire({ target }) {
    setMessage(target.value);
    if (erreurMotif) setEchec(null);
  }

  return (
    <Fenetre onFermer={onFermer}>
      <form onSubmit={envoyer}>
        <div className="fenetre-tete">
          <Fanion commande={commande} />
        </div>
        <div className="fenetre-corps">
          <h2 id="titre-fenetre" className="titre-2">
            {titre} {commande.numero}&nbsp;?
          </h2>
          {statut === "annulee" ? (
            <p>
              {commande.nomClient}, retrait prévu {formaterJour(commande.dateRetrait).toLowerCase()}{" "}
              à {commande.heureRetrait}.
            </p>
          ) : (
            <p>{commande.nomClient}</p>
          )}
          {statut === "acceptee" && (
            <div className="champ">
              <label htmlFor="message-comptoir">Message pour le comptoir (facultatif)</label>
              <input
                id="message-comptoir"
                type="text"
                autoComplete="off"
                value={message}
                onChange={ecrire}
              />
            </div>
          )}
          {statut === "refusee" && (
            <>
              <p>
                Le refus est définitif. Le comptoir verra ce motif et pourra l’expliquer au client.
              </p>
              <div className={`champ ${erreurMotif ? "en-erreur" : ""}`}>
                <label htmlFor="motif">Motif du refus</label>
                <textarea
                  ref={champ}
                  id="motif"
                  rows={3}
                  value={message}
                  onChange={ecrire}
                  aria-invalid={Boolean(erreurMotif)}
                  aria-describedby={erreurMotif ? "erreur-motif" : undefined}
                />
                {erreurMotif && (
                  <span id="erreur-motif" className="champ-erreur">
                    {erreurMotif}
                  </span>
                )}
              </div>
            </>
          )}
          {echec && !erreurMotif && (
            <p className="message message-erreur" role="alert">
              {echec.erreur}
            </p>
          )}
          <div className="fenetre-actions">
            <button type="button" className="btn btn-second btn-fort" onClick={onFermer}>
              {neutre}
            </button>
            <button
              type="submit"
              className={`btn btn-fort ${statut === "acceptee" ? "btn-principal" : "btn-danger-plein"}`}
            >
              {valider}
            </button>
          </div>
        </div>
      </form>
    </Fenetre>
  );
}

// ligne : celle du panier, dont le poids sera remplacé, ou undefined.
export function FenetrePoids({ produit, ligne, onValider, onFermer }) {
  const [saisie, setSaisie] = useState(ligne?.poids ?? "");
  // Un nouvel objet à chaque envoi invalide : le champ reprend le focus à chaque fois. Avec Entrée, il
  // l'a déjà : le message porte role="alert" pour être lu quand même.
  const [erreur, setErreur] = useState(null);
  const champ = useRef(null);
  const poids = Number(saisie);
  const valide = estPoidsValide(poids);

  // Après l'affichage de l'erreur, pour qu'elle soit lue avec le champ.
  useEffect(() => {
    if (erreur) champ.current.focus();
  }, [erreur]);

  function envoyer(event) {
    event.preventDefault();
    if (valide) onValider(poids);
    else setErreur({});
  }

  return (
    <Fenetre onFermer={onFermer}>
      <form noValidate onSubmit={envoyer}>
        <div className="fenetre-corps">
          <h2 id="titre-fenetre" className="titre-2">
            {produit.libelle}
          </h2>
          <p>{formaterMontant(produit.prix)}/kg</p>
          <div className={`champ ${erreur ? "en-erreur" : ""}`}>
            <label htmlFor="poids">Poids en grammes</label>
            <input
              ref={champ}
              id="poids"
              type="number"
              min={POIDS_MIN}
              max={POIDS_MAX}
              step="1"
              inputMode="numeric"
              autoComplete="off"
              value={saisie}
              onFocus={({ target }) => target.select()}
              onChange={({ target }) => {
                setSaisie(target.value);
                setErreur(null);
              }}
              aria-invalid={Boolean(erreur)}
              aria-describedby={erreur ? "erreur-poids" : undefined}
            />
            {erreur && (
              <span id="erreur-poids" className="champ-erreur" role="alert">
                Poids invalide : entrez {PLAGE_POIDS}
              </span>
            )}
          </div>
          <p className="reglement">
            <span>Montant</span>{" "}
            <strong>
              {valide ? formaterMontant(calculerMontantPoids(poids, produit.prix)) : "…"}
            </strong>
          </p>
          <div className="fenetre-actions">
            <button type="button" className="btn btn-second btn-fort" onClick={onFermer}>
              Retour
            </button>
            <button type="submit" className="btn btn-fort btn-principal">
              {ligne ? "Modifier" : "Ajouter"}
            </button>
          </div>
        </div>
      </form>
    </Fenetre>
  );
}

// commande : telle qu'elle était avant la remise, car elle est ensuite toujours « payée ».
export function FenetreRemise({ commande, onFermer }) {
  return (
    <Fenetre classe="remise" onFermer={onFermer}>
      <div className="fenetre-corps">
        <span className="remise-coche">
          <Icone taille={56}>
            <path d="M5 13l5 5L20 7" />
          </Icone>
        </span>
        <h2 id="titre-fenetre" className="titre-1">
          Commande {commande.numero} remise
        </h2>
        <p>
          {commande.nomClient} · {formaterMontant(commande.total)} ·{" "}
          {commande.reglement === "payee" ? "payée d'avance" : "encaissée au retrait"}
        </p>
        <button className="btn btn-second btn-fort btn-large" onClick={onFermer}>
          Client suivant
        </button>
      </div>
    </Fenetre>
  );
}
