import { describe, expect, test } from "vitest";
import { formaterQuantite } from "./affichage";
import { rechercherProduits } from "./catalogue";
import { produits } from "./produits";
import {
  appliquerChangementStatut,
  calculerMontantPoids,
  calculerTotal,
  creerLignePoids,
  estLigneValide,
  estPoidsValide,
  verifierCommande,
} from "./regles";
import { CLE, enregistrer, lireSauvegarde, relire, sessionVide } from "./sauvegarde";

// Attentes dérivées des règles du brief. « Maintenant » est toujours injecté.
const maintenant = new Date("2026-12-01T10:00");
// 48 h pile : le 03/12 à 10:00.
const commander = (lignes, heure = "10:00", date = "2026-12-03") =>
  verifierCommande(lignes, date, heure, maintenant);
const court = (lignes) => commander(lignes, "09:59");
const pain = (poids, nom = "baltik-coupe") => creerLignePoids(nom, 12.5, poids);
const brioche = (poids) => creerLignePoids("brioche-nature-coupe", 15, poids);
const unite = (nomProduit, quantite, prixUnitaire = 1.4) => ({
  nomProduit,
  quantite,
  prixUnitaire,
});

describe("ligne au poids", () => {
  test("forme enregistrée : quantite 1, montant, poids exact, prix au kilo", () => {
    expect(creerLignePoids("baltik-coupe", 12.5, 350)).toStrictEqual({
      nomProduit: "baltik-coupe",
      quantite: 1,
      prixUnitaire: 4.38,
      poids: 350,
      prixKilo: 12.5,
    });
  });

  test.each([
    [350, 12.5, 4.38], // 4,375 : demi-centime vers le haut
    [50, 12.5, 0.63], // 0,625
    [250, 17.5, 4.38], // 4,375
    [349, 12.5, 4.36], // 4,3625
    [1000, 13, 13],
    [10_000, 17.5, 175],
    [50, 12, 0.6],
  ])("%i g à %f €/kg = %f €", (poids, prixKilo, montant) => {
    expect(calculerMontantPoids(poids, prixKilo)).toBe(montant);
  });

  test("tous les poids permis, à chaque prix du catalogue : arrondi au centime le plus proche", () => {
    const prix = new Set(produits.filter((p) => p.vente === "poids").map((p) => p.prix));
    const ecarts = [];
    for (const prixKilo of prix) {
      const centimesKilo = BigInt(Math.round(prixKilo * 100));
      for (let g = 50; g <= 10_000; g++) {
        const attendu = Number((BigInt(g) * centimesKilo + 500n) / 1000n) / 100;
        if (calculerMontantPoids(g, prixKilo) !== attendu) ecarts.push([g, prixKilo]);
      }
    }
    expect(ecarts).toEqual([]);
  });

  test.each([50, 51, 9999, 10_000])("%i g accepté", (poids) => {
    expect(estPoidsValide(poids)).toBe(true);
    expect(commander([brioche(poids)])).toBeNull();
  });

  test.each([49, 10_001, 0, -50, 50.5, 350.1, "", "350", NaN, Infinity, null, undefined])(
    "%j refusé",
    (poids) => {
      expect(estPoidsValide(poids)).toBe(false);
      expect(commander([{ ...brioche(350), poids }])).toEqual(expect.any(String));
    },
  );

  test("champ du panier vide : ligne invalide, commande refusée", () => {
    expect(estLigneValide(pain(""))).toBe(false);
    expect(commander([pain("")])).toMatch(/poids du produit Baltik à la coupe/);
  });

  test.each([
    ["grammes dans quantite", { ...pain(350), quantite: 350 }],
    ["quantite 2", { ...pain(350), quantite: 2 }],
    ["quantite 0", { ...pain(350), quantite: 0 }],
    ["montant différent d'un centime", { ...pain(350), prixUnitaire: 4.37 }],
    ["montant égal au prix au kilo", { ...pain(350), prixUnitaire: 12.5 }],
    ["poids sans prixKilo", { ...pain(350), prixKilo: undefined }],
    ["prixKilo sans poids", { ...pain(350), poids: undefined }],
    ["produit au poids saisi à l'unité", unite("baltik-coupe", 350, 12.5)],
    ["produit à l'unité saisi au poids", creerLignePoids("croissant", 1.4, 350)],
  ])("ligne incohérente refusée : %s", (_, ligne) => {
    expect(commander([ligne])).toEqual(expect.any(String));
  });

  test("total mixte : somme des montants arrondis, pas l'arrondi de la somme", () => {
    // 0,63 + 0,63 (et non 1,25) + 3 × 1,40
    const lignes = [pain(50), pain(50, "meule-noix-coupe"), unite("croissant", 3)];
    expect(calculerTotal(lignes)).toBe(5.46);
    expect(calculerTotal([pain(350), brioche(10_000), unite("baguette", 500, 1.1)])).toBe(704.38);
  });
});

