<?php
// Provided: deletes the teams saved by the tests (their name starts with "[test]").
// tests.html calls it after the step 7 tests, so your database stays clean,
// however many times you run them. Your own teams are never touched.

require __DIR__ . '/../../src/db.php';
require __DIR__ . '/../../src/json.php';
require __DIR__ . '/../../src/session.php';

// The tests run without accounts. With them, this would delete the teams of every account without a login.
if (accountsEnabled()) {
    http_response_code(404);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJson(['deleted' => 0, 'message' => 'POST uniquement.'], 405);
}

try {
    $statement = getDb()->prepare('DELETE FROM team WHERE name LIKE :prefix');
    $statement->execute(['prefix' => '[test]%']);
    sendJson(['deleted' => $statement->rowCount()]);
} catch (Throwable $error) {
    sendJson(['deleted' => 0, 'message' => 'Nettoyage impossible pour l\'instant (étape 5 pas encore faite ?).'], 500);
}
