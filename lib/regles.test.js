import { describe, expect, test } from "vitest";
import {
  appliquerChangementStatut,
  calculerTotal,
  estEnRetard,
  estQuantiteValide,
  jourLocal,
  normaliserTelephone,
  QUANTITE_MAX,
  rechercherCommandes,
  simplifier,
  repartirCommandesLabo,
  statutsPossibles,
  verifierChangementStatut,
  verifierClient,
  verifierCommande,
  verifierDisponibilite,
  verifierRetrait,
} from "./regles";
import { anciensProduits, produits } from "./produits";

const maintenant = new Date("2026-12-01T10:00");
const ligne = (nomProduit) => ({ nomProduit, quantite: 1, prixUnitaire: 1 });
const verifier = (nomProduit, date, heure = "10:00") =>
  verifierCommande([ligne(nomProduit)], date, heure, maintenant);

describe("verifierCommande", () => {
  test("refuse une commande sans produit", () => {
    expect(verifierCommande([], "2026-12-02", "10:00", maintenant)).toMatch(/au moins un produit/);
  });

  test("refuse un retrait dans le passé, même le jour même", () => {
    expect(verifier("baguette", "2026-11-30")).toMatch(/déjà passée/);
    expect(verifier("baguette", "2026-12-01", "09:59")).toMatch(/déjà passée/);
    expect(verifier("baguette", "2026-12-01", "10:01")).toBeNull();
  });

  test("n'accepte un produit du week-end que le samedi et le dimanche", () => {
    expect(verifier("sarrasin", "2026-12-04")).toMatch(/Sarrasin.*week-end/); // vendredi
    expect(verifier("sarrasin", "2026-12-05")).toBeNull(); // samedi
    expect(verifier("sarrasin", "2026-12-06")).toBeNull(); // dimanche
    expect(verifier("sarrasin", "2026-12-07")).toMatch(/Sarrasin.*week-end/); // lundi
  });

  test("n'accepte un produit de saison que pendant sa saison, bornes incluses", () => {
    const galette = (date) => verifier("galette-rois-4-parts", date);
    expect(galette("2026-12-31")).toMatch(/hors saison/);
    expect(galette("2027-01-01")).toBeNull();
    expect(galette("2027-01-31")).toBeNull();
    expect(galette("2027-02-01")).toMatch(/hors saison/);
  });

  test("trouve le produit interdit parmi plusieurs lignes", () => {
    const lignes = [ligne("baguette"), ligne("sarrasin")];
    expect(verifierCommande(lignes, "2026-12-04", "10:00", maintenant)).toMatch(/Sarrasin/);
  });
});

test("calculerTotal additionne quantité x prix", () => {
  const lignes = [
    { nomProduit: "croissant", quantite: 2, prixUnitaire: 1.4 },
    { nomProduit: "baguette", quantite: 1, prixUnitaire: 1.1 },
  ];
  expect(calculerTotal(lignes)).toBeCloseTo(3.9);
});

// Tableau du brief, écrit à la main : il ne doit pas être déduit du code testé.
const autorisees = [
  "recue > acceptee (patissier)",
  "recue > refusee (patissier)",
  "recue > annulee (vendeur)",
  "acceptee > confirmee (vendeur)",
  "acceptee > annulee (vendeur)",
  "confirmee > en-preparation (patissier)",
  "confirmee > annulee (vendeur)",
  "en-preparation > prete (patissier)",
  "en-preparation > annulee (vendeur)",
  "prete > retiree (vendeur)",
  "prete > annulee (vendeur)",
];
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
const roles = ["vendeur", "patissier"];
const combinaisons = statuts.flatMap((de) =>
  statuts.flatMap((vers) =>
    roles.map((role) => ({ nom: `${de} > ${vers} (${role})`, de, vers, role })),
  ),
);
const permises = combinaisons.filter((c) => autorisees.includes(c.nom));
const interdites = combinaisons.filter((c) => !autorisees.includes(c.nom));

// Gelée : toute tentative de mutation lève une erreur.
const commande = (statut, reglement = "a-payer") =>
  Object.freeze({
    numero: "0142",
    statut,
    reglement,
    messagePatissier: "ancien motif",
    lignes: Object.freeze([Object.freeze(ligne("baguette"))]),
  });

function verifierRefus(avant, vers, role, message = "motif") {
  const copie = structuredClone(avant);
  expect(verifierChangementStatut(avant, vers, role, message)).toEqual(expect.any(String));
  expect(appliquerChangementStatut(avant, vers, role, message)).toBe(avant);
  expect(avant).toStrictEqual(copie);
}

