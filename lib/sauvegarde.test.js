import { describe, expect, test } from "vitest";
import {
  avertissementSauvegarde,
  CLE,
  enregistrer,
  lireSauvegarde,
  relire,
  sessionVide,
} from "./sauvegarde";

const SECOURS = `${CLE}-secours-1`;

// Données clients fictives.
const commande = (numero = "0142", champs = {}) => ({
  numero,
  nomClient: "Zoé Fictive 🥐",
  telephoneClient: "0600000001",
  dateRetrait: "2027-01-05",
  heureRetrait: "09:30",
  reglement: "a-payer",
  statut: "recue",
  messagePatissier: null,
  remarque: "",
  total: 2.8,
  lignes: [{ nomProduit: "croissant", quantite: 2, prixUnitaire: 1.4 }],
  ...champs,
});
const texte = (commandes, prochainNumero = 143, version = 1) =>
  JSON.stringify({ version, prochainNumero, commandes });
const numeros = ({ commandes }) => commandes.map((c) => c.numero);

// Faux localStorage : journal des écritures et pannes commandées par le test.
function fauxStockage(initial) {
  const stockage = {
    donnees: new Map(initial === undefined ? [] : [[CLE, initial]]),
    ecritures: [],
    refuseEcriture: () => false,
    refuseLecture: false,
    getItem(cle) {
      if (stockage.refuseLecture) throw new Error("lecture interdite");
      return stockage.donnees.get(cle) ?? null;
    },
    setItem(cle, valeur) {
      if (stockage.refuseEcriture(cle)) throw new Error("quota");
      stockage.ecritures.push(cle);
      stockage.donnees.set(cle, valeur);
    },
  };
  return stockage;
}

// Même enchaînement que la page : relecture, modification, écriture.
function ajouter(session, stockage) {
  const relue = relire(session, stockage);
  const numero = String(relue.prochainNumero).padStart(4, "0");
  return enregistrer(
    {
      ...relue,
      commandes: [...relue.commandes, commande(numero)],
      prochainNumero: relue.prochainNumero + 1,
    },
    stockage,
  );
}

describe("aller-retour", () => {
  const statuts = [
    "recue",
    "acceptee",
    "confirmee",
    "en-preparation",
    "prete",
    "retiree",
    "refusee",
    "annulee",
  ];

  test("restitue tous les champs de 1000 commandes, tous statuts, sans rien écrire", () => {
    const commandes = Array.from({ length: 1000 }, (_, i) =>
      commande(String(142 + i).padStart(4, "0"), {
        statut: statuts[i % 8],
        messagePatissier: [null, "Prévoir 10 h, désolé « é » 🎂"][i % 2],
        remarque: ["", "ligne 1\nligne 2 à côté 🥖"][i % 2],
        reglement: ["payee", "a-payer"][i % 2],
      }),
    );
    const stockage = fauxStockage();
    enregistrer({ ...sessionVide, commandes, prochainNumero: 1142 }, stockage);
    const ecrit = stockage.ecritures.length;
    const relue = relire(sessionVide, stockage);
    expect(relue.commandes).toEqual(commandes);
    expect(relue.prochainNumero).toBe(1142);
    expect(relue.incident).toBeNull();
    expect(stockage.ecritures).toHaveLength(ecrit);
  });

  test("écrit exactement { version, prochainNumero, commandes }", () => {
    const stockage = fauxStockage();
    ajouter(sessionVide, stockage);
    expect(CLE).toBe("commandes-boulangerie");
    expect(JSON.parse(stockage.donnees.get(CLE))).toEqual({
      version: 1,
      prochainNumero: 143,
      commandes: [commande()],
    });
  });

  test("premier lancement : ni message ni écriture", () => {
    const stockage = fauxStockage();
    const session = relire(sessionVide, stockage);
    expect(session.incident).toBeNull();
    expect(avertissementSauvegarde(session)).toBeNull();
    expect(session.prochainNumero).toBe(142);
    expect(stockage.ecritures).toEqual([]);
  });
});

