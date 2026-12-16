<?php

require_once __DIR__ . '/i18n.php';
require_once __DIR__ . '/session.php';

const TEAMS_PER_ACCOUNT = 20;

// Bounds the database and, with SESSIONS_PER_ACCOUNT, the long-lived session files
const ACCOUNTS_MAX = 1000;
const USERNAME_PATTERN = '/\A[A-Za-z0-9_-]{3,20}\z/';
const PASSWORD_MIN = 10;
const PASSWORD_MAX = 200;
const PASSWORD_OPTIONS = ['cost' => 11];

// Long enough, but among the first ones anybody would try
const PASSWORD_COMMON = [
    '0123456789', '1234567890', '0987654321', '1234512345', '123456789a', '1q2w3e4r5t', 'abcdefghij', 'password12',
    'password123', 'password1234', 'motdepasse', 'motdepasse1', 'motdepasse123', 'azertyuiop', 'qwertyuiop',
    'azerty1234', 'azerty12345', 'azerty123456', 'qwerty1234', 'qwerty12345', 'iloveyou123', 'pokemon123',
    'pikachu123',
];

// Hash of a random value, so an unknown username takes as long as a wrong password
const UNKNOWN_ACCOUNT_HASH = '$2y$11$e0VwJM4hvhy7OZH0Sg1uT.RgkPuX8UGbUmAViqOQYCv10oqt4Grde';

/**
 * Reads a text field of a form, a forged one can be an array or invalid UTF-8.
 *
 * @param key - Name of the field
 * @returns The value, or an empty string when it is not valid text
 */
function postString(string $key): string
{
    $value = $_POST[$key] ?? '';
    return is_string($value) && mb_check_encoding($value, 'UTF-8') ? $value : '';
}

/**
 * Digests a password so that bcrypt, which stops at 72 bytes, takes all of it into account.
 *
 * @param password - Password as typed
 * @returns A 64 character digest
 */
function passwordDigest(string $password): string
{
    return base64_encode(hash_hmac('sha384', $password, 'pokedex-account', true));
}

/**
 * Hashes a password for storage.
 *
 * @param password - Password as typed
 * @returns The bcrypt hash
 */
function hashPassword(string $password): string
{
    return password_hash(passwordDigest($password), PASSWORD_BCRYPT, PASSWORD_OPTIONS);
}

/**
 * Tells whether a password matches a stored hash.
 *
 * @param password - Password as typed
 * @param hash - Stored bcrypt hash
 * @returns True when they match
 */
function verifyPassword(string $password, string $hash): bool
{
    return password_verify(passwordDigest($password), $hash);
}

/**
 * Spots a password guessed at once: one repeated character, the username or a common one.
 *
 * @param password - Candidate password
 * @param username - Username of the account
 * @returns True when it must be refused
 */
function weakPassword(string $password, string $username): bool
{
    $lower = mb_strtolower($password);
    return preg_match('/\A(.)\1*\z/su', $lower) === 1
        || $lower === strtolower($username)
        || in_array($lower, PASSWORD_COMMON, true);
}

/**
 * Checks a username and a password, with one answer for both mistakes.
 *
 * @param db - Database connection
 * @param username - Typed username, any case
 * @param password - Typed password
 * @returns The account id, or null when they do not match
 */
function checkCredentials(PDO $db, string $username, string $password): ?int
{
    $account = false;
    if (preg_match(USERNAME_PATTERN, $username)) {
        // The collation of the column ignores the case.
        $statement = $db->prepare('SELECT id, password_hash FROM account WHERE username = :username');
        $statement->execute(['username' => $username]);
        $account = $statement->fetch();
    }
    $matches = verifyPassword($password, $account === false ? UNKNOWN_ACCOUNT_HASH : $account['password_hash']);
    return $account !== false && $matches ? (int) $account['id'] : null;
}

/**
 * Tells whether the account limit is reached, two simultaneous registrations may pass it by one.
 *
 * @param db - Database connection
 * @returns True when no account can be added
 */
function accountsFull(PDO $db): bool
{
    return (int) $db->query('SELECT COUNT(*) FROM account')->fetchColumn() >= ACCOUNTS_MAX;
}

/**
 * Creates an account.
 *
 * @param db - Database connection
 * @param username - Chosen username
 * @param password - Chosen password
 * @returns The new id, or null when the username is taken
 */
function createAccount(PDO $db, string $username, string $password): ?int
{
    $statement = $db->prepare('INSERT INTO account (username, password_hash) VALUES (:username, :password_hash)');
    try {
        $statement->execute(['username' => $username, 'password_hash' => hashPassword($password)]);
    } catch (PDOException $error) {
        // 23000: the UNIQUE index, which also settles two registrations sent at the same moment.
        if ($error->getCode() === '23000') {
            return null;
        }
        throw $error;
    }
    return (int) $db->lastInsertId();
}

