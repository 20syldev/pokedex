<?php

// Seconds without any request before a login expires, anonymous sessions keep the PHP default
const ACCOUNT_SESSION_LIFETIME = 7 * 24 * 3600;

// Past it the oldest login is closed, so long-lived files stay under 5000 without evicting others
const SESSIONS_PER_ACCOUNT = 5;

// Brake on password guessing: wrong passwords allowed for one username per window
const LOGIN_ATTEMPTS_MAX = 10;
const LOGIN_ATTEMPTS_WINDOW = 10 * 60;

/**
 * Tells whether visitor accounts are switched on with POKEDEX_ACCOUNTS=1.
 *
 * @returns True when they are
 */
function accountsEnabled(): bool
{
    return getenv('POKEDEX_ACCOUNTS') === '1';
}

/**
 * Files handler of PHP with its own ids for logged-in visitors, "acct<id>-", kept longer than the others.
 */
final class PokedexSessionHandler extends SessionHandler implements SessionUpdateTimestampHandlerInterface
{
    /**
     * Account of the next id, set just before session_regenerate_id().
     */
    public ?int $accountId = null;

    /**
     * Builds the handler.
     *
     * @param directory - Folder of the session files
     */
    public function __construct(private readonly string $directory)
    {
    }

    /**
     * Creates a session id, prefixed with the account when one is set.
     *
     * @returns The new id
     */
    public function create_sid(): string
    {
        $id = parent::create_sid();
        return $this->accountId === null ? $id : "acct{$this->accountId}-$id";
    }

    /**
     * Accepts only an id that this server created and that has not expired.
     *
     * @param id - Id sent by the browser
     * @returns True when the session can be resumed
     */
    public function validateId(string $id): bool
    {
        if (!preg_match('/\A(acct\d+-)?[A-Za-z0-9,-]{1,128}\z/', $id)) {
            return false;
        }
        $file = $this->directory . '/sess_' . $id;
        clearstatcache(true, $file);
        if (!is_file($file)) {
            return false;
        }
        // The garbage collector only runs now and then: an expired login is refused right away.
        return !str_starts_with($id, 'acct') || filemtime($file) >= time() - ACCOUNT_SESSION_LIFETIME;
    }

    /**
     * Pushes back the expiry of an unchanged session.
     *
     * @param id - Session id
     * @param data - Serialized session, unused
     * @returns True when the file was touched
     */
    public function updateTimestamp(string $id, string $data): bool
    {
        return @touch($this->directory . '/sess_' . $id);
    }

    /**
     * Removes expired sessions, logins kept longer, and login counters past their window.
     *
     * @param max_lifetime - Lifetime of an anonymous session in seconds
     * @returns Number of sessions removed
     */
    public function gc(int $max_lifetime): int|false
    {
        $deleted = 0;
        foreach (glob($this->directory . '/sess_*') ?: [] as $file) {
            $lifetime = str_starts_with(basename($file), 'sess_acct') ? ACCOUNT_SESSION_LIFETIME : $max_lifetime;
            $time = @filemtime($file);
            if ($time !== false && $time < time() - $lifetime && @unlink($file)) {
                $deleted++;
            }
        }
        // The counters of countLoginAttempts() are not sessions: removed once their window is over.
        foreach (glob($this->directory . '/tries_*') ?: [] as $file) {
            $time = @filemtime($file);
            if ($time !== false && $time < time() - LOGIN_ATTEMPTS_WINDOW) {
                @unlink($file);
            }
        }
        return $deleted;
    }
}

/**
 * Own folder, so another garbage collector cannot delete the logins after 24 minutes.
 *
 * @returns Path of the session folder
 */
function sessionDirectory(): string
{
    static $directory = null;
    if ($directory === null) {
        // session.save_path may be written "depth;mode;/path".
        $parts = explode(';', (string) ini_get('session.save_path'));
        $directory = rtrim(end($parts) ?: sys_get_temp_dir(), '/\\') . '/pokedex-sessions';
    }
    return $directory;
}

/**
 * Registers the handler and the cookie settings the first time it is asked for.
 *
 * @returns The registered handler
 */
function sessionHandler(): PokedexSessionHandler
{
    static $handler = null;
    if ($handler === null) {
        $directory = sessionDirectory();
        if (!is_dir($directory)) {
            @mkdir($directory, 0700, true);
        }
        ini_set('session.use_strict_mode', '1');
        ini_set('session.use_only_cookies', '1');
        ini_set('session.cookie_httponly', '1');
        ini_set('session.cookie_samesite', 'Lax');
        // In production session.cookie_secure is already on (TLS ends before PHP): never turned off here.
        if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
            ini_set('session.cookie_secure', '1');
        }
        ini_set('session.gc_probability', '1');
        ini_set('session.gc_divisor', '100');
        session_save_path($directory);
        $handler = new PokedexSessionHandler($directory);
        session_set_save_handler($handler, true);
    }
    return $handler;
}

