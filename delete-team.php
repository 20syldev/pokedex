<?php
// Étape 7, bonus ★★★ : POST delete-team.php (le bouton « Supprimer » de my-teams.php) supprime une équipe.

require __DIR__ . '/src/db.php';

// TODO 5 ★★★ À toi de jouer. Pourquoi, découpage et indices : page de l'étape 7, section « TODO 5 ».
//   Si la requête est un POST : supprime l'équipe dont l'id est dans $_POST['id'], avec une requête préparée.
//   Ses membres partent avec elle (ON DELETE CASCADE dans database/pokedex.sql).

// Fourni : retour à la liste (avec le message seulement si la requête était un POST).
header('Location: my-teams.php' . ($_SERVER['REQUEST_METHOD'] === 'POST' ? '?deleted=1' : ''));
exit;
