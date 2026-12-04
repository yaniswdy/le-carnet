const produits = [
    {nom: "baguette", categorie: "pains", prix: 1.10, disponibilite: "permanent", dateDebut: null, dateFin: null},
    {nom: "baltik", categorie: "pains", prix: 3.15, disponibilite: "permanent", dateDebut: null, dateFin: null},
    {nom: "sarrasin", categorie: "pains", prix: 4.80, disponibilite: "week-end", dateDebut: null, dateFin: null},

    {nom: "croissant", categorie: "viennoiseries", prix: 1.40, disponibilite: "permanent", dateDebut: null, dateFin: null},
    {nom: "pain au chocolat", categorie: "viennoiseries", prix: 1.50, disponibilite: "permanent", dateDebut: null, dateFin: null},
    {nom: "palmier", categorie: "viennoiseries", prix: 3.05, disponibilite: "permanent", dateDebut: null, dateFin: null},

    {nom: "egg muffin", categorie: "traiteur", prix: 3.60, disponibilite: "permanent", dateDebut: null, dateFin: null},
    {nom: "hot dog", categorie: "traiteur", prix: 5.50, disponibilite: "ephemere", dateDebut: null, dateFin: null},
    {nom: "wrap poulet", categorie: "traiteur", prix: 5.20, disponibilite: "permanent", dateDebut: null, dateFin: null},

    {nom: "royal", categorie: "patisseries", prix: 5.20, disponibilite: "permanent", dateDebut: null, dateFin: null},
    {nom: "millefeuille", categorie: "patisseries", prix: 3.80, disponibilite: "permanent", dateDebut: null, dateFin: null},
    {nom: "ecrin caramel", categorie: "patisseries", prix: 4.60, disponibilite: "saison", dateDebut: "2026-10-01", dateFin: "2027-01-01"}
]

const listeCatalogue = document.getElementById("catalogue-prod")
produits.forEach(produit => {
    const li = document.createElement("li")
    li.textContent = `${produit.nom}  ${produit.prix.toFixed(2)}€`
    listeCatalogue.appendChild(li)
})
