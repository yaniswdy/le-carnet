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
## 08/12/2026 – Étape 5 : liste des commandes

**Fait :**
- Numéro automatique : compteur prochainNumero (let, global), toString().padStart(4, "0") → "0142"
- Total : lignes.reduce((somme, ligne) => somme + ligne.quantite * ligne.prixUnitaire, 0)
- afficherCommandes() : numéro, client, retrait, total, statut, Payée / À payer

**Appris :**
- Un nombre ne peut pas commencer par 0 → le numéro est une chaîne
- reduce renvoie un résultat (ne modifie rien) ; le 0 = valeur de départ de l'accumulateur
- Nombres à virgule imprécis (1.4 * 2 + 1.1) → plus tard, prix en centimes
- toFixed renvoie une chaîne → on stocke des nombres, on formate seulement à l'affichage
- Condition ternaire : condition ? valeurA : valeurB
- En cas d'erreur de saisie, ne pas faire reset() : on garde ce que le vendeur a tapé

**En mes mots :** (pourquoi lignes = [] ne vide pas la 1re commande ?)

**Prochaine étape :** 6 – règles métier (dates, 48 h, disponibilité)
## 25/12/2026 – Roadmap 1 : passage à Next.js

**Fait :**
- Appli HTML/JS réécrite avec Next.js et des composants React (Catalogue, FormulaireCommande, ListeCommandes)
- Règles métier isolées dans lib/regles.js : date passée, week-end, saison, total
- Premiers tests Vitest (6)

## 26/12/2026 – Roadmap 2, lot A : statuts des commandes

