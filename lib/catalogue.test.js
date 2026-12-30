import { afterEach, describe, expect, test, vi } from "vitest";
import { augmenterQuantite, diminuerQuantite, etatProduit, rechercherProduits } from "./catalogue";
import { produits } from "./produits";
import { estQuantiteValide, QUANTITE_MAX } from "./regles";

const p = (nom) => produits.find((produit) => produit.nom === nom);
const noms = (liste) => liste.map((produit) => produit.nom);
// Produit fictif : aucun produit du catalogue n'a plus de saison à cheval sur deux années.
const aCheval = {
  libelle: "Saison à cheval",
  disponibilite: "saison",
  dateDebut: "2026-10-01",
  dateFin: "2027-01-01",
  disponible: true,
  commande48h: false,
};

describe("rechercherProduits", () => {
  test("sans recherche : tout le catalogue, dans l'ordre", () => {
    expect(rechercherProduits(produits)).toEqual(produits);
    expect(rechercherProduits(produits, "   ")).toEqual(produits);
  });

  test.each([
    "eclair cafe",
    "Éclair Café",
    "ÉCLAIR CAFÉ",
    "cafe eclair",
    "  café    éclair  ",
    "écl caf",
    "cafe\u00a0eclair",
    "E\u0301clair caf",
  ])("trouve l'éclair au café avec %j", (saisie) => {
    expect(noms(rechercherProduits(produits, saisie))).toEqual(["eclair-cafe"]);
  });

  test("exige tous les mots", () => {
    expect(rechercherProduits(produits, "caramel croissant")).toEqual([]);
    expect(rechercherProduits(produits, "zzz")).toEqual([]);
  });

  test("combine recherche et catégorie", () => {
    expect(noms(rechercherProduits(produits, "pain", "viennoiseries"))).toEqual([
      "pain au chocolat",
      "pain-raisins",
      "pain-suisse",
      "pain-chocolat-amandes",
    ]);
    expect(rechercherProduits(produits, "baguette", "patisseries")).toEqual([]);
    expect(noms(rechercherProduits(produits, "", "pains"))).toEqual([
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
    ]);
  });

  test("ne modifie pas la liste reçue", () => {
    const copie = structuredClone(produits);
    rechercherProduits(produits, "royal", "patisseries");
    expect(produits).toEqual(copie);
  });
});

