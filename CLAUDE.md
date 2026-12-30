# Appli Commandes Boulangerie

## Contexte
Appli web de prise de commandes pour une boulangerie, projet principal de mon CV pour une alternance en L3 MIAGE. C'est une simulation : je tranche les règles métier.
Réservée aux employés : ni espace client, ni commande en ligne, ni site marchand.
Cahier des charges : docs/cahier-des-charges.pdf (docs/roadmap.md est prioritaire, sa V2 remplace celle du PDF).

## Façon de travailler
- Tu écris le code. Je décide, je teste et je valide.
- Propose un plan court avant chaque fonctionnalité, puis code-la.
- Une fonctionnalité à la fois, sur sa propre branche, avec des commits clairs.
- Vérifie que l'appli se lance et que les tests passent avant de dire que c'est fini.
- Code simple et lisible, pas de dépendance inutile.
- À la fin, résume en quelques lignes ce que tu as fait et pourquoi.
- Réponds en français, court et direct.

## Travail multi-agents
- L'agent principal planifie, répartit, vérifie et m'explique. Agents : developpeur, testeur, reviewer.
- Petite retouche sans règle métier : l'agent principal la fait seul.
- Fonctionnalité : plan validé → developpeur → testeur et reviewer en parallèle → corrections → ma validation.
- Un fichier = un seul agent à la fois. Les `*.test.js` appartiennent au testeur, le reste du code au developpeur.
- Chaque brief contient : objectif, règles métier utiles, fichiers autorisés, critères de fin.
- Deux cycles de correction maximum. Si des tests échouent encore, le lot n'est pas terminé : on m'en parle.
- Aucun commit, push ou fusion sans mon accord explicite, même si un skill le demande.
- Ne pas utiliser les agents génériques de Superpowers (subagent-driven-development) : ils doublonnent les nôtres.
- « Terminé » = tests et build passés, parcours joué dans le navigateur, relecture sans point bloquant.
- Résumé final : choix techniques, alternatives écartées, questions possibles en entretien.

## Règles métier tranchées
- Chaque changement de statut est réservé à un rôle : vendeur ou pâtissier. Retirée, Refusée et Annulée sont définitifs.
- Un refus exige un motif non vide. Une annulation exige une confirmation et reste possible de Reçue à Prête.
- Délai de 48 h : un produit marqué `commande48h` (toute pâtisserie de plus de 6 parts), ou 3 kg cumulés de pains au poids dans la commande. Ni les brioches au poids ni les produits à l'unité ne comptent.
- Vente au poids : grammes entiers, de 50 g à 10 kg par référence. Un nouvel ajout remplace le poids, sans cumul.
- Une ligne au poids s'enregistre avec `quantite: 1`, le montant dans `prixUnitaire`, et `poids` et `prixKilo` à part : jamais de grammes dans `quantite`.
- Commande à payer : « Encaisser et remettre » la passe en Payée et Retirée. Pas de vrai système de paiement.
- Reporté : plafond du matin, modification d'une commande existante.

## Restriction temporaire (jusqu'au backend)
- Un seul onglet actif par navigateur, grâce à un verrou Web Locks dans app/page.js : localStorage peut être lu périmé quand deux onglets écrivent, ce qui perdait des commandes.
- Un onglet en attente n'affiche qu'un message et ne modifie rien. Il relit la sauvegarde avant d'autoriser les actions.
- Sans Web Locks : message d'incompatibilité, aucune action possible.
- Ne pas remettre deux onglets actifs avant que la base de données gère les modifications simultanées.

## Roadmap (objectif : 5 janvier 2027)
1. Passer l'appli JS actuelle sous Next.js, règles métier dans regles.js
2. Vue comptoir : catalogue, saisie, statuts, recherche
3. Vue labo : accepter, refuser, en préparation, prête
4. Sauvegarde localStorage
5. Tests Vitest et déploiement Vercel
6. Design « Le Carnet », en six lots (docs/roadmap.md)
7. README
Ensuite : V2, gestion interne et full-stack, détaillée dans docs/roadmap.md. Ne rien en coder avant accord.
