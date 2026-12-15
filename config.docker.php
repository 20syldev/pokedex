<?php
// Wednesday (provided): the settings of the database when the application runs in Docker.
// The Dockerfile copies this file to config.php inside the image. The values come from
// environment variables, set in compose.yaml: nothing secret is written in the image.

return [
    'host' => getenv('DB_HOST') ?: 'db',
    'port' => (int) (getenv('DB_PORT') ?: 3306),
    'dbname' => getenv('DB_NAME') ?: 'pokedex',
    'user' => getenv('DB_USER') ?: 'root',
    'password' => getenv('DB_PASSWORD') ?: '',
];