describe("lecture contrôlée", () => {
  const champs = Object.keys(commande());
  const invalides = [
    ...champs.map((champ) => [champ, undefined]),
    ...champs.map((champ) => [champ, true]),
    ["numero", "142"],
    ["numero", 142],
    ["nomClient", "  "],
    ["telephoneClient", "123"],
    ["telephoneClient", "06 00 00 00 01"],
    ["dateRetrait", "2027-02-30"],
    ["dateRetrait", "05/01/2027"],
    ["heureRetrait", "24:00"],
    ["heureRetrait", "25:00"],
    ["heureRetrait", "9:30"],
    ["reglement", "gratuit"],
    ["statut", "perdue"],
    ["statut", "toString"],
    ["total", -1],
    ["total", "2.8"],
    ["lignes", []],
    ["lignes", [null]],
    ["lignes", [{ quantite: 1, prixUnitaire: 1 }]],
    ["lignes", [{ nomProduit: "croissant", quantite: 0, prixUnitaire: 1 }]],
    ["lignes", [{ nomProduit: "croissant", quantite: 1.5, prixUnitaire: 1 }]],
    ["lignes", [{ nomProduit: "croissant", quantite: "2", prixUnitaire: 1 }]],
    ["lignes", [{ nomProduit: "croissant", quantite: 1, prixUnitaire: -1 }]],
    ["lignes", [{ nomProduit: "croissant", quantite: 1 }]],
  ];

  test.each(invalides)("écarte une commande dont %s vaut %j", (champ, valeur) => {
    const lue = lireSauvegarde(texte([commande(), commande("0143", { [champ]: valeur })]));
    expect(numeros(lue)).toEqual(["0142"]);
    expect(lue.nombreEcartees).toBe(1);
  });

  test("écarte null et les valeurs qui ne sont pas des commandes", () => {
    expect(lireSauvegarde(texte([null, 3, "x", [], commande()])).nombreEcartees).toBe(4);
  });

  test("garde un produit hors catalogue et 501 unités", () => {
    const lignes = [{ nomProduit: "ancien produit", quantite: 501, prixUnitaire: 0 }];
    expect(lireSauvegarde(texte([commande("0142", { lignes })])).nombreEcartees).toBe(0);
  });

  test("numéro en double : la première est gardée", () => {
    const lue = lireSauvegarde(texte([commande(), commande("0142", { nomClient: "Second" })]));
    expect(lue.commandes).toEqual([commande()]);
    expect(lue.nombreEcartees).toBe(1);
  });

  test.each([
    "",
    "{",
    "null",
    "[]",
    "12",
    '{"commandes":[]}',
    '{"version":2,"commandes":[]}',
    '{"version":"1","commandes":[]}',
    '{"version":1,"commandes":{}}',
  ])("sauvegarde %j : copie, liste vide saine et message", (abime) => {
    const stockage = fauxStockage(abime);
    const session = relire(sessionVide, stockage);
    expect(session.commandes).toEqual([]);
    expect(session.incident).toMatch(/illisible/);
    expect(stockage.donnees.get(SECOURS)).toBe(abime);
    expect(JSON.parse(stockage.donnees.get(CLE))).toEqual({
      version: 1,
      prochainNumero: 142,
      commandes: [],
    });
  });
});

