# JOURNAL DE BORD

## 04/12/2026 - ETAPE 0 ET 1: mise en place et donnees du catalogue

### fait:
- creation du depot github avec github desktop, projet ouvert dans webstrom
- creation des fichier index.html styles.css, script.js et JOURNAL.md
- catalogue de vrai 12 produit de la boutique en tableau d'objets
- affichage des 12 produits dans une liste < ul> avec creatElement + appendchlid
- prix formates avec toFixed(2) et le symbole euro
- 5 boutons (Tout, Pains, Viennoiseries, Traiteur, Pâtisseries) avec addEventListener
- Une seule fonction afficherProduits(liste) qui vide puis affiche la liste reçue
- Formulaire HTML (nom, téléphone, date, heure, remarque, règlement) avec label/for, required, fieldset/legend
- Au submit : lecture des champs, création d'un objet commande (statut "recue"), ajout au tableau commandes
## 07/12/2026 – Étape 4b : produits et quantités dans la commande

**Fait :**
- Bouton « Ajouter » sur chaque produit (createElement + appendChild dans le li)
- Tableau lignes : { nomProduit, prixUnitaire, quantite } ; si le produit y est déjà → quantite + 1
- afficherLignes() : affiche « croissant x3 : 4.20€ », appelée à chaque ajout
- Au submit : lignes ajoutées à l'objet commande, blocage si aucun produit (message dans un <p>)
- Après enregistrement : lignes = [], afficherLignes(), formulaire.reset()

**Appris :**
- Closure : chaque écouteur créé dans le forEach garde « son » produit
- find renvoie le 1er élément trouvé (le même objet, pas une copie) ou undefined
- truthy / falsy : un objet est vrai dans un if, undefined est faux
- Vider la liste avant de la redessiner : le tableau est la source de vérité, l'écran n'en est que le reflet
- const interdit de remplacer la valeur (lignes = []) mais pas de modifier (push) → let
- Redéclarer une variable avec const dans une fonction en crée une nouvelle qui cache l'autre
- return anticipé : vérifier d'abord, et arrêter la fonction si c'est invalide
- form.reset() vide les champs du formulaire

**En mes mots :** (pourquoi la 1re commande garde ses croissants après lignes = [] ?)

**Prochaine étape :** afficher la liste des commandes enregistrées
