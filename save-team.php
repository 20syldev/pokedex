<?php
// Étape 7 : POST save-team.php (le formulaire « Enregistrer l'équipe ») enregistre l'équipe, puis redirige.
// Niveaux : ★ facile, ★★ moyen. Fais les TODO dans l'ordre de leurs numéros (les TODO 3 et 4 sont dans my-teams.php).

require __DIR__ . '/src/db.php';
require __DIR__ . '/src/team.php';
require __DIR__ . '/src/account.php';

// With accounts, only an existing session can hold a valid CSRF token: none is created here.
if (accountsEnabled()) {
    resumeSession();
} else {
    openSession();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: index.html');
    exit;
}

if (accountsEnabled() && !csrfValid()) {
    rejectForm();
}

$team = getTeam();

$name = $_POST['name'] ?? '';
// A forged form can send name[]=x (trim() would crash on an array) or bytes that are not UTF-8 (the INSERT would fail).
$name = is_string($name) && mb_check_encoding($name, 'UTF-8') ? trim($name) : '';

// Saving needs a login: the team stays in the session, and the name is kept for the way back.
$account = currentAccount();
if (accountsEnabled() && $account === null) {
    $_SESSION['draft_name'] = mb_substr($name, 0, 40);
    redirect('login.php');
}

if ($name === '' || mb_strlen($name) > 40 || count($team) === 0) {
    header('Location: my-teams.php?error=1');
    exit;
}

$db = getDb();

if ($account === null) {
    $statement = $db->prepare('INSERT INTO team (name) VALUES (:name)');
    $statement->execute(['name' => $name]);
} else {
    // The lock on the account makes two saves sent together wait for each other: the limit holds.
    $db->beginTransaction();
    $db->prepare('SELECT id FROM account WHERE id = :id FOR UPDATE')->execute(['id' => $account['id']]);
    $statement = $db->prepare('SELECT COUNT(*) FROM team WHERE account_id = :account_id');
    $statement->execute(['account_id' => $account['id']]);
    if ((int) $statement->fetchColumn() >= TEAMS_PER_ACCOUNT) {
        $db->rollBack();
        redirect('my-teams.php?error=full');
    }
    $statement = $db->prepare('INSERT INTO team (name, account_id) VALUES (:name, :account_id)');
    $statement->execute(['name' => $name, 'account_id' => $account['id']]);
}
$teamId = (int) $db->lastInsertId();

$statement = $db->prepare('INSERT INTO team_member (team_id, pokemon_id, position) VALUES (:team_id, :pokemon_id, :position)');
foreach ($team as $index => $pokemonId) {
    $statement->execute(['team_id' => $teamId, 'pokemon_id' => $pokemonId, 'position' => $index + 1]);
}
if ($account !== null) {
    $db->commit();
    unset($_SESSION['draft_name']);
}

header('Location: my-teams.php?saved=' . $teamId);
exit;
