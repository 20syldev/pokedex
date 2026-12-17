<h1 align="center">
    <picture>
        <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg" />
        <img src=".github/assets/logo-light.svg" alt="Pokédex" width="420" />
    </picture>
</h1>

<p align="center"><em>Le Pokédex de poche : une application PHP et Docker</em></p>

Un Pokédex des 151 premiers Pokémon avec une équipe à composer, construit en trois jours : JavaScript le lundi, PHP et MariaDB le mardi, Docker le mercredi. L'application peut ensuite charger les 1 025 Pokémon (voir [plus bas](#les-1-025-pokémon)). La vitrine web, qui reprend l'habillage « Dex signé » et l'étend à tous les Pokémon (<https://dex.sylvain.sh/>), vit à part sur la branche [`next`](https://github.com/20syldev/pokedex/tree/next).

## Ce que contient le dépôt

| Version | Où | Ce que c'est |
| --- | --- | --- |
| **Application PHP** | [`public/`](public/), [`src/`](src/), [`partials/`](partials/), [`database/`](database/) | La liste avec recherche, filtres et tri, la fiche détaillée, l'équipe de 6 avec ses faiblesses et la comparaison, servies par PHP avec une base MariaDB. Elle tourne en local ou dans des conteneurs, avec l'habillage « Dex signé » (mobile d'abord, vérifié WCAG 2.2 AA, voir [Design](#design)). |
| **Vitrine web** | branche [`next`](https://github.com/20syldev/pokedex/tree/next) | Une application Next.js statique, en ligne sur GitHub Pages : les 1 025 Pokémon, faiblesses, évolutions, analyse d'équipe, comparateur, quiz, collection et boosters. |

## Démarrer l'application PHP

Avec Docker (le plus simple) :

```bash
docker compose up -d --build
```

| Service | Adresse |
| --- | --- |
| Le Pokédex | <http://localhost:8080/> |
| Les tests | <http://localhost:8080/tests.html> |
| phpMyAdmin | <http://localhost:8081/> |
| MariaDB (depuis la machine) | `localhost:3307` |

La base `pokedex` est remplie au premier démarrage avec les 151 Pokémon ([`database/pokedex.sql`](database/pokedex.sql)). `docker compose down` arrête tout, le volume `db-data` garde les équipes enregistrées. Après une mise à jour du dépôt, garder `--build` : l'image dit à Apache de ne servir que [`public/`](public/).

### Sans Docker (XAMPP, MAMP ou Apache)

Il faut PHP 8.3 (avec `pdo_mysql` et `mbstring`) et MariaDB. Importer [`database/pokedex.sql`](database/pokedex.sql), puis copier [`config.example.php`](config.example.php) en `config.php`, à la racine du dépôt, et y mettre les identifiants de la base. `config.php` n'est jamais suivi par git.

Seul le dossier [`public/`](public/) doit être servi. Les adresses courtes (`/teams`, `/compare`...) viennent de [`public/.htaccess`](public/.htaccess), qui demande `mod_rewrite` et `AllowOverride All` (et `mod_headers` pour que les redirections ne soient pas gardées en cache) : XAMPP et MAMP les ont d'ordinaire. Au choix :

- **XAMPP ou MAMP, sans rien configurer** : copier le dépôt dans `htdocs/pokedex` et ouvrir <http://localhost/pokedex/> (`http://localhost:8888/pokedex/` avec MAMP). Le [`.htaccess`](.htaccess) de la racine renvoie chaque adresse vers [`public/`](public/), et rien d'autre n'est lisible. Il demande `mod_rewrite` et `AllowOverride All`, déjà actifs dans XAMPP et MAMP. **Sur un autre Apache, vérifier que `http://.../pokedex/database/pokedex.sql` répond 404** : avec `AllowOverride None`, le `.htaccess` est ignoré et tout le dossier est lisible.
- **Un Apache à soi** : mettre le `DocumentRoot` du site sur le dossier [`public/`](public/), avec `AllowOverride All` pour que [`public/.htaccess`](public/.htaccess) soit lu.

Pour un essai rapide, sans Apache : `php -S localhost:8000 -t public router.php`.

L'image de l'application est publiée sur Docker Hub : `20syldev/pokedex:1.0`. Elle ne contient que l'application, sans base de données : elle fonctionne avec le [`compose.yaml`](compose.yaml) du dépôt, pas toute seule.

## Les 1 025 Pokémon

La base du cours garde ses 151 Pokémon, et les tests en attendent exactement 151. Les 874 autres sont dans un second fichier, à charger par-dessus :

```bash
docker compose exec -T db mariadb -uroot -ppokedex < database/full/pokedex-1025.sql
```

Il peut être rejoué sans risque et garde les équipes et les comptes. MariaDB ne l'exécute pas tout seul, puisqu'il est dans un sous-dossier. Pour revenir aux 151 : `docker compose down -v` puis `docker compose up -d` (les équipes enregistrées sont alors effacées).

Ce fichier et [`src/rarity.php`](src/rarity.php) sont écrits à partir des données de la vitrine, à relancer quand elles changent, avec le dossier qui contient son `pokemon.json` (la vitrine est sur la branche `next`) :

```bash
php database/full/generate.php <dossier data de la vitrine>
```

## Les adresses

| Adresse | Page | Ancienne adresse |
| --- | --- | --- |
| `/` | la liste ; `/#pokemon-25` ouvre une fiche, `/#equipe` l'équipe | [`index.html`](public/index.html) |
| `/compare` | la comparaison, `?a=6&b=9` | [`compare.php`](public/compare.php) |
| `/teams` | les équipes enregistrées | [`my-teams.php`](public/my-teams.php) |
| `/catalog` | la première page PHP | [`catalog.php`](public/catalog.php) |
| `/privacy` | la page confidentialité, liée en bas de chaque page | [`privacy.php`](public/privacy.php) |
| `/register`, `/login`, `/account` | les comptes | [`register.php`](public/register.php), [`login.php`](public/login.php), [`account.php`](public/account.php) |

Un navigateur qui demande une ancienne adresse est renvoyé vers la nouvelle (301), avec sa requête : les liens partagés restent bons. Un script (`fetch`, `curl`) reçoit encore le fichier `.php`, comme l'attendent les tests du cours ; [`index.html`](public/index.html), lui, est renvoyé dans tous les cas. Derrière un tunnel ou un proxy qui termine le HTTPS et l'annonce par `X-Forwarded-Proto`, la redirection reste en `https`.

## Les filtres, la comparaison et l'analyse d'équipe

- **Liste** : recherche par nom ou numéro (sans tenir compte des accents), filtres par type (au moins un, ou tous), génération et rareté, tri par numéro, nom, total des statistiques, taille ou poids, nombre de résultats et filtres actifs à retirer un par un. Les choix sont gardés dans l'adresse de la page. Les générations n'apparaissent que si la base en contient plusieurs.
- **Comparer** (`/compare`) : deux ou trois Pokémon côte à côte, avec un verdict, les faiblesses et les statistiques en graphique et en tableau. L'adresse se partage telle quelle.
- **Mon équipe** : pour chaque type d'attaque, le nombre de membres faibles, résistants ou immunisés, et jusqu'à trois Pokémon qui couvrent les faiblesses.

## Français et anglais

L'interface existe en français, par défaut, et en anglais. Le commutateur FR / EN, en haut de chaque page, garde le choix un an dans le cookie `pokedex_lang`. La langue du navigateur n'est pas lue : sans ce cookie, tout le monde voit le français. Le cookie ne vaut que pour les pages ouvertes dans le navigateur : un script (`fetch`, `curl`) reçoit le français, sauf si l'adresse demande `?lang=en` (les scripts du site l'ajoutent). Les tests du cours restent ainsi verts après un essai en anglais.

- Les textes sont dans [`lang/fr.json`](lang/fr.json) et [`lang/en.json`](lang/en.json) : des clés à plat, `{nom}` pour les valeurs insérées, `.one` et `.other` pour les pluriels. PHP les lit avec [`src/i18n.php`](src/i18n.php), le JavaScript les reçoit de [`api/lang.php`](public/api/lang.php) et les lit avec [`js/i18n.js`](public/js/i18n.js).
- [`index.html`](public/index.html) reste écrit en français, ses éléments marqués `data-i18n` sont traduits dans le navigateur.
- En anglais, les noms des 1 025 Pokémon, les descriptions des 151 premiers et les talents que ceux-ci possèdent viennent de [`lang/pokemon-en.json`](lang/pokemon-en.json). Les autres descriptions et talents restent en français, marqués `lang="fr"`. Les nombres et les dates suivent la langue choisie.
- Les réponses de `/dex-api/` restent en français, avec ou sans le cookie.

Pour vérifier qu'aucun texte ne manque dans une des deux langues (la commande échoue sinon) :

```bash
php lang/check.php
# sans PHP sur la machine, avec les conteneurs démarrés
docker compose exec app php lang/check.php
```

[`lang/pokemon-en.json`](lang/pokemon-en.json) a été écrit une fois à partir des données PokéAPI du dépôt, celles du lundi et celles de la vitrine :

```bash
mkdir /tmp/jour-1
git archive origin/day-1 data | tar -x -C /tmp/jour-1
php database/full/english.php /tmp/jour-1/data <dossier data de la vitrine>
```

## Les comptes visiteurs (facultatif)

Sans réglage, l'application reste celle de la formation : tout le monde voit les mêmes équipes. Avec la variable d'environnement `POKEDEX_ACCOUNTS=1` (dans [`compose.yaml`](compose.yaml), sous `environment` du service `app`), chacun crée un compte avec un nom d'utilisateur et un mot de passe, sans adresse e-mail, et ne voit et ne supprime que ses propres équipes.

- **Pages** : `/register`, `/login` et `/account` (se déconnecter, supprimer le compte et ses équipes, mot de passe redemandé ; voir aussi [l'administration](#ladministration)). Elles répondent 404 quand les comptes sont désactivés.
- **Écritures** : avec les comptes, les formulaires et l'équipe sont envoyés sous `/dex-api/site/`, et un envoi ailleurs ne change rien. La page s'affiche ensuite à son adresse courte, avec le résultat.
- **Sans compte**, on parcourt le Pokédex et on compose une équipe. « Enregistrer » mène à la connexion, et l'équipe est toujours là au retour.
- **Règles** : nom de 3 à 20 lettres sans accent, chiffres, `_` et `-`, unique sans tenir compte de la casse ; mot de passe de 10 à 200 caractères, pris en entier (les plus courants sont refusés) ; 20 équipes par compte, 1 000 comptes en tout.
- **Sécurité** : mots de passe hachés avec `password_hash` (bcrypt, après un condensé SHA-384 pour que rien ne soit tronqué), jeton CSRF sur chaque formulaire, session créée seulement sous `/dex-api/` (la page de connexion y passe une fois), nouvel identifiant de session à la connexion et à la déconnexion, cookie `HttpOnly` et `SameSite=Lax` (et `Secure` en HTTPS).
- **Sessions** : une connexion dure 7 jours sans visite (5 appareils par compte), une session anonyme garde la durée habituelle de PHP. Les fichiers sont dans le sous-dossier `pokedex-sessions` du dossier des sessions : redémarrer un conteneur dont `/tmp` est en mémoire déconnecte tout le monde, sauf à monter ce sous-dossier à part.
- **Données gardées** : le nom d'utilisateur, l'empreinte du mot de passe et les équipes. Aucune adresse e-mail : un mot de passe perdu ne se récupère pas, seul l'hébergeur peut en écrire un nouveau dans la base (l'application n'a pas d'écran pour cela). Des sauvegardes de la base gardent les comptes supprimés tant qu'elles existent.
- **Essais de mot de passe** : après 10 mots de passe faux pour un même nom, la connexion à ce nom attend la fin d'une période de 10 minutes. Quelqu'un qui connaît un nom peut donc le bloquer un moment (c'est accepté) ; les appareils déjà connectés ne sont pas touchés.
- **À prévoir en ligne** : ce frein ne porte que sur un nom à la fois, et rien ne limite les inscriptions ni les enregistrements. Une règle de limitation devant le serveur (proxy, pare-feu applicatif) doit couvrir `/dex-api/`, où passent toutes les écritures et la création des sessions ; chez Cloudflare : `starts_with(http.request.uri.path, "/dex-api/")`. Même avec elle, une seule adresse peut remplir les 1 000 comptes en quelques minutes et fermer les inscriptions : c'est accepté, un administrateur supprime les comptes en trop.

### L'administration

`/account?admin` montre à un administrateur le nombre de comptes et d'équipes, la liste des comptes (nom, date de création, nombre d'équipes), et permet de supprimer le compte de quelqu'un d'autre : une page de confirmation redemande le mot de passe de l'administrateur, avec la même limite de 10 essais par 10 minutes que la connexion, comptée à part. Ni son propre compte ni celui d'un autre administrateur ne se suppriment de là. Pour tout autre visiteur, le paramètre est ignoré et la page reste « Mon compte ».

Le rôle ne se donne que dans la base : le compte MySQL de l'application n'a que `SELECT` sur la table `admin`. Après avoir créé son compte sur le site, exécuter avec un compte qui peut écrire dans la base :

```sql
INSERT INTO admin (account_id) SELECT id FROM account WHERE username = 'votre-nom';
```

Le rôle s'applique à la page suivante. Sur une base importée avant ce rôle, créer d'abord la table (sans elle, personne n'est administrateur et le reste fonctionne) :

```sql
CREATE TABLE admin (
  account_id INT UNSIGNED PRIMARY KEY,
  FOREIGN KEY (account_id) REFERENCES account (id) ON DELETE CASCADE
);
```

### La base

Le compte MySQL de l'application a besoin de `SELECT` sur la base, `INSERT` et `DELETE` sur `team` et `account`, `INSERT` sur `team_member`, et `INSERT` et `UPDATE` sur `collection`, `collection_card` et `game_record`.

Une base neuve a déjà la table `account`. Sur une base importée avant les comptes, pour garder ses équipes, exécuter une fois :

```sql
CREATE TABLE account (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(20) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE team
  ADD account_id INT UNSIGNED NULL,
  ADD FOREIGN KEY (account_id) REFERENCES account (id) ON DELETE CASCADE;
```

Les équipes enregistrées avant restent dans la base, mais aucun compte ne les voit. Les jeux de la vitrine ont besoin de trois tables de plus : exécuter les `CREATE TABLE` de `collection`, `collection_card` et `game_record` de [`database/pokedex.sql`](database/pokedex.sql).

Le [`compose.yaml`](compose.yaml) du dépôt sert au développement (phpMyAdmin, mot de passe root connu, [`tests/`](public/tests/) accessible) : même avec les comptes, il ne doit pas être exposé sur Internet. [`tests/cleanup.php`](public/tests/cleanup.php) répond 404 quand les comptes sont activés.

## L'API pour la vitrine (`/dex-api/`)

Le sous-dossier [`dex-api/site/`](public/dex-api/site/) n'en fait pas partie : il reçoit les formulaires du site PHP lui-même, avec les mêmes refus d'origine que ses pages. Les autres fichiers sont le back-end qui doit permettre à la vitrine Next.js d'utiliser les mêmes comptes et la même base, pour que pièces, collection, records et équipes suivent un compte d'un appareil à l'autre. La vitrine ne les appelle pas encore : elle reste sans compte. Ils sont actifs seulement avec `POKEDEX_ACCOUNTS=1` (sinon 404).

| Adresse | Méthode | Ce qu'elle fait |
| --- | --- | --- |
| [`me.php`](public/dex-api/me.php) | GET | le compte connecté et sa partie, ou `{"account": null}` sans créer de session |
| [`register.php`](public/dex-api/register.php), [`login.php`](public/dex-api/login.php), [`logout.php`](public/dex-api/logout.php) | POST | les mêmes règles et le même frein que les pages du site |
| [`import.php`](public/dex-api/import.php) | POST | reprend une seule fois la partie du navigateur, pièces limitées à 1 000 |
| [`daily.php`](public/dex-api/daily.php) | POST | 300 pièces, une fois par jour (heure de Paris) |
| [`booster.php`](public/dex-api/booster.php) | POST | paie 100 pièces et tire le booster côté serveur ([`src/booster.php`](src/booster.php), portage de `lib/boosters.ts` de la vitrine) |
| [`earn.php`](public/dex-api/earn.php) | POST | gains des jeux, plafonnés par jour |
| [`records.php`](public/dex-api/records.php), [`seen.php`](public/dex-api/seen.php) | POST | meilleurs scores du quiz, Pokémon vus |
| [`teams.php`](public/dex-api/teams.php) | GET, POST | lire, enregistrer et supprimer ses équipes |

Les champs de chaque POST sont lus en tête du fichier correspondant, et les réponses et les erreurs sont construites dans [`src/dexapi.php`](src/dexapi.php). Les règles :

- Un POST doit venir du site lui-même ou d'une origine de `POKEDEX_API_ORIGINS` (liste séparée par des virgules, vide par défaut), et, une fois connecté, porter le jeton `csrf` de la réponse. Seules ces origines reçoivent les en-têtes CORS.
- Le serveur n'accepte jamais un solde ni une liste de cartes du navigateur, sauf à l'import. Les écritures d'un compte passent l'une après l'autre (verrou de ligne).
- Une erreur répond `{"error": code, "message": texte}`.

Pour essayer en local : ajouter `POKEDEX_ACCOUNTS: "1"` et `POKEDEX_API_ORIGINS: http://localhost:2751` au service `app` de [`compose.yaml`](compose.yaml), puis, une fois le client écrit, lancer la vitrine (branche `next`) avec `NEXT_PUBLIC_API_URL=http://localhost:8080 npm run dev` et l'ouvrir sur <http://localhost:2751> (`localhost` des deux côtés, sinon le cookie n'est pas envoyé).

## Les tests

[`tests.html`](public/tests.html), ouvert par le serveur, lance les tests des étapes de mardi et de mercredi dans le navigateur (comptes désactivés : avec eux, enregistrer une équipe demande une connexion). Il crée des équipes nommées « [test] … » et les supprime ensuite. Le score attendu est de 28 sur 28 avec Docker. `php lang/check.php` contrôle à part les textes des deux langues.

Avec les comptes, `bash .github/scripts/accounts.sh http://localhost:8080` déroule une visite complète contre une application démarrée avec `POKEDEX_ACCOUNTS=1` et `POKEDEX_API_ORIGINS=https://dex.sylvain.sh` (inscription, équipe enregistrée puis supprimée, `/dex-api/`, origine forgée refusée) ; elle crée un compte et le supprime à la fin. Il faut `curl` et `jq`.

## La vitrine web

Elle vit sur la branche [`next`](https://github.com/20syldev/pokedex/tree/next), avec son propre README : une application Next.js exportée en statique, publiée sur <https://dex.sylvain.sh/> à chaque push sur `next`.

## Intégration continue

| Workflow | Quand | Ce qu'il fait |
| --- | --- | --- |
| [`check.yml`](.github/workflows/check.yml) | à chaque push sur `master` ou `design`, et sur les pull requests | Syntaxe de tous les fichiers PHP, textes complets en français et en anglais, `config.php` jamais suivi par git, construction de l'image Docker, puis une visite avec les comptes activés ([`.github/scripts/accounts.sh`](.github/scripts/accounts.sh)) |
| [`docker.yml`](.github/workflows/docker.yml) | à chaque push sur `master` | Construit l'image de l'application, l'interroge avec une base jetable (et vérifie que rien hors de [`public/`](public/) ne répond), puis la publie sur GHCR |

## Organisation des fichiers

Seul [`public/`](public/) a une adresse web : le code, les réglages et la base restent à côté, hors d'atteinte.

```
public/                  la racine du site
  index.html             la liste, la fiche et l'équipe
  catalog.php            une première page PHP
  compare.php            la comparaison de deux ou trois Pokémon
  save-team.php          enregistrer l'équipe
  my-teams.php           les équipes enregistrées
  delete-team.php        supprimer une équipe
  register.php           créer un compte (avec POKEDEX_ACCOUNTS=1)
  login.php, logout.php  se connecter et se déconnecter
  account.php            mon compte, sa suppression, et l'administration
  privacy.php            la page confidentialité
  .htaccess              les adresses courtes
  api/                   les adresses appelées par le JavaScript, qui répondent du JSON
  dex-api/               le back-end de la vitrine : comptes, parties et équipes en JSON
  dex-api/site/          là où sont envoyés les formulaires du site quand les comptes sont activés
  js/, css/              le JavaScript, la feuille de style et les polices
  tests.html, tests/     les tests (tests/cleanup.php efface les équipes « [test] »)
src/                     les fonctions PHP : base, Pokémon, équipe, types, analyse, comparaison, comptes, sessions, boosters
partials/                les morceaux de page communs : en-tête, pied de page, administration, résumé des données gardées
database/                pokedex.sql (la base) et le Dockerfile de l'image de base de données
database/full/           les Pokémon après le 151e, et les scripts qui écrivent ces données et les textes anglais
lang/                    les textes en français et en anglais, les données anglaises des Pokémon, check.php
docker/                  les réglages de la base et d'Apache dans Docker
router.php               les adresses courtes avec « php -S »
config.example.php       modèle de config.php (identifiants de la base)
.htaccess                pour XAMPP et MAMP : renvoie chaque adresse vers public/
compose.yaml             les conteneurs du projet
Dockerfile               la recette de l'image de l'application
.github/                 l'intégration continue, le déploiement et le logo du dépôt
```

## Le parcours

Le projet a été construit sur trois branches, une par jour : `day-1` (JavaScript), `day-2` (PHP et base de données) et `day-3` (Docker). `master` porte le résultat final : l'habillage « Dex signé » y a été ajouté après le rendu, et la vitrine web vit sur la branche `next`. Les fichiers, à la racine sur les branches des jours, y sont rangés : là où les consignes citent [`catalog.php`](public/catalog.php) ou [`api/`](public/api/), il faut lire [`public/catalog.php`](public/catalog.php) ou [`public/api/`](public/api/).

## Design

L'habillage est celui de la direction « Dex signé » : une coque de Pokédex rouge, du papier crème, les polices Bricolage Grotesque (titres) et Outfit (texte), une icône par type et une carte qui signe l'auteur (page de la liste uniquement, une signature compacte partout ailleurs). Il a été fait **mobile d'abord** (de 320 px à 1280 px) et vérifié avec les règles WCAG 2.2 niveau AA.

- **Ce qui a changé** : [`public/css/style.css`](public/css/style.css) est entièrement réécrit (thème clair et sombre selon le système, mouvement réduit, couleurs forcées), les polices sont auto-hébergées dans [`public/css/fonts/`](public/css/fonts/) (aucune requête vers Google Fonts), les pages [`index.html`](public/index.html), [`my-teams.php`](public/my-teams.php) et `partials/*.php` reçoivent un balisage additif (lien d'évitement, repères, barre d'onglets, crédits), et deux petits scripts s'ajoutent sans toucher aux autres : [`public/js/ux.js`](public/js/ux.js) (annonces pour les lecteurs d'écran, focus à l'ouverture d'une fiche, bouton « retour » du téléphone qui ferme la fiche ouverte, bouton « Choisir un Pokémon » dans les emplacements libres) et [`public/js/teams.js`](public/js/teams.js) (confirmation avant de supprimer une équipe).
- **Ce qui n'a pas changé** : les `id`, les classes et la structure que `public/js/*.js` fabriquent et que les tests interrogent. [`tests.html`](public/tests.html) donne le même résultat qu'avant.
- **Mobile** : barre d'onglets collée en bas de l'écran (Pokédex, Mon équipe, Comparer, Mes équipes), bouton « Ajouter à l'équipe » collé au-dessus, cibles tactiles d'au moins 44 px, champs à 16 px, zones sûres (`env(safe-area-inset-*)`) et `dvh`. Sur grand écran, la barre passe en haut.
- **Les crédits** : un bouton « i » en bas à droite de chaque page ([`index.html`](public/index.html) et [`partials/footer.php`](partials/footer.php), sans JavaScript) ouvre le panneau « Crédits et mentions » : le design adapté de Ricardo Schiniegoski (CC BY 4.0), PokéAPI, les licences des polices et des icônes, la mention de marque Nintendo, Game Freak et The Pokémon Company, un résumé de ce que le site garde d'un compte et la signature « Conçu par Sylvain L. » qui renvoie vers sylvain.sh. Ne les retire pas en modifiant ce panneau, et garde les deux copies identiques. Au-dessus, le même pied de page renvoie vers `/privacy` ; ses textes (`policy.*`) décrivent pokedex.sylvain.sh et sont à revoir, avec la date de [`public/privacy.php`](public/privacy.php), quand les durées ou les services changent.

## Crédits

- Design adapté du [Pokédex de Ricardo Schiniegoski](https://www.figma.com/community/file/979132880663340794), sous licence CC BY 4.0.
- Données et images : [PokéAPI](https://pokeapi.co/).
- Pokémon et les noms des personnages sont des marques de Nintendo, Game Freak et The Pokémon Company. Ce dépôt sert uniquement à l'apprentissage.
- Polices [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) et [Outfit](https://github.com/Outfitio/Outfit-Fonts), sous licence SIL Open Font License 1.1 : les licences sont dans [`public/css/fonts/`](public/css/fonts/).
- Icônes : formes de [Lucide](https://lucide.dev/) (licences ISC et MIT, voir [`public/css/lucide-LICENSE.txt`](public/css/lucide-LICENSE.txt)) et une tête de dragon dessinée pour ce projet. La marque du site (un P dont la jambe finit en ruban de marque-page, dans le bandeau du README, l'en-tête et l'icône de l'onglet du navigateur) est elle aussi dessinée pour ce projet.
- Le point de départ du projet est celui de la formation de Mickaël Lambert.

## Auteur

**Sylvain L.** ([20syldev](https://github.com/20syldev)) : conception, design et intégration.

## Licence

Code sous licence MIT. Voir [`LICENSE`](LICENSE).
