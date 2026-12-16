<?php
// Fourni (étape 5) : GET api/pokemons.php donne les 151 Pokémon propres, en JSON.
// Il marche dès que getDb() et findAllPokemons() sont écrites.

require __DIR__ . '/../../src/db.php';
require __DIR__ . '/../../src/json.php';
require __DIR__ . '/../../src/pokemon.php';

sendJson(findAllPokemons(getDb()));
