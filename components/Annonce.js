import { useEffect, useRef } from "react";
import { relancerGarde } from "./garde";
import Icone from "./Icone";

const DUREE_MS = 5000;

// La zone reste montée, même vide : un lecteur d'écran n'annonce que les changements d'une zone
// existante. onFermer reçoit l'élément à qui rendre le focus, si le bandeau le détient.
export default function Annonce({ annonce, onFermer }) {
  const bandeau = useRef(null);
  const focusPrecedent = useRef(null);

  function fermer() {
    const detientFocus = bandeau.current?.contains(document.activeElement);
    onFermer(detientFocus, focusPrecedent.current);
  }

  useEffect(() => {
    // Une erreur reste affichée jusqu'à sa fermeture.
    if (!annonce || annonce.erreur) return;
    const minuterie = setTimeout(fermer, DUREE_MS);
    return () => clearTimeout(minuterie);
  }, [annonce]);

  return (
    <div role="status">
      {annonce && (
        <div
          ref={bandeau}
          className="annonce"
          onFocus={({ relatedTarget }) => (focusPrecedent.current = relatedTarget)}
        >
          <span>{annonce.texte}</span>
          <button
            aria-label="Fermer le message"
            onClick={() => {
              fermer();
              relancerGarde();
            }}
          >
            <Icone>
              <path d="M6 6l12 12M18 6 6 18" />
            </Icone>
          </button>
        </div>
      )}
    </div>
  );
}