describe("numérotation", () => {
  const prochain = (contenu) => lireSauvegarde(contenu).prochainNumero;

  test.each([undefined, 10, 150.5, "900", null])(
    "prochainNumero %j : repart après le plus grand numéro lisible",
    (valeur) => {
      // Sans texte() : son paramètre par défaut remplacerait undefined par 143.
      const avec = (commandes) => JSON.stringify({ version: 1, prochainNumero: valeur, commandes });
      expect(prochain(avec([commande("0200")]))).toBe(201);
      expect(prochain(avec([]))).toBe(142);
    },
  );

  test("garde un prochainNumero en avance sur les commandes", () => {
    expect(prochain(texte([commande()], 500))).toBe(500);
  });

  test("compte les commandes écartées et les versions inconnues", () => {
    expect(prochain(texte([{ numero: "0300" }], 143))).toBe(301);
    expect(prochain(texte([{ numero: 301 }], 143))).toBe(302);
    expect(prochain(texte([commande(), commande("0400", { total: -1 })]))).toBe(401);
    expect(prochain(texte([commande("0600")], 143, 2))).toBe(601);
    expect(prochain(texte([], 700, 2))).toBe(700);
  });

  test("ne redescend jamais quand le stockage revient en arrière", () => {
    const stockage = fauxStockage(texte([], 900));
    const session = relire(sessionVide, stockage);
    stockage.donnees.set(CLE, texte([], 150));
    expect(relire(session, stockage).prochainNumero).toBe(900);
  });
});

describe("copie de secours", () => {
  const abime = texte([commande(), { numero: "0150" }]);

  test("précède toute écriture, garde les valides et annonce le nombre d'écartées", () => {
    const stockage = fauxStockage(abime);
    const session = relire(sessionVide, stockage);
    expect(stockage.ecritures).toEqual([SECOURS, CLE]);
    expect(numeros(session)).toEqual(["0142"]);
    expect(session.incident).toContain(": 1.");
    expect(session.prochainNumero).toBe(151);
    relire(sessionVide, stockage);
    expect(stockage.ecritures).toHaveLength(2);
  });

  test("n'écrase pas les copies précédentes et ne duplique pas une copie identique", () => {
    const stockage = fauxStockage("{");
    stockage.donnees.set(SECOURS, "ancienne");
    stockage.donnees.set(`${CLE}-secours-2`, "");
    relire(sessionVide, stockage);
    expect(stockage.donnees.get(SECOURS)).toBe("ancienne");
    expect(stockage.donnees.get(`${CLE}-secours-2`)).toBe("");
    expect(stockage.donnees.get(`${CLE}-secours-3`)).toBe("{");
    stockage.donnees.set(CLE, "ancienne");
    relire(sessionVide, stockage);
    expect(stockage.donnees.has(`${CLE}-secours-4`)).toBe(false);
  });

  test("copie impossible : la clé principale n'est jamais écrite de la session", () => {
    const stockage = fauxStockage(abime);
    stockage.refuseEcriture = (cle) => cle !== CLE;
    let session = relire(sessionVide, stockage);
    session = ajouter(ajouter(session, stockage), stockage);
    stockage.refuseEcriture = () => false;
    session = ajouter(session, stockage);
    expect(stockage.ecritures).toEqual([]);
    expect(stockage.donnees.get(CLE)).toBe(abime);
    expect(numeros(session)).toEqual(["0142", "0151", "0152", "0153"]);
    expect(avertissementSauvegarde(session)).toMatch(/ne sont pas sauvegardées/);
  });
});

