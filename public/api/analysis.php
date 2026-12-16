<?php

// GET api/analysis.php?team=25,6: defense table and up to three suggestions, from the ids alone (no session)

require __DIR__ . '/../../src/db.php';
require __DIR__ . '/../../src/json.php';
require __DIR__ . '/../../src/pokemon.php';
require __DIR__ . '/../../src/team.php';
require __DIR__ . '/../../src/analysis.php';

$team = $_GET['team'] ?? '';
$ids = is_string($team) ? array_slice(array_unique(array_map('intval', explode(',', $team))), 0, TEAM_MAX) : [];

$all = findAllPokemons(getDb());
$members = array_values(array_filter($all, fn (array $pokemon) => in_array($pokemon['id'], $ids, true)));
$rows = $members === [] ? [] : defenseRows($members);

sendJson([
    'summary' => $members === [] ? '' : dangerSentence($rows),
    'defense' => $rows,
    'suggestions' => suggestPatches($members, $all),
]);
