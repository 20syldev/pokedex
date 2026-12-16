<?php

// The short addresses of public/.htaccess, for a trial without Apache: php -S localhost:8000 -t public router.php
const SHORT_ADDRESSES = [
    '/teams' => '/my-teams.php',
    '/catalog' => '/catalog.php',
    '/compare' => '/compare.php',
    '/register' => '/register.php',
    '/login' => '/login.php',
    '/account' => '/account.php',
    '/privacy' => '/privacy.php',
];

$path = (string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (!isset(SHORT_ADDRESSES[$path])) {
    return false;
}
require __DIR__ . '/public' . SHORT_ADDRESSES[$path];
return true;
