import { useEffect, useRef, useState } from "react";
import { presentationsLabo } from "../lib/affichage";
import { categories } from "../lib/produits";
import { estEnRetard, jourLocal, repartirCommandesLabo } from "../lib/regles";
import Bon from "./Bon";
import { ignorerEntreeMaintenue, relancerGarde } from "./garde";

// Moins de 30 s : délai maximal attendu pour signaler un retard.
const ACTUALISATION_MS = 15_000;
// Une actualisation peut déplacer les bons : pendant ce délai, un clic visait sans doute l'ancienne place.
const DELAI_REPERAGE_MS = 1000;
// Plus que le petit décalage des onglets, bien moins que la hauteur d'un bouton.
const DEPLACEMENT_PX = 10;
// Durée d'un appui ordinaire : l'actualisation attend sa fin.
const DUREE_APPUI_MS = 500;

// places : Map des boutons et de leur ancienne place. Un bouton nouveau ou jusque-là masqué a bougé.
function estEnPlace(bouton, places) {
  const avant = places.get(bouton);
  const apres = bouton.getBoundingClientRect();
  return avant?.width > 0 && Math.hypot(apres.x - avant.x, apres.y - avant.y) < DEPLACEMENT_PX;
}

// Seul l'un des deux est affiché, selon la largeur ; focus() est sans effet sur l'autre.
function focaliserTitre(colonne) {
  document.querySelector('.labo-onglet[aria-pressed="true"]').focus();
  colonne.querySelector("h2").focus();
}

