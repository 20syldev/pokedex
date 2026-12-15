# Pokédex, mardi (PHP)

Le projet fil rouge des trois jours : un Pokédex des 151 premiers Pokémon, avec une équipe à composer.

- **Lundi (JavaScript)** : récupérer les données, afficher la liste et la fiche, composer l'équipe.
- **Mardi (PHP)** : la même application servie par PHP, avec une base de données et l'équipe enregistrée.
- **Mercredi (Git et Docker)** : finitions, puis l'application en conteneurs.

Tu es sur la base de mardi : la solution de lundi, plus les fichiers PHP à compléter. Le JavaScript de lundi est déjà branché sur ton futur PHP.

## Démarrer

1. Démarre Apache et MySQL (XAMPP ou MAMP).
2. Ton dépôt doit être dans le dossier `htdocs` : `C:\xampp\htdocs` (XAMPP sur Windows), `/Applications/MAMP/htdocs` (MAMP), `/opt/lampp/htdocs` (XAMPP sur Linux). La marche à suivre complète est au début de l'étape 4, sur le site de la formation.
3. Ouvre les pages **par le serveur**, jamais en double-cliquant :

   | | XAMPP | MAMP |
   |---|---|---|
   | Le catalogue | `http://localhost/pokedex/catalog.php` | `http://localhost:8888/pokedex/catalog.php` |
   | Les tests | `http://localhost/pokedex/tests.html` | `http://localhost:8888/pokedex/tests.html` |

4. À partir de l'étape 5 : copie `config.example.php` en `config.php` et mets-y les identifiants de ta base. `config.php` n'est jamais commité.

## Les étapes

Les énoncés sont sur le site de la formation, dans le projet **Pokédex** : une page par étape, avec sa mission. Dans le code, chaque `TODO` porte son niveau (★ facile, ★★ moyen, ★★★ difficile) et le nom de la section de la page de l'étape où se trouve sa consigne.

## Les tests

`tests.html`, ouvert par le serveur, lance les tests de mardi. La colonne de gauche donne le score de chaque étape : c'est lui qui compte, la grande jauge compte toute la journée. Clique sur un test raté pour voir ce qu'il a envoyé et ce que ton PHP a répondu.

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

Récupérer une solution est permis, mais ça se voit dans l'historique et ça ne compte pas comme une étape faite.

## Organisation des fichiers

```
catalog.php          étape 4 : une première page PHP
partials/            l'en-tête et le pied de page communs, fournis
config.example.php   modèle de config.php (identifiants de la base)
database/pokedex.sql la base, à importer dans phpMyAdmin (étape 5)
src/                 les fonctions PHP : base, Pokémon, équipe
api/                 les adresses appelées par le JavaScript, qui répondent du JSON
save-team.php        étape 7 : enregistrer l'équipe
my-teams.php         étape 7 : les équipes enregistrées
delete-team.php      étape 7, bonus : supprimer une équipe
js/                  le JavaScript de lundi, branché sur api/
tests.html, tests/   les tests de mardi (tests/cleanup.php efface les équipes « [test] »)
```


## Crédits

- Design adapté du [Pokédex de Ricardo Schiniegoski](https://www.figma.com/community/file/979132880663340794), sous licence CC BY 4.0.
- Données et images : [PokéAPI](https://pokeapi.co/).
- Pokémon et les noms des personnages sont des marques de Nintendo, Game Freak et The Pokémon Company. Ce dépôt sert uniquement à l'apprentissage.
- Code sous licence MIT.