describe("pannes du stockage", () => {
  test("écriture refusée : mémoire conservée, avertissement, puis tout est sauvegardé", () => {
    const stockage = fauxStockage();
    stockage.refuseEcriture = () => true;
    let session = ajouter(ajouter(sessionVide, stockage), stockage);
    expect(numeros(session)).toEqual(["0142", "0143"]);
    expect(avertissementSauvegarde(session)).toMatch(/plus sauvegardées/);
    stockage.refuseEcriture = () => false;
    session = ajouter(session, stockage);
    expect(numeros(lireSauvegarde(stockage.donnees.get(CLE)))).toEqual(["0142", "0143", "0144"]);
    expect(avertissementSauvegarde(session)).toBeNull();
  });

  test("mémoire en avance : une relecture ne la remplace pas", () => {
    const stockage = fauxStockage(texte([commande()]));
    let session = relire(sessionVide, stockage);
    stockage.refuseEcriture = () => true;
    session = ajouter(session, stockage);
    expect(numeros(relire(session, stockage))).toEqual(["0142", "0143"]);
  });

  test("stockage absent (null) : l'appli continue avec un avertissement", () => {
    const session = ajouter(ajouter(sessionVide, null), null);
    expect(numeros(session)).toEqual(["0142", "0143"]);
    expect(avertissementSauvegarde(session)).not.toBeNull();
  });

  test("lecture impossible puis rétablie : la sauvegarde jamais lue n'est pas écrasée", () => {
    const stockage = fauxStockage(texte([commande("0500")], 501));
    const avant = stockage.donnees.get(CLE);
    stockage.refuseLecture = true;
    let session = ajouter(sessionVide, stockage);
    stockage.refuseLecture = false;
    session = ajouter(session, stockage);
    expect(stockage.donnees.get(CLE)).toBe(avant);
    expect(numeros(session)).toEqual(["0142", "0501"]);
    expect(avertissementSauvegarde(session)).not.toBeNull();
  });

  test("clé supprimée ailleurs : la mémoire est conservée puis réécrite", () => {
    const stockage = fauxStockage();
    let session = ajouter(sessionVide, stockage);
    stockage.donnees.delete(CLE);
    session = relire(session, stockage);
    expect(numeros(session)).toEqual(["0142"]);
    ajouter(session, stockage);
    expect(numeros(lireSauvegarde(stockage.donnees.get(CLE)))).toEqual(["0142", "0143"]);
  });
});

describe("deux onglets", () => {
  test("chaque modification repart du stockage, numéros uniques", () => {
    const stockage = fauxStockage();
    const a = ajouter(sessionVide, stockage);
    const b = ajouter(sessionVide, stockage);
    ajouter(a, stockage);
    expect(numeros(lireSauvegarde(stockage.donnees.get(CLE)))).toEqual(["0142", "0143", "0144"]);
    expect(numeros(b)).toEqual(["0142", "0143"]);
  });

  test("un onglet en échec d'écriture n'efface pas ensuite la commande de l'autre", () => {
    const stockage = fauxStockage();
    let a = relire(sessionVide, stockage);
    stockage.refuseEcriture = () => true;
    a = ajouter(a, stockage); // en mémoire seulement
    stockage.refuseEcriture = () => false;
    // L'autre onglet enregistre ensuite, avec succès.
    stockage.donnees.set(CLE, texte([commande("0142", { nomClient: "Autre Onglet" })]));
    ajouter(a, stockage);
    const noms = JSON.parse(stockage.donnees.get(CLE)).commandes.map((c) => c.nomClient);
    expect(noms).toContain("Autre Onglet");
  });
});

