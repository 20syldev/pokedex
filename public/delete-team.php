<?php
// Étape 7, bonus ★★★ : POST delete-team.php (le bouton « Supprimer » de my-teams.php) supprime une équipe.

require __DIR__ . '/../src/db.php';
require __DIR__ . '/../src/account.php';

formAddress('teams');
// The tests of the course post to this file and expect my-teams.php: only the form of dex-api/site/ goes to /teams
$teams = defined('FORM_ENDPOINT') ? 'teams' : 'my-teams.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id = (int) filter_var($_POST['id'] ?? '', FILTER_VALIDATE_INT);
    if (accountsEnabled()) {
        resumeSession();
        $account = currentAccount();
        if ($account === null) {
            redirect('login');
        }
        if (!csrfValid()) {
            rejectForm('teams');
        }
        // The owner is part of the condition: the team of someone else is never touched.
        $statement = getDb()->prepare('DELETE FROM team WHERE id = :id AND account_id = :account_id');
        $statement->execute(['id' => $id, 'account_id' => $account['id']]);
        redirect($statement->rowCount() > 0 ? "$teams?deleted=1" : $teams);
    }
    $statement = getDb()->prepare('DELETE FROM team WHERE id = :id');
    $statement->execute(['id' => $id]);
}

// Fourni : retour à la liste (avec le message seulement si la requête était un POST).
redirect($teams . ($_SERVER['REQUEST_METHOD'] === 'POST' ? '?deleted=1' : ''));
