# Sources tierces figées

Ces fichiers sont compilés par `symfonycasts/sass-bundle` (dossier déclaré en `load_path`)
et exclus d'AssetMapper. Ils ne sont pas récupérables par l'importmap (SCSS) et ne
bougent plus, d'où leur présence dans le dépôt.

| Dossier | Origine | Version | Licence |
|---|---|---|---|
| `bootstrap-sass/` | npm `bootstrap-sass`, `assets/stylesheets/bootstrap` | 3.4.3 | MIT |
| `colorbrewer/` | npm `colorbrewer`, `colorbrewer.css` | 1.6.1 | Apache 2.0 |
| `github-fork-ribbon/` | npm `github-fork-ribbon-css`, `gh-fork-ribbon.css` | 0.2.3 | MIT |
| `legacy/` | CSS de select2 4.0.13 et select2-bootstrap-theme 0.1.0-beta.10 | | MIT |

`legacy/` disparaîtra avec le remplacement de select2.

Les icônes de `assets/icons/` viennent de Font Awesome Free 6.7.2 (CC BY 4.0).
