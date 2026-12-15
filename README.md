# Baromètre des salaires PHP

Code source pour le site [barometre.afup.org](https://barometre.afup.org).

[![Tests](https://github.com/afup/barometre/actions/workflows/tests.yaml/badge.svg)](https://github.com/afup/barometre/actions/workflows/tests.yaml)

Depuis le Forum PHP 2013, l'[Association Française des Utilisateurs de PHP (AFUP)](https://afup.org) publie les résultats
d'une enquête auprès des développeurs et développeuses PHP : rémunération brute et écosystème PHP en France.
De 2013 à 2015, l'enquête a été menée en collaboration avec l'Agence-e ([baromètre 2014](https://barometre.afup.org/pdf/Barometre-AFUP-Agence-e-2014.pdf),
[baromètre 2015](https://barometre.afup.org/pdf/Barometre-AFUP-Agence-e-2015.pdf)), puis chaque année avec l'appui de partenaires.

Ce site présente les résultats de cette enquête en permettant de filtrer sur différents critères (le département,
la rémunération, le type d'entreprise…) pour présenter des résultats plus proches de la situation de la personne qui les consulte.

## Installation locale

### Pré-requis

- PHP >= 8.5 avec les extensions `intl` et `pdo_mysql`
- [Composer](https://getcomposer.org/download/)
- [Docker](https://docs.docker.com/get-started/get-docker/)
- [Symfony CLI](https://symfony.com/download) (optionnel)

### Installation

1. Cloner le dépôt
2. Démarrer MySQL : `make docker-up`
3. Installer les dépendances, compiler le CSS et initialiser la base : `make init`

> [!NOTE]
> MySQL est exposé sur le port `3399` via `docker-compose.override.yml`, créé automatiquement par `make docker-up`.
> L'image `mysql:5.7` n'existant pas pour arm64, elle tourne en émulation sur Apple Silicon.

### Lancer l'application

Avec la [Symfony CLI](https://symfony.com/download) :

```bash
symfony server:start -d
```

Le site est accessible sur https://127.0.0.1:8000 (`symfony server:stop` pour l'arrêter).

Sans la Symfony CLI, avec le serveur intégré de PHP :

```bash
php -S 127.0.0.1:8000 -t public
```

Le site est alors accessible sur http://127.0.0.1:8000.

## Assets

Node et npm ne sont pas nécessaires. Les assets sont servis par [AssetMapper](https://symfony.com/doc/current/frontend/asset_mapper.html) :
le JavaScript (`assets/app.js` et `assets/js/`) est chargé en modules ES via l'importmap, sans étape de build.
Les librairies déclarées dans `importmap.php` sont téléchargées par `composer install` (commande `importmap:install`).
Pour en ajouter une : `php bin/console importmap:require <paquet>`.

Les styles (`assets/styles/app.css`) utilisent [Tailwind CSS](https://tailwindcss.com/), compilé par
[tailwind-bundle](https://symfony.com/bundles/TailwindBundle/current/index.html) avec le binaire autonome
de Tailwind (téléchargé dans `var/tailwind`). `make init` le compile une fois ; pour le recompiler à chaque modification :

```bash
php bin/console tailwind:build --watch
```

Les couleurs et polices reprennent celles du site de l'AFUP ([afup/web](https://github.com/afup/web)).
Les graphiques sont dessinés par [Apache ECharts](https://echarts.apache.org/) (licence Apache 2.0) à partir
des tableaux `table.highchart` des pages de résultats (`assets/js/table-chart.js`).

Sources tierces présentes dans le dépôt : les polices Inter et Glegoo (`assets/fonts/`, SIL Open Font License),
les icônes de Font Awesome Free 6.7.2 (`assets/icons/`, CC BY 4.0), la palette « Blues » de ColorBrewer
(`assets/styles/map.css`, Apache 2.0) et le ruban GitHub de github-fork-ribbon-css 0.2.3
(`assets/styles/gh-fork-ribbon.css`, MIT).

## Base de données

Recharger les données de test :

```bash
php bin/console doctrine:fixtures:load
```

### Import de données réelles

Le séparateur du fichier CSV doit être `;`. Par exemple, pour créer une campagne du 01/05/2013 au 01/11/2013 :

```bash
php bin/console barometre:imports 2013 01/05/2013 01/11/2013 ~/Downloads/test.csv
```

## Contribution

Toute contribution est la bienvenue, vous trouverez les informations dans le fichier [CONTRIBUTING.md](./CONTRIBUTING.md).

## Sécurité

Si vous trouvez un souci de sécurité, merci de lire [SECURITY.md](./SECURITY.md).
