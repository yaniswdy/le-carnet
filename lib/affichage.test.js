import { describe, expect, it } from "vitest";
import {
  etatReglement,
  formaterJour,
  formaterMontant,
  formaterRetard,
  formaterTelephone,
  grouperCommandes,
  presentationsLabo,
  repartirLignes,
} from "./affichage";
import { categories, produits } from "./produits";
import { libellesStatuts, rechercherCommandes, repartirCommandesLabo } from "./regles";

// Toutes les dates sont construites en heure locale : les tests valent dans tous les fuseaux.
const le = (annee, mois, jour, h = 12, min = 0, s = 0, ms = 0) =>
  new Date(annee, mois - 1, jour, h, min, s, ms);

describe("formaterMontant", () => {
  it.each([
    [23, "23,00"],
    [0, "0,00"],
    [1.1, "1,10"],
    [0.05, "0,05"],
    [0.1 + 0.2, "0,30"],
    [1.1 * 3, "3,30"],
    [19.999, "20,00"],
    [1234.5, "1234,50"],
    [1000000, "1000000,00"],
  ])("%s -> %s", (montant, attendu) => {
    expect(formaterMontant(montant)).toBe(`${attendu}\u00a0€`);
  });
});

describe("formaterJour", () => {
  const AUJ = "Aujourd'hui";

  it.each([
    ["début du jour", le(2026, 12, 29, 0, 0, 0, 0)],
    ["milieu du jour", le(2026, 12, 29)],
    ["fin du jour", le(2026, 12, 29, 23, 59, 59, 999)],
  ])("aujourd'hui et demain au %s", (_, maintenant) => {
    expect(formaterJour("2026-12-29", maintenant)).toBe(AUJ);
    expect(formaterJour("2026-12-30", maintenant)).toBe("Demain");
    expect(formaterJour("2026-12-31", maintenant)).toBe("jeu. 31 déc.");
    expect(formaterJour("2026-12-28", maintenant)).toBe("lun. 28 déc.");
  });

  it("change à minuit pile", () => {
    const avant = le(2026, 12, 30, 23, 59, 59, 999);
    const apres = le(2026, 12, 31, 0, 0, 0, 0);
    expect(formaterJour("2026-12-31", avant)).toBe("Demain");
    expect(formaterJour("2026-12-31", apres)).toBe(AUJ);
    expect(formaterJour("2026-12-30", apres)).toBe("mer. 30 déc.");
  });

  it.each([
    ["fin d'année", le(2026, 12, 31, 23, 59), "2027-01-01", "2027-01-02", "sam. 2 janv."],
    ["fin de mois de 30 jours", le(2027, 4, 30), "2027-05-01", "2027-05-02", "dim. 2 mai"],
    ["fin de mois de 31 jours", le(2027, 1, 31), "2027-02-01", "2027-02-02", "mar. 2 févr."],
    ["28 février non bissextile", le(2027, 2, 28), "2027-03-01", "2027-03-02", "mar. 2 mars"],
    ["28 février bissextile", le(2028, 2, 28), "2028-02-29", "2028-03-01", "mer. 1 mars"],
    ["29 février", le(2028, 2, 29), "2028-03-01", "2028-03-02", "jeu. 2 mars"],
  ])("%s", (_, maintenant, demain, apresDemain, libelle) => {
    expect(formaterJour(demain, maintenant)).toBe("Demain");
    expect(formaterJour(apresDemain, maintenant)).toBe(libelle);
  });

  // Changements d'heure : Europe/Paris, America/New_York et Pacific/Auckland.
  it.each(["2026-03-29", "2026-10-25", "2026-03-08", "2026-11-01", "2026-04-05", "2026-09-27"])(
    "autour du changement d'heure du %s",
    (bascule) => {
      const [a, m, j] = bascule.split("-").map(Number);
      const iso = (decalage) => {
        const d = new Date(Date.UTC(a, m - 1, j + decalage));
        return d.toISOString().slice(0, 10);
      };
      for (const decalage of [-1, 0]) {
        for (const [h, min] of [
          [0, 30],
          [23, 30],
        ]) {
          const maintenant = le(a, m, j + decalage, h, min);
          expect(formaterJour(iso(decalage), maintenant)).toBe(AUJ);
          expect(formaterJour(iso(decalage + 1), maintenant)).toBe("Demain");
          expect([AUJ, "Demain"]).not.toContain(formaterJour(iso(decalage + 2), maintenant));
          expect([AUJ, "Demain"]).not.toContain(formaterJour(iso(decalage - 1), maintenant));
        }
      }
    },
  );

  it("un jour passé, même d'un mois ou d'un an exactement, n'est ni aujourd'hui ni demain", () => {
    const maintenant = le(2026, 12, 29);
    expect(formaterJour("2026-11-29", maintenant)).toBe("dim. 29 nov.");
    expect(formaterJour("2025-12-29", maintenant)).toBe("lun. 29 déc.");
    expect(formaterJour("2025-12-30", maintenant)).toBe("mar. 30 déc.");
  });

  it("ne modifie pas la date reçue", () => {
    const maintenant = le(2026, 12, 31, 23, 30);
    const avant = maintenant.getTime();
    formaterJour("2027-01-01", maintenant);
    expect(maintenant.getTime()).toBe(avant);
  });
});