/**
 * Opens the session of the visitor, creating one if needed.
 */
function openSession(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    if (accountsEnabled()) {
        sessionHandler();
    }
    session_start();
    if (accountsEnabled() && isset($_SESSION['account_id'])) {
        sendAccountCookie();
    }
}

/**
 * Opens the session only if there is one, so a robot cannot create session files.
 */
function resumeSession(): void
{
    $handler = sessionHandler();
    $id = $_COOKIE[session_name()] ?? null;
    if (is_string($id) && $handler->validateId($id)) {
        openSession();
    }
}

/**
 * Sends the login cookie, which survives closing the browser and is renewed at each visit.
 */
function sendAccountCookie(): void
{
    $params = session_get_cookie_params();
    setcookie(session_name(), session_id(), [
        'expires' => time() + ACCOUNT_SESSION_LIFETIME,
        'path' => $params['path'],
        'domain' => $params['domain'],
        'secure' => $params['secure'],
        'httponly' => $params['httponly'],
        'samesite' => $params['samesite'],
    ]);
}

/**
 * Logs in with a new session id, against session fixation, and keeps the composed team.
 *
 * @param accountId - Account id
 */
function signIn(int $accountId): void
{
    sessionHandler()->accountId = $accountId;
    session_regenerate_id(true);
    $_SESSION['account_id'] = $accountId;
    sendAccountCookie();
    pruneAccountSessions($accountId);
}

/**
 * Logs out and drops everything, the team included, for shared computers.
 */
function signOut(): void
{
    $_SESSION = [];
    sessionHandler()->accountId = null;
    session_regenerate_id(true);
}

/**
 * Closes the oldest logins of an account above the limit, never the current one.
 *
 * @param accountId - Account id
 */
function pruneAccountSessions(int $accountId): void
{
    $current = sessionDirectory() . '/sess_' . session_id();
    $files = [];
    foreach (glob(sessionDirectory() . "/sess_acct$accountId-*") ?: [] as $file) {
        if ($file !== $current) {
            $files[$file] = (int) @filemtime($file);
        }
    }
    arsort($files); // newest first
    foreach (array_slice(array_keys($files), SESSIONS_PER_ACCOUNT - 1) as $file) {
        @unlink($file);
    }
}

/**
 * Closes every login of a deleted account.
 *
 * @param accountId - Account id
 */
function dropAccountSessions(int $accountId): void
{
    foreach (glob(sessionDirectory() . "/sess_acct$accountId-*") ?: [] as $file) {
        @unlink($file);
    }
}

/**
 * Counts password attempts per name, known or not. Usernames share 4096 files so a flood cannot fill the storage.
 *
 * @param username - Typed username, or a counter name holding ":", which gets a file of its own
 * @param change - Number added to the counter, negative to give one back
 * @returns Attempts in the current window
 */
function countLoginAttempts(string $username, int $change): int
{
    $hash = hash('sha256', strtolower($username));

    // Only the application makes a name with ":", so its file cannot be filled from the login page nor by a flood
    $bucket = str_contains($username, ':') ? $hash : substr($hash, 0, 3);
    $file = @fopen(sessionDirectory() . '/tries_' . $bucket, 'c+');
    // No counter, no login: a full storage must not open the way to endless guessing.
    if ($file === false) {
        return PHP_INT_MAX;
    }
    flock($file, LOCK_EX); // guesses sent together wait for each other
    [$start, $count] = array_map('intval', explode(' ', stream_get_contents($file) . ' 0'));
    if ($start <= time() - LOGIN_ATTEMPTS_WINDOW) {
        [$start, $count] = [time(), 0];
    }
    $count = max(0, $count + $change);
    ftruncate($file, 0);
    rewind($file);
    fwrite($file, "$start $count");
    fclose($file);
    return $count;
}

/**
 * Derives the CSRF token from the session id, so nothing is stored and it changes at login.
 *
 * @returns The token
 */
function csrfToken(): string
{
    return hash_hmac('sha256', 'csrf', session_id());
}

/**
 * Checks the token posted by a form.
 *
 * @returns True when it matches the open session
 */
function csrfValid(): bool
{
    return session_status() === PHP_SESSION_ACTIVE
        && is_string($_POST['csrf'] ?? null)
        && hash_equals(csrfToken(), $_POST['csrf']);
}

/**
 * Builds the hidden field of every POST form.
 *
 * @returns The input element
 */
function csrfField(): string
{
    return '<input type="hidden" name="csrf" value="' . csrfToken() . '">';
}
