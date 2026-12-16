<?php

require_once __DIR__ . '/account.php';
require_once __DIR__ . '/team.php';

/**
 * Lists the teams of an account, the most recent first.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @returns Each one with "id", "name", "ids" in order and "createdAt" in ISO 8601
 */
function accountTeams(PDO $db, int $accountId): array
{
    $statement = $db->prepare('SELECT t.id, t.name, t.created_at, m.pokemon_id
        FROM team t
        JOIN team_member m ON m.team_id = t.id
        WHERE t.account_id = :account_id
        ORDER BY t.created_at DESC, t.id DESC, m.position');
    $statement->execute(['account_id' => $accountId]);
    $teams = [];
    foreach ($statement as $row) {
        $id = (int) $row['id'];
        $teams[$id] ??= [
            'id' => $id,
            'name' => $row['name'],
            'ids' => [],
            'createdAt' => date('c', strtotime($row['created_at'])),
        ];
        $teams[$id]['ids'][] = (int) $row['pokemon_id'];
    }
    return array_values($teams);
}

/**
 * Tells whether every number is a Pokemon of the database, which may only hold the 151 of the course.
 *
 * @param db - Database connection
 * @param ids - Distinct Pokemon numbers, at least one
 * @returns True when all exist
 */
function pokemonExist(PDO $db, array $ids): bool
{
    $marks = implode(', ', array_fill(0, count($ids), '?'));
    $statement = $db->prepare("SELECT COUNT(*) FROM pokemon WHERE id IN ($marks)");
    $statement->execute($ids);
    return (int) $statement->fetchColumn() === count($ids);
}

/**
 * Saves a team, unless the account already keeps TEAMS_PER_ACCOUNT of them.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @param name - Name of the team, already checked
 * @param ids - Pokemon numbers in order, already checked
 * @returns False when the account is full
 */
function saveAccountTeam(PDO $db, int $accountId, string $name, array $ids): bool
{
    // The lock on the account makes two saves sent together wait for each other: the limit holds
    $db->beginTransaction();
    $db->prepare('SELECT id FROM account WHERE id = :id FOR UPDATE')->execute(['id' => $accountId]);
    $statement = $db->prepare('SELECT COUNT(*) FROM team WHERE account_id = :account_id');
    $statement->execute(['account_id' => $accountId]);
    if ((int) $statement->fetchColumn() >= TEAMS_PER_ACCOUNT) {
        $db->rollBack();
        return false;
    }
    $db->prepare('INSERT INTO team (name, account_id) VALUES (:name, :account_id)')
        ->execute(['name' => $name, 'account_id' => $accountId]);
    $teamId = (int) $db->lastInsertId();
    $member = $db->prepare('INSERT INTO team_member (team_id, pokemon_id, position) VALUES (?, ?, ?)');
    foreach ($ids as $index => $id) {
        $member->execute([$teamId, $id, $index + 1]);
    }
    $db->commit();
    return true;
}

/**
 * Deletes a team of an account, the team of someone else is never touched.
 *
 * @param db - Database connection
 * @param accountId - Account id
 * @param teamId - Team id
 */
function deleteAccountTeam(PDO $db, int $accountId, int $teamId): void
{
    $db->prepare('DELETE FROM team WHERE id = :id AND account_id = :account_id')
        ->execute(['id' => $teamId, 'account_id' => $accountId]);
}
