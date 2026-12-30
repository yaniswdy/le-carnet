import { useEffect, useRef, useState } from "react";
import { etatReglement, formaterJour, formaterMontant, grouperCommandes } from "../lib/affichage";
import { rechercherCommandes } from "../lib/regles";
import DetailCommande from "./DetailCommande";
import { Fanion } from "./Fenetre";
import { ignorerEntreeMaintenue } from "./garde";
import Icone from "./Icone";

function Rang({ commande, choisie, maintenant, onChoisir }) {
  const { numero } = commande;

  function choisir({ currentTarget, detail }) {
    onChoisir(numero);
    // Au clavier (detail 0), le focus entre dans le détail, sauf si le bouton de retour l'a déjà pris.
    if (detail > 0) return;
    requestAnimationFrame(() => {
      if (document.activeElement === currentTarget) {
        document.querySelector(".detail [data-numero]").focus();
      }
    });
  }

  return (
    // id : app/page.js y rend le focus quand le détail est refermé.
    <button id={`rang-${numero}`} className="rang" aria-pressed={choisie} onClick={choisir}>
      <span>
        <Fanion commande={commande} />
      </span>{" "}
      <span className="rang-heure">{commande.heureRetrait}</span>{" "}
      <span className="rang-nom">{commande.nomClient}</span>{" "}
      <span className="annexe droite">{formaterJour(commande.dateRetrait, maintenant)}</span>{" "}
      <span className="annexe rang-pied">{etatReglement(commande).libelle}</span>{" "}
      <span className="annexe droite">{formaterMontant(commande.total)}</span>
    </button>
  );
}

// choisie : numéro de la commande affichée en détail, ou null.
export default function ListeCommandes({
  commandes,
  choisie,
  onChoisir,
  onFermerDetail,
  onDemanderStatut,
}) {
  const [recherche, setRecherche] = useState("");
  const [maintenant, setMaintenant] = useState(() => new Date());
  const champ = useRef(null);
  const corps = useRef(null);
  const resultats = rechercherCommandes(commandes, recherche);
  const groupes = grouperCommandes(resultats, recherche);
  const commandeChoisie = resultats.find(({ numero }) => numero === choisie);

  // Appli laissée ouverte la nuit : « Demain » doit devenir « Aujourd'hui » sans attendre un clic.
  useEffect(() => {
    const minuterie = setInterval(() => setMaintenant(new Date()), 60_000);
    return () => clearInterval(minuterie);
  }, []);

  // Absente des résultats, la commande est désélectionnée : son détail ne doit pas réapparaître si la
  // recherche change encore.
  useEffect(() => {
    if (choisie && !commandeChoisie) onChoisir(null);
  });

  useEffect(() => {
    corps.current.scrollTop = 0;
  }, [recherche]);

  return (
    <div className="suivi" onKeyDown={ignorerEntreeMaintenue}>
      {/* tabIndex : reçoit le focus après une remise ou une annulation, sans ouvrir le clavier virtuel. */}
      <section className="liste" aria-label="Liste des commandes" tabIndex={-1}>
        <div className="recherche">
          <label htmlFor="recherche">Rechercher (numéro, nom ou téléphone)</label>
          <div className="recherche-boite">
            <Icone>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </Icone>
            <input
              ref={champ}
              type="search"
              id="recherche"
              autoComplete="off"
              value={recherche}
              onChange={({ target }) => setRecherche(target.value)}
            />
            {recherche && (
              <button
                aria-label="Effacer la recherche"
                onClick={() => {
                  setRecherche("");
                  champ.current.focus();
                }}
              >
                <Icone>
                  <path d="M6 6l12 12M18 6 6 18" />
                </Icone>
              </button>
            )}
          </div>
        </div>
        <div className="liste-corps" ref={corps}>
          {groupes.map((groupe) => (
            <section key={groupe.titre}>
              <h2 className="groupe-titre">
                <span>{groupe.titre}</span> <span>{groupe.commandes.length}</span>
              </h2>
              {groupe.commandes.map((commande) => (
                <Rang
                  key={commande.numero}
                  commande={commande}
                  choisie={commande.numero === choisie}
                  maintenant={maintenant}
                  onChoisir={onChoisir}
                />
              ))}
            </section>
          ))}
          {/* Toujours présent : un lecteur d'écran n'annonce que les changements d'une zone existante. */}
          <div role="status">
            {groupes.length === 0 && (
              <div className="vide">
                <strong>
                  {recherche.trim()
                    ? "Aucune commande ne correspond à cette recherche"
                    : "Aucune commande à afficher"}
                </strong>
                <span>
                  {recherche.trim()
                    ? "Vérifiez le numéro, le nom ou le téléphone."
                    : "Les commandes enregistrées apparaîtront ici."}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>
      <DetailCommande
        commande={commandeChoisie}
        maintenant={maintenant}
        onFermer={onFermerDetail}
        onDemanderStatut={onDemanderStatut}
      />
    </div>
  );
}