describe("sauvegarde changée pendant que la mémoire est en avance", () => {
  const stockee = (stockage) => stockage.donnees.get(CLE);
  const autre = texte([commande("0500", { nomClient: "Autre Onglet" })], 501);
  const ecrituresPrincipales = (stockage) => stockage.ecritures.filter((cle) => cle === CLE).length;

  // Un onglet avec une commande sauvegardée, puis une seconde restée en mémoire.
  function enEchec(panne) {
    const stockage = fauxStockage();
    let session = ajouter(sessionVide, stockage);
    stockage[panne] = panne === "refuseLecture" ? true : () => true;
    session = ajouter(session, stockage);
    stockage.refuseLecture = false;
    stockage.refuseEcriture = () => false;
    return { stockage, session };
  }

  test.each(["refuseEcriture", "refuseLecture"])(
    "%s, texte identique : tout est repris",
    (panne) => {
      let { stockage, session } = enEchec(panne);
      session = ajouter(session, stockage);
      expect(numeros(lireSauvegarde(stockee(stockage)))).toEqual(["0142", "0143", "0144"]);
      expect(avertissementSauvegarde(session)).toBeNull();
    },
  );

  test.each(["refuseEcriture", "refuseLecture"])(
    "%s, texte changé : plus aucune écriture jusqu'au rechargement",
    (panne) => {
      let { stockage, session } = enEchec(panne);
      stockage.donnees.set(CLE, autre);
      const avant = ecrituresPrincipales(stockage);
      session = ajouter(ajouter(relire(session, stockage), stockage), stockage);
      expect(ecrituresPrincipales(stockage)).toBe(avant);
      expect(stockee(stockage)).toBe(autre);
      expect(numeros(session)).toHaveLength(4); // pas de fusion
      expect(avertissementSauvegarde(session)).toMatch(/ne sont pas sauvegardées/);
      // Même si l'ancien texte revient, le blocage tient.
      stockage.donnees.delete(CLE);
      ajouter(session, stockage);
      expect(ecrituresPrincipales(stockage)).toBe(avant);
      stockage.donnees.set(CLE, autre);
      expect(numeros(relire(sessionVide, stockage))).toEqual(["0500"]);
    },
  );

  test.each(["{", texte([commande(), { numero: "0150" }])])(
    "réparation non écrite puis reprise, sans seconde copie (%#)",
    (abime) => {
      const stockage = fauxStockage(abime);
      stockage.refuseEcriture = (cle) => cle === CLE;
      let session = relire(sessionVide, stockage);
      expect(avertissementSauvegarde(session)).not.toBeNull();
      expect(stockee(stockage)).toBe(abime);
      stockage.refuseEcriture = () => false;
      session = ajouter(session, stockage);
      expect(avertissementSauvegarde(session)).toBeNull();
      expect(lireSauvegarde(stockee(stockage)).commandes).toEqual(session.commandes);
      expect(stockage.ecritures.filter((cle) => cle !== CLE)).toEqual([SECOURS]);
    },
  );

  test("clé supprimée avec commandes : avertissement, puis tout est réécrit", () => {
    const stockage = fauxStockage();
    let session = ajouter(sessionVide, stockage);
    stockage.donnees.clear();
    session = relire(session, stockage);
    expect(avertissementSauvegarde(session)).not.toBeNull();
    expect(stockage.donnees.size).toBe(0);
    session = ajouter(session, stockage);
    expect(avertissementSauvegarde(session)).toBeNull();
    expect(numeros(lireSauvegarde(stockee(stockage)))).toEqual(["0142", "0143"]);
  });

  test("clé supprimée sans commande : aucun message", () => {
    const stockage = fauxStockage(texte([]));
    const session = relire(sessionVide, stockage);
    stockage.donnees.clear();
    const relue = relire(session, stockage);
    expect(avertissementSauvegarde(relue)).toBeNull();
    expect(relue.incident).toBeNull();
  });

  test("clé supprimée puis recréée par un autre onglet : elle n'est pas écrasée", () => {
    const stockage = fauxStockage();
    let session = ajouter(sessionVide, stockage);
    stockage.donnees.delete(CLE);
    session = relire(session, stockage);
    stockage.donnees.set(CLE, autre);
    session = ajouter(session, stockage);
    expect(stockee(stockage)).toBe(autre);
    expect(avertissementSauvegarde(session)).toMatch(/ne sont pas sauvegardées/);
  });
});

describe("JSON tronqué : prochain numéro", () => {
  const complet = texte([commande()], 987);
  const fin = complet.indexOf("987") + 3;

  test.each([
    ["avant le nombre", complet.slice(0, fin - 3), 142],
    ["pendant le nombre", complet.slice(0, fin - 1), 142],
    ["juste après, sans séparateur", complet.slice(0, fin), 142],
    ["après le séparateur", complet.slice(0, fin + 1), 987],
    ["au milieu des commandes", complet.slice(0, -10), 987],
  ])("%s", (_, tronque, attendu) => {
    expect(lireSauvegarde(tronque).prochainNumero).toBe(attendu);
  });

  test("n'est pas trompé par une remarque contenant le même mot", () => {
    const piege = texte([commande("0142", { remarque: '"prochainNumero":99999,' })], undefined);
    const sansNumero = piege.replace('"prochainNumero":143,', "");
    expect(lireSauvegarde(sansNumero.slice(0, -5)).prochainNumero).toBe(142);
  });
});
