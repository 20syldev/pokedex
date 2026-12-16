<?php
// Wednesday (provided): where the database and the web server run. Used by the tests of steps 8 and 9.
// It shows no password.

require __DIR__ . '/../../src/json.php';
require __DIR__ . '/../../src/db.php';

$config = require __DIR__ . '/../../config.php';
$row = getDb()->query('SELECT @@hostname AS hostname, @@version AS version')->fetch();

sendJson([
    'database' => [
        'host' => $config['host'],
        'port' => (int) $config['port'],
        'hostname' => $row['hostname'],
        'version' => $row['version'],
    ],
    'web' => [
        'software' => $_SERVER['SERVER_SOFTWARE'] ?? '',
        // Docker creates this file at the root of every container.
        'inDocker' => file_exists('/.dockerenv'),
    ],
]);
