# Baromètre

[http://barometre.afup.org](http://barometre.afup.org)

[![Build Status](https://secure.travis-ci.org/afup/barometre.png?branch=master)](http://travis-ci.org/afup/barometre)

Lors du forum PHP 2013 l’Association Française des Utilisateurs de PHP (AFUP) et le cabinet de recrutement spécialisé Agence-e ont publié le résultat d'une enquête auprès des développeurs PHP : [le baromètre AFUP – Agence-e 2014](http://afup.org/docs/barometre/Barometre-AFUP-Agence-e-2014-Les-salaires-de-l-ecosysteme-PHP-en-France.pdf) présentant la rémunération des développeurs PHP ainsi que l’écosystème PHP en France.

Ce site a pour vocation de présenter les résultats de cette enquête en permettant de filtrer sur différents critères (le département, la rémunération, le type d'entreprise...) pour ainsi présenter des résultats plus en accord avec la situation du développeur les consultant.

## Installation locale (Symfony CLI + MySQL Docker)

* cloner le dépot
* installer Symfony CLI : https://symfony.com/download
* démarrer MySQL : `make docker-up`
* installer les dépendances et initialiser la base : `make init`

_Le port MySQL exposé est `3399` via `docker-compose.override.yml`._

### Lancer l'application avec Symfony CLI

```
symfony server:start
```

Par défaut, Symfony CLI sert le dossier `public/`. Vous pouvez ensuite accéder au site via l’URL indiquée par la commande.

Commandes utiles :

```
symfony server:stop
symfony server:status
symfony server:log
```

## Installation manuelle

### Installation

```
php composer.phar install
```

`composer install` récupère aussi les librairies JavaScript déclarées dans `importmap.php`
(commande `importmap:install`). Node et npm ne sont plus nécessaires.

### Build des assets

Les assets sont servis par [AssetMapper](https://symfony.com/doc/current/frontend/asset_mapper.html) :
le JavaScript (`assets/app.js` et `assets/js/`) est chargé en modules ES via l'importmap, sans étape de build.

Les styles (`assets/styles/app.css`) utilisent [Tailwind CSS](https://tailwindcss.com/), compilé par
[tailwind-bundle](https://symfony.com/bundles/TailwindBundle/current/index.html) avec le binaire autonome
de Tailwind (téléchargé dans `var/tailwind`, sans Node). Les couleurs et polices reprennent celles du site
de l'AFUP ([afup/web](https://github.com/afup/web)).

```
php bin/console tailwind:build
```

Pour le recompiler automatiquement à chaque modification :

```
php bin/console tailwind:build --watch
```

Les graphiques sont dessinés par [Apache ECharts](https://echarts.apache.org/) (licence Apache 2.0) à partir
des tableaux `table.highchart` des pages de résultats (`assets/js/table-chart.js`).

Sources tierces présentes dans le dépôt : les polices Inter et Glegoo (`assets/fonts/`, SIL Open Font License),
les icônes de Font Awesome Free 6.7.2 (`assets/icons/`, CC BY 4.0), la palette « Blues » de ColorBrewer
(`assets/styles/map.css`, Apache 2.0) et le ruban GitHub de github-fork-ribbon-css 0.2.3
(`assets/styles/gh-fork-ribbon.css`, MIT).

Pour ajouter une librairie JavaScript : `php bin/console importmap:require <paquet>`.

## Construction de la base de donnée

Création de la base
```
php app/console doctrine:database:create
```

Mise à jour/création du schema
```
php app/console doctrine:schema:update --force
```

## Chargement des données de test

Pour charger les données de test, il faut effectuer un

```
php app/console doctrine:fixtures:load --fixtures=src/Afup/BarometreBundle/DataTest/ORM/
```


## Installation de données réelles

re installation des fixtures

```
php app/console doctrine:fixtures:load
```

chargement des données.

Le séparateur du fichier csv doit être ";".

```
php app/console barometre:imports  2013 01/05/2013 01/11/2013  ~/Downloads/test.csv
```

pour créer une campagne du 01/05/2013 01/11/2013.
