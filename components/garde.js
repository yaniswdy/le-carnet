// Quand un clic change l'écran (statut, fenêtre, panneau de commande, enregistrement, ligne retirée,
// annonce fermée), un autre bouton peut prendre la même place : le second clic d'un double clic ne doit
// pas le déclencher. Une seule garde pour toute l'appli. Un clic ailleurs est voulu : il compte.
// Jamais relancée par les tuiles à l'unité ni par les boutons + et − : leurs clics rapides comptent tous.
const DELAI_DOUBLE_CLIC_MS = 500;
// Moins que l'écart entre deux boutons voisins, assez pour un doigt qui bouge un peu.
const DISTANCE_DOUBLE_CLIC_PX = 40;
let debut = -Infinity;
let dernierClic = { x: 0, y: 0 };

export function relancerGarde() {
  debut = performance.now();
}

// À la souris et au tactile seulement (detail > 0) : une action au clavier passe toujours.
export function ignorerDoubleClic(event) {
  if (event.detail === 0) return;
  const { clientX: x, clientY: y } = event;
  const memeEndroit = Math.hypot(x - dernierClic.x, y - dernierClic.y) < DISTANCE_DOUBLE_CLIC_PX;
  if (memeEndroit && event.timeStamp - debut < DELAI_DOUBLE_CLIC_MS) {
    event.preventDefault();
    event.stopPropagation();
  } else if (event.type === "click") {
    dernierClic = { x, y };
    debut = -Infinity;
  }
}

// Entrée maintenue : sinon, la touche qui ouvre une fenêtre la validerait aussitôt.
export function ignorerEntreeMaintenue(event) {
  if (event.repeat && event.key === "Enter") event.preventDefault();
}
