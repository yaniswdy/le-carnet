const produits = [
    {nom: "baguette", categorie: "pains", prix: 1.1, disponibilite: "permanent", dateDebut: null, dateFin: null},
    {nom: "baltik", categorie: "pains", prix: 3.15, disponibilite: "permanent", dateDebut: null, dateFin: null},
    {nom: "sarrasin", categorie: "pains", prix: 4.8, disponibilite: "week-end", dateDebut: null, dateFin: null},

    {nom: "croissant", categorie: "viennoiseries", prix: 1.4, disponibilite: "permanent", dateDebut: null, dateFin: null},
    {nom: "pain au chocolat", categorie: "viennoiseries", prix: 1.5, disponibilite: "permanent", dateDebut: null, dateFin: null},
    {nom: "palmier", categorie: "viennoiseries", prix: 3.05, disponibilite: "permanent", dateDebut: null, dateFin: null},

    {nom: "egg muffin", categorie: "traiteur", prix: 3.6, disponibilite: "permanent", dateDebut: null, dateFin: null},
    {nom: "hot dog", categorie: "traiteur", prix: 5.5, disponibilite: "ephemere", dateDebut: null, dateFin: null},
    {nom: "wrap poulet", categorie: "traiteur", prix: 5.2, disponibilite: "permanent", dateDebut: null, dateFin: null},

    {nom: "royal", categorie: "patisseries", prix: 5.2, disponibilite: "permanent", dateDebut: null, dateFin: null},
    {nom: "millefeuille", categorie: "patisseries", prix: 3.8, disponibilite: "permanent", dateDebut: null, dateFin: null},
    {nom: "ecrin caramel", categorie: "patisseries", prix: 4.6, disponibilite: "saison", dateDebut: "2026-10-01", dateFin: "2027-01-01"}
]
let lignes = []
const ligneCommande = document.getElementById("lignes-commande")
function afficherLignes(){
    ligneCommande.innerHTML = ''
    lignes.forEach(produit => {
        const li = document.createElement("li")
        prixTotalProduit = produit.prixUnitaire * produit.quantite
        li.textContent = `${produit.nomProduit} x${produit.quantite} : ` + prixTotalProduit.toFixed(2)
        ligneCommande.appendChild(li)
    })
}
const listeCatalogue = document.getElementById("catalogue-prod")
function afficherProduits(liste){
    listeCatalogue.innerHTML = ''
    liste.forEach(produit => {
        const li = document.createElement("li")
        const boutonAjouter = document.createElement("button")
        boutonAjouter.textContent = "ajouter"
        boutonAjouter.addEventListener("click", () =>{
            const produitSelectionne = lignes.find(element => element.nomProduit === produit.nom)
            if (produitSelectionne){
                produitSelectionne.quantite += 1
            }else{
                lignes.push({nomProduit: produit.nom, quantite: 1, prixUnitaire: produit.prix})

            }
            afficherLignes()
        })
        li.textContent = `${produit.nom}  ${produit.prix.toFixed(2)}€`
        li.appendChild(boutonAjouter)
        listeCatalogue.appendChild(li)
    })
}

const btnPains = document.getElementById("btn-pains")
btnPains.addEventListener("click", () => {
    const pains = produits.filter(produit => produit.categorie === "pains")
    afficherProduits(pains)
})

const btnViennoiseries = document.getElementById("btn-viennoiseries")
btnViennoiseries.addEventListener("click", () => {
    const viennoiseries = produits.filter(produit => produit.categorie === "viennoiseries")
    afficherProduits(viennoiseries)
})

const btnTraiteur = document.getElementById("btn-traiteur")
btnTraiteur.addEventListener("click", () => {
    const traiteur = produits.filter(produit => produit.categorie === "traiteur")
    afficherProduits(traiteur)
})

const btnPatisseries = document.getElementById("btn-patisseries")
btnPatisseries.addEventListener("click", () => {
    const patisseries = produits.filter(produit => produit.categorie === "patisseries")
    afficherProduits(patisseries)
})

const btnTout = document.getElementById("btn-tout")
btnTout.addEventListener("click", () => {
    afficherProduits(produits)
})
afficherProduits(produits)
const commandes = []
const messageFormulaire = document.getElementById("message-formulaire")
const formulaire = document.getElementById("commande")
formulaire.addEventListener("submit", (event) => {
    event.preventDefault()
    if (lignes.length === 0){
        console.log("produit non selectionne.")
        messageFormulaire.textContent = 'Veuillez selectionner au moins un produit'
        formulaire.reset()
        return
    }
    console.log("formulaire envoye")
    const nomClient = document.getElementById("l-name").value
    const telephoneClient = document.getElementById("phone").value
    const dateRetrait = document.getElementById("date-ret").value
    const heureRetrait = document.getElementById("heure-ret").value
    const remarque = document.getElementById("message").value
    const reglement = document.querySelector('input[name="regle"]:checked').value
    const commande = {
        nomClient : nomClient,
        telephoneClient : telephoneClient,
        dateRetrait : dateRetrait,
        heureRetrait : heureRetrait,
        remarque : remarque,
        reglement : reglement,
        lignes: lignes,
        statut: "recue"
    }
    messageFormulaire.textContent = 'Votre commande a bien ete validee'
    commandes.push(commande)
    console.log(commandes)
    lignes = []
    afficherLignes()
    formulaire.reset()
})