describe("changements de statut", () => {
  test("128 combinaisons : 11 autorisées, 117 interdites", () => {
    expect(combinaisons).toHaveLength(128);
    expect(permises).toHaveLength(11);
    expect(interdites).toHaveLength(117);
  });

  test.each(permises)("autorise $nom et ne change que les champs prévus", ({ de, vers, role }) => {
    const avant = commande(de);
    const attendue = { ...structuredClone(avant), statut: vers };
    if (vers === "refusee" || vers === "acceptee") attendue.messagePatissier = "motif";
    if (vers === "retiree") attendue.reglement = "payee";

    expect(verifierChangementStatut(avant, vers, role, "motif")).toBeNull();
    const apres = appliquerChangementStatut(avant, vers, role, "motif");
    expect(apres).toStrictEqual(attendue);
    expect(apres).not.toBe(avant);
    expect(avant).toStrictEqual(commande(de));
  });

  test.each(interdites)("interdit $nom sans rien modifier", ({ de, vers, role }) => {
    verifierRefus(commande(de), vers, role);
  });

  test.each(statuts.flatMap((de) => roles.map((role) => ({ de, role }))))(
    "propose exactement les statuts du tableau pour $de ($role)",
    ({ de, role }) => {
      const attendus = permises.filter((c) => c.de === de && c.role === role).map((c) => c.vers);
      expect(statutsPossibles(de, role).toSorted()).toEqual(attendus.toSorted());
    },
  );

  test.each([undefined, null, "", "inconnu", "constructor", "Vendeur"])(
    "refuse sans exception la valeur inconnue %j (départ, arrivée ou rôle)",
    (inconnu) => {
      for (const role of roles) {
        expect(statutsPossibles(inconnu, role)).toEqual([]);
        for (const statut of statuts) {
          verifierRefus(commande(inconnu), statut, role);
          verifierRefus(commande(statut), inconnu, role);
        }
      }
      for (const de of statuts) {
        expect(statutsPossibles(de, inconnu)).toEqual([]);
        for (const vers of statuts) verifierRefus(commande(de), vers, inconnu);
      }
    },
  );

  test.each([undefined, null, "", "   ", "\t", "\n", " \t\r\n "])(
    "refuse le motif vide %j sans rien modifier",
    (motif) => {
      const avant = commande("recue");
      const copie = structuredClone(avant);
      expect(verifierChangementStatut(avant, "refusee", "patissier", motif)).toMatch(/motif/);
      expect(appliquerChangementStatut(avant, "refusee", "patissier", motif)).toBe(avant);
      expect(avant).toStrictEqual(copie);
    },
  );

  test("enregistre le motif du refus sans les espaces autour", () => {
    const apres = appliquerChangementStatut(
      commande("recue"),
      "refusee",
      "patissier",
      "  Plus de farine \n",
    );
    expect(apres.messagePatissier).toBe("Plus de farine");
  });

  test.each(["a-payer", "payee"])(
    "règlement %s : payée au retrait, inchangé à l'annulation",
    (reglement) => {
      const avant = commande("prete", reglement);
      expect(appliquerChangementStatut(avant, "retiree", "vendeur").reglement).toBe("payee");
      expect(appliquerChangementStatut(avant, "annulee", "vendeur").reglement).toBe(reglement);
    },
  );
});

// Lot B : saisie. La date « maintenant » est toujours injectée.
const PASSE_48H = /48 h à l'avance/;
const commander = (quantites, date = "2026-12-03", heure = "10:00") =>
  verifierCommande(
    Object.entries(quantites).map(([nomProduit, quantite]) => ({ ...ligne(nomProduit), quantite })),
    date,
    heure,
    maintenant, // 2026-12-01 10:00, donc 48 h pile = 2026-12-03 10:00
  );

describe("quantités", () => {
  test.each([1, 3, 499, 500])("accepte %j", (quantite) => {
    expect(commander({ croissant: quantite })).toBeNull();
  });

  test.each([0, -1, 1.5, "", "3", NaN, Infinity, undefined, null])("refuse %j", (quantite) => {
    expect(commander({ croissant: quantite })).toMatch(/quantité du produit Croissant/);
  });

  test.each([501, 1000, 999999999999, Number.MAX_SAFE_INTEGER, 1e21])(
    "refuse %j, au-delà du plafond, en citant le produit et le plafond",
    (quantite) => {
      expect(commander({ croissant: quantite })).toMatch(
        /quantité du produit Croissant.*de 1 à 500$/,
      );
    },
  );

  test("plafonne chaque produit séparément", () => {
    expect(commander({ croissant: 500, palmier: 500 })).toBeNull();
    expect(commander({ croissant: 500, palmier: 501 })).toMatch(/quantité du produit Palmier/);
  });

  test("estQuantiteValide suit les mêmes bornes, QUANTITE_MAX valant 500", () => {
    expect(QUANTITE_MAX).toBe(500);
    expect([1, 500].every(estQuantiteValide)).toBe(true);
    expect([0, 501, 1.5, "", "3"].some(estQuantiteValide)).toBe(false);
  });

  test("vérifie aussi les lignes suivantes", () => {
    expect(commander({ croissant: 1, baguette: 0 })).toMatch(/quantité du produit Baguette/);
    expect(commander({ croissant: 1, "hot dog": 1 })).toMatch(/Hot dog est indisponible/);
  });
});