**Fait :**
- Organisation multi-agents : un développeur, un testeur et un relecteur en lecture seule
- 11 changements de statut autorisés, chacun réservé au vendeur ou au pâtissier ; Retirée, Refusée et Annulée sont définitifs
- Refus avec motif obligatoire, conservé et visible au comptoir et au labo
- Annulation avec confirmation, possible de Reçue à Prête
- « Encaisser et remettre » : la commande à payer passe en Payée et Retirée
- Liste affichée deux fois : comptoir et labo (bloc minimal, la vraie vue labo est l'étape 3)

**Choix techniques :**
- Machine à états : une table { de, vers, role } plutôt que des if → une seule source pour les boutons et les contrôles
- Comparaison avec === : un rôle ou un statut inconnu est refusé sans cas particulier
- Fonctions pures : appliquerChangementStatut renvoie une nouvelle commande, sans modifier l'ancienne → testable sans React
- Règle vérifiée même si le bouton est masqué : l'affichage guide, la règle protège les données
- prompt, confirm et alert natifs pour l'instant, à remplacer à l'étape Design

**Tests :**
- Vitest : 167 tests, dont les 128 combinaisons (8 statuts de départ x 8 d'arrivée x 2 rôles) : 11 autorisées, 117 interdites
- Rôles et statuts inconnus, motifs vides, règlement ; une transition interdite ne modifie aucune donnée
- 8 erreurs introduites exprès dans une copie du code : toutes détectées
- Navigateur : parcours complet, refus, annulation, paiement, sans erreur de l'appli dans la console

**Limites :**
- Pas de connexion ni de serveur : le rôle organise l'écran, ce n'est pas une sécurité
- Les commandes disparaissent au rechargement de la page (localStorage à l'étape 4)
- Composants React vérifiés dans le navigateur, sans test automatique
- Changement de statut non annoncé aux lecteurs d'écran (étape Design)
- Reportés : plafond du matin, modification d'une commande existante

**En mes mots :** (pourquoi vérifier la transition alors que le bouton interdit n'est pas affiché ?)

**Prochaine étape :** lot B – saisie (quantités, total, délai de 48 h, produit indisponible)

## 27/12/2026 – Roadmap 2, lot B : saisie des commandes

**Fait :**
- Quantités : boutons − et +, saisie au clavier, bouton Retirer, total de la commande
- Quantité entière de 1 à 500 par produit ; si elle est invalide, une indication remplace le montant et le total, sans effacer la saisie
- Délai de 48 h à partir de 20 pains au total, ou pour un produit marqué commande48h ; 48 h pile est accepté
- Nom obligatoire ; téléphone au format 06… ou +33, enregistré sur 10 chiffres
- Produit indisponible visible mais désactivé au catalogue, et refusé aussi par la règle métier
- Nouveaux produits : royal 8 parts (48 h) et galette des rois (du 2 au 31 janvier 2027). Prix et disponibilités fictifs

**Choix techniques :**
- SEUIL_PAINS, DELAI_HEURES et QUANTITE_MAX en haut de lib/regles.js : un seul endroit à modifier
- estQuantiteValide sert à la fois à l'affichage et à la validation → la règle n'est pas recopiée dans le composant
- Date « maintenant » passée en paramètre → les tests donnent le même résultat quel que soit le jour
- 48 h calculées en millisecondes → durée juste même au changement d'heure
- JavaScript transforme le 30 février en 2 mars : on compare le jour obtenu au jour saisi
- Le navigateur aide à la saisie, mais c'est la règle métier qui décide

**Tests :**
- Vitest : 242 tests, dont 75 pour ce lot (19/20 pains, 47 h 59/48 h, 500/501, téléphones, dates impossibles, disponibilités)
- 26 erreurs introduites exprès dans une copie du code, toutes détectées ; une avait d'abord échappé aux tests, un cas a été ajouté
- Navigateur : saisie conservée après chaque type d'erreur, quantités invalides, non-régression complète du lot A

**Limites :**
- La disponibilité se change dans le code : pas d'écran gérant
- Le plafond de 500 et le seuil de 20 pains sont provisoires
- La touche Entrée dans le champ quantité enregistre la commande si tout est rempli (comportement standard)
- Composants React sans test automatique, essayés dans un seul navigateur, sans lecteur d'écran réel

**En mes mots :** (pourquoi passer « maintenant » en paramètre plutôt que lire l'heure dans la fonction ?)

**Prochaine étape :** lot C – recherche et retrait

## 28/12/2026 – Roadmap 2, lot C : recherche et retrait

**Fait :**
- Recherche au comptoir par numéro, nom ou téléphone, dans toutes les commandes quel que soit leur statut
- Accents et majuscules ignorés ; téléphone accepté avec espaces, points, tirets ou +33
- Numéro exact en premier, même sans les zéros du début : « 142 » et « 0142 » donnent la commande 0142
- Tri par date puis heure de retrait, au comptoir et au labo
- Sans recherche : Retirées et Annulées masquées, Refusées visibles (le client doit être rappelé)
- Produits, quantités, remarque et règlement affichés dans les deux listes ; téléphone au comptoir seulement
- Message de confirmation avec le numéro après le retrait d'une commande

**Choix techniques :**
- État dérivé : la liste affichée est recalculée à partir des commandes et de la recherche → rien n'est stocké en double
- filter crée un nouveau tableau avant sort, qui trie sur place → l'état React n'est pas modifié
- includes plutôt qu'une expression régulière construite avec la saisie → « ( » ou « * » ne provoquent pas d'erreur
- normalize("NFD") sépare la lettre de son accent, qu'on retire ensuite
- padStart complète la saisie avec des zéros avant de la comparer au numéro
- changerStatut renvoie true ou false → la confirmation ne s'affiche que si le retrait a vraiment eu lieu

**Tests :**
- Vitest : 293 tests, dont 51 pour ce lot (statuts, formats de recherche, caractères spéciaux, ordre, numéro exact)
- 23 erreurs introduites exprès dans une copie du code : toutes détectées
- Navigateur : recherche, retrait avec et sans recherche, non-régression des lots A et B

**Limites :**
- La confirmation reste affichée jusqu'à la prochaine action de statut du vendeur
- « +33 » ou « 0 » seuls trouvent toutes les commandes ; « leboeuf » ne trouve pas « Lebœuf »
- Une remarque sur plusieurs lignes s'affiche sur une seule
- Le téléphone est masqué au labo, mais pas protégé : il faudrait un serveur et une connexion

**En mes mots :** (pourquoi copier le tableau avant de le trier ?)

**Prochaine étape :** étape 3 – vue laboratoire

## 28/12/2026 – Roadmap 3 : vue laboratoire

**Fait :**
- Deux vues sur une page : « Comptoir » et « Labo (N à valider) », avec un compteur toujours à jour
- Quatre blocs au labo : À valider, En attente de confirmation, À préparer, Prêtes
- Filtres par jour (aujourd'hui par défaut) et par catégorie ; « À valider » n'est jamais filtré
- Commandes en retard signalées et toujours affichées, quels que soient les filtres
- Message facultatif à l'acceptation, conservé jusqu'à la fin et visible dans les deux vues
- Une commande non confirmée ne peut pas être mise en préparation
- L'écran du labo s'actualise seul toutes les 15 secondes (retards, changement de jour)

**Choix techniques :**
- Comptoir masqué avec hidden, pas démonté → React garde le panier et les champs saisis
- Compteur calculé à partir des commandes, sans état en plus → il ne peut pas être faux
- Page générée au build : le labo n'est créé qu'à son ouverture, pour calculer la date dans le navigateur (hydratation)
- jourLocal plutôt que toISOString, qui donne le jour UTC (faux autour de minuit)
- setInterval dans un useEffect, arrêté en quittant le labo → les minuteries ne s'accumulent pas
- Affichage d'une commande dans un seul composant (Commande.js), partagé par les deux vues

**Tests :**
- Vitest : 333 tests, dont 40 pour cette étape, identiques sous trois fuseaux horaires
- 18 erreurs introduites exprès dans une copie du code : toutes détectées
- Navigateur : saisie conservée au changement de vue, compteur, retards et minuit avec une horloge simulée, non-régression des lots A, B et C
- Défaut trouvé et corrigé : une commande qui passait en retard sur un écran laissé ouvert n'était pas signalée

**Limites :**
- Les filtres du labo reviennent à leur valeur par défaut à chaque ouverture
- Une fenêtre de message ouverte suspend l'actualisation, un onglet en arrière-plan la ralentit
- Minuterie vérifiée dans le navigateur, sans test automatique
- Sans serveur, deux appareils ne partagent pas les commandes

**À revoir pendant les tests finaux (étapes 2 et 3) :**
- Lecteur d'écran, mobile, autres navigateurs, grand nombre de commandes
- Tests automatiques des composants React et de la minuterie
- Changement de statut non annoncé au labo et focus clavier perdu
- Recherche : « œ », apostrophe courbe, « +33 » ou « 0 » seuls
- Remarque sur plusieurs lignes affichée sur une seule

**En mes mots :** (pourquoi masquer le comptoir plutôt que le retirer de la page ?)

**Prochaine étape :** étape 4 – sauvegarde avec localStorage

## 28/12/2026 – Roadmap 4 : sauvegarde avec localStorage

**Fait :**
- Commandes conservées après fermeture et réouverture : numéro, statut, règlement, message du pâtissier
- Prochain numéro sauvegardé : il ne redescend pas, même si une commande est écartée
- Sauvegarde abîmée : original copié à part, commandes valides gardées, message affiché ; si la copie échoue, l'original n'est jamais réécrit
- Stockage plein ou bloqué : l'appli continue, prévient et réessaie à chaque modification
- Deux onglets synchronisés, par exemple le comptoir dans l'un et le labo dans l'autre

**Choix techniques :**
- Une donnée relue n'est pas fiable : chaque champ est contrôlé, comme une saisie
- Relire la sauvegarde avant chaque modification → on part de la version la plus récente, pas de celle affichée
- Ne rien réécrire en réponse à l'événement storage, sauf pour réparer → un onglet n'efface pas le travail de l'autre
- En cas de conflit après un échec d'écriture : bloquer et prévenir plutôt que fusionner, ce qui serait complexe
- Lecture après le montage : localStorage n'existe pas pendant le build
- Stockage passé en paramètre → les tests simulent des pannes sans navigateur
- Numéro de version dans la sauvegarde, pour faire évoluer le format

**Tests :**
- Vitest : 426 tests, dont 93 pour cette étape (données fictives) ; 24 erreurs introduites exprès, toutes détectées
- Navigateur : 8 statuts identiques après réouverture, cycle complet dans deux onglets, stockage réellement plein, non-régression des étapes 2 et 3
- Défauts trouvés et corrigés : relecture périmée après une fenêtre prompt dans Chrome (attente de 50 ms), onglet en échec qui écrasait les commandes de l'autre

**Limites (localStorage est provisoire, avant le backend) :**
- Deux modifications au même instant dans deux onglets : la dernière écriture gagne ; les 50 ms réduisent le risque sans l'éliminer
- Onglet bloqué : ses nouvelles commandes n'existent qu'à l'écran, leurs numéros peuvent resservir après rechargement
- Sauvegarde effacée à la main avec deux onglets ouverts : le second doit être rechargé
- Sauvegarde totalement illisible : la numérotation repart de 0142 si le prochain numéro n'est plus lisible
- Copies de secours sans bouton pour les restaurer
- Noms et téléphones en clair, sur un seul navigateur
- À revoir pendant les tests finaux : Firefox, Safari, mobile

**En mes mots :** (pourquoi contrôler des données que l'appli a elle-même enregistrées ?)

**Prochaine étape :** étape 5 – tests finaux et déploiement Vercel

## 28/12/2026 – Roadmap 5 : tests finaux et onglet unique

**Fait :**
- Tests sur trois moteurs de navigateur : Chrome, Firefox et WebKit, en taille ordinateur et mobile
- Un seul onglet actif à la fois ; les autres affichent « déjà ouverte » et prennent le relais automatiquement (remplace la synchronisation entre onglets de l'étape 4)
- Navigateur sans Web Locks : message d'incompatibilité, aucune action possible
- Mention « Démonstration » en haut de la page
- Recherche : « leboeuf » trouve « Lebœuf », apostrophes droite et courbe équivalentes

**Choix techniques :**
- Verrou Web Locks gardé pendant toute la vie de l'onglet → aucun autre onglet ne peut modifier les commandes
- Verrou à chaque écriture écarté : environ 30 ajouts perdus sur 600, car localStorage peut être lu périmé
- IndexedDB écarté : 0 perte, mais une réécriture que le backend remplacerait
- En cas de doute, l'appli bloque les actions plutôt que de risquer une perte
- Page quittée mais gardée en mémoire par le navigateur : elle rend le verrou, puis se recharge au retour
- Double clic : un clic qui suit de moins d'une demi-seconde un changement de statut est ignoré, car un autre bouton a pu prendre la même place (sinon, la commande suivante pouvait être encaissée)

**Tests :**
- Vitest : 438 tests ; le verrou, lui, n'est vérifié que dans le navigateur
- Fermeture, rechargement, trois onglets, plantage (Chrome), prompt ouvert, sauvegarde abîmée : aucune perte sur la version finale
- Défauts trouvés et corrigés : nom et téléphone dans l'URL si l'envoi précédait le chargement, liste périmée à la reprise sous WebKit, verrou gardé par une page quittée dans Chrome, second clic d'un double clic déclenchant un autre bouton
- Double clic : 48 essais à la souris et au tactile simulé, 40 échecs avant la correction, aucun après

**Limites :**
- Restriction temporaire à un onglet, jusqu'au backend : pas de comptoir et de labo côte à côte
- WebKit : à la reprise, la liste peut rester périmée environ 0,1 s avant de se corriger seule
- Recharger l'onglet actif pendant qu'un autre attend donne la main à l'autre
- Double clic : correction vérifiée dans Chrome seulement ; un changement volontaire moins d'une demi-seconde après le précédent est ignoré
- WebKit sous Windows n'est ni Safari ni un appareil Apple : iPhone, Mac, vrai téléphone et lecteur d'écran non testés

**Reporté au design :**
- Boutons petits et collés sur mobile, focus clavier perdu et changements de statut non annoncés
- Remarque sur plusieurs lignes, icône et titre de l'onglet, commande future acceptée masquée par le filtre du jour

**En mes mots :** (pourquoi un verrou à chaque écriture ne suffisait-il pas ?)

**Prochaine étape :** étape 6 – design, puis publication sur Vercel

## 28/12/2026 – Roadmap 6, lot 1 : socle du design « Le Carnet »

**Fait :**
- Styles et polices du design intégrés dans styles/, avec les licences des polices
- En-tête : nom, boutons Comptoir et Labo, pastille du nombre de commandes à valider, mention « Démonstration » sur tous les écrans
- Écrans d'accès : ouverture, application déjà ouverte, navigateur incompatible
- Bandeaux pour l'incident et pour la sauvegarde, visibles ensemble si besoin
- V2 redéfinie dans docs/roadmap.md : gestion interne, sans espace client ni commande en ligne

**Choix techniques :**
- Couleurs, espaces et polices dans des variables CSS → un seul endroit à modifier
- @container plutôt que @media → la mise en page dépend de la largeur de l'appli, pas de celle de l'écran
- Polices hébergées dans le projet → aucun appel à un service extérieur ; next/font écarté, car inutile ici
- Zones role="status" toujours présentes, même vides → un lecteur d'écran annonce le texte qui y arrive
- Règles, sauvegarde et composants des vues non modifiés → ce lot ne change que la présentation

**Tests :**
- Vitest : les 438 tests existants passent, aucun ajouté car aucune règle ne change
- Navigateur (Chromium) : parcours complet, refus, annulation, second onglet, trois avertissements, clavier
- Commandes enregistrées avant ce lot : numéros et prix d'origine conservés, dans les huit statuts
- De 1440 à 390 px : pas de défilement horizontal

**Limites :**
- Catalogue, formulaire et listes gardent leur disposition brute jusqu'aux lots 3 à 5
- À revoir au lot 6 : deux barres de défilement sous 560 px de haut, icône de l'onglet, Firefox, Safari, vrai téléphone, lecteur d'écran, zoom à 200 %, contrastes, retour arrière du navigateur

**En mes mots :** (pourquoi une zone d'annonce doit-elle exister avant son texte ?)

**Prochaine étape :** lot 2 – fenêtres, focus et annonces

## 29/12/2026 – Roadmap 6, lot 2 : fenêtres, focus et annonces

**Fait :**
- Quatre fenêtres (acceptation, refus, annulation, remise faite) à la place de prompt, confirm et alert
- Refus sans motif : l'erreur s'affiche sous le champ et la fenêtre reste ouverte
- Focus rendu au bouton d'origine, ou placé sur la commande ou le titre de sa rubrique après un changement
- Annonces : une réussite s'efface après 5 s, une erreur reste jusqu'à sa fermeture ou au message suivant
- Filtres du labo conservés après un passage au comptoir

**Choix techniques :**
- <dialog> natif → le navigateur bloque l'arrière-plan et gère Échap, sans bibliothèque
- Fenêtre et filtres gérés dans app/page.js → ni l'actualisation du labo ni un changement de vue ne les effacent
- changerStatut renvoie { ok: true } ou { ok: false, erreur } → la réussite et l'erreur ne se confondent plus
- Garde de 500 ms en un seul endroit, relancée à l'ouverture et à la fermeture d'une fenêtre ou d'un message → elle ne filtre que la souris et le tactile, le clavier agit tout de suite
- Entrée maintenue ignorée → la touche qui ouvre une fenêtre ne la valide pas
- « Demain » calculé sur le calendrier et non par + 24 h → juste même au changement d'heure

**Tests :**
- Vitest : 465 tests, dont 27 nouveaux sur les montants et les dates autour de minuit, dans quatre fuseaux horaires
- Navigateur (Edge) : fenêtres, focus, 264 essais de double clic à la souris et au tactile simulé, Entrée maintenue
- Filtres du labo : jour courant, date précise et toutes les dates, y compris au passage de minuit
- Défauts trouvés et corrigés : filtre du labo perdu en passant par le comptoir (trouvé à l'essai manuel), double clic traversant la croix d'une annonce, clavier ignoré juste après Échap

**Limites :**
- Deux appuis rapides sur Entrée : « Accepter » valide sans message, « Remettre » referme aussitôt l'écran de confirmation
- Une date précise choisie au labo reste active les jours suivants ; le bouton « Aujourd'hui » arrive au lot 5
- Les parcours dans le navigateur ne sont pas rejoués par npm test
- À revoir au lot 6 : calendrier déroulant, Firefox, Safari, vrai téléphone, lecteur d'écran (annonce après une fenêtre), retour Android sur une fenêtre

**En mes mots :** (pourquoi le filtre du labo se perdait-il en passant par le comptoir ?)

**Prochaine étape :** lot 3 – nouvelle commande au comptoir

## 29/12/2026 – Roadmap 6, lot 3 : nouvelle commande au comptoir

**Fait :**
- Onglets « Nouvelle commande » et « Commandes », avec le nombre de commandes à confirmer au client
- Catalogue en tuiles : prix, quantité au panier, disponibilité ; produits grisés selon la date de retrait
- Recherche de produits sans tenir compte des accents, des majuscules ni de l'ordre des mots
- Panier et formulaire côte à côte, en deux volets sur tablette, en plein écran sur mobile
- Erreurs sous les champs, ouverture du bon volet et focus sur le premier champ à corriger
- Mention « Démonstration » et alertes de sauvegarde visibles aussi pendant la saisie sur mobile

**Choix techniques :**
- libelle ajouté aux produits, nom inchangé → les commandes déjà enregistrées restent valables
- Une seule fonction de disponibilité pour les tuiles et l'enregistrement → ils ne peuvent pas se contredire
- Quantités calculées à partir de l'état courant → des clics rapides comptent tous
- « Saison terminée » affiché même sans date → un produit qu'aucune date ne permet ne reste pas cliquable
- La garde n'ignore plus que le second clic fait au même endroit (moins de 40 px, moins de 500 ms) → une action voulue ailleurs compte
- Entrée dans une quantité n'enregistre pas la commande

**Tests :**
- Vitest : 556 tests, dont 91 nouveaux sur la recherche, les disponibilités et les bornes de saison
- Règles comparées à l'ancienne version sur 300 000 cas tirés au hasard : aucune différence
- Navigateur (Edge) : quatre tailles d'écran, 180 produits fictifs dans une copie hors du dépôt
- Défauts trouvés et corrigés : un double clic sur « Retirer » enlevait deux lignes, la garde ignorait les clics sur les tuiles après un enregistrement

**Limites :**
- Les messages des règles affichent le nom interne (« ecrin caramel »)
- Après minuit, un produit dont la saison vient de finir reste cliquable jusqu'à la prochaine action ; l'enregistrement est bloqué
- Sous 560 px de haut, la page entière défile et la barre « Voir la commande » peut sortir de l'écran
- Non testés : calendrier déroulant, Firefox, Safari, vrai téléphone, lecteur d'écran (lot 6)

**En mes mots :** (pourquoi le catalogue et l'enregistrement utilisent-ils la même fonction de disponibilité ?)

**Prochaine étape :** lot 4 – liste et détail des commandes

## 29/12/2026 – Roadmap 6, lot 4 : liste et détail des commandes

**Fait :**
- Liste groupée : prêtes à remettre, à confirmer au client, refusées, en cours au laboratoire
- Recherche avec un seul groupe « Résultats » et un bouton pour effacer
- Détail : client, téléphone cliquable, produits avec leur prix, remarque, consigne, message du labo, total
- « Encaisser 23,00 € et remettre » et « Confirmer au client » en bas, « Annuler la commande » en haut
- Sur mobile, détail en plein écran avec la mention « Démonstration » toujours visible

**Règles d'affichage tranchées :**
- Après une remise ou une annulation, le détail se ferme et rien d'autre n'est sélectionné
- Après une confirmation, il reste ouvert avec le nouveau statut
- Si la commande ne correspond plus à la recherche, il se ferme et ne réapparaît pas

**Choix techniques :**
- Seul le numéro de la commande choisie est mémorisé → le détail vient toujours de la liste à jour, jamais d'une copie périmée
- Prix lus dans la commande et non dans le catalogue → une ancienne commande garde son montant
- Boutons tirés de statutsPossibles → aucune règle recopiée dans l'affichage
- L'heure est relue chaque minute → « Demain » devient « Aujourd'hui » après minuit sans attendre un clic

**Tests :**
- Vitest : 588 tests, dont 32 nouveaux sur les groupes, le téléphone et le règlement
- Navigateur (Edge) : 181 commandes, dont certaines de 30 à 50 produits, à quatre tailles d'écran
- 1 343 doubles clics à la souris et au tactile simulé, encaissement et remise compris : aucun échec
- Défauts trouvés et corrigés : date périmée après minuit, liste qui sautait après une confirmation sur mobile, heure mal placée quand le nom est long

**Limites (à revoir au lot 6) :**
- Au clavier sur grand écran, il faut passer par toutes les commandes suivantes avant d'atteindre le détail
- Un changement d'orientation avec un détail ouvert peut faire perdre le focus
- Vers 641 px de large, l'annonce de confirmation masque le total pendant 5 secondes
- Léger débordement à 320 px de large, bouton du bas hors de l'écran sous 560 px de haut (déjà présents avant ce lot)
- Non testés : Firefox, Safari, vrai téléphone, lecteur d'écran, lien d'appel

**En mes mots :** (pourquoi mémoriser le numéro de la commande choisie plutôt que la commande elle-même ?)

**Prochaine étape :** lot 5 – laboratoire

## 29/12/2026 – Roadmap 6, lot 5 : laboratoire

**Fait :**
- Quatre colonnes : à valider, en attente de confirmation, à préparer, prêtes ; quatre onglets sous 1000 px de large
- Bon de commande : statut, retard, heure, client, produits, remarque et message ; ni montant, ni règlement, ni téléphone
- « Refuser » en haut du bon, loin de l'action qui fait avancer la commande
- Filtres : date, « Aujourd'hui », « Tous les jours » et catégories, conservés après un passage au comptoir
- Nombre de commandes masquées par les filtres, avec « Tout afficher »
- Commande de plus de 8 produits réduite à 6, avec un bouton pour voir le reste

**Règles d'affichage tranchées :**
- Avec un filtre, tous les produits de la catégorie restent visibles ; les autres sont atténués et comptés
- Le filtre ne change jamais la portée d'une action : le statut concerne la commande entière
- À partir de 24 h, le retard s'affiche en jours

**Clic sur la mauvaise commande, corrigé :**
- Le labo s'actualise toutes les 15 secondes : une commande en retard pouvait s'insérer sous le doigt juste avant un clic
- La place de chaque bouton est notée avant l'actualisation ; pendant 1 seconde, un clic sur un bouton qui a bougé est ignoré, avec un message
- Un appui en cours retarde l'actualisation d'une seconde, une seule fois : les retards restent toujours détectés

**Choix techniques :**
- Vérifier la place du bouton cliqué → un bouton qui n'a pas bougé répond tout de suite, le clavier n'est jamais bloqué
- Écarté : arrêter l'actualisation quand la souris survole la liste → un retard pourrait ne jamais s'afficher
- Colonnes tirées de repartirCommandesLabo → aucune règle recopiée ; un test vérifie que chaque bloc a sa présentation
- Bons dépliés mémorisés dans VueLabo → un bon reste déplié quand il change de colonne

**Tests :**
- Vitest : 623 tests, dont 35 nouveaux sur les retards, les produits affichés et les colonnes
- Navigateur (Edge) : 200 commandes, dont 20 de 50 produits, de 360 à 1440 px de large
- Horloge simulée, souris et tactile, quatre tailles : le défaut est reproduit avant la correction, absent après (504 vérifications)
- Doubles clics : 3 174 essais, puis 1 004 rejoués après la correction, aucun échec

**Limites (à revoir au lot 6) :**
- Un clic juste après un défilement peut être ignoré si une actualisation vient d'avoir lieu ; le message le signale
- Le focus peut se perdre quand l'écran tourne, ou si « Tout afficher » disparaît pendant une actualisation
- Téléphone en paysage : l'en-tête occupe presque tout l'écran
- Un bon déplié se replie après un passage au comptoir
- Un retard qui apparaît dans les onglets décale la liste de 7 px
- Non testés : Firefox, Safari, vrai téléphone, lecteur d'écran

**En mes mots :** (pourquoi vérifier la place du bouton au moment du clic plutôt que bloquer tous les clics après une actualisation ?)

**Prochaine étape :** lot 6 – tablette, mobile, clavier et relecture finale

## 30/12/2026 – Roadmap 6, lot 6 : tablette, mobile, clavier et relecture finale

**Fait :**
- Clavier : Entrée sur une commande ouvre son détail, Échap ramène à la liste
- Focus conservé quand l'écran tourne ou change de largeur
- Téléphone en paysage : en-tête réduit, une seule barre de défilement par zone, boutons du bas visibles
- Plus de débordement à 320 px de large ; l'annonce ne masque plus le total du détail
- Labo : bon déplié conservé après un passage au comptoir, onglets de hauteur fixe
- Catalogue : les saisons se mettent à jour seules après minuit
- Messages d'erreur avec le libellé français (« Écrin caramel ») ; identifiants et règles inchangés
- Icône de l'onglet : le « C » du logo, crème sur fond brun
- Liste d'essais sur un vrai téléphone : docs/essais-telephone.md

**Choix techniques :**
- Clic après un défilement : les places des boutons sont mesurées avant et après l'actualisation → seuls ceux que l'actualisation a déplacés sont bloqués ; au moindre doute, la comparaison stricte reste
- Une seule fonction replace le focus après une rotation → pas de cas particulier par écran, jamais dans un champ, qui ouvrirait le clavier virtuel
- Media query sur la hauteur → rien ne change au-dessus de 560 px de haut

**Tests :**
- Vitest : 635 tests ; 21 anciens tests ont changé de texte attendu, 12 nouveaux
- Trois moteurs : Edge, Firefox et WebKit (moteur de Safari), parcours complet au clavier seul compris
- Mauvaise commande, horloge simulée : 504 contrôles dans Edge, 476 dans Firefox et dans WebKit, aucun échec
- Doubles clics dans Edge : 3 174 essais, aucun échec
- Campagne interrompue par la mise en veille du PC : reprise des seuls essais manquants, code vérifié identique par empreinte

**Limites :**
- Focus perdu une fois après une rotation, non reproduit en 245 essais ciblés : cause inconnue
- Paysage : l'annonce recouvre des boutons du labo pendant 5 secondes, sauf si on la ferme
- Remarque sur mobile : champ en partie caché par le clavier jusqu'à la première lettre tapée
- Après un changement de catégorie, un clic immédiat à l'ancienne place d'un bon touche le nouveau bon affiché
- Bouton « précédent » : commandes conservées, saisie en cours perdue
- Rotation : le catalogue peut revenir en haut de la liste
- Non testés : vrai téléphone, vrai Safari, lecteur d'écran

**En mes mots :** (pourquoi mesurer la place des boutons avant et après l'actualisation ?)

**Prochaine étape :** déploiement sur Vercel, essais sur un vrai téléphone, puis étape 7 – README

## 30/12/2026 – Catalogue complet, lot 1 : 90 références à l'unité

**Fait :**
- Site en ligne sur Vercel : https://le-carnet-eosin.vercel.app
- Catalogue de 14 produits remplacé par 90 références à l'unité ; les 14 références au poids arrivent au lot 2
- Règle des 20 pains supprimée : le délai de 48 h ne concerne plus que les pâtisseries de plus de 6 parts
- Quatre produits retirés de la vente (Millefeuille, Écrin caramel, Royal 8 parts, ancienne galette), toujours lisibles dans les anciennes commandes

**Choix techniques :**
- Identifiants existants conservés quand le produit correspond → les anciennes commandes restent reliées au catalogue
- Produits retirés dans une liste à part → impossible de les revendre par erreur, sans filtre à ajouter partout
- Montants calculés en centimes entiers → 3 × 0,35 € donne exactement 1,05 €
- Total et prix enregistrés jamais recalculés → un changement de prix ne touche pas les anciennes commandes

**Tests :**
- Vitest : 678 tests ; 53 anciens adaptés (48 pour un produit retiré, 3 pour la fin des 20 pains, 2 pour le catalogue élargi), 43 nouveaux
- Commande créée sur l'ancienne version en ligne, puis ouverte avec ce lot : prix, total et lignes intacts
- Navigateur (Edge) : parcours complet, catalogue de 1440 à 320 px, délais, appuis rapides

**Limites :**
- Au clavier, 89 tuiles à passer entre la recherche et le panier : raccourci prévu au lot 3
- Firefox, WebKit et vrai téléphone non testés sur ce lot

**En mes mots :** (pourquoi garder les produits retirés dans une liste à part plutôt que les supprimer ?)

**Prochaine étape :** lot 2, vente au poids

## 30/12/2026 – Catalogue complet, lot 2 : vente au poids

**Fait :**
- 14 références vendues au kilo : 104 au total
- Fenêtre de saisie en grammes avec montant en direct ; un nouvel ajout remplace le poids
- Poids affiché au panier, dans le détail et sur les bons du labo
- Poids de 50 g à 10 kg par référence, délai de 48 h dès 3 kg cumulés de pains au poids
- Recherche dans le nom ou la catégorie

**Choix techniques :**
- Quantité 1, montant dans le prix, poids et prix au kilo à part → une ancienne version affiche le bon montant, jamais 350 unités
- Format de sauvegarde version 1 conservé → rien à convertir ; une version 2 aurait été écartée par les anciennes pages
- Prix au kilo enregistré avec la commande → un changement de tarif ne touche pas les anciennes commandes
- Montant arrondi au centime ligne par ligne → le total correspond aux lignes affichées

**Tests :**
- Vitest : 745 tests ; 7 anciens adaptés au catalogue élargi, 67 nouveaux
- Compatibilité avec les deux versions déjà publiées : 61 vérifications, poids, prix et totaux intacts après changement de statut et nouvelle sauvegarde
- Parcours joué sous Edge, Firefox et WebKit

**Limites :**
- Une ancienne page restée ouverte affiche « 1 × » et le montant, sans le poids
- Au panier, l'erreur s'affiche pendant la frappe d'un poids : corrigé au lot 3
- Vrai téléphone, Safari et lecteur d'écran non testés

**En mes mots :** (pourquoi enregistrer une quantité de 1 et le poids à part, plutôt que 350 dans la quantité ?)

**Prochaine étape :** lot 3, finitions et vérification finale

## 30/12/2026 – Catalogue complet, lot 3 : finitions et vérification finale

**Fait :**
- Erreur de poids affichée à la sortie du champ, sur Entrée ou à l'enregistrement, plus pendant la frappe
- Raccourci clavier « Aller à la commande » : du dernier filtre au panier en 1 Tab, Entrée, 1 Tab, au lieu de plus de 100 tabulations
- Safari : cliquer sur 12 puis taper 3 donne bien 3 (avant : 123, enregistrable)
- V2 complétée dans la feuille de route : espace gérant et fiches produits pour les employés

**Choix techniques :**
- L'erreur attend la fin du clic → sinon son apparition déplaçait les boutons de 36 px et le clic était perdu
- Contrôle à l'enregistrement inchangé → l'affichage de l'erreur peut attendre, jamais la vérification
- Raccourci invisible sans focus → rien ne change à la souris ni au toucher

**Tests :**
- Vitest : 745 tests
- Edge, Firefox et WebKit : parcours complet, paniers mixtes, arrondis, délais, sauvegarde et valeurs invalides, sur ordinateur, tablette et mobile
- Aucune quantité ni aucun poids invalide enregistré, quel que soit le chemin essayé

**Limites :**
- Listées dans docs/roadmap.md
- Vrai téléphone, vrai Safari et lecteur d'écran non testés

**En mes mots :** (pourquoi séparer le moment où l'erreur s'affiche du moment où la saisie est vérifiée ?)

**Prochaine étape :** README et captures, puis publication de la V1
