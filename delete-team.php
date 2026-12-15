<?php
// Étape 7, bonus ★★★ : POST delete-team.php (le bouton « Supprimer » de my-teams.php) supprime une équipe.

require __DIR__ . '/src/db.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id = (int) filter_var($_POST['id'] ?? '', FILTER_VALIDATE_INT);
    $statement = getDb()->prepare('DELETE FROM team WHERE id = :id');
    $statement->execute(['id' => $id]);
}

// Fourni : retour à la liste (avec le message seulement si la requête était un POST).
header('Location: my-teams.php' . ($_SERVER['REQUEST_METHOD'] === 'POST' ? '?deleted=1' : ''));
exit;
