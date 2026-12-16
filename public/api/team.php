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

/**
 * With accounts, what the static page needs besides the team: who is there and the token of its save form.
 *
 * @returns "account", "csrf" (empty without a session) and "draftName", or nothing without accounts
 */
function teamAccount(): array
{
    if (!accountsEnabled()) {
        return [];
    }
    $account = currentAccount();
    return [
        'account' => ['username' => $account['username'] ?? null],
        'csrf' => session_status() === PHP_SESSION_ACTIVE ? csrfToken() : '',
        'draftName' => $_SESSION['draft_name'] ?? '',
    ];
}

$write = $_SERVER['REQUEST_METHOD'] !== 'GET';

// With accounts, a change comes by dex-api/site/team.php, and reading creates no session
if ($write && accountsEnabled() && !defined('FORM_ENDPOINT')) {
    sendJson(['message' => 'La page a changé : rechargez-la, puis recommencez.'], 403);
}
if ($write || !accountsEnabled()) {
    openSession();
} else {
    resumeSession();
}

if (!$write) {
    sendJson(['team' => getTeam()] + teamAccount());
}

$action = $_POST['action'] ?? '';
$id = (int) filter_var($_POST['id'] ?? '', FILTER_VALIDATE_INT);

if ($action === 'add') {
    $result = addToTeam(getDb(), $id);
    sendJson(['ok' => $result['ok'], 'team' => getTeam(), 'message' => $result['message']] + teamAccount(), $result['ok'] ? 200 : 400);
}

if ($action === 'remove') {
    removeFromTeam($id);
    sendJson(['team' => getTeam()] + teamAccount());
}

sendJson(['message' => 'Action inconnue : utilisez add ou remove.'], 400);