describe("délai de 48 h", () => {
  const tropTot = "09:59"; // le 03/12 : 47 h 59 après « maintenant »

  test.each([["un royal 10 parts", { "royal-10-parts": 1 }]])(
    "%s : 47 h 59 refusé, 48 h pile accepté",
    (_nom, quantites) => {
      expect(commander(quantites, "2026-12-01", "18:00")).toMatch(PASSE_48H);
      expect(commander(quantites, "2026-12-03", tropTot)).toMatch(PASSE_48H);
      expect(commander(quantites, "2026-12-03", "10:00")).toBeNull();
      expect(commander(quantites, "2026-12-20")).toBeNull();
    },
  );

  test.each([
    ["19 baguettes", { baguette: 19 }],
    ["20 baguettes", { baguette: 20 }],
    ["10 baguettes + 10 baltik", { baguette: 10, baltik: 10 }],
    ["10 baguettes + 9 baltik", { baguette: 10, baltik: 9 }],
    ["19 pains + 20 croissants", { baguette: 19, croissant: 20 }],
    ["20 viennoiseries", { croissant: 10, palmier: 10 }],
  ])("ne s'applique pas à %s", (_nom, quantites) => {
    expect(commander(quantites, "2026-12-01", "10:01")).toBeNull();
  });

  test("ne s'applique pas à 500 pains, le plafond", () => {
    expect(commander({ baguette: 500 }, "2026-12-03", tropTot)).toBeNull();
    expect(commander({ baguette: 500 }, "2026-12-03", "10:00")).toBeNull();
  });

  test("compte 48 heures réelles, même au passage à l'heure d'hiver", () => {
    // À Paris, la nuit du 24 au 25/10/2026 dure une heure de plus.
    const pile = new Date(new Date("2026-10-26T09:00") - 48 * 60 * 60 * 1000);
    const uneMinutePlusTard = new Date(pile.getTime() + 60 * 1000);
    const royal = (quand) =>
      verifierCommande([ligne("royal-10-parts")], "2026-10-26", "09:00", quand);
    expect(royal(pile)).toBeNull();
    expect(royal(uneMinutePlusTard)).toMatch(PASSE_48H);
  });
});

