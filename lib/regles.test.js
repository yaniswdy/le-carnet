import { describe, expect, test } from "vitest";
import {
  appliquerChangementStatut,
  calculerTotal,
  statutsPossibles,
  verifierChangementStatut,
  verifierCommande,
} from "./regles";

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
    expect(verifier("sarrasin", "2026-12-04")).toMatch(/sarrasin.*week-end/); // vendredi
    expect(verifier("sarrasin", "2026-12-05")).toBeNull(); // samedi
    expect(verifier("sarrasin", "2026-12-06")).toBeNull(); // dimanche
    expect(verifier("sarrasin", "2026-12-07")).toMatch(/sarrasin.*week-end/); // lundi
  });

  test("n'accepte un produit de saison que pendant sa saison, bornes incluses", () => {
    const enSeptembre = new Date("2026-09-01T10:00");
    const verifierEcrin = (date) =>
      verifierCommande([ligne("ecrin caramel")], date, "10:00", enSeptembre);
    expect(verifierEcrin("2026-09-30")).toMatch(/hors saison/);
    expect(verifierEcrin("2026-10-01")).toBeNull();
    expect(verifierEcrin("2027-01-01")).toBeNull();
    expect(verifierEcrin("2027-01-02")).toMatch(/hors saison/);
  });

  test("trouve le produit interdit parmi plusieurs lignes", () => {
    const lignes = [ligne("baguette"), ligne("sarrasin")];
    expect(verifierCommande(lignes, "2026-12-04", "10:00", maintenant)).toMatch(/sarrasin/);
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
    if (vers === "refusee") attendue.messagePatissier = "motif";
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
