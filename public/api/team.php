<?php
// Étape 6 : l'équipe, gardée dans la session.
//   GET  api/team.php                     donne {"team": [1, 4, 7]}
//   POST api/team.php  action=add&id=25   donne {"ok": true, "team": [...], "message": "Pikachu rejoint votre équipe !"}
//   POST api/team.php  action=remove&id=25 donne {"team": [...]}
// Le JavaScript de l'équipe (js/team.js) appelle déjà ce fichier : fourni.

require __DIR__ . '/../../src/db.php';
require __DIR__ . '/../../src/json.php';
require __DIR__ . '/../../src/team.php';
require __DIR__ . '/../../src/account.php';

openSession();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $data = ['team' => getTeam()];
    // With accounts, the static page also needs to know who is there, and the token of its save form.
    if (accountsEnabled()) {
        $account = currentAccount();
        $data['account'] = ['username' => $account['username'] ?? null];
        $data['csrf'] = csrfToken();
        $data['draftName'] = $_SESSION['draft_name'] ?? '';
    }
    sendJson($data);
}

$action = $_POST['action'] ?? '';
$id = (int) filter_var($_POST['id'] ?? '', FILTER_VALIDATE_INT);

if ($action === 'add') {
    $result = addToTeam(getDb(), $id);
    sendJson(['ok' => $result['ok'], 'team' => getTeam(), 'message' => $result['message']], $result['ok'] ? 200 : 400);
}

if ($action === 'remove') {
    removeFromTeam($id);
    sendJson(['team' => getTeam()]);
}

sendJson(['message' => 'Action inconnue : utilisez add ou remove.'], 400);
