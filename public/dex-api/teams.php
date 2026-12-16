<?php

require __DIR__ . '/../../src/dexapi.php';
require __DIR__ . '/../../src/teams.php';

apiStart(['GET', 'POST']);
$account = apiAccount(true);
$accountId = (int) $account['id'];
$db = getDb();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = postString('action');
    if ($action === 'save') {
        $name = trim(postString('name'));
        $ids = parseIds(postString('ids'));
        if (
            !validTeamName($name) || $ids === null || count($ids) > TEAM_MAX
            || count(array_unique($ids)) !== count($ids) || !pokemonExist($db, $ids)
        ) {
            apiError('invalid', 'Donnez un nom à l\'équipe (40 caractères au plus) et de 1 à ' . TEAM_MAX . ' Pokémon différents.');
        }
        if (!saveAccountTeam($db, $accountId, $name, $ids)) {
            apiError('full', 'Un compte garde ' . TEAMS_PER_ACCOUNT . ' équipes au plus : supprimez-en une.');
        }
    } elseif ($action === 'delete') {
        deleteAccountTeam($db, $accountId, apiNumber('id', 4294967295));
    } else {
        apiError('invalid', 'Action inconnue : utilisez save ou delete.');
    }
}

sendJson(['teams' => accountTeams($db, $accountId)]);
