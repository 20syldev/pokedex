<?php

require_once __DIR__ . '/booster.php';

// Highest number a card can have, the 151 of the course grow to 1025 with database/full
const CARD_ID_MAX = 1025;

// Largest balance and largest number of copies of one card
const COINS_MAX = 1000000000;
const CARD_COPIES_MAX = 9999;

// Coins of the daily bonus
const DAILY_COINS = 300;

// Coins the browser can report: per request, per server day and source, and for the daily challenge
const EARN_AMOUNT_MAX = 10000;
const EARN_REQUEST_MAX = 100;
const EARN_DAY_LIMITS = ['quiz' => 600, 'explore' => 400];
const CHALLENGE_REWARD_MAX = 35;

// Largest values kept from the game a browser had before the account
const IMPORT_COINS_MAX = 1000;
const IMPORT_COPIES_MAX = 99;

// Records of an account: how many mode and difficulty pairs, and the highest score
const RECORDS_MAX = 40;
const SCORE_MAX = 10000;

// Shape of a mode or a difficulty of the quiz
const RECORD_KEY_PATTERN = '/\A[A-Za-z][A-Za-z0-9-]{0,19}\z/';

/**
 * Day of the server, which rules the daily bonus, the caps and the daily challenge.
 *
 * @returns The day in Paris, as YYYY-MM-DD
 */
function serverDay(): string
{
    return (new DateTimeImmutable('now', new DateTimeZone('Europe/Paris')))->format('Y-m-d');
}

/**
 * Tells whether the database has the tables of the games, an older one may not.
 *
 * @param db - Database connection
 * @returns True when the three tables answer
 */
function gameTablesAvailable(PDO $db): bool
{
    try {
        $db->query('SELECT imported FROM collection LIMIT 0');
        $db->query('SELECT copies FROM collection_card LIMIT 0');
        $db->query('SELECT score FROM game_record LIMIT 0');
    } catch (PDOException) {
        return false;
    }
    return true;
}

/**
 * Runs a piece of work in a transaction holding the row lock of the account, so its writes wait for each other.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @param work - Receives nothing, what it returns is returned once committed
 * @returns The result of the work
 */
function withAccountLock(PDO $db, int $accountId, callable $work): mixed
{
    $db->beginTransaction();
    $db->prepare('SELECT id FROM account WHERE id = :id FOR UPDATE')->execute(['id' => $accountId]);
    $result = $work();
    $db->commit();
    return $result;
}

/**
 * Reads the game row of an account, a new account starts empty.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @returns The columns of the collection table, days as YYYY-MM-DD or empty
 */
