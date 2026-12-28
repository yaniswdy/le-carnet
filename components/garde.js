// Après un changement de statut, l'ouverture ou la fermeture d'une fenêtre, ou la fermeture d'une
// annonce, un autre bouton peut prendre la même place : le second clic d'un double clic ne doit pas
// le déclencher. Une seule horloge, commune à toutes les commandes, aux fenêtres et aux annonces.
const DELAI_DOUBLE_CLIC_MS = 500;
let debut = -Infinity;

export function relancerGarde() {
  debut = performance.now();
}

// À la souris et au tactile seulement (detail > 0) : une action au clavier passe toujours.
export function ignorerDoubleClic(event) {
  if (event.detail > 0 && event.timeStamp - debut < DELAI_DOUBLE_CLIC_MS) {
    event.preventDefault();
    event.stopPropagation();
  }
}

// Entrée maintenue : sinon, la touche qui ouvre une fenêtre la validerait aussitôt.
export function ignorerEntreeMaintenue(event) {
  if (event.repeat && event.key === "Enter") event.preventDefault();
}