describe("disponibilité et dates", () => {
  test("refuse le produit indisponible et le produit inconnu", () => {
    expect(commander({ "hot dog": 1 })).toMatch(/Hot dog est indisponible/);
    expect(commander({ pizza: 1 })).toMatch(/pizza n'est pas au catalogue/);
    expect(commander({ constructor: 1 })).toMatch(/n'est pas au catalogue/);
  });

  test("vend la galette du 1er au 31 janvier 2027 inclus, sans délai de 48 h", () => {
    const galette = (date) => commander({ "galette-rois-4-parts": 1 }, date);
    expect(galette("2026-12-31")).toMatch(/hors saison/);
    expect(galette("2027-01-01")).toBeNull();
    expect(galette("2027-01-31")).toBeNull();
    expect(galette("2027-02-01")).toMatch(/hors saison/);
    const laVeille = new Date("2026-12-31T18:00");
    expect(
      verifierCommande([ligne("galette-rois-4-parts")], "2027-01-01", "08:00", laVeille),
    ).toBeNull();
  });

  test.each([
    ["", "10:00"],
    [undefined, "10:00"],
    ["2027-02-30", "10:00"],
    ["2027-02-29", "10:00"],
    ["2026-13-01", "10:00"],
    ["03/12/2026", "10:00"],
    ["2026-12-03", ""],
    ["2026-12-03", undefined],
    ["2026-12-03", "25:00"],
    ["2026-12-03", "10:60"],
  ])("refuse la date %j à %j", (date, heure) => {
    // Appel direct : un undefined passé à commander() prendrait la valeur par défaut.
    expect(verifierCommande([ligne("baguette")], date, heure, maintenant)).toMatch(/invalide/);
  });
});

describe("client", () => {
  test.each([
    ["0612345678", "0612345678"],
    ["06 12 34 56 78", "0612345678"],
    ["06.12.34.56.78", "0612345678"],
    ["06-12-34-56-78", "0612345678"],
    [" 01 23 45 67 89 ", "0123456789"],
    ["+33612345678", "0612345678"],
    ["+33 6 12 34 56 78", "0612345678"],
    ["+33.6.12.34.56.78", "0612345678"],
    ["+33-9-12-34-56-78", "0912345678"],
  ])("accepte et normalise %j", (saisi, normalise) => {
    expect(normaliserTelephone(saisi)).toBe(normalise);
    expect(verifierClient("Dep", saisi)).toBeNull();
  });

  test.each([
    "061234567",
    "06123456789",
    "0012345678",
    "00612345678",
    "0033612345678",
    "+33 0 6 12 34 56 78",
    "+33 06 12 34 56 7",
    "+34612345678",
    "33612345678",
    "612345678",
    "06 12 34 56 7a",
    "06/12/34/56/78",
    "(06) 12 34 56 78",
    "0612345678+33",
    "",
    "          ",
    undefined,
    null,
  ])("refuse le téléphone %j", (saisi) => {
    expect(normaliserTelephone(saisi)).toBeNull();
    expect(verifierClient("Dep", saisi)).toMatch(/téléphone/);
  });

  test.each(["", "   ", "\t\n", undefined, null])("refuse le nom %j", (nom) => {
    expect(verifierClient(nom, "0612345678")).toMatch(/nom du client/);
  });
});

test("catalogue : noms uniques, champs bien typés, nouveaux produits conformes", () => {
  expect(new Set(produits.map((p) => p.nom)).size).toBe(produits.length);
  for (const produit of produits) {
    expect(produit.disponible, produit.nom).toEqual(expect.any(Boolean));
    expect(produit.commande48h, produit.nom).toEqual(expect.any(Boolean));
    expect(produit.prix, produit.nom).toBeGreaterThan(0);
  }
  const trouver = (nom) => produits.find((p) => p.nom === nom);
  expect(trouver("royal-10-parts")).toMatchObject({ prix: 52, commande48h: true });
  expect(trouver("galette-rois-4-parts")).toMatchObject({ prix: 20, commande48h: false });
  expect(trouver("hot dog")).toMatchObject({ disponible: false });
});

// Lot C : recherche au comptoir.
const fiche = (numero, autres) => ({
  numero,
  nomClient: "Dep",
  telephoneClient: "0600000000",
  dateRetrait: "2027-01-05",
  heureRetrait: "10:00",
  statut: "recue",
  ...autres,
});
// Gelés : un tri sur place ou une écriture lève une erreur.
const chercher = (commandes, recherche) => {
  commandes.forEach(Object.freeze);
  return rechercherCommandes(Object.freeze(commandes), recherche).map((c) => c.numero);
};

describe("rechercherCommandes : statuts", () => {
  const huit = () => statuts.map((statut) => fiche(statut, { statut }));

  test.each([undefined, "", "   ", "\t"])(
    "sans recherche (%j), masque retirées et annulées seulement",
    (vide) => {
      expect(chercher(huit(), vide)).toEqual(
        statuts.filter((s) => s !== "retiree" && s !== "annulee"),
      );
    },
  );

  test("avec recherche, retrouve les 8 statuts", () => {
    expect(chercher(huit(), "dep")).toEqual(statuts);
  });
});

describe("rechercherCommandes : ce qui correspond", () => {
  const clients = () => [
    fiche("0142", { nomClient: "Zoé Lefrançois", telephoneClient: "0612345678" }),
    fiche("0143", { nomClient: "Jean-Pierre D'Arc", telephoneClient: "0798000000" }),
    fiche("0150", { nomClient: "Ame\u0301lie", telephoneClient: "0155555555" }), // é décomposé
  ];

  test.each([
    ["142", ["0142"]],
    [" 0143 ", ["0143"]],
    ["014", ["0142", "0143"]],
    ["zoe", ["0142"]],
    ["ZOÉ", ["0142"]],
    ["Zoe\u0301", ["0142"]],
    ["francois", ["0142"]],
    ["amélie", ["0150"]],
    ["amelie", ["0150"]],
    ["  jean-pierre ", ["0143"]],
    ["d'arc", ["0143"]],
    ["-", ["0143"]], // le tiret du nom, pas « tous les téléphones »
    ["06 12", ["0142"]],
    ["06.12", ["0142"]],
    ["06-12", ["0142"]],
    ["5678", ["0142"]],
    ["+33 6 12", ["0142"]],
    ["+33612345678", ["0142"]],
    ["+33 6 12 34 56 78", ["0142"]],
    ["+33.6.12.34.56.78", ["0142"]],
  ])("%j trouve %j", (recherche, attendus) => {
    expect(chercher(clients(), recherche)).toEqual(attendus);
  });

  test.each([
    "inconnu",
    "9999",
    ".",
    " . . ",
    "06a12",
    "06/12",
    "(06)",
    "*",
    ".*",
    "[",
    "\\",
    "+",
    "%",
    "$^",
  ])("%j ne trouve rien, sans exception", (recherche) => {
    expect(chercher(clients(), recherche)).toEqual([]);
  });

  const ligatures = () => [
    fiche("0142", { nomClient: "Lebœuf" }),
    fiche("0143", { nomClient: "BOEUF" }),
    fiche("0144", { nomClient: "D’Artagnan" }),
    fiche("0145", { nomClient: "N'Diaye" }),
    fiche("0146", { nomClient: "Œnone" }),
  ];

  test.each([
    ["leboeuf", ["0142"]],
    ["lebœuf", ["0142"]],
    ["LEBŒUF", ["0142"]],
    ["LEBOEUF", ["0142"]],
    ["bœuf", ["0142", "0143"]],
    ["boeuf", ["0142", "0143"]],
    ["oenone", ["0146"]],
    ["ŒNONE", ["0146"]],
    ["d'artagnan", ["0144"]],
    ["d’artagnan", ["0144"]],
    ["n’diaye", ["0145"]],
    ["n'diaye", ["0145"]],
    ["’", ["0144", "0145"]],
  ])("œ et apostrophes : %j trouve %j", (recherche, attendus) => {
    expect(chercher(ligatures(), recherche)).toEqual(attendus);
  });

  test("accepte une liste vide", () => {
    expect(chercher([], "")).toEqual([]);
    expect(chercher([], "dep")).toEqual([]);
  });
});

describe("rechercherCommandes : ordre", () => {
  const retrait = (numero, dateRetrait, heureRetrait = "10:00") =>
    fiche(numero, { dateRetrait, heureRetrait });
  const melangees = () => [
    retrait("an-suivant", "2027-01-05"),
    retrait("soir", "2026-12-30", "18:00"),
    retrait("egalite-1", "2026-12-30", "09:30"),
    retrait("novembre", "2026-11-30", "23:00"),
    retrait("egalite-2", "2026-12-30", "09:30"),
    retrait("matin", "2026-12-30", "08:00"),
  ];
  const attendu = ["novembre", "matin", "egalite-1", "egalite-2", "soir", "an-suivant"];

  test("trie par date puis heure ; à égalité, ordre de création", () => {
    expect(chercher(melangees())).toEqual(attendu);
    expect(chercher(melangees(), "dep")).toEqual(attendu);
  });

  test("renvoie un nouveau tableau", () => {
    const commandes = [retrait("seule", "2027-01-05")];
    expect(rechercherCommandes(commandes)).not.toBe(commandes);
  });

  test("place le numéro exact en premier, puis suit la date", () => {
    const commandes = () => [
      fiche("0142", { dateRetrait: "2027-03-01" }),
      fiche("0143", { dateRetrait: "2027-01-09", telephoneClient: "0142000000" }),
      fiche("0144", { dateRetrait: "2027-01-02", telephoneClient: "0142999999" }),
    ];
    expect(chercher(commandes(), " 0142 ")).toEqual(["0142", "0144", "0143"]);
    expect(chercher(commandes(), "01 42")).toEqual(["0144", "0143"]);
  });
});

describe("rechercherCommandes : numéro saisi avec ou sans zéros initiaux", () => {
  const commandes = () => [
    fiche("0142", { dateRetrait: "2027-03-01" }),
    fiche("1420", { dateRetrait: "2027-02-01" }),
    fiche("0042", { dateRetrait: "2027-02-15" }),
    fiche("0143", { dateRetrait: "2027-01-02", telephoneClient: "0142014200" }),
  ];

  // 1420 contient « 142 » mais pas « 0142 ».
  test.each([
    ["142", ["0142", "0143", "1420"]],
    ["  142 ", ["0142", "0143", "1420"]],
    ["0142", ["0142", "0143"]],
    ["\t0142\n", ["0142", "0143"]],
  ])("%j place 0142 en tête", (saisie, attendus) => {
    expect(chercher(commandes(), saisie)).toEqual(attendus);
  });

  test("« 42 » désigne 0042, pas 0142", () => {
    expect(chercher(commandes(), "42")).toEqual(["0042", "0143", "1420", "0142"]);
  });

  test.each([
    ["42", ["0143", "0142"]],
    ["014", ["0143", "0142"]],
  ])("%j reste partiel et trié par date", (saisie, attendus) => {
    const sans0042 = commandes().filter((c) => c.numero === "0142" || c.numero === "0143");
    expect(chercher(sans0042, saisie)).toEqual(attendus);
  });

  test("« 1420 » place la commande 1420 en tête", () => {
    const avecConcurrente = [
      ...commandes(),
      fiche("0150", { dateRetrait: "2027-01-01", telephoneClient: "0614200000" }),
    ];
    expect(chercher(avecConcurrente, "1420")).toEqual(["1420", "0150", "0143"]);
  });
});

// Étape 3 : laboratoire.
describe("message du pâtissier à l'acceptation", () => {
  const accepter = (message) =>
    appliquerChangementStatut(commande("recue"), "acceptee", "patissier", message);

  test.each([undefined, null, "", "   ", " \t\n "])(
    "facultatif : %j donne aucun message",
    (vide) => {
      expect(accepter(vide)).toMatchObject({ statut: "acceptee", messagePatissier: null });
    },
  );

  test.each([
    ["Retiree", ["confirmee", "en-preparation", "prete", "retiree"]],
    ["Annulée", ["confirmee", "annulee"]],
  ])("enregistré sans espaces autour puis conservé jusqu'à %s", (_fin, suite) => {
    let actuelle = accepter("  Sans sésame \n");
    expect(actuelle.messagePatissier).toBe("Sans sésame");
    for (const statut of suite) {
      const role = statutsPossibles(actuelle.statut, "vendeur").includes(statut)
        ? "vendeur"
        : "patissier";
      actuelle = appliquerChangementStatut(actuelle, statut, role, "autre message");
      expect(actuelle).toMatchObject({ statut, messagePatissier: "Sans sésame" });
    }
  });

  test.each(roles)("une acceptée non confirmée ne passe pas en préparation (%s)", (role) => {
    verifierRefus(commande("acceptee"), "en-preparation", role);
  });
});

// « Maintenant » : le 10/01/2027 à 10:00.
const midi = new Date("2027-01-10T10:00");
const cmd = (numero, statut, dateRetrait = "2027-01-10", heureRetrait = "15:00", ...noms) =>
  Object.freeze({
    numero,
    statut,
    dateRetrait,
    heureRetrait,
    lignes: (noms.length ? noms : ["baguette"]).map(ligne),
  });
const repartir = (commandes, jour = "2027-01-10", categorie = "tout") =>
  repartirCommandesLabo(Object.freeze(commandes), jour, categorie, midi).map((bloc) =>
    bloc.commandes.map((c) => c.numero),
  );
const enCours = ["acceptee", "confirmee", "en-preparation", "prete"];

describe("repartirCommandesLabo", () => {
  test("quatre blocs titrés dans l'ordre, même sans commande", () => {
    expect(repartirCommandesLabo([], "", "tout", midi)).toEqual([
      { titre: "À valider", commandes: [] },
      { titre: "En attente de confirmation", commandes: [] },
      { titre: "À préparer", commandes: [] },
      { titre: "Prêtes", commandes: [] },
    ]);
  });

  test("répartit les 8 statuts, sans les retirées, refusées ni annulées, même en retard", () => {
    const attendu = [["recue"], ["acceptee"], ["confirmee", "en-preparation"], ["prete"]];
    for (const date of ["2027-01-10", "2027-01-01"]) {
      expect(
        repartir(
          statuts.map((s) => cmd(s, s, date)),
          "",
        ),
      ).toEqual(attendu);
    }
  });

  const melange = () =>
    ["recue", ...enCours].flatMap((s) => [
      cmd(`${s}-pain`, s),
      cmd(`${s}-demain`, s, "2027-01-11"),
      cmd(`${s}-mixte`, s, "2027-01-11", "16:00", "croissant", "royal"),
    ]);
  const attendus = (suffixes) => [
    ["recue-pain", "recue-demain", "recue-mixte"],
    ...[["acceptee"], ["confirmee", "en-preparation"], ["prete"]].map((groupe) =>
      suffixes.flatMap((x) => groupe.map((s) => `${s}-${x}`)),
    ),
  ];

  test.each([
    ["jour seul", "2027-01-10", "tout", ["pain"]],
    ["autre jour", "2027-01-11", "tout", ["demain", "mixte"]],
    ["tous les jours", "", "tout", ["pain", "demain", "mixte"]],
    ["catégorie seule", "", "pains", ["pain", "demain"]],
    ["2e catégorie d'une commande", "", "patisseries", ["mixte"]],
    ["jour et catégorie", "2027-01-11", "viennoiseries", ["mixte"]],
    ["rien ne correspond", "2027-01-10", "traiteur", []],
  ])("filtre : %s, sans toucher « À valider »", (_nom, jour, categorie, suffixes) => {
    expect(repartir(melange(), jour, categorie)).toEqual(attendus(suffixes));
  });

  test("garde la commande filtrée entière", () => {
    const mixte = cmd("m", "prete", "2027-01-10", "15:00", "croissant", "royal");
    const [, , , pretes] = repartirCommandesLabo([mixte], "", "patisseries", midi);
    expect(pretes.commandes[0]).toBe(mixte);
  });

  test.each(["recue", ...enCours])(
    "affiche une %s en retard quels que soient le jour et la catégorie",
    (statut) => {
      const resultat = repartir(
        [cmd("retard", statut, "2027-01-10", "09:59")],
        "2027-02-01",
        "traiteur",
      );
      expect(resultat.flat()).toEqual(["retard"]);
    },
  );

  test("à l'instant exact ou plus tard, une commande reste soumise aux filtres", () => {
    const pile = [cmd("pile", "prete", "2027-01-10", "10:00")];
    expect(repartir(pile, "2027-02-01").flat()).toEqual([]);
    expect(repartir(pile, "", "traiteur").flat()).toEqual([]);
  });

  test.each(["recue", ...enCours])(
    "trie les %s par date, heure, puis création, sans modifier l'entrée",
    (statut) => {
      const resultat = repartir(
        [
          cmd("fevrier", statut, "2027-02-01", "08:00"),
          cmd("egalite-1", statut, "2027-01-12", "09:00"),
          cmd("soir", statut, "2027-01-12", "18:00"),
          cmd("egalite-2", statut, "2027-01-12", "09:00"),
          cmd("retard", statut, "2026-12-31", "23:00"),
        ],
        "",
      );
      expect(resultat.flat()).toEqual(["retard", "egalite-1", "egalite-2", "soir", "fevrier"]);
    },
  );
});

test.each([
  ["2027-01-10T09:59", true],
  ["2027-01-09T23:00", true],
  ["2027-01-10T10:00", false],
  ["2027-01-10T10:01", false],
])("estEnRetard : retrait %s à 10:00 → %s", (retrait, attendu) => {
  const [dateRetrait, heureRetrait] = retrait.split("T");
  expect(estEnRetard({ dateRetrait, heureRetrait }, midi)).toBe(attendu);
});

test.each([
  ["2027-01-10T00:00", "2027-01-10"],
  ["2027-01-10T23:59:59", "2027-01-10"],
  ["2027-01-31T23:59", "2027-01-31"],
  ["2027-02-01T00:00", "2027-02-01"],
  ["2026-12-31T23:59", "2026-12-31"],
  ["2027-01-01T00:00", "2027-01-01"],
])("jourLocal(%s) = %s, en heure locale", (instant, jour) => {
  expect(jourLocal(new Date(instant))).toBe(jour);
});

test.each([
  ["Écrin CARAMEL", "ecrin caramel"],
  ["E\u0301clair", "eclair"],
  ["Bœuf à l’ancienne", "boeuf a l'ancienne"],
  ["ŒUF", "oeuf"],
  ["", ""],
])("simplifier(%j) donne %j", (texte, attendu) => {
  expect(simplifier(texte)).toBe(attendu);
});

describe("verifierRetrait", () => {
  test.each([
    ["2026-12-01", "09:59", /déjà passée/],
    ["2026-11-30", "23:59", /déjà passée/],
    ["2027-02-30", "10:00", /invalide/],
    ["2026-12-02", "", /invalide/],
    ["", "10:00", /invalide/],
  ])("refuse %j à %j", (date, heure, message) => {
    expect(verifierRetrait(date, heure, maintenant)).toMatch(message);
  });

  test.each([
    ["2026-12-01", "10:00"],
    ["2026-12-01", "10:01"],
    ["2028-02-29", "08:00"],
  ])("accepte %s à %s", (date, heure) => {
    expect(verifierRetrait(date, heure, maintenant)).toBeNull();
  });
});

describe("verifierDisponibilite", () => {
  // Produit fictif : aucun produit du catalogue n'a plus de saison à cheval sur deux années.
  const aCheval = {
    libelle: "Saison à cheval",
    disponibilite: "saison",
    dateDebut: "2026-10-01",
    dateFin: "2027-01-01",
  };
  const produit = (nom) => (nom === "à cheval" ? aCheval : produits.find((p) => p.nom === nom));

  test.each([
    ["à cheval", "2026-09-30", /Saison à cheval est indisponible hors saison/],
    ["à cheval", "2026-10-01", null],
    ["à cheval", "2027-01-01", null],
    ["à cheval", "2027-01-02", /hors saison/],
    ["galette-rois-4-parts", "2026-12-31", /hors saison/],
    ["galette-rois-4-parts", "2027-01-01", null],
    ["galette-rois-4-parts", "2027-01-31", null],
    ["galette-rois-4-parts", "2027-02-01", /hors saison/],
    ["sarrasin", "2026-12-04", /Sarrasin n'est disponible que le week-end/],
    ["sarrasin", "2026-12-05", null],
    ["sarrasin", "2026-12-06", null],
    ["sarrasin", "2026-12-07", /week-end/],
    ["baguette", "2026-12-07", null],
  ])("%s le %s", (nom, date, attendu) => {
    const message = verifierDisponibilite(produit(nom), date);
    if (attendu) expect(message).toMatch(attendu);
    else expect(message).toBeNull();
  });
});

// Lot 6 : les messages montrent le libellé ; les commandes enregistrées gardent le nom.
describe("messages avec le libellé du produit", () => {
  const message = (nomProduit, quantite, date) =>
    verifierCommande([{ ...ligne(nomProduit), quantite }], date, "10:00", maintenant);

  test.each([
    ["hot dog", 1, "2026-12-10", "Le produit Hot dog est indisponible"],
    [
      "eclair-cafe",
      0,
      "2026-12-10",
      "La quantité du produit Éclair au café doit être un nombre entier de 1 à 500",
    ],
    [
      "galette-rois-4-parts",
      1,
      "2027-02-01",
      "Le produit Galette des rois 4 parts est indisponible hors saison",
    ],
    ["sarrasin", 1, "2026-12-10", "Le produit Sarrasin n'est disponible que le week-end"],
    [
      "royal-10-parts",
      1,
      "2026-12-02",
      "Le produit Royal 10 parts doit être commandé au moins 48 h à l'avance",
    ],
  ])("%s", (nom, quantite, date, attendu) => {
    expect(message(nom, quantite, date)).toBe(attendu);
  });

  // Liste recopiée à la main : la changer casserait les commandes déjà enregistrées.
  test("les identifiants des produits ne changent pas", () => {
    expect(produits.map((p) => p.nom)).toEqual([
      "baguette-tradition",
      "baguette-tradition-graines",
      "baguette",
      "tourte-meule",
      "tourte-seigle",
      "khorasan",
      "baltik",
      "petit-epeautre",
      "petit-epeautre-graines",
      "petit-epeautre-fruits",
      "sarrasin",
      "chataigne",
      "complet",
      "petit-bucheron",
      "meule-bio-graines",
      "boule-champs",
      "pave-tradition",
      "pain-sans-gluten",
      "pain-sans-gluten-fruits-rouges",
      "baguette-baltik",
      "ficelle",
      "pain-mie",
      "baltik-coupe",
      "bucheron-coupe",
      "meule-noix-coupe",
      "meule-trois-fruits-coupe",
      "meule-figues-coupe",
      "pain-champs-coupe",
      "pain-complet-coupe",
      "meule-levain-coupe",
      "baguette-complete",
      "baguette-campagne",
      "croissant",
      "pain au chocolat",
      "chausson-pommes",
      "pain-raisins",
      "pain-suisse",
      "palmier",
      "croissant-amandes",
      "pain-chocolat-amandes",
      "briochette-nature",
      "briochette-sucre",
      "briochette-chocolat",
      "brownie",
      "brookie",
      "muffin-chocolat",
      "muffin-myrtilles",
      "cookie",
      "brioche-5-parts",
      "cookie-garni",
      "crookie",
      "roule-caramel",
      "madeleine",
      "chouquette",
      "sac-10-chouquettes",
      "mini-beignet",
      "lot-5-mini-beignets",
      "mini-viennoiserie",
      "brioche-feuilletee",
      "brioche-nature-coupe",
      "brioche-pralines-coupe",
      "brioche-sucre-coupe",
      "brioche-chocolat-coupe",
      "royal",
      "royal-4-parts",
      "royal-6-parts",
      "royal-10-parts",
      "galette-rois-4-parts",
      "galette-rois-6-parts",
      "part-galette-rois",
      "citron-meringue-individuel",
      "citron-meringue-4-parts",
      "citron-meringue-6-parts",
      "eclair-chocolat",
      "eclair-cafe",
      "eclair-nutella",
      "creme-brulee-individuelle",
      "creme-brulee-4-parts",
      "tartelette-framboises",
      "tarte-framboises-4-parts",
      "tarte-framboises-6-parts",
      "paris-brest-individuel",
      "paris-brest-4-parts",
      "paris-brest-6-parts",
      "saint-honore-individuel",
      "saint-honore-4-parts",
      "saint-honore-6-parts",
      "part-tarte-fruits",
      "tarte-fruits-4-parts",
      "tarte-fruits-6-parts",
      "egg muffin",
      "wrap-veggie",
      "wrap-saumon",
      "wrap poulet",
      "panini-poulet",
      "panini-fromage",
      "panini-saumon",
      "panini-raclette",
      "hot dog",
      "sandwich-crudites-poulet",
      "sandwich-crudites-thon",
      "sandwich-crudites-jambon",
      "sandwich-jambon",
      "sandwich-rosette",
    ]);
    expect(anciensProduits.map((p) => p.nom)).toEqual([
      "millefeuille",
      "ecrin caramel",
      "royal 8 parts",
      "galette des rois",
    ]);
  });
});

test.each(["lebœuf", "LEBŒUF", "leboeuf", "LEBOEUF", "bœuf"])(
  "%j trouve un client enregistré sans ligature",
  (recherche) => {
    const enregistree = {
      numero: "0142",
      nomClient: "Leboeuf",
      telephoneClient: "0612345678",
      statut: "recue",
      dateRetrait: "2026-12-30",
      heureRetrait: "10:00",
    };
    expect(rechercherCommandes([enregistree], recherche)).toEqual([enregistree]);
  },
);