function readGame(PDO $db, int $accountId): array
{
    $statement = $db->prepare('SELECT coins, last_daily, since_rare, packs_opened, earned_day, earned_quiz,
        earned_explore, challenge_day, imported FROM collection WHERE account_id = :account_id');
    $statement->execute(['account_id' => $accountId]);
    $row = $statement->fetch() ?: [];
    $numbers = ['coins', 'since_rare', 'packs_opened', 'earned_quiz', 'earned_explore', 'imported'];
    $game = [];
    foreach ($numbers as $column) {
        $game[$column] = (int) ($row[$column] ?? 0);
    }
    foreach (['last_daily', 'earned_day', 'challenge_day'] as $column) {
        $game[$column] = (string) ($row[$column] ?? '');
    }
    return $game;
}

/**
 * Writes the game row of an account, to be called under its lock.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @param game - Every column, as readGame() gives them
 */
function writeGame(PDO $db, int $accountId, array $game): void
{
    foreach (['last_daily', 'earned_day', 'challenge_day'] as $column) {
        $game[$column] = $game[$column] === '' ? null : $game[$column];
    }
    $columns = array_keys($game);
    $sets = implode(', ', array_map(fn (string $column) => "$column = VALUES($column)", $columns));
    $db->prepare('INSERT INTO collection (account_id, ' . implode(', ', $columns) . ')
        VALUES (:account_id, :' . implode(', :', $columns) . ") ON DUPLICATE KEY UPDATE $sets")
        ->execute(['account_id' => $accountId] + $game);
}

/**
 * Reads the cards of an account, 0 copies meaning seen but not caught.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @returns Copies indexed by Pokemon number
 */
function storedCards(PDO $db, int $accountId): array
{
    $statement = $db->prepare('SELECT pokemon_id, copies FROM collection_card
        WHERE account_id = :account_id ORDER BY pokemon_id');
    $statement->execute(['account_id' => $accountId]);
    $cards = [];
    foreach ($statement as $row) {
        $cards[(int) $row['pokemon_id']] = (int) $row['copies'];
    }
    return $cards;
}

/**
 * Writes the copies of some cards, to be called under the lock of the account.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @param cards - Copies indexed by Pokemon number, the other cards are left alone
 */
function writeCards(PDO $db, int $accountId, array $cards): void
{
    if ($cards === []) {
        return;
    }
    $values = [];
    foreach ($cards as $id => $copies) {
        array_push($values, $accountId, $id, $copies);
    }
    $rows = implode(', ', array_fill(0, count($cards), '(?, ?, ?)'));
    $db->prepare("INSERT INTO collection_card (account_id, pokemon_id, copies) VALUES $rows
        ON DUPLICATE KEY UPDATE copies = VALUES(copies)")->execute($values);
}

/**
 * Reads the best quiz scores of an account.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @returns Scores indexed by "mode:difficulty"
 */
function storedRecords(PDO $db, int $accountId): array
{
    $statement = $db->prepare('SELECT mode, difficulty, score FROM game_record
        WHERE account_id = :account_id ORDER BY mode, difficulty');
    $statement->execute(['account_id' => $accountId]);
    $records = [];
    foreach ($statement as $row) {
        $records["{$row['mode']}:{$row['difficulty']}"] = (int) $row['score'];
    }
    return $records;
}

/**
 * Keeps the best score of each mode and difficulty, to be called under the lock of the account.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @param records - Lists of mode, difficulty and score
 */
function writeRecords(PDO $db, int $accountId, array $records): void
{
    $statement = $db->prepare('INSERT INTO game_record (account_id, mode, difficulty, score) VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE score = GREATEST(score, VALUES(score))');
    foreach ($records as [$mode, $difficulty, $score]) {
        $statement->execute([$accountId, $mode, $difficulty, $score]);
    }
}

/**
 * Builds the "state" object of the contract.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @returns The state sent to the browser
 */
function accountState(PDO $db, int $accountId): array
{
    $game = readGame($db, $accountId);
    $day = serverDay();
    $today = $game['earned_day'] === $day;

    return [
        'coins' => $game['coins'],
        'day' => $day,
        'lastDaily' => $game['last_daily'],
        'sinceRare' => $game['since_rare'],
        'opened' => $game['packs_opened'],
        'cards' => (object) storedCards($db, $accountId),
        'records' => (object) storedRecords($db, $accountId),
        'earned' => [
            'quiz' => $today ? $game['earned_quiz'] : 0,
            'explore' => $today ? $game['earned_explore'] : 0,
        ],
        'limits' => EARN_DAY_LIMITS,
        'dailyChallenge' => $game['challenge_day'],
        'imported' => $game['imported'] === 1,
    ];
}

/**
 * Gives the daily bonus, once per server day.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @returns False when it was already received today
 */
function claimDailyCoins(PDO $db, int $accountId): bool
{
    return withAccountLock($db, $accountId, function () use ($db, $accountId): bool {
        $game = readGame($db, $accountId);
        $day = serverDay();
        if ($game['last_daily'] >= $day) {
            return false;
        }
        $game['last_daily'] = $day;
        $game['coins'] = min(COINS_MAX, $game['coins'] + DAILY_COINS);
        writeGame($db, $accountId, $game);
        return true;
    });
}

/**
 * Adds coins won in a game, within the caps of the server.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @param source - "quiz", "explore" or "challenge"
 * @param amount - Coins the browser reports
 * @returns Coins really added, or null when the challenge was already rewarded today
 */
function earnCoins(PDO $db, int $accountId, string $source, int $amount): ?int
{
    return withAccountLock($db, $accountId, function () use ($db, $accountId, $source, $amount): ?int {
        $game = readGame($db, $accountId);
        $day = serverDay();
        if ($source === 'challenge') {
            if ($game['challenge_day'] >= $day) {
                return null;
            }
            $granted = min($amount, CHALLENGE_REWARD_MAX);
            $game['challenge_day'] = $day;
        } else {
            if ($game['earned_day'] !== $day) {
                $game['earned_day'] = $day;
                $game['earned_quiz'] = 0;
                $game['earned_explore'] = 0;
            }
            $left = max(0, EARN_DAY_LIMITS[$source] - $game["earned_$source"]);
            $granted = min($amount, EARN_REQUEST_MAX, $left);
            $game["earned_$source"] += $granted;
        }
        $game['coins'] = min(COINS_MAX, $game['coins'] + $granted);
        writeGame($db, $accountId, $game);
        return $granted;
    });
}

/**
 * Buys and opens one booster: the server pays, draws and stores.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @returns The "pack" of the contract, or null when the balance is too low
 */
function openBooster(PDO $db, int $accountId): ?array
{
    return withAccountLock($db, $accountId, function () use ($db, $accountId): ?array {
        $game = readGame($db, $accountId);
        if ($game['coins'] < BOOSTER_PRICE) {
            return null;
        }
        $pack = drawPack(boosterPool(), 'boosterRandom', $game['since_rare']);
        $owned = storedCards($db, $accountId);
        $changed = [];
        $cards = [];
        foreach ($pack['cards'] as $card) {
            $before = $owned[$card['id']] ?? 0;
            $changed[$card['id']] = min(CARD_COPIES_MAX, $before + 1);
            $cards[] = $card + ['isNew' => $before === 0, 'copies' => $changed[$card['id']]];
        }
        writeCards($db, $accountId, $changed);
        $game['coins'] -= BOOSTER_PRICE;
        $game['since_rare'] = $pack['sinceRare'];
        $game['packs_opened']++;
        writeGame($db, $accountId, $game);
        return ['cards' => $cards, 'guarantee' => $pack['guarantee']];
    });
}

/**
 * Reads a list of Pokemon numbers written "1-4-7".
 *
 * @param text - Posted text
 * @returns The numbers as sent, or null when one part is wrong
 */
function parseIds(string $text): ?array
{
    if (preg_match('/\A\d{1,4}(-\d{1,4})*\z/', $text) !== 1) {
        return null;
    }
    $ids = array_map('intval', explode('-', $text));
    return count($ids) <= CARD_ID_MAX && min($ids) >= 1 && max($ids) <= CARD_ID_MAX ? $ids : null;
}

/**
 * Reads the cards as the browser sends them, "25.2-26.0" for two copies of 25 and 26 only seen.
 *
 * @param text - Posted text
 * @returns Copies indexed by Pokemon number, or null when one part is wrong
 */
function parseCards(string $text): ?array
{
    if ($text === '') {
        return [];
    }
    $parts = explode('-', $text, CARD_ID_MAX + 1);
    if (count($parts) > CARD_ID_MAX) {
        return null;
    }
    $cards = [];
    foreach ($parts as $part) {
        if (preg_match('/\A(\d{1,4})\.(\d{1,6})\z/', $part, $found) !== 1) {
            return null;
        }
        $id = (int) $found[1];
        if ($id < 1 || $id > CARD_ID_MAX || isset($cards[$id])) {
            return null;
        }
        $cards[$id] = min(IMPORT_COPIES_MAX, (int) $found[2]);
    }
    return $cards;
}

/**
 * Reads quiz records written "classic:kanto:8,survival:all:21".
 *
 * @param text - Posted text
 * @returns Lists of mode, difficulty and score, or null when one part is wrong
 */
function parseRecords(string $text): ?array
{
    if ($text === '') {
        return [];
    }
    $parts = explode(',', $text, RECORDS_MAX + 1);
    if (count($parts) > RECORDS_MAX) {
        return null;
    }
    $records = [];
    foreach ($parts as $part) {
        $fields = explode(':', $part);
        if (count($fields) !== 3 || !validRecord(...$fields)) {
            return null;
        }
        $records[] = [$fields[0], $fields[1], (int) $fields[2]];
    }
    return $records;
}

/**
 * Tells whether a record can be stored.
 *
 * @param mode - Quiz mode
 * @param difficulty - Quiz difficulty
 * @param score - Score as posted
 * @returns True when the three are well formed
 */
function validRecord(string $mode, string $difficulty, string $score): bool
{
    return preg_match(RECORD_KEY_PATTERN, $mode) === 1
        && preg_match(RECORD_KEY_PATTERN, $difficulty) === 1
        && preg_match('/\A\d{1,5}\z/', $score) === 1
        && (int) $score <= SCORE_MAX;
}

/**
 * Tells whether a day is empty or a real calendar day written YYYY-MM-DD.
 *
 * @param day - Posted text
 * @returns True when it can be stored
 */
function validDay(string $day): bool
{
    if ($day === '') {
        return true;
    }
    return preg_match('/\A(\d{4})-(\d{2})-(\d{2})\z/', $day, $parts) === 1
        && (int) $parts[1] >= 2000
        && checkdate((int) $parts[2], (int) $parts[3], (int) $parts[1]);
}

/**
 * Copies into an account the game a visitor had in the browser, only while the account has none.
 *
 * Pokemon only seen do not count as a game: opening one page would otherwise forbid the import.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @param values - "coins", "lastDaily", "sinceRare", "opened", "cards" and "records", already read and checked
 * @returns False when the account already has a game
 */
function importGame(PDO $db, int $accountId, array $values): bool
{
    return withAccountLock($db, $accountId, function () use ($db, $accountId, $values): bool {
        $game = readGame($db, $accountId);
        $owned = storedCards($db, $accountId);
        if (
            $game['imported'] === 1 || $game['coins'] > 0 || $game['packs_opened'] > 0 || $game['last_daily'] !== ''
            || $game['earned_day'] !== '' || $game['challenge_day'] !== '' || array_sum($owned) > 0
            || storedRecords($db, $accountId) !== []
        ) {
            return false;
        }
        $game['coins'] = min(IMPORT_COINS_MAX, $values['coins']);

        // A browser clock ahead of the server must not take the bonus of the coming days away
        $game['last_daily'] = min($values['lastDaily'], serverDay());
        $game['since_rare'] = min(PITY_LIMIT, $values['sinceRare']);
        $game['packs_opened'] = $values['opened'];
        $game['imported'] = 1;
        writeGame($db, $accountId, $game);
        writeCards($db, $accountId, $values['cards']);
        writeRecords($db, $accountId, $values['records']);
        return true;
    });
}

/**
 * Keeps a quiz score when it beats the stored one.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @param mode - Quiz mode
 * @param difficulty - Quiz difficulty
 * @param score - Score of the session
 * @returns The records of the account, or null when it already has RECORDS_MAX other ones
 */
function saveRecord(PDO $db, int $accountId, string $mode, string $difficulty, int $score): ?array
{
    return withAccountLock($db, $accountId, function () use ($db, $accountId, $mode, $difficulty, $score): ?array {
        $records = storedRecords($db, $accountId);
        if (!isset($records["$mode:$difficulty"]) && count($records) >= RECORDS_MAX) {
            return null;
        }
        writeRecords($db, $accountId, [[$mode, $difficulty, $score]]);
        return storedRecords($db, $accountId);
    });
}

/**
 * Marks Pokemon as seen, the ones already known keep their copies.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @param ids - Pokemon numbers
 */
function markSeenCards(PDO $db, int $accountId, array $ids): void
{
    withAccountLock($db, $accountId, function () use ($db, $accountId, $ids): void {
        $new = array_diff_key(array_fill_keys($ids, 0), storedCards($db, $accountId));
        writeCards($db, $accountId, $new);
    });
}
