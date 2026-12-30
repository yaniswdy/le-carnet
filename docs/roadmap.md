# Feuille de route

Le Carnet est réservé aux employés de la boulangerie. Aucun espace client, aucune commande en ligne et aucun site marchand ne sont prévus.

## Limites connues de la V1

- Données dans un seul navigateur (`localStorage`), un seul onglet actif et aucun compte
- Vrai téléphone, vrai Safari et lecteur d'écran non testés
- Bouton « précédent » du navigateur : les commandes sont conservées, la saisie en cours est perdue
- Clavier : pas de raccourci du panier vers la recherche ; sous Firefox, le titre d'un rayon peut couvrir une partie d'un produit
- Rotation de l'écran : le catalogue peut revenir en haut de la liste ; une perte de focus a été vue une fois, sans être reproduite
- Mobile : le clavier cache une partie du champ « Remarque » jusqu'à la première lettre tapée
- Téléphone en paysage : liste du panier étroite, et annonces qui recouvrent des boutons du laboratoire pendant 5 secondes
- Écran de 320 px : un long nom de client peut être coupé au milieu d'un mot
- Un second clic au même endroit est ignoré pendant une demi-seconde après la fermeture d'une fenêtre (protection contre les doubles clics)
- Laboratoire : juste après un changement de catégorie, un clic peut toucher la commande qui vient de prendre la place d'une autre
- Une page encore ouverte sur une version antérieure à la vente au poids affiche le bon montant, sans le poids

## V2 : gestion interne et architecture full-stack

Rien de cette partie n'est commencé.

### Socle technique

- TypeScript, PostgreSQL et Prisma
- Authentification, avec des rôles contrôlés côté serveur
- Synchronisation de plusieurs postes, qui lèvera la limite à un seul onglet

### Espace gérant

- Ajout, modification et archivage des produits, sans perdre l'historique des commandes
- Prix, catégorie, vente à l'unité ou au kilogramme
- Disponibilité, périodes de saison et délais de commande

### Fiches produits pour les employés

- Photo, description, ingrédients et farines utilisées, allergènes vérifiés, conservation, dégustation et accompagnements
- Consultation pendant une prise de commande, sans perdre la saisie en cours

### Production par service

- Boulangerie, viennoiseries, pâtisserie et traiteur valident et préparent chacun leur partie
- Un numéro de commande commun, et un statut global déduit de l'avancement des services

### Planning et remise

- Quantités à produire regroupées par produit, date, service et heure de retrait
- Distinction entre quantités prévisionnelles et définitives
- Répartition des produits fabriqués entre les commandes
- Liste de contrôle au comptoir avant la remise au client

### À décider avant de coder

- Statut global quand un seul service refuse sa partie
- Moment où une quantité prévisionnelle devient définitive
- Priorité entre les commandes si la production ne suffit pas

## Sans version fixée

- Plafond de commandes du matin
- Modification d'une commande existante
