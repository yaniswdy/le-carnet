import { describe, expect, test } from "vitest";
import { repartirLignes } from "./affichage";
import { etatProduit, rechercherProduits } from "./catalogue";
import { anciensProduits, produits, trouverProduit } from "./produits";
import { calculerTotal, repartirCommandesLabo, verifierCommande } from "./regles";
import { relire, sessionVide, CLE } from "./sauvegarde";

// Libellé, prix, catégorie. Recopié de la liste fournie, jamais déduit du code testé.
const attendus = [
  ["Baguette tradition", 1.4, "pains"],
  ["Baguette tradition aux graines", 1.7, "pains"],
  ["Baguette normale", 1.1, "pains"],
  ["Tourte de meule", 6.2, "pains"],
  ["Tourte de seigle", 6.2, "pains"],
  ["Khorasan", 6.65, "pains"],
  ["Baltik", 3.15, "pains"],
  ["Petit épeautre", 4.8, "pains"],
  ["Petit épeautre aux graines", 4.9, "pains"],
  ["Petit épeautre aux fruits", 4.9, "pains"],
  ["Sarrasin", 4.8, "pains"],
  ["Châtaigne", 4.9, "pains"],
  ["Complet", 3.8, "pains"],
  ["Petit bûcheron", 3.8, "pains"],
  ["Meule bio aux graines", 3.8, "pains"],
  ["Boule des champs", 3.15, "pains"],
  ["Pavé tradition", 1.8, "pains"],
  ["Pain sans gluten", 4.1, "pains"],
  ["Pain sans gluten aux fruits rouges", 4.1, "pains"],
  ["Baguette Baltik", 2.6, "pains"],
  ["Ficelle", 0.65, "pains"],
  ["Pain de mie", 3.5, "pains"],
  ["Baltik à la coupe", 12.5, "pains", "poids"],
  ["Bûcheron à la coupe", 13, "pains", "poids"],
  ["Meule aux noix à la coupe", 12.5, "pains", "poids"],
  ["Meule aux trois fruits à la coupe", 13, "pains", "poids"],
  ["Meule aux figues à la coupe", 14, "pains", "poids"],
  ["Pain des champs à la coupe", 12, "pains", "poids"],
  ["Pain complet à la coupe", 12.5, "pains", "poids"],
  ["Meule au levain à la coupe", 12.5, "pains", "poids"],
  ["Baguette complète", 12.5, "pains", "poids"],
  ["Baguette campagne", 12.5, "pains", "poids"],
  ["Croissant", 1.4, "viennoiseries"],
  ["Pain au chocolat", 1.5, "viennoiseries"],
  ["Chausson aux pommes", 2.5, "viennoiseries"],
  ["Pain aux raisins", 2.8, "viennoiseries"],
  ["Pain suisse", 2.3, "viennoiseries"],
  ["Palmier", 3.05, "viennoiseries"],
  ["Croissant aux amandes", 2.15, "viennoiseries"],
  ["Pain au chocolat aux amandes", 2.15, "viennoiseries"],
  ["Briochette nature", 2.4, "viennoiseries"],
  ["Briochette au sucre", 2.4, "viennoiseries"],
  ["Briochette au chocolat", 2.65, "viennoiseries"],
  ["Brownie", 2.9, "viennoiseries"],
  ["Brookie", 3.1, "viennoiseries"],
  ["Muffin au chocolat", 2.95, "viennoiseries"],
  ["Muffin aux myrtilles", 2.95, "viennoiseries"],
  ["Cookie", 2.3, "viennoiseries"],
  ["Brioche 5 parts", 6.6, "viennoiseries"],
  ["Cookie garni", 3.1, "viennoiseries"],
  ["Crookie", 3.1, "viennoiseries"],
  ["Roulé au caramel", 2.8, "viennoiseries"],
  ["Madeleine", 1.05, "viennoiseries"],
  ["Chouquette (pièce)", 0.35, "viennoiseries"],
  ["Sac de 10 chouquettes", 3.1, "viennoiseries"],
  ["Mini-beignet", 1.05, "viennoiseries"],
  ["Lot de 5 mini-beignets", 5, "viennoiseries"],
  ["Mini-viennoiserie", 0.95, "viennoiseries"],
  ["Brioche feuilletée", 7.5, "viennoiseries"],
  ["Brioche nature à la coupe", 15, "viennoiseries", "poids"],
  ["Brioche aux pralines à la coupe", 17.5, "viennoiseries", "poids"],
  ["Brioche au sucre à la coupe", 17.5, "viennoiseries", "poids"],
  ["Brioche au chocolat à la coupe", 16, "viennoiseries", "poids"],
  ["Royal individuel", 5.2, "patisseries"],
  ["Royal 4 parts", 33, "patisseries"],
  ["Royal 6 parts", 44, "patisseries"],
  ["Royal 10 parts", 52, "patisseries"],
  ["Galette des rois 4 parts", 20, "patisseries"],
  ["Galette des rois 6 parts", 30, "patisseries"],
  ["Part de galette des rois", 4.5, "patisseries"],
  ["Citron meringué individuel", 4.8, "patisseries"],
  ["Citron meringué 4 parts", 25, "patisseries"],
  ["Citron meringué 6 parts", 33, "patisseries"],
  ["Éclair au chocolat", 3.25, "patisseries"],
  ["Éclair au café", 3.25, "patisseries"],
  ["Éclair au Nutella", 3.8, "patisseries"],
  ["Crème brûlée individuelle", 4.8, "patisseries"],
  ["Crème brûlée 4 parts", 25, "patisseries"],
  ["Tartelette aux framboises", 5.1, "patisseries"],
  ["Tarte aux framboises 4 parts", 26, "patisseries"],
  ["Tarte aux framboises 6 parts", 33, "patisseries"],
  ["Paris-Brest individuel", 4.8, "patisseries"],
  ["Paris-Brest 4 parts", 33, "patisseries"],
  ["Paris-Brest 6 parts", 44, "patisseries"],
  ["Saint-Honoré individuel", 4.8, "patisseries"],
  ["Saint-Honoré 4 parts", 28, "patisseries"],
  ["Saint-Honoré 6 parts", 33, "patisseries"],
  ["Part de tarte aux fruits", 3.6, "patisseries"],
  ["Tarte aux fruits 4 parts", 14.6, "patisseries"],
  ["Tarte aux fruits 6 parts", 21.6, "patisseries"],
  ["Egg muffin", 3.6, "traiteur"],
  ["Wrap veggie", 5.6, "traiteur"],
  ["Wrap saumon", 5.6, "traiteur"],
  ["Wrap poulet", 5.2, "traiteur"],
  ["Panini poulet", 6, "traiteur"],
  ["Panini fromage", 6, "traiteur"],
  ["Panini saumon", 6.1, "traiteur"],
  ["Panini raclette", 6.2, "traiteur"],
  ["Hot dog", 5.5, "traiteur"],
  ["Sandwich crudités poulet", 5.25, "traiteur"],
  ["Sandwich crudités thon", 5.25, "traiteur"],
  ["Sandwich crudités jambon", 5.25, "traiteur"],
  ["Sandwich jambon", 4.8, "traiteur"],
  ["Sandwich rosette", 4.8, "traiteur"],
];
const galettes = [
  "Galette des rois 4 parts",
  "Galette des rois 6 parts",
  "Part de galette des rois",
];
const maintenant = new Date("2026-12-01T10:00");
const parLibelle = (libelle) => produits.find((p) => p.libelle === libelle);
const lignesDe = (noms, quantite = 1) =>
  noms.map((nomProduit) => ({ nomProduit, quantite, prixUnitaire: 1 }));

