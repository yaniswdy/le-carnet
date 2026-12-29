# Roadmap

L'application est réservée aux employés de la boulangerie. Elle remplace le carnet papier et améliore la coordination interne. Aucun espace client, aucune commande en ligne et aucun site marchand ne sont prévus.

Ce document remplace la V2 décrite dans `cahier-des-charges.pdf`.

## V1 : remplacer le carnet

Objectif : 5 janvier 2027. Étapes suivies dans `CLAUDE.md`. L'étape 6, le design « Le Carnet », est découpée en six lots, un par branche :

1. Styles, polices, en-tête, écrans d'accès et avertissements
2. Fenêtres à la place de `prompt`, `confirm` et `alert`, focus et annonces
3. Comptoir, nouvelle commande : catalogue, recherche, dates, panier, formulaire
4. Comptoir, commandes : liste, groupes, détail, remise
5. Laboratoire : bons, colonnes, filtres, retards
6. Tablette, mobile, clavier, relecture finale

À vérifier au lot 6, d'après les limites relevées :

- Deux barres de défilement sous 560 px de haut
- Icône de l'onglet, absente du dossier de design
- Firefox, Safari, vrai téléphone et clavier virtuel
- Lecteur d'écran réel, zoom à 200 % et contrastes mesurés
- Retour à la page par les boutons précédent et suivant du navigateur
- Choix d'une date dans le calendrier déroulant, à la souris et au doigt
- Fenêtres : lecture de l'annonce après leur fermeture, retour Android, clavier virtuel ouvert
- Écran de moins de 560 px de haut (téléphone en paysage, zoom à 200 %) : barre « Voir la commande » et boutons du bas du détail visibles
- Écran de 320 px de large : en-tête et onglets sans débordement
- Clavier, sur grand écran : atteindre le détail d'une commande sans traverser toute la liste
- Changement d'orientation ou de largeur avec un détail ouvert : focus conservé
- Annonce qui masque le total du détail pendant 5 secondes, vers 641 px de large
- Lien d'appel du téléphone sur un vrai appareil
- Après minuit, produit dont la saison vient de finir encore cliquable jusqu'à la prochaine action
- Messages des règles : nom interne affiché (« ecrin caramel ») au lieu du libellé
- Labo, changement d'orientation ou de largeur : focus conservé
- Labo, « Tout afficher » qui disparaît pendant une actualisation : focus conservé
- Labo sur un téléphone en paysage : en-tête trop haut, presque aucun bon visible
- Labo, bon déplié replié après un passage au comptoir
- Labo, retard qui apparaît dans les onglets : liste décalée de 7 px
- Labo, clic volontaire juste après un défilement et une actualisation : ignoré, avec un message

Décisions prises pour ces lots :

- Un champ `libelle` sert à afficher les produits. Leur `nom` reste l'identifiant des commandes enregistrées.
- Les libellés et l'ordre des catégories sont corrigés, pas leurs valeurs internes.
- Au labo, un bouton « Aujourd'hui » ramène au jour courant.
- Le titre des fenêtres contient le numéro de commande, avec le nom du client en dessous.

## V2 : gestion interne et architecture full-stack

Rien de cette partie n'est commencé.

### Organisation réelle

| Service | Lieu |
| --- | --- |
| Boulangerie | Rez-de-chaussée, derrière le comptoir |
| Viennoiseries | Étage |
| Pâtisserie | Étage |
| Traiteur | Étage |

Une personne différente s'occupe de chaque service. Le vendeur récupère les produits, constitue la commande et la remet au client.

### Socle technique

- TypeScript, PostgreSQL et Prisma
- Authentification et gestion des rôles
- Synchronisation de plusieurs postes de travail, qui lèvera la restriction à un seul onglet

### Catalogue

- Interface du gérant pour administrer le catalogue

### Production par service

- Quatre services de production : boulangerie, viennoiseries, pâtisserie et traiteur
- Validation et préparation indépendantes par service, avec un numéro de commande commun
- Statut global déterminé par l'avancement des services

### Planning et remise

- Planning journalier de production : quantités regroupées par produit, date, service et heure de retrait
- Distinction entre quantités prévisionnelles et quantités définitives
- Répartition des produits fabriqués entre les commandes
- Checklist de rassemblement au comptoir avant la remise au client

### Règles à trancher avant de coder

- Statut global quand un service refuse sa partie et que les autres l'acceptent
- Moment où une quantité prévisionnelle devient définitive
- Priorité entre les commandes si la production ne suffit pas

## Reporté, sans version fixée

- Plafond de commandes du matin
- Modification d'une commande existante
