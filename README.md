# Le Carnet

**Une application web qui remplace le carnet de commandes papier d'une boulangerie, de la prise de commande au comptoir jusqu'à la remise au client.**

### [Ouvrir la démonstration](https://le-carnet-eosin.vercel.app)

Next.js 16 · React 19 · JavaScript · CSS · Vitest · Vercel

> Projet personnel fonctionnel, présenté en démonstration. Il s'inspire d'une vraie boulangerie, mais n'y est pas utilisé. Toutes les commandes montrées ici sont fictives.

**Comptoir : saisir une commande**

![Comptoir : catalogue à gauche, panier et coordonnées du client à droite](docs/captures/comptoir.png)

**Laboratoire : valider et préparer**

![Laboratoire : commandes réparties par étape, avec leur heure de retrait](docs/captures/laboratoire.png)

**Sur mobile**

![Trois écrans mobiles : catalogue, détail d'une commande et laboratoire](docs/captures/mobile.png)

## Le problème

Je travaille dans une boulangerie en job étudiant. Les commandes y sont notées à la main dans un carnet, puis un petit papier est transmis au pâtissier. J'y ai observé trois problèmes :

- **Des commandes oubliées :** rien ne rappelle qu'une commande est à préparer.
- **Des papiers perdus :** la seule trace de la commande peut disparaître.
- **Des retraits lents aux heures de pointe :** le vendeur cherche dans le carnet pendant que les clients attendent.

Le Carnet suit chaque commande avec un numéro et un statut, et montre à chaque poste ce qu'il a à faire.

```mermaid
flowchart LR
    A[Reçue] -->|Pâtissier| B[Acceptée]
    B -->|Vendeur| C[Confirmée]
    C -->|Pâtissier| D[En préparation]
    D -->|Pâtissier| E[Prête]
    E -->|Vendeur| F[Retirée]
    A -->|Pâtissier| G[Refusée]
```

Le vendeur peut aussi annuler une commande tant qu'elle n'est pas retirée.

## Fonctionnalités

**Au comptoir**

- Catalogue par catégorie, avec recherche et disponibilité selon la date de retrait
- Saisie du panier, du client, du retrait et du règlement
- Recherche d'une commande par numéro, nom ou téléphone
- Remise au client en un clic, avec encaissement noté si la commande est à payer

**Au laboratoire**

- Commandes réparties en quatre étapes, triées par heure de retrait
- Acceptation avec un message facultatif, ou refus avec un motif obligatoire
- Filtres par jour et par catégorie, retards signalés

**Règles métier**

- Délai de 48 h à partir de 20 pains, ou pour un gros gâteau
- Produits du week-end et de saison refusés hors de leur période
- Chaque changement de statut est réservé au vendeur ou au pâtissier

**Essayer en une minute :** la démonstration s'ouvre sans commande. Enregistrez-en une au comptoir, acceptez-la au labo, confirmez-la au comptoir, préparez-la au labo, puis remettez-la au client. Si elle n'apparaît pas au labo, choisissez « Tous les jours ».

## Architecture

```mermaid
flowchart TD
    P["app/page.js<br/>état, statuts, onglet actif"] --> V["components/<br/>comptoir et laboratoire"]
    P --> R["lib/regles.js<br/>règles métier"]
    V --> R
    V --> C["lib/catalogue.js et lib/affichage.js<br/>disponibilité, tris, formats"]
    P --> S["lib/sauvegarde.js<br/>lecture, contrôle, écriture"]
    S --> L[("localStorage")]
```

Les règles et les calculs sont dans `lib/`, sans code d'interface. L'affichage est dans `components/`. Remplacer la sauvegarde locale par une base de données ne demandera donc pas de réécrire les règles métier.

## Choix techniques

| Problème                                                                                                                | Solution                                                                                             | Pourquoi                                                             |
| ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Une règle métier cachée dans un bouton est difficile à tester et facile à contourner                                    | Fonctions isolées, contrôlées à l'affichage et au moment d'agir                                      | Une règle est écrite une seule fois et testée sans navigateur        |
| Deux onglets ouverts pouvaient effacer des commandes : un verrou à chaque écriture en perdait encore environ 30 sur 600 | Un seul onglet actif, grâce à l'API Web Locks                                                        | Aucune perte dans les essais, en attendant une base de données       |
| Une sauvegarde peut être abîmée ou incomplète                                                                           | Chaque commande est contrôlée à la lecture, et une copie de secours est faite avant toute réparation | Une donnée invalide ne bloque pas l'application et n'est pas effacée |
| La liste du labo se réorganise quand un retard apparaît : un clic pouvait toucher la commande voisine                   | La place des boutons est comparée avant et après l'actualisation, et un clic douteux est bloqué      | Une erreur de statut coûte plus cher qu'un second clic               |

L'interface n'utilise aucune bibliothèque de composants : fenêtres `<dialog>` natives, navigation au clavier et mise en page adaptée à partir de 320 px de large.

## Tests et démarche

- **635 tests automatisés** avec Vitest : règles métier, catalogue, affichage et sauvegarde.
- **Parcours complets dans un navigateur** avec Edge, Firefox et WebKit, en taille ordinateur et mobile, dont un parcours entier au clavier. Ces essais ont été menés à part : `npm test` ne les lance pas.
- **Un cycle court par fonctionnalité :** plan, branche dédiée, tests, relecture, validation, puis fusion.
- **Un journal de bord** qui garde les choix, les solutions écartées, les défauts trouvés et les limites.

J'ai codé les premières étapes en HTML et JavaScript, avec un accompagnement pédagogique. L'application a ensuite été réécrite avec Next.js et développée avec l'assistance d'une IA : je définis le besoin et les règles métier, je valide les plans et je teste avant chaque publication.

## Installation

Il faut [Node.js](https://nodejs.org) 20.9 ou plus récent.

```bash
git clone https://github.com/yaniswdy/Appli-Commandes-Boulangerie.git
cd Appli-Commandes-Boulangerie
npm install
npm run dev
```

L'application s'ouvre sur <http://localhost:3000>. Aucune variable d'environnement n'est nécessaire.

| Commande                         | Rôle                            |
| -------------------------------- | ------------------------------- |
| `npm test`                       | Lancer les tests                |
| `npm run build` puis `npm start` | Lancer la version de production |

## Limites et suite

**La V1 est une démonstration :**

- Les commandes restent dans un seul navigateur : le comptoir et le labo ne peuvent pas encore travailler sur deux postes.
- Il n'y a pas de connexion : les rôles sont séparés par écran, pas protégés par un compte.
- Le catalogue se modifie dans le code, et le nombre de commandes du matin n'est pas plafonné.
- Les essais sur un vrai téléphone, sur Safari et avec un lecteur d'écran restent à faire.

**La V2 est prévue, mais pas commencée :** TypeScript, PostgreSQL et Prisma, comptes et rôles, plusieurs postes synchronisés, puis une production organisée entre boulangerie, viennoiseries, pâtisserie et traiteur. L'application restera réservée aux employés.

## Documentation

- [Feuille de route](docs/roadmap.md) : étapes de la V1, limites détaillées et contenu de la V2
- [Journal de bord](JOURNAL.md) : choix techniques et tests, étape par étape
- [Cahier des charges](docs/cahier-des-charges.pdf) : besoin de départ ; la feuille de route remplace sa V2
- [Essais sur téléphone](docs/essais-telephone.md) : liste de vérification