describe("catalogue", () => {
  test("104 produits : 32 pains, 31 viennoiseries, 27 pâtisseries, 14 traiteur", () => {
    const compte = {};
    for (const { categorie } of produits) compte[categorie] = (compte[categorie] ?? 0) + 1;
    expect(compte).toEqual({ pains: 32, viennoiseries: 31, patisseries: 27, traiteur: 14 });
    expect(produits).toHaveLength(104);
    expect(new Set(produits.map((p) => p.libelle)).size).toBe(104);
    expect(produits.filter((p) => p.vente === "unite")).toHaveLength(90);
    expect(produits.filter((p) => p.vente === "poids")).toHaveLength(14);
  });

  test("libellés, prix, catégories et mode de vente du brief, dans l'ordre", () => {
    expect(produits.map((p) => [p.libelle, p.prix, p.categorie, p.vente])).toEqual(
      attendus.map(([libelle, prix, categorie, vente = "unite"]) => [
        libelle,
        prix,
        categorie,
        vente,
      ]),
    );
  });

  test("seuls sarrasin, galettes, royal 10 parts et hot dog sortent du cas courant", () => {
    const courant = {
      disponibilite: "permanent",
      dateDebut: null,
      dateFin: null,
      disponible: true,
      commande48h: false,
    };
    const ecarts = {};
    for (const produit of produits) {
      const ecart = Object.entries(courant).filter(([champ, v]) => produit[champ] !== v);
      if (ecart.length) {
        ecarts[produit.libelle] = Object.fromEntries(ecart.map(([c]) => [c, produit[c]]));
      }
    }
    const saison = { disponibilite: "saison", dateDebut: "2027-01-01", dateFin: "2027-01-31" };
    expect(ecarts).toEqual({
      Sarrasin: { disponibilite: "week-end" },
      "Royal 10 parts": { commande48h: true },
      ...Object.fromEntries(galettes.map((g) => [g, saison])),
      "Hot dog": { disponibilite: "ephemere", disponible: false },
    });
  });

  test("48 h : toute pâtisserie annoncée à plus de 6 parts, et elle seule", () => {
    const grandes = produits.filter(
      (p) => p.categorie === "patisseries" && Number(/(\d+) parts/.exec(p.libelle)?.[1]) > 6,
    );
    expect(grandes.map((p) => p.libelle)).toEqual(["Royal 10 parts"]);
    expect(produits.filter((p) => p.commande48h)).toEqual(grandes);
  });
});