describe("etatProduit", () => {
  afterEach(() => vi.useRealTimers());
  const trouver = (nom) => (nom === "à cheval" ? aCheval : p(nom));
  const bloque = (nom, date, aujourdhui) => etatProduit(trouver(nom), date, aujourdhui).bloque;

  test.each([
    // produit, date de retrait, bloqué (aujourd'hui fixé avant les deux saisons)
    ["à cheval", "2026-09-30", true],
    ["à cheval", "2026-10-01", false],
    ["à cheval", "2026-10-02", false],
    ["à cheval", "2026-12-31", false],
    ["à cheval", "2027-01-01", false],
    ["à cheval", "2027-01-02", true],
    ["galette-rois-4-parts", "2026-12-31", true],
    ["galette-rois-4-parts", "2027-01-01", false],
    ["galette-rois-4-parts", "2027-01-02", false],
    ["galette-rois-4-parts", "2027-01-30", false],
    ["galette-rois-4-parts", "2027-01-31", false],
    ["galette-rois-4-parts", "2027-02-01", true],
  ])("retrait : %s le %s, bloqué = %s", (nom, date, attendu) => {
    const etat = etatProduit(trouver(nom), date, "2026-09-01");
    expect(etat.bloque).toBe(attendu);
    if (attendu) expect(etat.note).toBe("Hors saison à cette date");
  });

  test.each([
    ["à cheval", "2026-12-31", false],
    ["à cheval", "2027-01-01", false],
    ["à cheval", "2027-01-02", true],
    ["galette-rois-4-parts", "2027-01-30", false],
    ["galette-rois-4-parts", "2027-01-31", false],
    ["galette-rois-4-parts", "2027-02-01", true],
  ])("aujourd'hui : %s au %s, saison terminée = %s, même sans date", (nom, jour, terminee) => {
    const etat = etatProduit(trouver(nom), "", jour);
    expect(etat.bloque).toBe(terminee);
    expect(etat.note === "Saison terminée").toBe(terminee);
  });

  test("avant le début de saison, la précommande reste possible et la période est annoncée", () => {
    for (const jour of ["2026-12-30", "2026-12-31"]) {
      expect(etatProduit(p("galette-rois-4-parts"), "", jour)).toEqual({
        bloque: false,
        note: "Du 1er au 31 janvier",
      });
      expect(bloque("galette-rois-4-parts", "2027-01-01", jour)).toBe(false);
    }
    for (const jour of ["2027-01-01", "2027-01-02"]) {
      expect(etatProduit(p("galette-rois-4-parts"), "", jour).note).toBe("Jusqu'au 31 janvier");
    }
    expect(etatProduit(aCheval, "", "2026-09-30").note).toBe("Du 1er octobre au 1er janvier");
    expect(etatProduit(aCheval, "", "2026-10-01").note).toBe("Jusqu'au 1er janvier");
  });

  test("« Saison terminée » l'emporte sur une date de retrait pourtant dans la saison", () => {
    expect(etatProduit(aCheval, "2026-12-31", "2027-01-02")).toEqual({
      bloque: true,
      note: "Saison terminée",
    });
  });

  test.each([
    ["2026-12-04", true], // vendredi
    ["2026-12-05", false],
    ["2026-12-06", false],
    ["2026-12-07", true], // lundi
    ["2027-01-01", true], // vendredi
    ["2027-01-02", false], // samedi
  ])("week-end : sarrasin le %s, bloqué = %s", (date, attendu) => {
    expect(etatProduit(p("sarrasin"), date, "2026-12-01")).toEqual({
      bloque: attendu,
      note: attendu ? "Seulement le week-end" : "Week-end",
    });
  });

  test.each(["", "0002-12-07", "0020-12-07", "0202-12-07"])(
    "la date vide ou incomplète %j ne grise rien",
    (date) => {
      for (const produit of produits.filter((produit) => produit.disponible)) {
        expect(etatProduit(produit, date, "2026-12-01").bloque).toBe(false);
      }
    },
  );

  test("le délai de 48 h ne grise jamais", () => {
    for (const date of ["", "2026-12-01", "2026-12-02"]) {
      expect(etatProduit(p("royal-10-parts"), date, "2026-12-01")).toEqual({
        bloque: false,
        note: "48 h à l'avance",
      });
    }
  });

  test("un produit indisponible reste bloqué quelle que soit la date", () => {
    for (const date of ["", "2026-12-05"]) {
      expect(etatProduit(p("hot dog"), date, "2026-12-01")).toEqual({
        bloque: true,
        note: "Indisponible",
      });
    }
  });

  test.each([
    ["2027-01-01T00:00:00", false],
    ["2027-01-01T23:59:59", false],
    ["2027-01-02T00:00:00", true],
  ])("sans date fournie, le jour courant est le jour local : %s", (instant, terminee) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(instant));
    expect(etatProduit(aCheval, "").bloque).toBe(terminee);
  });
});

describe("quantités du panier", () => {
  test.each([
    [1, 2],
    [498, 499],
    [499, QUANTITE_MAX],
    [500, 500],
    [501, 501],
    ["", 1],
    ["7", 8],
  ])("augmenter %j donne %j", (avant, apres) => {
    expect(augmenterQuantite(avant)).toBe(apres);
  });

  test.each([
    [501, 500],
    [500, 499],
    [2, 1],
    [1, 1],
    [0, 0],
    ["", ""],
  ])("diminuer %j donne %j", (avant, apres) => {
    expect(diminuerQuantite(avant)).toBe(apres);
  });

  test.each([1.5, 2.5, 499.5, -1])("une saisie invalide (%j) ne devient pas valide", (saisie) => {
    expect(estQuantiteValide(augmenterQuantite(saisie))).toBe(false);
    expect(estQuantiteValide(diminuerQuantite(saisie))).toBe(false);
  });

  test("600 ajouts successifs s'arrêtent à 500", () => {
    let quantite = 1;
    for (let i = 0; i < 600; i++) quantite = augmenterQuantite(quantite);
    expect(quantite).toBe(QUANTITE_MAX);
  });
});
