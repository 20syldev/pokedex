<?php
// Fourni : envoie une réponse JSON, puis arrête le script.

/**
 * @param mixed $data ce qu'on envoie (tableau, nombre, texte…)
 * @param int $status le code HTTP : 200 OK, 400 requête invalide, 404 introuvable…
 */
function sendJson(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