describe("formaterTelephone", () => {
  it.each([
    ["0612345678", "06 12 34 56 78"],
    ["0100000000", "01 00 00 00 00"],
    ["", ""],
    ["061234567", "061234567"],
    ["06123456789", "06123456789"],
    ["06 12 34 56 78", "06 12 34 56 78"],
    ["+33612345678", "+33612345678"],
    ["06123456a8", "06123456a8"],
    ["0612345678\n", "0612345678\n"],
  ])("%j -> %j", (telephone, attendu) => {
    expect(formaterTelephone(telephone)).toBe(attendu);
  });
});

describe("etatReglement", () => {
  const statuts = Object.keys(libellesStatuts);

  it.each(statuts.filter((statut) => !["refusee", "annulee"].includes(statut)))(
    "%s : à payer ou payée selon le règlement",
    (statut) => {
      expect(etatReglement({ statut, reglement: "a-payer" })).toEqual({
        aPayer: true,
        libelle: "À payer au retrait",
      });
      expect(etatReglement({ statut, reglement: "payee" })).toEqual({
        aPayer: false,
        libelle: "Payée",
      });
    },
  );

  it.each(["refusee", "annulee"])(
    "%s : plus rien à payer, quel que soit le règlement",
    (statut) => {
      for (const reglement of ["a-payer", "payee"]) {
        expect(etatReglement({ statut, reglement })).toEqual({
          aPayer: false,
          libelle: "Montant de la commande",
        });
      }
    },
  );

  it("ne modifie pas la commande", () => {
    const commande = Object.freeze({ statut: "prete", reglement: "a-payer" });
    expect(() => etatReglement(commande)).not.toThrow();
  });
});

