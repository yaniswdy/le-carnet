export const categories = [
  { valeur: "tout", libelle: "Tout" },
  { valeur: "pains", libelle: "Pains" },
  { valeur: "viennoiseries", libelle: "Viennoiseries" },
  { valeur: "patisseries", libelle: "Pâtisseries" },
  { valeur: "traiteur", libelle: "Traiteur" },
];

// Catalogue représentatif d'une vraie boulangerie. nom identifie le produit dans les commandes
// enregistrées : ne pas le modifier. libelle sert à l'affichage.
function produit(nom, libelle, categorie, prix, particularites) {
  return {
    nom,
    libelle,
    categorie,
    prix,
    disponibilite: "permanent",
    dateDebut: null,
    dateFin: null,
    disponible: true,
    commande48h: false,
    ...particularites,
  };
}

const saisonGalettes = {
  disponibilite: "saison",
  dateDebut: "2027-01-01",
  dateFin: "2027-01-31",
};

export const produits = [
  produit("baguette-tradition", "Baguette tradition", "pains", 1.4),
  produit("baguette-tradition-graines", "Baguette tradition aux graines", "pains", 1.7),
  produit("baguette", "Baguette normale", "pains", 1.1),
  produit("tourte-meule", "Tourte de meule", "pains", 6.2),
  produit("tourte-seigle", "Tourte de seigle", "pains", 6.2),
  produit("khorasan", "Khorasan", "pains", 6.65),
  produit("baltik", "Baltik", "pains", 3.15),
  produit("petit-epeautre", "Petit épeautre", "pains", 4.8),
  produit("petit-epeautre-graines", "Petit épeautre aux graines", "pains", 4.9),
  produit("petit-epeautre-fruits", "Petit épeautre aux fruits", "pains", 4.9),
  produit("sarrasin", "Sarrasin", "pains", 4.8, { disponibilite: "week-end" }),
  produit("chataigne", "Châtaigne", "pains", 4.9),
  produit("complet", "Complet", "pains", 3.8),
  produit("petit-bucheron", "Petit bûcheron", "pains", 3.8),
  produit("meule-bio-graines", "Meule bio aux graines", "pains", 3.8),
  produit("boule-champs", "Boule des champs", "pains", 3.15),
  produit("pave-tradition", "Pavé tradition", "pains", 1.8),
  produit("pain-sans-gluten", "Pain sans gluten", "pains", 4.1),
  produit("pain-sans-gluten-fruits-rouges", "Pain sans gluten aux fruits rouges", "pains", 4.1),
  produit("baguette-baltik", "Baguette Baltik", "pains", 2.6),
  produit("ficelle", "Ficelle", "pains", 0.65),
  produit("pain-mie", "Pain de mie", "pains", 3.5),

  produit("croissant", "Croissant", "viennoiseries", 1.4),
  produit("pain au chocolat", "Pain au chocolat", "viennoiseries", 1.5),
  produit("chausson-pommes", "Chausson aux pommes", "viennoiseries", 2.5),
  produit("pain-raisins", "Pain aux raisins", "viennoiseries", 2.8),
  produit("pain-suisse", "Pain suisse", "viennoiseries", 2.3),
  produit("palmier", "Palmier", "viennoiseries", 3.05),
  produit("croissant-amandes", "Croissant aux amandes", "viennoiseries", 2.15),
  produit("pain-chocolat-amandes", "Pain au chocolat aux amandes", "viennoiseries", 2.15),
  produit("briochette-nature", "Briochette nature", "viennoiseries", 2.4),
  produit("briochette-sucre", "Briochette au sucre", "viennoiseries", 2.4),
  produit("briochette-chocolat", "Briochette au chocolat", "viennoiseries", 2.65),
  produit("brownie", "Brownie", "viennoiseries", 2.9),
  produit("brookie", "Brookie", "viennoiseries", 3.1),
  produit("muffin-chocolat", "Muffin au chocolat", "viennoiseries", 2.95),
  produit("muffin-myrtilles", "Muffin aux myrtilles", "viennoiseries", 2.95),
  produit("cookie", "Cookie", "viennoiseries", 2.3),
  produit("brioche-5-parts", "Brioche 5 parts", "viennoiseries", 6.6),
  produit("cookie-garni", "Cookie garni", "viennoiseries", 3.1),
  produit("crookie", "Crookie", "viennoiseries", 3.1),
  produit("roule-caramel", "Roulé au caramel", "viennoiseries", 2.8),
  produit("madeleine", "Madeleine", "viennoiseries", 1.05),
  produit("chouquette", "Chouquette (pièce)", "viennoiseries", 0.35),
  produit("sac-10-chouquettes", "Sac de 10 chouquettes", "viennoiseries", 3.1),
  produit("mini-beignet", "Mini-beignet", "viennoiseries", 1.05),
  produit("lot-5-mini-beignets", "Lot de 5 mini-beignets", "viennoiseries", 5),
  produit("mini-viennoiserie", "Mini-viennoiserie", "viennoiseries", 0.95),
  produit("brioche-feuilletee", "Brioche feuilletée", "viennoiseries", 7.5),

  produit("royal", "Royal individuel", "patisseries", 5.2),
  produit("royal-4-parts", "Royal 4 parts", "patisseries", 33),
  produit("royal-6-parts", "Royal 6 parts", "patisseries", 44),
  produit("royal-10-parts", "Royal 10 parts", "patisseries", 52, { commande48h: true }),
  produit("galette-rois-4-parts", "Galette des rois 4 parts", "patisseries", 20, saisonGalettes),
  produit("galette-rois-6-parts", "Galette des rois 6 parts", "patisseries", 30, saisonGalettes),
  produit("part-galette-rois", "Part de galette des rois", "patisseries", 4.5, saisonGalettes),
  produit("citron-meringue-individuel", "Citron meringué individuel", "patisseries", 4.8),
  produit("citron-meringue-4-parts", "Citron meringué 4 parts", "patisseries", 25),
  produit("citron-meringue-6-parts", "Citron meringué 6 parts", "patisseries", 33),
  produit("eclair-chocolat", "Éclair au chocolat", "patisseries", 3.25),
  produit("eclair-cafe", "Éclair au café", "patisseries", 3.25),
  produit("eclair-nutella", "Éclair au Nutella", "patisseries", 3.8),
  produit("creme-brulee-individuelle", "Crème brûlée individuelle", "patisseries", 4.8),
  produit("creme-brulee-4-parts", "Crème brûlée 4 parts", "patisseries", 25),
  produit("tartelette-framboises", "Tartelette aux framboises", "patisseries", 5.1),
  produit("tarte-framboises-4-parts", "Tarte aux framboises 4 parts", "patisseries", 26),
  produit("tarte-framboises-6-parts", "Tarte aux framboises 6 parts", "patisseries", 33),
  produit("paris-brest-individuel", "Paris-Brest individuel", "patisseries", 4.8),
  produit("paris-brest-4-parts", "Paris-Brest 4 parts", "patisseries", 33),
  produit("paris-brest-6-parts", "Paris-Brest 6 parts", "patisseries", 44),
  produit("saint-honore-individuel", "Saint-Honoré individuel", "patisseries", 4.8),
  produit("saint-honore-4-parts", "Saint-Honoré 4 parts", "patisseries", 28),
  produit("saint-honore-6-parts", "Saint-Honoré 6 parts", "patisseries", 33),
  produit("part-tarte-fruits", "Part de tarte aux fruits", "patisseries", 3.6),
  produit("tarte-fruits-4-parts", "Tarte aux fruits 4 parts", "patisseries", 14.6),
  produit("tarte-fruits-6-parts", "Tarte aux fruits 6 parts", "patisseries", 21.6),

  produit("egg muffin", "Egg muffin", "traiteur", 3.6),
  produit("wrap-veggie", "Wrap veggie", "traiteur", 5.6),
  produit("wrap-saumon", "Wrap saumon", "traiteur", 5.6),
  produit("wrap poulet", "Wrap poulet", "traiteur", 5.2),
  produit("panini-poulet", "Panini poulet", "traiteur", 6),
  produit("panini-fromage", "Panini fromage", "traiteur", 6),
  produit("panini-saumon", "Panini saumon", "traiteur", 6.1),
  produit("panini-raclette", "Panini raclette", "traiteur", 6.2),
  produit("hot dog", "Hot dog", "traiteur", 5.5, { disponibilite: "ephemere", disponible: false }),
  produit("sandwich-crudites-poulet", "Sandwich crudités poulet", "traiteur", 5.25),
  produit("sandwich-crudites-thon", "Sandwich crudités thon", "traiteur", 5.25),
  produit("sandwich-crudites-jambon", "Sandwich crudités jambon", "traiteur", 5.25),
  produit("sandwich-jambon", "Sandwich jambon", "traiteur", 4.8),
  produit("sandwich-rosette", "Sandwich rosette", "traiteur", 4.8),
];

// Sortis du catalogue : ils ne se vendent plus, mais d'anciennes commandes les contiennent.
export const anciensProduits = [
  { nom: "millefeuille", libelle: "Millefeuille", categorie: "patisseries" },
  { nom: "ecrin caramel", libelle: "Écrin caramel", categorie: "patisseries" },
  { nom: "royal 8 parts", libelle: "Royal 8 parts", categorie: "patisseries" },
  { nom: "galette des rois", libelle: "Galette des rois", categorie: "patisseries" },
];

// Pour une commande enregistrée. Une nouvelle commande ne regarde que produits.
export function trouverProduit(nom) {
  return [...produits, ...anciensProduits].find((p) => p.nom === nom);
}
