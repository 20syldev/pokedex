<?php
// Étape 5 : la connexion à la base de données, partagée par tous les fichiers PHP.

/**
 * ★ getDb : la connexion PDO à la base, ouverte une seule fois puis réutilisée.
 *
 * Reçoit : rien. Les réglages (host, port, dbname, user, password) sont dans config.php,
 *   que tu as copié depuis config.example.php : $config = require __DIR__ . '/../config.php';
 * Renvoie : un objet PDO, connecté à la base pokedex.
 * Règles :
 *   - l'adresse de connexion (le DSN) s'écrit "mysql:host=…;port=…;dbname=…;charset=utf8mb4" ;
 *   - deux options : PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION (une erreur SQL lance une exception,
 *     au lieu de passer en silence) et PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC (chaque ligne
 *     arrive en tableau associatif : $row['name']) ;
 *   - la connexion s'ouvre une seule fois, même si getDb() est appelée dix fois (variable static).
 */
function getDb(): PDO
{
    // static : la variable survit entre deux appels, donc la connexion ne s'ouvre qu'une fois.
    static $pdo = null;
    if ($pdo === null) {
        $config = require __DIR__ . '/../config.php';
        $dsn = "mysql:host={$config['host']};port={$config['port']};dbname={$config['dbname']};charset=utf8mb4";
        $pdo = new PDO($dsn, $config['user'], $config['password'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    }
    return $pdo;
}
