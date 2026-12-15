# Pokédex, mercredi (Docker)

Le projet fil rouge des trois jours : un Pokédex des 151 premiers Pokémon, avec une équipe à composer.

- **Lundi (JavaScript)** : récupérer les données, afficher la liste et la fiche, composer l'équipe.
- **Mardi (PHP)** : la même application servie par PHP, avec une base de données et l'équipe enregistrée.
- **Mercredi (Git et Docker)** : finitions, puis l'application en conteneurs.

Tu es sur la base de mercredi : la solution de mardi, plus les fichiers Docker à compléter (`compose.yaml`, `Dockerfile`). L'application marche déjà avec XAMPP ou MAMP ; aujourd'hui, elle part dans des conteneurs.

## Démarrer

1. Docker Desktop est lancé (Windows, Mac) : `docker run hello-world` affiche « Hello from Docker! ».
2. Étape 8 : la base de données passe dans un conteneur. L'application reste sur XAMPP ou MAMP, avec `config.php` sur le port `3307`.
3. Étape 9 : toute l'application passe dans des conteneurs, avec `docker compose up -d --build`. Elle s'ouvre alors sur :

   | | Adresse |
   |---|---|
   | Le Pokédex | `http://localhost:8080/` |
   | Les tests | `http://localhost:8080/tests.html` |

4. Étape 10 : l'image part sur Docker Hub.

## Les étapes

Les énoncés sont sur le site de la formation, dans le projet **Pokédex** : une page par étape, avec sa mission. Dans le code, chaque `TODO` porte son niveau (★ facile, ★★ moyen, ★★★ difficile) et le nom de la section de la page de l'étape où se trouve sa consigne.

## Les tests

`tests.html`, ouvert par le serveur, lance les tests de mardi et de mercredi. La colonne de gauche donne le score de chaque étape : c'est lui qui compte, la grande jauge compte toute la journée. Clique sur un test raté pour voir ce qu'il a envoyé et ce que ton PHP a répondu.

Les tests créent des équipes nommées « [test] … » et les suppriment ensuite. Ne modifie pas les tests pour les faire passer : modifie ton code.

## Bloqué ?

Après chaque correction en direct, la solution de l'étape est sur une branche de ce dépôt. Pour remplacer seulement les fichiers de l'étape, sans toucher au reste :

```bash
git fetch starter
git checkout starter/step-4-solution -- catalog.php
```

| Étape | Branche | Fichiers |
|---|---|---|
| 4 | `step-4-solution` | `catalog.php` |
| 5 | `step-5-solution` | `src/db.php` `src/pokemon.php` `catalog.php` `api/pokemon.php` |
| 6 | `step-6-solution` | `src/team.php` `api/team.php` |
| 7 | `step-7-solution` | `save-team.php` `my-teams.php` `delete-team.php` |
| 8 | `step-8-solution` | `compose.yaml` |
| 9 | `step-9-solution` | `Dockerfile` `compose.yaml` |
| 10 | `step-10-solution` | `compose.yaml` `database/Dockerfile` |

Récupérer une solution est permis, mais ça se voit dans l'historique et ça ne compte pas comme une étape faite.

## Organisation des fichiers

```
catalog.php          étape 4 : une première page PHP
partials/            l'en-tête et le pied de page communs, fournis
config.example.php   modèle de config.php (identifiants de la base)
database/pokedex.sql la base, à importer dans phpMyAdmin (étape 5) ou dans un conteneur (étape 8)
src/                 les fonctions PHP : base, Pokémon, équipe
api/                 les adresses appelées par le JavaScript, qui répondent du JSON
save-team.php        étape 7 : enregistrer l'équipe
my-teams.php         étape 7 : les équipes enregistrées
delete-team.php      étape 7, bonus : supprimer une équipe
js/                  le JavaScript de lundi, branché sur api/
tests.html, tests/   les tests de mardi et de mercredi (tests/cleanup.php efface les équipes « [test] »)
compose.yaml         étapes 8 et 9 : les conteneurs du projet
Dockerfile           étape 9 : la recette de l'image de l'application
.dockerignore        ce qui n'entre jamais dans l'image, fourni
config.docker.php    les réglages de la base dans Docker, fournis
api/db-info.php      où tournent la base et le serveur web (tests des étapes 8 et 9), fourni
```


## Crédits

- Design adapté du [Pokédex de Ricardo Schiniegoski](https://www.figma.com/community/file/979132880663340794), sous licence CC BY 4.0.
- Données et images : [PokéAPI](https://pokeapi.co/).
- Pokémon et les noms des personnages sont des marques de Nintendo, Game Freak et The Pokémon Company. Ce dépôt sert uniquement à l'apprentissage.
- Code sous licence MIT.
