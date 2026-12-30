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

Les six lots sont terminés.

Catalogue complet, dernière évolution de la V1, en trois lots :

1. 90 références à l'unité, calculs en centimes, anciens produits lisibles (terminé)
2. Vente au poids : 14 références, saisie en grammes, seuil de 48 h, recherche élargie aux catégories (terminé)
3. Finitions : raccourci clavier « Aller à la commande », confort avec 104 références sur ordinateur, tablette et mobile, non-régression globale

À vérifier après le déploiement (voir `essais-telephone.md`) :

- Vrai téléphone : clavier virtuel, calendrier déroulant, lien d'appel, retour Android sur une fenêtre
- Vrai Safari, sur iPhone ou Mac
- Lecteur d'écran, surtout l'annonce après la fermeture d'une fenêtre

Limites connues, acceptées pour la V1 :

- Focus perdu une fois après une rotation, cause inconnue, non reproduit
- Téléphone en paysage : l'annonce recouvre des boutons du labo pendant 5 secondes, sauf si on la ferme
- Remarque sur mobile : champ en partie caché par le clavier jusqu'à la première lettre tapée
- Après un changement de catégorie au labo, un clic immédiat à l'ancienne place d'un bon touche le nouveau bon affiché
- Bouton « précédent » du navigateur : commandes conservées, saisie en cours perdue
- Rotation : le catalogue peut revenir en haut de la liste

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