describe("grouperCommandes", () => {
  const titres = [
    "Prêtes à remettre",
    "À confirmer au client",
    "Refusées, client à prévenir",
    "En cours au laboratoire",
  ];
  const commande = (numero, statut, heureRetrait = "10:00") => ({
    numero,
    statut,
    heureRetrait,
    dateRetrait: "2026-12-30",
    nomClient: "Zoé Test",
    telephoneClient: "0612345678",
  });
  // Deux commandes par statut.
  const toutes = Object.keys(libellesStatuts).flatMap((statut, i) => [
    commande(`01${i}1`, statut, "11:00"),
    commande(`01${i}2`, statut, "09:00"),
  ]);
  const resume = (groupes) =>
    groupes.map(({ titre, commandes }) => [titre, commandes.map(({ statut }) => statut)]);

  it("aucune commande : aucun groupe, avec ou sans recherche", () => {
    expect(grouperCommandes([])).toEqual([]);
    expect(grouperCommandes([], "zoé")).toEqual([]);
  });

  it("quatre groupes dans l'ordre, chaque commande en cours une seule fois", () => {
    const groupes = grouperCommandes(rechercherCommandes(toutes));
    expect(groupes.map(({ titre }) => titre)).toEqual(titres);
    const numeros = groupes.flatMap((g) => g.commandes.map(({ numero }) => numero));
    const attendus = toutes
      .filter(({ statut }) => !["retiree", "annulee"].includes(statut))
      .map(({ numero }) => numero);
    expect([...numeros].sort()).toEqual([...attendus].sort());
    expect(resume(groupes).map(([, statuts]) => [...new Set(statuts)].sort())).toEqual([
      ["prete"],
      ["acceptee"],
      ["refusee"],
      ["confirmee", "en-preparation", "recue"],
    ]);
  });

  it("garde l'ordre de rechercherCommandes dans chaque groupe", () => {
    const [enCours] = grouperCommandes(
      rechercherCommandes([
        commande("0001", "recue", "12:00"),
        commande("0002", "en-preparation", "08:00"),
        commande("0003", "confirmee", "10:00"),
      ]),
    );
    expect(enCours.commandes.map(({ numero }) => numero)).toEqual(["0002", "0003", "0001"]);
  });

  it("omet les groupes vides", () => {
    const groupes = grouperCommandes([commande("0001", "refusee")]);
    expect(groupes.map(({ titre }) => titre)).toEqual(["Refusées, client à prévenir"]);
  });

  it("retirées et annulées seules, sans recherche : aucun groupe", () => {
    expect(grouperCommandes([commande("1", "retiree"), commande("2", "annulee")])).toEqual([]);
  });

  it.each(["zoé", "ZOE", "0612", "+33 6"])(
    "recherche %j : un seul groupe « Résultats », retirées et annulées comprises",
    (recherche) => {
      const resultats = rechercherCommandes(toutes, recherche);
      expect(resultats).toHaveLength(toutes.length);
      expect(grouperCommandes(resultats, recherche)).toEqual([
        { titre: "Résultats", commandes: resultats },
      ]);
    },
  );

  // Une saisie vide pour rechercherCommandes doit l'être aussi pour le groupement.
  it.each(["", "   ", "\t", "\u0301"])("saisie vide %j : groupes par statut", (recherche) => {
    const groupes = grouperCommandes(rechercherCommandes(toutes, recherche), recherche);
    expect(groupes.map(({ titre }) => titre)).toEqual(titres);
  });

  it("ne modifie ni la liste ni les commandes", () => {
    const liste = Object.freeze(toutes.map((c) => Object.freeze({ ...c })));
    const avant = JSON.stringify(liste);
    grouperCommandes(liste);
    grouperCommandes(liste, "zoé");
    expect(JSON.stringify(liste)).toBe(avant);
  });
});

describe("formaterRetard", () => {
  const retrait = { statut: "confirmee", dateRetrait: "2026-12-29", heureRetrait: "10:00" };
  const apres = (ms) => formaterRetard(retrait, new Date(le(2026, 12, 29, 10).getTime() + ms));
  const MIN = 60_000;
  const H = 60 * MIN;

  it.each([-24 * H, -1, 0])("pas de retard à %i ms de l'heure de retrait", (ms) => {
    expect(apres(ms)).toBeNull();
  });

  it.each([
    [1, "de moins d'une minute"],
    [MIN - 1, "de moins d'une minute"],
    [MIN, "de 1 min"],
    [27 * MIN, "de 27 min"],
    [H - 1, "de 59 min"],
    [H, "de 1 h 00"],
    [2 * H + 5 * MIN, "de 2 h 05"],
    [24 * H - 1, "de 23 h 59"],
    [24 * H, "de 1 j"],
    [48 * H - 1, "de 1 j"],
    [48 * H, "de 2 j"],
    [400 * 24 * H, "de 400 j"],
  ])("%i ms après : En retard %s", (ms, texte) => {
    expect(apres(ms)).toBe(`En retard ${texte}`);
  });

  it("commande prête comprise, sans modifier la commande", () => {
    const prete = Object.freeze({ ...retrait, statut: "prete" });
    expect(formaterRetard(prete, le(2026, 12, 29, 10, 1))).toBe("En retard de 1 min");
  });

  it("traverse minuit et l'année", () => {
    const veille = { ...retrait, dateRetrait: "2026-12-31", heureRetrait: "23:59" };
    expect(formaterRetard(veille, le(2027, 1, 1, 0, 1))).toBe("En retard de 2 min");
  });
});

