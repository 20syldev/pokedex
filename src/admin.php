<?php

require_once __DIR__ . '/session.php';

/**
 * Tells whether an account is an administrator, a role that only the server gives.
 *
 * @param db - Database connection
 * @param id - Account id
 * @returns True when it has the role, false too in a database without the table "admin"
 */
function isAdmin(PDO $db, int $id): bool
{
    try {
        $statement = $db->prepare('SELECT 1 FROM admin WHERE account_id = :id');
        $statement->execute(['id' => $id]);
    } catch (PDOException $error) {
        // 42S02: no such table, the database was made before the role
        if ($error->getCode() === '42S02') {
            return false;
        }
        throw $error;
    }
    return $statement->fetchColumn() !== false;
}

/**
 * Lists every account for the administration page, newest first.
 *
 * @param db - Database connection
 * @returns Rows with id, username, created_at, team_count and is_admin, indexed by account id
 */
function listAccounts(PDO $db): array
{
    $rows = $db->query(
        'SELECT a.id, a.username, a.created_at, COUNT(t.id) AS team_count,
                EXISTS (SELECT 1 FROM admin d WHERE d.account_id = a.id) AS is_admin
         FROM account a
         LEFT JOIN team t ON t.account_id = a.id
         GROUP BY a.id
         ORDER BY a.created_at DESC, a.id DESC'
    )->fetchAll();
    return array_column($rows, null, 'id');
}

/**
 * Deletes the account of somebody else, never an administrator, and closes its sessions.
 *
 * @param db - Database connection
 * @param id - Account to delete
 * @param adminId - Account of the administrator who asks
 * @returns True when an account was deleted
 */
function removeAccount(PDO $db, int $id, int $adminId): bool
{
    // Both rules are part of the DELETE: a role given a moment ago still protects its account
    $statement = $db->prepare(
        'DELETE FROM account WHERE id = :id AND id <> :admin_id
         AND NOT EXISTS (SELECT 1 FROM admin WHERE admin.account_id = account.id)'
    );
    $statement->execute(['id' => $id, 'admin_id' => $adminId]);
    if ($statement->rowCount() === 0) {
        return false;
    }
    dropAccountSessions($id);
    return true;
}

/**
 * Writes a count with its French noun, plural from two.
 *
 * @param count - Number of things
 * @param singular - Words used for zero or one
 * @param plural - Words used from two
 * @returns The number followed by the words
 */
function countLabel(int $count, string $singular, string $plural): string
{
    return $count . ' ' . ($count > 1 ? $plural : $singular);
}