// rubrique : titre du bloc affiché quand l'écran n'en montre qu'un. deplies : numéros des bons dépliés.
export default function VueLabo({
  commandes,
  nombreAValider,
  filtre,
  onFiltrer,
  rubrique,
  onChangerRubrique,
  deplies,
  onDeplier,
  onDemanderStatut,
  onSignaler,
}) {
  const [maintenant, setMaintenant] = useState(() => new Date());
  const dernierAppui = useRef(-Infinity);
  // Dernière actualisation : { debut, places, largeur, fixes, colonne }. places : place de chaque bouton
  // des bons juste avant. largeur : celle de l'écran. fixes : boutons restés en place juste après.
  // colonne : celle qui avait le focus.
  const reperes = useRef(null);
  const { categorie } = filtre;
  const aujourdhui = jourLocal(maintenant);
  const jour = filtre.jour ?? aujourdhui;

  const toutes = repartirCommandesLabo(commandes, "", "tout", maintenant);
  const blocs = repartirCommandesLabo(commandes, jour, categorie, maintenant).map((bloc, rang) => ({
    ...bloc,
    ...presentationsLabo[bloc.titre],
    retards: bloc.commandes.filter((commande) => estEnRetard(commande, maintenant)).length,
    masquees: toutes[rang].commandes.length - bloc.commandes.length,
  }));

  useEffect(() => {
    let report;
    function actualiser() {
      const boutons = [...document.querySelectorAll(".bon button")];
      const places = new Map(boutons.map((bouton) => [bouton, bouton.getBoundingClientRect()]));
      const colonne = document.activeElement.closest(".colonne");
      reperes.current = { debut: performance.now(), places, largeur: innerWidth, colonne };
      setMaintenant(new Date());
    }
    const minuterie = setInterval(() => {
      // Un seul report, d'une seconde : des appuis répétés ne suspendent pas les retards.
      if (performance.now() - dernierAppui.current < DUREE_APPUI_MS) {
        report = setTimeout(actualiser, 1000);
      } else actualiser();
    }, ACTUALISATION_MS);
    return () => {
      clearInterval(minuterie);
      clearTimeout(report);
    };
  }, []);

  useEffect(() => {
    const repere = reperes.current;
    if (!repere) return;
    // L'actualisation a retiré l'élément qui avait le focus, par exemple « Tout afficher ».
    if (repere.colonne && document.activeElement === document.body) focaliserTitre(repere.colonne);
    // À la deuxième image, le navigateur a fini de recaler une colonne défilée. Un défilement plus
    // tardif vient de l'utilisateur : il ne compte pas comme un déplacement.
    let image = requestAnimationFrame(() => {
      image = requestAnimationFrame(() => {
        const boutons = [...repere.places.keys()];
        repere.fixes = new Set(boutons.filter((bouton) => estEnPlace(bouton, repere.places)));
      });
    });
    return () => cancelAnimationFrame(image);
  }, [maintenant]);

  // La liste change pour une autre raison : fixes n'est plus valable, seules les places d'avant comptent.
  useEffect(() => {
    if (reperes.current) reperes.current = { ...reperes.current, fixes: null };
  }, [commandes, filtre, rubrique, deplies]);

  // Le bouton cliqué vient d'arriver sous le doigt : le clic visait peut-être une autre commande.
  // Au clavier (detail 0), le focus suit son bouton : rien à vérifier.
  function ignorerBoutonDeplace(event) {
    if (event.detail === 0 || !reperes.current) return;
    const { debut, places, largeur, fixes } = reperes.current;
    const bouton = event.target.closest(".bon button");
    if (!bouton || performance.now() - debut > DELAI_REPERAGE_MS) {
      // Un onglet ou un filtre change lui-même la liste : les repères ne valent plus.
      if (event.target.closest(".labo-tete, .labo-onglets")) reperes.current = null;
      return;
    }
    // Une rotation déplace aussi les bons : fixes ne vaut qu'à largeur égale.
    const enPlace =
      fixes && largeur === innerWidth ? fixes.has(bouton) : estEnPlace(bouton, places);
    if (enPlace) return;
    event.stopPropagation();
    relancerGarde();
    onSignaler("La liste vient de changer : vérifiez la commande, puis recommencez");
  }

  function basculer(numero, bouton) {
    const deplie = deplies.includes(numero);
    onDeplier(deplie ? deplies.filter((n) => n !== numero) : [...deplies, numero]);
    // Une longue liste repliée laisserait le bouton loin au-dessus de l'écran.
    if (deplie) requestAnimationFrame(() => bouton.scrollIntoView({ block: "center" }));
    relancerGarde();
  }

  function toutAfficher({ currentTarget }) {
    // Le bouton va disparaître.
    focaliserTitre(currentTarget.closest(".colonne"));
    onFiltrer({ jour: "", categorie: "tout" });
    relancerGarde();
  }

  return (
    <div
      className="vue"
      onKeyDown={ignorerEntreeMaintenue}
      onPointerDownCapture={() => (dernierAppui.current = performance.now())}
      onClickCapture={ignorerBoutonDeplace}
    >
      <div className="labo-tete">
        <div className={`compteur ${nombreAValider === 0 ? "zero" : ""}`}>
          <b>{nombreAValider}</b>{" "}
          <span className="rubrique">
            {nombreAValider > 1 ? "commandes à valider" : "commande à valider"}
          </span>
        </div>
        <div className="filtre-date">
          <div className="champ">
            <label htmlFor="jourLabo" className="sr">
              Jour de retrait
            </label>
            <input
              type="date"
              id="jourLabo"
              value={jour}
              // Choisir la date du jour revient à « Aujourd'hui » : le filtre suit minuit.
              onChange={({ target: { value } }) =>
                onFiltrer({ ...filtre, jour: value === aujourdhui ? null : value })
              }
            />
          </div>
          <button
            className="filtre"
            aria-pressed={jour === aujourdhui}
            onClick={() => onFiltrer({ ...filtre, jour: null })}
          >
            Aujourd'hui
          </button>
          <button
            className="filtre"
            aria-pressed={jour === ""}
            onClick={() => onFiltrer({ ...filtre, jour: "" })}
          >
            Tous les jours
          </button>
        </div>
        {/* Boutons, ou liste déroulante sur mobile : le CSS n'affiche que l'un des deux. */}
        <div className="filtres" role="group" aria-label="Catégorie">
          {categories.map(({ valeur, libelle }) => (
            <button
              key={valeur}
              className="filtre"
              aria-pressed={categorie === valeur}
              onClick={() => onFiltrer({ ...filtre, categorie: valeur })}
            >
              {libelle}
            </button>
          ))}
        </div>
        <div className="champ cat-choix">
          <label htmlFor="categorieLabo" className="sr">
            Catégorie
          </label>
          <select
            id="categorieLabo"
            value={categorie}
            onChange={({ target }) => onFiltrer({ ...filtre, categorie: target.value })}
          >
            {categories.map(({ valeur, libelle }) => (
              <option key={valeur} value={valeur}>
                {valeur === "tout" ? "Toutes les catégories" : libelle}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="labo-onglets" role="group" aria-label="Rubrique">
        {blocs.map(({ titre, court, commandes, retards }) => (
          <button
            key={titre}
            className="labo-onglet"
            aria-pressed={titre === rubrique}
            onClick={() => onChangerRubrique(titre)}
          >
            <b>{commandes.length}</b> <span>{court}</span>{" "}
            {retards > 0 && <i>{retards} en retard</i>}
          </button>
        ))}
      </div>
      <div className="colonnes">
        {blocs.map(({ titre, classe, vide, commandes, retards, masquees }) => (
          <section
            key={titre}
            className={`colonne ${classe} ${titre === rubrique ? "active" : ""}`}
            aria-label={titre}
          >
            <div className="colonne-tete">
              {/* tabIndex : reçoit le focus quand le bon ou le bouton utilisé disparaît. */}
              <h2 className="rubrique" tabIndex={-1}>
                {titre}
              </h2>{" "}
              {retards > 0 && <span className="dont-retard">{retards} en retard</span>}{" "}
              <b>{commandes.length}</b>
            </div>
            <div className="colonne-corps">
              {commandes.map((commande) => (
                <Bon
                  key={commande.numero}
                  commande={commande}
                  categorie={categorie}
                  maintenant={maintenant}
                  deplie={deplies.includes(commande.numero)}
                  onBasculer={(bouton) => basculer(commande.numero, bouton)}
                  onDemanderStatut={onDemanderStatut}
                />
              ))}
              {commandes.length === 0 && (
                <div className="vide">
                  <strong>Aucune commande à afficher</strong>
                  {masquees === 0 && <span>{vide}</span>}
                </div>
              )}
              {masquees > 0 && (
                <div className="masquees">
                  <span>
                    {masquees} {masquees > 1 ? "commandes masquées" : "commande masquée"} par les
                    filtres
                  </span>
                  <button className="lien" onClick={toutAfficher}>
                    Tout afficher
                  </button>
                </div>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