describe("48 h et pains au poids", () => {
  const refus = /3 kg de pains au poids.*48 h/;

  test("2 999 g : sans délai ; 3 000 g : refusé à 47 h 59, accepté à 48 h pile", () => {
    expect(court([pain(2999)])).toBeNull();
    expect(court([pain(3000)])).toMatch(refus);
    expect(commander([pain(3000)])).toBeNull();
  });

  test("cumul de deux pains, quel que soit l'ordre des lignes", () => {
    expect(court([pain(1500), pain(1499, "baguette-campagne")])).toBeNull();
    const lignes = [pain(2950), pain(50, "baguette-campagne")];
    expect(court(lignes)).toMatch(refus);
    expect(court(lignes.toReversed())).toMatch(refus);
    expect(commander(lignes)).toBeNull();
  });

  test("les dix pains au poids comptent tous", () => {
    const pains = produits.filter((p) => p.vente === "poids" && p.categorie === "pains");
    expect(pains).toHaveLength(10);
    for (const { nom, prix } of pains) {
      expect(court([creerLignePoids(nom, prix, 3000)]), nom).toMatch(refus);
    }
  });

  test("ni les brioches au poids ni les produits à l'unité ne comptent", () => {
    expect(court([brioche(5000)])).toBeNull();
    const lignes = [pain(2999), brioche(10_000), unite("baguette", 500), unite("pain-mie", 500)];
    expect(court(lignes)).toBeNull();
  });
});

describe("formaterQuantite", () => {
  test.each([
    [pain(350), "350\u00a0g"],
    [pain(1250), "1\u00a0250\u00a0g"],
    [pain(10_000), "10\u00a0000\u00a0g"],
    [pain(50), "50\u00a0g"],
    [unite("croissant", 3), "3 ×"],
    [unite("croissant", 500), "500 ×"],
  ])("%o -> %s", (ligne, attendu) => {
    expect(formaterQuantite(ligne)).toBe(attendu);
  });
});

describe("sauvegarde des lignes au poids", () => {
  const commande = (lignes, champs) => ({
    numero: "0142",
    nomClient: "Client Fictif",
    telephoneClient: "0600000001",
    dateRetrait: "2027-01-05",
    heureRetrait: "09:30",
    reglement: "a-payer",
    statut: "recue",
    messagePatissier: null,
    remarque: "",
    total: calculerTotal(lignes),
    lignes,
    ...champs,
  });
  const texte = (commandes) => JSON.stringify({ version: 1, prochainNumero: 143, commandes });

  test.each([
    ["poids sans prixKilo", { prixKilo: undefined }],
    ["prixKilo sans poids", { poids: undefined }],
    ["poids nul", { poids: 0 }],
    ["poids négatif", { poids: -350 }],
    ["poids décimal", { poids: 350.5 }],
    ["poids en texte", { poids: "350" }],
    ["poids null", { poids: null }],
    ["prixKilo négatif", { prixKilo: -1 }],
    ["prixKilo null", { prixKilo: null }],
  ])("écarte la commande : %s", (_, champs) => {
    const lue = lireSauvegarde(texte([commande([{ ...pain(350), ...champs }])]));
    expect(lue).toMatchObject({ commandes: [], nombreEcartees: 1 });
  });

  // Prix au kilo ancien (9,90), produit sorti du catalogue et poids hors des bornes actuelles.
  const anciennes = [
    creerLignePoids("baltik-coupe", 9.9, 350),
    unite("croissant", 3),
    creerLignePoids("ancien-pain", 11, 12_000),
  ];

  test("relit, change le statut et réécrit sans rien changer aux lignes, dans l'ordre", () => {
    const donnees = new Map([[CLE, texte([commande(anciennes)])]]);
    const stockage = {
      getItem: (cle) => donnees.get(cle) ?? null,
      setItem: (cle, valeur) => donnees.set(cle, valeur),
    };
    const session = relire(sessionVide, stockage);
    expect(session.incident).toBeNull();
    const [lue] = session.commandes;
    expect(lue.lignes).toStrictEqual(anciennes);
    const acceptee = appliquerChangementStatut(lue, "acceptee", "patissier");
    enregistrer({ ...session, commandes: [acceptee] }, stockage);
    const [ecrite] = JSON.parse(donnees.get(CLE)).commandes;
    expect(ecrite.lignes).toStrictEqual(anciennes);
    expect(ecrite.lignes[0]).toMatchObject({ poids: 350, prixKilo: 9.9, prixUnitaire: 3.47 });
    expect(ecrite.total).toBe(calculerTotal(anciennes));
    expect(JSON.parse(donnees.get(CLE)).version).toBe(1);
  });
});

describe("recherche : libellé ou catégorie", () => {
  const noms = (saisie, categorie) =>
    rechercherProduits(produits, saisie, categorie).map((p) => p.nom);
  const de = (categorie) => produits.filter((p) => p.categorie === categorie).map((p) => p.nom);

  test.each(["viennoiseries", "VIENNOISERIE", "  viennoiserie  "])(
    "%j : toute la catégorie, mini-viennoiserie comprise",
    (saisie) => {
      expect(noms(saisie)).toEqual(de("viennoiseries"));
    },
  );

  test.each(["pâtisserie", "Patisseries", "PÂTISSERIE"])("%j : les 27 pâtisseries", (saisie) => {
    expect(noms(saisie)).toEqual(de("patisseries"));
  });

  test.each([
    ["traiteur wrap saumon", ["wrap-saumon"]],
    ["SAUMON wrap", ["wrap-saumon"]],
    ["saumon traiteur", ["wrap-saumon", "panini-saumon"]],
  ])("%j : mots répartis entre libellé et catégorie, ordre libre", (saisie, attendus) => {
    expect(noms(saisie)).toEqual(attendus);
  });

  test("la recherche par nom reste : accents, casse, plusieurs mots", () => {
    expect(noms("COUPE chocolat")).toEqual(["brioche-chocolat-coupe"]);
    expect(noms("bucheron coupe pains")).toEqual(["bucheron-coupe"]);
  });

  test("tous les mots sont exigés, et le filtre de catégorie reste appliqué", () => {
    expect(noms("traiteur croissant")).toEqual([]);
    expect(noms("viennoiseries", "pains")).toEqual([]);
  });
});
