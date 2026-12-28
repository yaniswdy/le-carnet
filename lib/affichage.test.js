import { describe, expect, it } from "vitest";
import { formaterJour, formaterMontant } from "./affichage";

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
