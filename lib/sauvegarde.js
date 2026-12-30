import { estAuPoids, estRetraitReel, libellesStatuts, normaliserTelephone } from "./regles";

// Un seul onglet actif à la fois (verrou dans app/page.js) : localStorage peut être lu périmé quand
// deux onglets écrivent.
// localStorage est provisoire : à remplacer par le backend.
export const CLE = "commandes-boulangerie";
const VERSION = 1;
const PREMIER_NUMERO = 142;

export const sessionVide = {
  commandes: [],
  prochainNumero: PREMIER_NUMERO,
  // Dernier texte lu ou écrit avec succès par cet onglet.
  texteConnu: null,
  lectureImpossible: false,
  // La mémoire contient des modifications absentes du stockage.
  enAvance: false,
  // Écrire détruirait une sauvegarde (copie de secours impossible, ou modifiée ailleurs pendant que
  // la mémoire était en avance) : plus aucune écriture pendant la session.
  bloquee: false,
  incident: null,
};

const respecte = (valeur, format) => typeof valeur === "string" && format.test(valeur);
const estMontant = (valeur) => Number.isFinite(valeur) && valeur >= 0;

// Ni le catalogue ni le plafond actuels ne sont vérifiés : ils peuvent changer après la commande.
function estLigneValide(ligne) {
  return (
    respecte(ligne?.nomProduit, /\S/) &&
    Number.isInteger(ligne.quantite) &&
    ligne.quantite > 0 &&
    estMontant(ligne.prixUnitaire) &&
    (!estAuPoids(ligne) ||
      (Number.isInteger(ligne.poids) && ligne.poids > 0 && estMontant(ligne.prixKilo)))
  );
}

function estCommandeValide(commande) {
  return (
    respecte(commande?.numero, /^\d{4,}$/) &&
    respecte(commande.nomClient, /\S/) &&
    typeof commande.telephoneClient === "string" &&
    normaliserTelephone(commande.telephoneClient) === commande.telephoneClient &&
    respecte(commande.dateRetrait, /^\d{4}-\d{2}-\d{2}$/) &&
    respecte(commande.heureRetrait, /^\d{2}:\d{2}$/) &&
    estRetraitReel(commande.dateRetrait, commande.heureRetrait) &&
    ["payee", "a-payer"].includes(commande.reglement) &&
    typeof commande.statut === "string" &&
    Object.hasOwn(libellesStatuts, commande.statut) &&
    (commande.messagePatissier === null || typeof commande.messagePatissier === "string") &&
    typeof commande.remarque === "string" &&
    estMontant(commande.total) &&
    Array.isArray(commande.lignes) &&
    commande.lignes.length > 0 &&
    commande.lignes.every(estLigneValide)
  );
}

function calculerProchainNumero(donnees, commandes) {
  const suivants = commandes
    .map((commande) => commande?.numero)
    .filter((numero) => respecte(numero, /^\d+$/) || typeof numero === "number")
    .map((numero) => Number(numero) + 1);
  return Math.max(
    PREMIER_NUMERO,
    ...[donnees?.prochainNumero, ...suivants].filter(Number.isSafeInteger),
  );
}

// Contrôle le texte sauvegardé. commandes vaut null si rien n'est exploitable.
export function lireSauvegarde(texte) {
  let donnees = null;
  try {
    donnees = JSON.parse(texte);
  } catch {
    // Sauvegarde tronquée : le prochain numéro, écrit au début, est souvent encore lisible.
    const trouve = /"prochainNumero"\s*:\s*(\d+)\s*[,}]/.exec(texte);
    donnees = { prochainNumero: Number(trouve?.[1]) };
  }
  const lues = Array.isArray(donnees?.commandes) ? donnees.commandes : [];
  const prochainNumero = calculerProchainNumero(donnees, lues);
  if (donnees?.version !== VERSION || !Array.isArray(donnees.commandes)) {
    return { commandes: null, nombreEcartees: 0, prochainNumero };
  }

  const numeros = new Set();
  const commandes = lues.filter((commande) => {
    if (!estCommandeValide(commande) || numeros.has(commande.numero)) return false;
    numeros.add(commande.numero);
    return true;
  });
  return { commandes, nombreEcartees: lues.length - commandes.length, prochainNumero };
}

// Lève une exception si la copie échoue.
function copierEnSecours(stockage, texte) {
  let rang = 1;
  let ancienne;
  // Une copie plus ancienne n'est jamais écrasée ; une copie identique suffit.
  while ((ancienne = stockage.getItem(`${CLE}-secours-${rang}`) ?? null) !== null) {
    if (ancienne === texte) return;
    rang++;
  }
  stockage.setItem(`${CLE}-secours-${rang}`, texte);
}

// Écrit la session dans le stockage. En cas d'échec, la prochaine modification réessaiera.
export function enregistrer(session, stockage) {
  if (session.bloquee) return session;
  // Sans lecture préalable, l'écriture pourrait effacer des commandes jamais vues.
  if (session.lectureImpossible) return { ...session, enAvance: true };
  const { prochainNumero, commandes } = session;
  const texte = JSON.stringify({ version: VERSION, prochainNumero, commandes });
  try {
    stockage.setItem(CLE, texte);
    return { ...session, enAvance: false, texteConnu: texte };
  } catch {
    return { ...session, enAvance: true };
  }
}

// Met la session à jour depuis le stockage : à l'obtention du verrou, à l'arrivée d'une écriture
// tardive et avant chaque modification. N'écrit que pour réparer une sauvegarde invalide.
export function relire(session, stockage) {
  if (session.bloquee) return session;

  let texte;
  try {
    texte = stockage.getItem(CLE) ?? null;
  } catch {
    return { ...session, lectureImpossible: true };
  }
  const relue = { ...session, texteConnu: texte, lectureImpossible: false };
  if (texte === null) {
    // Premier lancement, ou clé supprimée : la mémoire est gardée et n'est alors plus sauvegardée.
    return { ...relue, enAvance: session.enAvance || session.commandes.length > 0 };
  }

  const { commandes, nombreEcartees, prochainNumero } = lireSauvegarde(texte);
  relue.prochainNumero = Math.max(session.prochainNumero, prochainNumero);
  if (session.enAvance && texte !== session.texteConnu) {
    // Cette sauvegarde contient des changements inconnus de l'onglet : ne pas l'écraser.
    return { ...relue, bloquee: true };
  }
  if (!session.enAvance) {
    relue.commandes = commandes ?? session.commandes;
  }
  if (commandes && nombreEcartees === 0) return relue;

  relue.incident = commandes
    ? `Commandes illisibles écartées de la sauvegarde : ${nombreEcartees}.`
    : "La sauvegarde des commandes est illisible et n'a pas pu être reprise.";
  try {
    copierEnSecours(stockage, texte);
  } catch {
    return { ...relue, bloquee: true };
  }
  return enregistrer(relue, stockage);
}

// Renvoie l'avertissement à afficher, ou null si les commandes sont bien sauvegardées.
export function avertissementSauvegarde(session) {
  if (session.bloquee) {
    return "La sauvegarde existante est conservée, mais cet onglet ne la suit plus et ses modifications ne sont pas sauvegardées. Notez-les, puis rechargez la page.";
  }
  if (session.enAvance || session.lectureImpossible) {
    return "Attention : les commandes ne sont plus sauvegardées. Ce qui manque à la sauvegarde sera perdu à la fermeture.";
  }
  return null;
}