describe("délai et saison sur le catalogue réel", () => {
  // Retrait une minute après « maintenant » : le délai le plus court possible.
  const tout = (lignes) => verifierCommande(lignes, "2026-12-01", "10:01", maintenant);
  const noms = (categorie) =>
    produits.filter((p) => p.categorie === categorie && p.vente === "unite").map((p) => p.nom);
  // Ligne au poids cohérente à 10 € le kilo.
  const pesee = (nomProduit, poids) => [
    { nomProduit, quantite: 1, prixUnitaire: poids / 100, poids, prixKilo: 10 },
  ];

  test("500 baguettes, et 500 de chaque pain, sans délai", () => {
    expect(tout(lignesDe(["baguette"], 500))).toBeNull();
    const semaine = noms("pains").filter((nom) => nom !== "sarrasin");
    expect(semaine).toHaveLength(21);
    expect(tout(lignesDe(semaine, 500))).toBeNull();
  });

  test("chaque produit vendable hors royal 10 parts part sans délai : 500, 2 999 g ou 10 kg", () => {
    for (const produit of produits) {
      if (!produit.disponible || produit.commande48h) continue;
      if (produit.disponibilite !== "permanent") continue;
      const lignes =
        produit.vente === "poids"
          ? pesee(produit.nom, produit.categorie === "pains" ? 2999 : 10_000)
          : lignesDe([produit.nom], 500);
      expect(tout(lignes), produit.nom).toBeNull();
    }
  });

  test("royal 10 parts parmi d'autres lignes : 47 h 59 refusé, 48 h accepté", () => {
    const lignes = lignesDe(["baguette", "croissant", "royal-10-parts"], 30);
    const a = (heure) => verifierCommande(lignes, "2026-12-03", heure, maintenant);
    expect(a("09:59")).toBe(
      "Le produit Royal 10 parts doit être commandé au moins 48 h à l'avance",
    );
    expect(a("10:00")).toBeNull();
  });

  test.each(galettes)("%s : du 1er au 31 janvier 2027, bornes incluses", (libelle) => {
    const { nom } = parLibelle(libelle);
    const le = (date) => verifierCommande(lignesDe([nom]), date, "10:00", maintenant);
    expect(le("2026-12-31")).toBe(`Le produit ${libelle} est indisponible hors saison`);
    expect(le("2027-01-01")).toBeNull();
    expect(le("2027-01-31")).toBeNull();
    expect(le("2027-02-01")).toBe(`Le produit ${libelle} est indisponible hors saison`);
    expect(etatProduit(parLibelle(libelle), "", "2027-02-01").bloque).toBe(true);
  });
});

