# Mettre Popcorn Gratuit en ligne (0 €)

Le site se met à jour **tout seul chaque matin à 6 h (heure de Paris)** grâce à GitHub.
Il te faut deux comptes gratuits : **TMDB** (les données des films) et **GitHub** (l'hébergement).

---

## Étape 1 : la clé TMDB (5 min)

1. Crée un compte sur **themoviedb.org** et confirme ton e-mail.
2. Va dans **Paramètres → API**, puis demande une clé.
   - Type d'usage : personnel / non commercial (c'est le cas tant qu'il n'y a ni pub ni affiliation).
3. Copie la valeur **« Jeton d'accès en lecture à l'API »** (API Read Access Token, une longue suite qui commence par `eyJ...`).
   ⚠️ C'est un secret : ne le colle nulle part ailleurs qu'à l'étape 3.

> **À savoir :** l'API TMDB est gratuite pour un usage non commercial. Le jour où tu ajoutes de la pub
> ou des liens d'affiliation, il faudra demander l'accord de TMDB (commercial use). On s'en occupera à ce moment-là.

## Étape 2 : le dépôt GitHub (5 min)

1. Crée un compte sur **github.com**.
2. Bouton **New repository** → nom : `popcorn-gratuit` → **Public** → *Create repository*.
3. Sur la page du dépôt, clique sur **uploading an existing file** et glisse **tout le contenu** du dossier
   `popcorn-gratuit` (y compris le dossier `.github`), puis **Commit changes**.

## Étape 3 : donner la clé à GitHub

Dans ton dépôt : **Settings → Secrets and variables → Actions → New repository secret**
- Name : `TMDB_TOKEN`
- Secret : colle le jeton de l'étape 1

## Étape 4 : activer le site

1. **Settings → Pages** → *Source* : **GitHub Actions**.
2. Onglet **Actions** → *Mise à jour du catalogue* → **Run workflow**.
3. Après 1 à 2 minutes, ton site est en ligne à l'adresse :
   `https://<ton-pseudo>.github.io/popcorn-gratuit/`

Ensuite, il se met à jour automatiquement tous les jours.

---

## Comment ça marche

| Fichier | Rôle |
|---|---|
| `index.html` + `app.js` | Le site (style pâte à modeler) |
| `scripts/update.mjs` | Demande à TMDB tous les films et séries **gratuits en France** (avec ou sans pub) |
| `data/catalogue.json` | Le catalogue du jour (créé automatiquement) |
| `data/history.json` | La date d'arrivée de chaque titre, pour la rubrique « Nouveau cette semaine » |
| `.github/workflows/update.yml` | Le robot qui lance tout ça chaque matin et publie le site |

« Nouveau cette semaine » se remplit au bout de quelques jours, le temps que le site voie arriver de
nouveaux titres. En attendant, la rubrique affiche « Populaires en ce moment ».
