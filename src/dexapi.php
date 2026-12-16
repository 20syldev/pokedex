<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/json.php';
require_once __DIR__ . '/account.php';
require_once __DIR__ . '/collection.php';

// HTTP status of each error code
const API_STATUS = [
    'disabled' => 404,
    'origin' => 403,
    'auth' => 401,
    'csrf' => 403,
    'invalid' => 400,
    'taken' => 409,
    'full' => 503,
    'throttled' => 429,
    'funds' => 409,
    'claimed' => 409,
    'notEmpty' => 409,
    'unavailable' => 503,
];

// French message shown when an endpoint gives no better one
const API_MESSAGES = [
    'disabled' => 'Les comptes sont désactivés sur ce serveur.',
    'origin' => "Demande refusée : elle vient d'un autre site.",
    'auth' => 'Connectez-vous pour continuer.',
    'csrf' => 'Jeton refusé : rechargez la page.',
    'invalid' => 'Demande invalide.',
    'taken' => "Ce nom d'utilisateur est déjà pris.",
    'full' => 'Le nombre maximal de comptes est atteint : aucun nouveau compte ne peut être créé.',
    'throttled' => "Trop d'essais pour ce nom d'utilisateur : réessayez dans 10 minutes.",
    'funds' => "Vous n'avez pas assez de pièces.",
    'claimed' => "Récompense déjà reçue aujourd'hui.",
    'notEmpty' => "Ce compte a déjà une partie : rien n'a été importé.",
    'unavailable' => 'Le serveur des comptes est indisponible : réessayez plus tard.',
];

/**
 * Stops with an error of the contract.
 *
 * @param code - Key of API_STATUS
 * @param message - French text, the usual one of the code by default
 */
function apiError(string $code, ?string $message = null): never
{
    sendJson(['error' => $code, 'message' => $message ?? API_MESSAGES[$code]], API_STATUS[$code]);
}

/**
 * Other sites allowed to call the API with the cookie of the visitor, from POKEDEX_API_ORIGINS.
 *
 * @returns Origins such as "https://dex.sylvain.sh", none by default
 */
function apiOrigins(): array
{
    $list = explode(',', (string) getenv('POKEDEX_API_ORIGINS'));
    return array_values(array_filter(array_map(fn (string $origin) => rtrim(trim($origin), '/'), $list)));
}

/**
 * Opens an endpoint: headers, CORS, accounts switch, method and, for a POST, the origin.
 *
 * @param methods - Methods the endpoint answers
 */
function apiStart(array $methods): void
{
    set_exception_handler(function (Throwable $error): void {
        // The message and the place only: a full trace could write the arguments of a call into the log
        error_log('dex-api: ' . $error->getMessage() . ' in ' . $error->getFile() . ':' . $error->getLine());
        apiError('unavailable');
    });

    // session_start() would replace the Cache-Control header by its own
    session_cache_limiter('');
    header('Cache-Control: no-store');
    header('Vary: Origin');

    $origin = is_string($_SERVER['HTTP_ORIGIN'] ?? null) ? $_SERVER['HTTP_ORIGIN'] : '';
    $listed = in_array($origin, apiOrigins(), true);
    if ($listed) {
        header("Access-Control-Allow-Origin: $origin");
        header('Access-Control-Allow-Credentials: true');
    }

    if (!accountsEnabled()) {
        apiError('disabled');
    }
    $method = $_SERVER['REQUEST_METHOD'];
    if (!in_array($method, $methods, true)) {
        apiError('invalid', 'Méthode non prise en charge.');
    }

    // A browser always names the origin of a POST: without it, or from elsewhere, nothing is written
    $host = $_SERVER['HTTP_HOST'] ?? '';
    if ($method === 'POST' && !$listed && $origin !== "https://$host" && $origin !== "http://$host") {
        apiError('origin');
    }
}

/**
 * Reads the account of the visitor without creating a session, then frees the session.
 *
 * A logged-in POST also needs the CSRF token.
 *
 * @param required - Answers 401 when nobody is logged in
 * @returns The account row, or null
 */
function apiAccount(bool $required): ?array
{
    resumeSession();
    $account = currentAccount();
    if ($account !== null && $_SERVER['REQUEST_METHOD'] === 'POST' && !csrfValid()) {
        apiError('csrf');
    }

    // Two requests of one visitor must not wait for each other, writes are serialized by the database
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_write_close();
    }
    if ($account === null && $required) {
        apiError('auth');
    }
    return $account;
}

/**
 * Reads a posted number made of digits only.
 *
 * @param key - Name of the field
 * @param max - Largest value accepted
 * @returns The number
 */
function apiNumber(string $key, int $max): int
{
    $value = postString($key);
    if (!ctype_digit($value) || strlen($value) > 12 || (int) $value > $max) {
        apiError('invalid');
    }
    return (int) $value;
}

/**
 * Database for the endpoints of the games, which need their tables.
 *
 * @returns The connection
 */
function apiGameDb(): PDO
{
    $db = getDb();
    if (!gameTablesAvailable($db)) {
        apiError('unavailable');
    }
    return $db;
}

/**
 * Answers the session object of the contract.
 *
 * @param db - Database connection
 * @param account - Account row
 * @param extra - Keys added next to the session, such as "pack"
 */
function sendSession(PDO $db, array $account, array $extra = []): never
{
    $accountId = (int) $account['id'];

    // One snapshot for every table, so a write in between cannot mix two states
    $db->beginTransaction();
    $state = accountState($db, $accountId);
    $db->commit();
    sendJson([
        'account' => ['username' => $account['username']],
        'csrf' => csrfToken(),
        'state' => $state,
    ] + $extra);
}
