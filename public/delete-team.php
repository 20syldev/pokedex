<?php
// Étape 7, bonus ★★★ : POST delete-team.php (le bouton « Supprimer » de my-teams.php) supprime une équipe.

require __DIR__ . '/../src/db.php';
require __DIR__ . '/../src/account.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id = (int) filter_var($_POST['id'] ?? '', FILTER_VALIDATE_INT);
    if (accountsEnabled()) {
        resumeSession();
        $account = currentAccount();
        if ($account === null) {
            redirect('login.php');
        }
        if (!csrfValid()) {
            rejectForm();
        }
        // The owner is part of the condition: the team of someone else is never touched.
        $statement = getDb()->prepare('DELETE FROM team WHERE id = :id AND account_id = :account_id');
        $statement->execute(['id' => $id, 'account_id' => $account['id']]);
        redirect($statement->rowCount() > 0 ? 'my-teams.php?deleted=1' : 'my-teams.php');
    }
    $statement = getDb()->prepare('DELETE FROM team WHERE id = :id');
    $statement->execute(['id' => $id]);
}

// Fourni : retour à la liste (avec le message seulement si la requête était un POST).
header('Location: my-teams.php' . ($_SERVER['REQUEST_METHOD'] === 'POST' ? '?deleted=1' : ''));
exit;
