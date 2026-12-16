<?php
// Étape 6 : les règles de l'équipe, vérifiées par le serveur. Ce sont les règles de lundi, en PHP.
// Niveaux : ★ facile, ★★ moyen. Fais les TODO dans l'ordre de leurs numéros (les TODO 1 et 2 sont dans api/team.php).

require_once __DIR__ . '/i18n.php';

const TEAM_MAX = 6;

/**
 * Fourni : l'équipe rangée dans la session, les id dans l'ordre où ils ont été ajoutés.
 * Une session vide donne une équipe vide.
 *   [7, 25, 133]
 *
 * @return int[]
 */
function getTeam(): array
{
    return $_SESSION['team'] ?? [];
}

/**
 * ★ findPokemonName : le nom français d'un Pokémon, ou null si cet id n'existe pas.
 *
 * Reçoit : la connexion PDO et l'id d'un Pokémon.
 *   25
 * Renvoie : son nom, ou null.
 *   findPokemonName($db, 25) renvoie "Pikachu", findPokemonName($db, 999) renvoie null.
 * Règles :
 *   - l'id vient de l'utilisateur : une requête préparée, l'id ne va jamais dans le texte du SQL.
 */
function findPokemonName(PDO $db, int $id): ?string
{
    $statement = $db->prepare('SELECT name FROM pokemon WHERE id = :id');
    $statement->execute(['id' => $id]);
    $name = $statement->fetchColumn();
    return $name === false ? null : $name;
}

/**
 * ★ et ★★ addToTeam : ajoute un Pokémon à l'équipe de la session, si les règles le permettent.
 *
 * Reçoit : la connexion PDO et l'id d'un Pokémon.
 *   7
 * Renvoie : un résultat ['ok' => …, 'message' => …], avec les messages de lundi.
 *   ★  id inconnu : ['ok' => false, 'message' => "Ce Pokémon n'existe pas."] ;
 *   ★★ déjà dans l'équipe : ['ok' => false, 'message' => "Carapuce est déjà dans votre équipe."] ;
 *   ★★ équipe pleine (TEAM_MAX) : ['ok' => false, 'message' => "Équipe complète (6/6) : retirez un Pokémon depuis Mon équipe."] ;
 *   ★  sinon : ajoute l'id à la fin de l'équipe, dans $_SESSION['team'], et renvoie
 *      ['ok' => true, 'message' => "Carapuce rejoint votre équipe !"].
 * Règles :
 *   - l'équipe de la session ne change que si l'ajout réussit.
 *
 * @return array{ok: bool, message: string}
 */
function addToTeam(PDO $db, int $id): array
{
    $name = findPokemonName($db, $id);
    if ($name === null) {
        return ['ok' => false, 'message' => t('team.unknown')];
    }
    $name = localizedName($id, $name);

    $team = getTeam();
    if (in_array($id, $team, true)) {
        return ['ok' => false, 'message' => t('team.already', ['name' => $name])];
    }
    if (count($team) >= TEAM_MAX) {
        return ['ok' => false, 'message' => t('team.full', ['max' => TEAM_MAX])];
    }

    $team[] = $id;
    $_SESSION['team'] = $team;
    return ['ok' => true, 'message' => t('team.joined', ['name' => $name])];
}

/**
 * ★ removeFromTeam : retire un Pokémon de l'équipe de la session.
 *
 * Reçoit : l'id d'un Pokémon.
 *   25
 * Fait : retire cet id de $_SESSION['team'], sans changer l'ordre des autres.
 *   [7, 25, 133] devient [7, 133].
 * Règles :
 *   - un Pokémon absent de l'équipe ne change rien ;
 *   - le tableau rangé dans la session reste une vraie liste (0, 1, 2…), sans trou dans les index.
 */
function removeFromTeam(int $id): void
{
    $_SESSION['team'] = array_values(array_filter(getTeam(), fn (int $teamId) => $teamId !== $id));
}

/**
 * Tells whether a team name can be kept: 1 to 40 characters, no control, bidirectional or unassigned one.
 *
 * @param name - Name, already trimmed
 * @returns True when it can be saved
 */
function validTeamName(string $name): bool
{
    // The zero width joiner stays, composed emojis need it. A text that is not UTF-8 gives false, not 0
    return $name !== '' && mb_strlen($name) <= 40 && preg_match('/(?!\x{200D})\p{C}/u', $name) === 0;
}
