<h1 align="center">
    <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg" />
        <img src="assets/logo-light.svg" alt="Pokédex" width="420" />
    </picture>
</h1>

<p align="center"><em>Le Pokédex de poche : une application PHP et Docker, et sa vitrine web</em></p>

Un Pokédex des 151 premiers Pokémon avec une équipe à composer, construit en trois jours : JavaScript le lundi, PHP et MariaDB le mardi, Docker le mercredi. Le dépôt contient aussi une vitrine web qui reprend l'habillage « Dex signé » et l'étend à tous les Pokémon : <https://20syldev.github.io/pokedex/>.

## Ce que contient le dépôt

| Version | Où | Ce que c'est |
| --- | --- | --- |
| **Application PHP** | la racine | La liste, la recherche, le tri, la fiche détaillée et l'équipe de 6, servies par PHP avec une base MariaDB. Elle tourne en local ou dans des conteneurs, avec l'habillage « Dex signé » (mobile d'abord, vérifié WCAG 2.2 AA, voir [Design](#design)). |
| **Vitrine web** | [`web/`](web/) | Une application Next.js statique, en ligne sur GitHub Pages : les 1 025 Pokémon, faiblesses, évolutions, analyse d'équipe, comparateur, quiz, collection et boosters. |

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

La base `pokedex` est remplie au premier démarrage avec les 151 Pokémon (`database/pokedex.sql`). `docker compose down` arrête tout, le volume `db-data` garde les équipes enregistrées.

Sans Docker (Apache ou XAMPP, PHP 8.3 et MariaDB) : importer `database/pokedex.sql`, copier `config.example.php` en `config.php`, y mettre les identifiants de la base, puis ouvrir le dossier dans le serveur web. `config.php` n'est jamais suivi par git.

L'image de l'application est publiée sur Docker Hub : `20syldev/pokedex:1.0`. Elle ne contient que l'application, sans base de données : elle fonctionne avec le `compose.yaml` du dépôt, pas toute seule.

## Les tests

`tests.html`, ouvert par le serveur, lance les tests des étapes de mardi et de mercredi dans le navigateur. Il crée des équipes nommées « [test] … » et les supprime ensuite. Le score attendu est de 28 sur 28 avec Docker.

## La vitrine web

Next.js (export statique), React 19, TypeScript strict, Tailwind CSS v4 et shadcn/ui, avec un thème clair, sombre ou système. Les données des 1 025 Pokémon viennent de [PokéAPI](https://pokeapi.co/) et sont stockées dans le dépôt, donc le site marche sans réseau côté serveur.

```bash
cd web
npm install
npm run dev        # http://127.0.0.1:2751
```

Les scripts, la structure et les pages sont décrits dans [`web/README.md`](web/README.md).

## Intégration continue

| Workflow | Quand | Ce qu'il fait |
| --- | --- | --- |
| [`check.yml`](.github/workflows/check.yml) | à chaque push sur `master` ou `design`, et sur les pull requests | Contrôles de la vitrine (types, lint, mise en forme, tests, contrastes, build), syntaxe de tous les fichiers PHP, construction de l'image Docker |
| [`pages.yml`](.github/workflows/pages.yml) | à chaque push sur `master` | Construit la vitrine et la déploie sur GitHub Pages |

## Organisation des fichiers

```
catalog.php          une première page PHP
partials/            l'en-tête et le pied de page communs
config.example.php   modèle de config.php (identifiants de la base)
config.docker.php    les réglages de la base dans Docker
database/            pokedex.sql (la base) et le Dockerfile de l'image de base de données
src/                 les fonctions PHP : base, Pokémon, équipe
api/                 les adresses appelées par le JavaScript, qui répondent du JSON
save-team.php        enregistrer l'équipe
my-teams.php         les équipes enregistrées
delete-team.php      supprimer une équipe
js/                  le JavaScript, branché sur api/
tests.html, tests/   les tests (tests/cleanup.php efface les équipes « [test] »)
compose.yaml         les conteneurs du projet
Dockerfile           la recette de l'image de l'application
web/                 la vitrine Next.js
assets/              le logo du dépôt
.github/workflows/   l'intégration continue et le déploiement
```

## Le parcours

Le projet a été construit sur trois branches, une par jour : `day-1` (JavaScript), `day-2` (PHP et base de données) et `day-3` (Docker). `master` porte le résultat final : l'habillage « Dex signé » et la vitrine web y ont été ajoutés après le rendu.

## Design

L'habillage est celui de la direction « Dex signé » : une coque de Pokédex rouge, du papier crème, la police Poppins et une carte de dresseur qui signe l'auteur (page de la liste uniquement, une signature compacte partout ailleurs). Il a été fait **mobile d'abord** (de 320 px à 1280 px) et vérifié avec les règles WCAG 2.2 niveau AA.

- **Ce qui a changé** : `css/style.css` est entièrement réécrit (thème clair et sombre selon le système, mouvement réduit, couleurs forcées), les polices Poppins sont auto-hébergées dans `css/fonts/` (aucune requête vers Google Fonts), les pages `index.html`, `my-teams.php` et `partials/*.php` reçoivent un balisage additif (lien d'évitement, repères, barre d'onglets, crédits), et deux petits scripts s'ajoutent sans toucher aux autres : `js/ux.js` (annonces pour les lecteurs d'écran, focus à l'ouverture d'une fiche, bouton « retour » du téléphone qui ferme la fiche ouverte, bouton « Choisir un Pokémon » dans les emplacements libres) et `js/teams.js` (confirmation avant de supprimer une équipe).
- **Ce qui n'a pas changé** : les `id`, les classes et la structure que `js/*.js` fabriquent et que les tests interrogent. `tests.html` donne le même résultat qu'avant.
- **Mobile** : barre d'onglets collée en bas de l'écran (Pokédex, Mon équipe, Mes équipes), bouton « Ajouter à l'équipe » collé au-dessus, cibles tactiles d'au moins 44 px, champs à 16 px, zones sûres (`env(safe-area-inset-*)`) et `dvh`. Sur grand écran, la barre passe en haut.
- **Les crédits** : le pied de page de chaque page (`index.html` et `partials/footer.php`) garde le design adapté de Ricardo Schiniegoski (CC BY 4.0), PokéAPI, la mention de marque Nintendo, Game Freak et The Pokémon Company, et la signature « Conçu par Sylvain L. » qui renvoie vers sylvain.sh. Ne les retire pas en modifiant le pied de page.

## Crédits

- Design adapté du [Pokédex de Ricardo Schiniegoski](https://www.figma.com/community/file/979132880663340794), sous licence CC BY 4.0.
- Données et images : [PokéAPI](https://pokeapi.co/).
- Pokémon et les noms des personnages sont des marques de Nintendo, Game Freak et The Pokémon Company. Ce dépôt sert uniquement à l'apprentissage.
- Police [Poppins](https://github.com/itfoundry/Poppins), sous licence SIL Open Font License 1.1 : la licence est dans `css/fonts/OFL.txt`.
- Le point de départ du projet est celui de la formation de Mickaël Lambert.

## Auteur

**Sylvain L.** ([20syldev](https://github.com/20syldev)) : conception, design et intégration.

## Licence

Code sous licence MIT. Voir [`LICENSE`](LICENSE).