/**
 * Deletes an account, its teams follow through ON DELETE CASCADE, and closes its sessions.
 *
 * @param db - Database connection
 * @param id - Account id
 */
function deleteAccount(PDO $db, int $id): void
{
    $db->prepare('DELETE FROM account WHERE id = :id')->execute(['id' => $id]);
    dropAccountSessions($id);
}

/**
 * Reads the account of the open session, a session of a deleted account is logged out.
 *
 * @returns The account row, or null
 */
function currentAccount(): ?array
{
    static $found = [];
    if (!accountsEnabled() || session_status() !== PHP_SESSION_ACTIVE || !isset($_SESSION['account_id'])) {
        return null;
    }
    $id = (int) $_SESSION['account_id'];
    if (!isset($found[$id])) {
        $statement = getDb()->prepare('SELECT id, username, password_hash, created_at FROM account WHERE id = :id');
        $statement->execute(['id' => $id]);
        $account = $statement->fetch();
        if ($account === false) {
            signOut();
            return null;
        }
        $found[$id] = $account;
    }
    return $found[$id];
}

/**
 * Picks the page shown after logging in: the composed team when the visitor was saving it.
 *
 * @param default - Page used when no team is waiting
 * @returns The address to go to
 */
function afterSignIn(string $default): string
{
    return isset($_SESSION['draft_name']) ? './#equipe' : $default;
}

/**
 * Sends the visitor to another page and stops.
 *
 * @param location - Address to go to
 */
function redirect(string $location): never
{
    // Seen from dex-api/site/, the pages are two folders up
    if (defined('FORM_ENDPOINT')) {
        $location = '../../' . preg_replace('#^\./#', '', $location);
    }
    header('Location: ' . $location);
    exit;
}

/**
 * Answers 404 when accounts are off, so the account pages do not exist.
 */
function requireAccountsEnabled(): void
{
    if (!accountsEnabled()) {
        http_response_code(404);
        exit;
    }
}

/**
 * Refuses a form without the right CSRF token or posted to the wrong address: nothing is changed, and the page it
 * came from says so.
 *
 * @param page - Address of that page
 */
function rejectForm(string $page): never
{
    redirect($page . (str_contains($page, '?') ? '&' : '?') . 'expired=1');
}

/**
 * Keeps the writes of the site under /dex-api/, the one path the rate limiting rule covers: with accounts, a form
 * sent straight to a page changes nothing, and dex-api/site/ only takes forms.
 *
 * @param page - Address of the page that holds the form
 */
function formAddress(string $page): void
{
    if (!accountsEnabled()) {
        return;
    }
    $posted = $_SERVER['REQUEST_METHOD'] === 'POST';
    if ($posted && !defined('FORM_ENDPOINT')) {
        rejectForm($page);
    }
    if (!$posted && defined('FORM_ENDPOINT')) {
        redirect($page);
    }
}

/**
 * Reads the messages the address asks a page to show, anything else is dropped.
 *
 * @returns Each known flag of the query, set to 1
 */
function pageFlags(): array
{
    return array_fill_keys(array_keys(array_intersect_key($_GET, ['bye' => 1, 'deleted' => 1, 'expired' => 1])), 1);
}

/**
 * Builds the address of a page with its query.
 *
 * @param page - Short address of the page
 * @param query - Values of the query
 * @returns The address
 */
function pageAddress(string $page, array $query): string
{
    return $query === [] ? $page : $page . '?' . http_build_query($query);
}

/**
 * Opens the session of a page with a form for visitors. A visitor without one goes through
 * dex-api/site/session.php, so sessions are only created under the rate limited path.
 *
 * @param page - "login" or "register"
 */
function requireFormSession(string $page): void
{
    // Before any redirect: a first visit through a shared ?lang= link must not lose the parameter
    applyLanguageRequest();
    resumeSession();

    // "s" says the visitor is back from there: still without a session, the browser refuses cookies
    $back = isset($_GET['s']);
    if (session_status() === PHP_SESSION_ACTIVE) {
        if ($back) {
            redirect(pageAddress($page, pageFlags()));
        }
        return;
    }
    if (!$back) {
        redirect('dex-api/site/session.php?' . http_build_query(['page' => $page] + pageFlags()));
    }
}

/**
 * Keeps what a refused form has to show, for the page loaded right after: the address never is that of the POST.
 *
 * @param page - Name of the form
 * @param state - Values to show again, never a password
 */
function keepForm(string $page, array $state): void
{
    $_SESSION['form'][$page] = $state;
}

/**
 * Reads once what keepForm() kept.
 *
 * @param page - Name of the form
 * @returns The values, or an empty array
 */
function takeForm(string $page): array
{
    $state = $_SESSION['form'][$page] ?? [];
    unset($_SESSION['form'][$page]);
    return $state;
}