describe("anciens produits", () => {
  const anciens = [
    ["millefeuille", "Millefeuille"],
    ["ecrin caramel", "Écrin caramel"],
    ["royal 8 parts", "Royal 8 parts"],
    ["galette des rois", "Galette des rois"],
  ];

  test.each(anciens)("%s : refusé dans une nouvelle commande", (nom) => {
    for (const date of ["2026-12-20", "2027-01-15"]) {
      expect(verifierCommande(lignesDe([nom]), date, "10:00", maintenant)).toBe(
        `Le produit ${nom} n'est pas au catalogue`,
      );
    }
    expect(produits.some((p) => p.nom === nom)).toBe(false);
  });

  test.each(anciens)("%s : garde libellé et filtre Pâtisseries du labo", (nom, libelle) => {
    expect(trouverProduit(nom)).toEqual({ nom, libelle, categorie: "patisseries" });
    const lignes = lignesDe([nom]);
    expect(repartirLignes(lignes, "patisseries").visibles).toEqual([
      { ...lignes[0], libelle, horsFiltre: false },
    ]);
    const commande = {
      numero: "0142",
      statut: "confirmee",
      dateRetrait: "2027-01-05",
      heureRetrait: "10:00",
      lignes,
    };
    const visibles = (categorie) =>
      repartirCommandesLabo([commande], "", categorie, maintenant).flatMap((b) => b.commandes);
    expect(visibles("patisseries")).toEqual([commande]);
    expect(visibles("pains")).toEqual([]);
  });

  test("anciens et actuels n'ont aucun identifiant commun", () => {
    const tous = [...produits, ...anciensProduits].map((p) => p.nom);
    expect(new Set(tous).size).toBe(108);
  });

  // Les 14 produits de la version précédente, à leurs prix d'alors.
  const ancienCatalogue = [
    ["baguette", 1.1],
    ["baltik", 3.15],
    ["sarrasin", 4.8],
    ["croissant", 1.4],
    ["pain au chocolat", 1.5],
    ["palmier", 3.05],
    ["egg muffin", 3.6],
    ["hot dog", 5.5],
    ["wrap poulet", 5.2],
    ["royal", 5.2],
    ["millefeuille", 3.8],
    ["ecrin caramel", 4.6],
    ["royal 8 parts", 32],
    ["galette des rois", 18],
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

  test("ancienne sauvegarde relue sans perte : lignes, prix et totaux inchangés", () => {
    const commandes = statuts.map((statut, i) => ({
      numero: `0${142 + i}`,
      nomClient: "Client Fictif",
      telephoneClient: "0600000001",
      dateRetrait: "2027-01-05",
      heureRetrait: "09:30",
      reglement: "a-payer",
      statut,
      messagePatissier: null,
      remarque: "",
      // Volontairement différent de la somme des lignes : le total n'est jamais recalculé.
      total: 999.99,
      lignes: ancienCatalogue.map(([nomProduit, prixUnitaire]) => ({
        nomProduit,
        quantite: 25,
        prixUnitaire,
      })),
    }));
    const texte = JSON.stringify({ version: 1, prochainNumero: 150, commandes });
    const ecritures = [];
    const stockage = {
      getItem: (cle) => (cle === CLE ? texte : null),
      setItem: (cle) => ecritures.push(cle),
    };
    const session = relire(sessionVide, stockage);
    expect(session.commandes).toEqual(commandes);
    expect(session.incident).toBeNull();
    expect(ecritures).toEqual([]);
    expect(ancienCatalogue.every(([nom]) => trouverProduit(nom))).toBe(true);
  });
});

describe("calculerTotal au centime près", () => {
  const total = (...paires) =>
    calculerTotal(paires.map(([quantite, prixUnitaire]) => ({ quantite, prixUnitaire })));

  test.each([
    ["panier vide", [], 0],
    ["3 × 0,35", [[3, 0.35]], 1.05],
    [
      "0,1 + 0,2",
      [
        [1, 0.1],
        [1, 0.2],
      ],
      0.3,
    ],
    ["500 × 0,35", [[500, 0.35]], 175],
    ["500 × 6,65", [[500, 6.65]], 3325],
    [
      "3 × 1,1 + 3 × 0,65",
      [
        [3, 1.1],
        [3, 0.65],
      ],
      5.25,
    ],
    ["1000 lignes à 0,1", Array(1000).fill([1, 0.1]), 100],
  ])("%s", (_nom, paires, attendu) => {
    expect(total(...paires)).toBe(attendu);
  });

  test("500 unités de chacun des 90 produits à l'unité : somme exacte en centimes", () => {
    const unites = attendus.filter(([, , , vente]) => !vente);
    expect(unites).toHaveLength(90);
    const centimes = unites.reduce((s, [, prix]) => s + Math.round(prix * 100) * 500, 0);
    expect(total(...unites.map(([, prix]) => [500, prix]))).toBe(centimes / 100);
  });
});

describe("recherche sur les libellés réels", () => {
  const libelles = (saisie, categorie) =>
    rechercherProduits(produits, saisie, categorie).map((p) => p.libelle);

  test.each([
    ["paris brest 6", ["Paris-Brest 6 parts"]],
    ["brest paris individuel", ["Paris-Brest individuel"]],
    ["saint honore 4", ["Saint-Honoré 4 parts"]],
    ["SAINT-HONORÉ INDIV", ["Saint-Honoré individuel"]],
    ["mini beignet", ["Mini-beignet", "Lot de 5 mini-beignets"]],
    ["petit epeautre fruits", ["Petit épeautre aux fruits"]],
    ["creme brulee", ["Crème brûlée individuelle", "Crème brûlée 4 parts"]],
    ["chataigne", ["Châtaigne"]],
    ["pave", ["Pavé tradition"]],
    ["(piece)", ["Chouquette (pièce)"]],
    ["rouges gluten", ["Pain sans gluten aux fruits rouges"]],
    ["millefeuille", []],
    ["ecrin", []],
    ["royal 8", []],
  ])("%j", (saisie, attendu) => {
    expect(libelles(saisie)).toEqual(attendu);
  });

  test("chaque libellé complet retrouve au moins son produit", () => {
    for (const [libelle, , categorie] of attendus) {
      expect(libelles(libelle, categorie), libelle).toContain(libelle);
    }
  });
});
