import { describe, expect, test } from "vitest";
import { calculerTotal, verifierCommande } from "./regles";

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
