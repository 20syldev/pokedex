<?php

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
    return isset($_SESSION['draft_name']) ? 'index.html#equipe' : $default;
}

/**
 * Sends the visitor to another page and stops.
 *
 * @param location - Address to go to
 */
function redirect(string $location): never
{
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
 * Refuses a form without the right CSRF token, forged or sent after the session expired.
 */
function rejectForm(): never
{
    http_response_code(403);
    $pageTitle = 'Formulaire expiré';
    require __DIR__ . '/../partials/header.php';
    echo '<p class="toast toast-error" role="alert">Ce formulaire a expiré : rien n\'a été modifié. '
        . 'Rechargez la page précédente, puis recommencez.</p>';
    echo '<p class="team-saved-link"><a class="link-row" href="index.html">Retour au Pokédex</a></p>';
    require __DIR__ . '/../partials/footer.php';
    exit;
}
