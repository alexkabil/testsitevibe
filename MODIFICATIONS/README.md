# Version proposée (dossier MODIFICATIONS)

Site Jekyll autonome : à tester avec `bundle install && bundle exec jekyll serve`
depuis ce dossier. Rien n'a été commité ni modifié hors de `MODIFICATIONS/`.

## Problèmes relevés dans la v1 → correctifs

| Problème (v1) | Correctif |
|---|---|
| `data/` et `_layouts/footer.html` : Jekyll ignore `data/` (il faut `_data/`) et un include placé dans `_layouts` | `_data/`, `_includes/footer.html` |
| `/testsitevibe/` codé en dur (nav, redirection) | `relative_url` partout, `baseurl` unique dans `_config.yml` |
| `fr/_config.yml` et `en/_config.yml` ignorés par Jekyll | remplacés par `defaults:` (layout + lang) dans le `_config.yml` racine |
| Navigation dupliquée dans `_config.yml`, état actif cassé (`page.url` ≠ `/fr/cv`) | `_data/nav.yml` avec `ref` commun FR/EN ; état actif + `aria-current` |
| Le bouton de langue renvoie toujours à l'accueil | renvoie vers la page équivalente (via `ref`) ; balises `hreflang` |
| URLs incohérentes (`en/research`, `en/enseignements`…) | `permalink` explicites : `/fr/recherche/`, `/en/research/`, `/en/teaching/`… |
| Pages EN en français, front matter avec ligne vide, CV avec métadonnées Pandoc/LaTeX et clé `title` en double | pages EN traduites, front matter propre, métadonnées Pandoc retirées |
| Menu déroulant au survol uniquement (inutilisable clavier/tactile), pas de menu mobile | boutons ▾, `:focus-within`, Échap, bouton « Menu » en mobile (`nav.js`) |
| `<h1>` du header sur chaque page, pas de lien d'évitement, pas de SEO, Font Awesome chargé sans usage | `<p>` dans le header, lien « Aller au contenu », `jekyll-seo-tag`, `jekyll-sitemap`, CDN supprimé |
| Tableaux larges débordant sur mobile ; footer jamais affiché (commenté) | défilement horizontal ; footer activé, liens (ORCID, Scholar…) masqués si vides |
| Thème `minima` déclaré mais inutilisé ; `index.html` redirige toujours en FR | thème retiré ; redirection selon la langue du navigateur |
| Alt « Logo CNRS » sur une photo | alt traduit et descriptif |

## À faire de votre côté

- Renseigner `author.email`, `orcid`, `google_scholar`, `researchgate` dans `_config.yml`.
- Remplacer les contenus `[entre crochets]` ; ajouter les PDF dans `assets/pdf/`.
- Remplacer `art_1.jpg` (nom et image) par une vraie photo/logo.
- Pour adopter cette version : déplacer le contenu de `MODIFICATIONS/` à la racine
  (en supprimant `data/`, `_layouts/footer.html`, `fr/_config.yml`, `en/_config.yml`,
  `en/recherche.md`, `en/enseignements.md`, `en/research/`… remplacés ici).
- Tant que `MODIFICATIONS/` reste dans le dépôt, ajouter `exclude: [MODIFICATIONS]`
  au `_config.yml` actuel, sinon Jekyll le publiera aussi.
- Non vérifié : Ruby/Jekyll n'est pas installé ici, le build n'a donc pas été exécuté.