describe("repartirLignes", () => {
  const de = (categorie) => produits.filter((p) => p.categorie === categorie).map((p) => p.nom);
  const P = de("pains");
  const G = de("patisseries");
  // « P » un pain, « G » un gâteau : la quantité donne le rang, pour vérifier l'ordre.
  const lignes = (motif) =>
    [...motif].map((c, i) => ({
      nomProduit: (c === "G" ? G : P)[i % 3],
      quantite: i + 1,
      prixUnitaire: 2,
    }));
  const rangs = ({ visibles }) => visibles.map(({ quantite }) => quantite);

  it.each([0, 1, 7, 8])("%i produits : tous affichés, pas de dépliage", (n) => {
    for (const categorie of ["tout", "patisseries"]) {
      const r = repartirLignes(lignes("P".repeat(n)), categorie);
      expect(r).toMatchObject({ cachees: 0, repliable: false });
      expect(r.visibles).toHaveLength(n);
    }
  });

  it("9 produits sans filtre : les 6 premiers, 3 cachés", () => {
    const r = repartirLignes(lignes("PGPGPGPGP"));
    expect(rangs(r)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(r).toMatchObject({ cachees: 3, horsCategorie: 0, repliable: true });
    expect(r.visibles.every((l) => !l.horsFiltre)).toBe(true);
  });

  it("catégorie en fin de commande : affichée, complétée jusqu'à 6, ordre gardé", () => {
    const r = repartirLignes(lignes("PPPPPPPPGPG"), "patisseries");
    expect(rangs(r)).toEqual([1, 2, 3, 4, 9, 11]);
    expect(r.visibles.map((l) => l.horsFiltre)).toEqual([true, true, true, true, false, false]);
    expect(r).toMatchObject({ cachees: 5, horsCategorie: 9, repliable: true });
  });

  it.each([
    [5, 6],
    [6, 6],
    [7, 7],
    [12, 12],
  ])("%i produits de la catégorie sur 15 : %i affichés", (dedans, affiches) => {
    const r = repartirLignes(lignes("P".repeat(15 - dedans) + "G".repeat(dedans)), "patisseries");
    expect(r.visibles).toHaveLength(affiches);
    expect(r.visibles.filter((l) => !l.horsFiltre)).toHaveLength(dedans);
    expect(r.cachees).toBe(15 - affiches);
    expect(r.horsCategorie).toBe(15 - dedans);
  });

  it("un seul produit caché", () => {
    const r = repartirLignes(lignes("PGGGGGGGG"), "patisseries");
    expect(r).toMatchObject({ cachees: 1, horsCategorie: 1, repliable: true });
    expect(rangs(r)).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("toute la commande dans la catégorie : rien à replier", () => {
    const r = repartirLignes(lignes("G".repeat(30)), "patisseries");
    expect(r).toMatchObject({ cachees: 0, horsCategorie: 0, repliable: false });
  });

  it("aucun produit de la catégorie : les 6 premiers", () => {
    const r = repartirLignes(lignes("P".repeat(10)), "traiteur");
    expect(rangs(r)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(r).toMatchObject({ cachees: 4, horsCategorie: 10 });
  });

  it("déplié : tout, dans l'ordre ; repliable reste vrai et le compte hors catégorie exact", () => {
    const r = repartirLignes(lignes("PPPPPPPPGPG"), "patisseries", true);
    expect(rangs(r)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(r).toMatchObject({ cachees: 0, horsCategorie: 9, repliable: true });
  });

  it("lignes identiques : aucune perdue ni doublée", () => {
    const doubles = Array.from({ length: 10 }, () => ({ nomProduit: G[0], quantite: 1 }));
    expect(repartirLignes(doubles, "patisseries").visibles).toHaveLength(10);
    expect(repartirLignes(doubles).visibles).toHaveLength(6);
  });

  it("produit sorti du catalogue : nom enregistré, hors de toute catégorie", () => {
    const ancienne = [{ nomProduit: "ancien biscuit", quantite: 500, prixUnitaire: 1 }];
    expect(repartirLignes(ancienne).visibles[0]).toMatchObject({
      libelle: "ancien biscuit",
      horsFiltre: false,
    });
    for (const { valeur } of categories.filter(({ valeur }) => valeur !== "tout")) {
      expect(repartirLignes(ancienne, valeur).horsCategorie).toBe(1);
    }
  });

  it("filtrer ne modifie pas les lignes enregistrées", () => {
    const entree = Object.freeze(lignes("PGPGPGPGPG").map(Object.freeze));
    const avant = JSON.stringify(entree);
    repartirLignes(entree, "patisseries");
    repartirLignes(entree, "patisseries", true);
    expect(JSON.stringify(entree)).toBe(avant);
  });
});

describe("presentationsLabo", () => {
  it("présente chaque bloc du labo, retrouvé par son titre", () => {
    const titres = repartirCommandesLabo([], "", "tout").map(({ titre }) => titre);
    expect(Object.keys(presentationsLabo)).toEqual(titres);
  });
});
