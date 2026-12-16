<?php

/**
 * Builds, from the data of the web showcase, the rows that take the database from 151 to 1025 Pokemon.
 *
 * Run it after pokemon.json of the showcase changes, with the folder that holds it (the Next.js app lives in
 * another branch): php database/full/generate.php <data folder>
 * It writes database/full/pokedex-1025.sql, loaded on top of database/pokedex.sql, and src/rarity.php.
 * The booster draw reads src/rarity.php only, so it covers the 1025 Pokemon whatever the database holds.
 * The course database keeps its 151 Pokemon: the seed lives in a subfolder, which MariaDB does not run by itself.
 */

// Last id of the course database, which the seed never touches
const COURSE_LAST_ID = 151;

// Image address of the course database, followed by "<id>.png"
const IMAGE_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/';

// The only type that no first generation Pokemon has
const EXTRA_TYPES = ['dark' => 'Ténèbres'];

/**
 * Writes a text as a SQL string literal.
 *
 * @param text - Raw text
 * @returns The quoted and escaped literal
 */
function quote(string $text): string
{
    return "'" . strtr($text, ["\\" => "\\\\", "'" => "''", "\n" => '\n', "\r" => '\r']) . "'";
}

/**
 * Turns a French ability name into an ASCII key.
 *
 * @param label - French name
 * @returns The key, at most 36 characters
 */
function slug(string $label): string
{
    $plain = strtr(mb_strtolower($label), [
        'à' => 'a', 'â' => 'a', 'ä' => 'a', 'ç' => 'c', 'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e',
        'î' => 'i', 'ï' => 'i', 'ô' => 'o', 'ö' => 'o', 'ù' => 'u', 'û' => 'u', 'ü' => 'u', 'œ' => 'oe',
    ]);
    return substr(trim((string) preg_replace('/[^a-z0-9]+/', '-', $plain), '-'), 0, 36);
}

/**
 * Writes the base stat totals of every Pokemon, 20 per line, the first one being number 1.
 *
 * @param totals - One total per Pokemon, in id order
 * @returns The array literal
 */
function totalList(array $totals): string
{
    $lines = array_map(fn (array $line) => '    ' . implode(', ', $line) . ',', array_chunk($totals, 20));
    return "[\n" . implode("\n", $lines) . "\n]";
}

/**
 * Reads the abilities the course database already has, so that the seed reuses their keys.
 *
 * @param sql - Content of database/pokedex.sql
 * @returns Keys indexed by French name
 */
function courseAbilities(string $sql): array
{
    if (!preg_match('/INSERT INTO ability \(ability_key, label\) VALUES\s*(.*?);\n/s', $sql, $block)) {
        throw new RuntimeException('database/pokedex.sql has no ability list');
    }
    preg_match_all("/\('((?:[^']|'')+)', '((?:[^']|'')+)'\)/", $block[1], $rows, PREG_SET_ORDER);
    $keys = [];
    foreach ($rows as $row) {
        $keys[str_replace("''", "'", $row[2])] = $row[1];
    }
    return $keys;
}

/**
 * Builds one multi-row INSERT.
 *
 * @param table - Table name
 * @param columns - Column names
 * @param rows - Each one a list of SQL literals
 * @param updated - Columns overwritten when the row already exists, none for a plain insert
 * @returns The statement
 */
function insert(string $table, array $columns, array $rows, array $updated = []): string
{
    $values = array_map(fn (array $row) => '  (' . implode(', ', $row) . ')', $rows);
    $sql = "INSERT INTO $table (" . implode(', ', $columns) . ") VALUES\n" . implode(",\n", $values);
    if ($updated !== []) {
        $sets = array_map(fn (string $column) => "$column = VALUES($column)", $updated);
        $sql .= "\nON DUPLICATE KEY UPDATE " . implode(', ', $sets);
    }
    return "$sql;\n";
}

/**
 * Writes a PHP list of ids, wrapped at 20 per line.
 *
 * @param ids - Ids in ascending order
 * @returns The array literal
 */
function idList(array $ids): string
{
    $lines = array_map(fn (array $line) => '    ' . implode(', ', $line) . ',', array_chunk($ids, 20));
    return "[\n" . implode("\n", $lines) . "\n]";
}

$root = dirname(__DIR__, 2);
$data = $argv[1] ?? '';
$source = rtrim($data, '/') . '/pokemon.json';
if ($data === '' || !is_file($source)) {
    fwrite(STDERR, "Usage: php database/full/generate.php <data folder of the showcase, with pokemon.json>\n");
    exit(1);
}
$all = json_decode((string) file_get_contents($source), true, 512, JSON_THROW_ON_ERROR);
$abilityKeys = courseAbilities((string) file_get_contents("$root/database/pokedex.sql"));
$usedKeys = array_flip($abilityKeys);

$abilities = $pokemons = $types = $pokemonAbilities = $legendary = $babies = $middle = $final = $totals = [];
foreach ($all as $entry) {
    $id = (int) $entry['id'];

    // The position in the list is the number, a hole or a change of order would shift every total
    if ($id !== count($totals) + 1) {
        throw new RuntimeException('pokemon.json is not sorted by id');
    }
    $totals[] = array_sum($entry['stats']);
    if ($entry['isLegendary'] || $entry['isMythical']) {
        $legendary[] = $id;
    }
    if ($entry['isBaby']) {
        $babies[] = $id;
    }
    if ($entry['evolution']['stage'] === 1) {
        $middle[] = $id;
    } elseif ($entry['evolution']['stage'] >= 2) {
        $final[] = $id;
    }
    if ($id <= COURSE_LAST_ID) {
        continue;
    }

    $stats = $entry['stats'];
    $pokemons[] = [
        $id,
        quote($entry['name']),
        number_format($entry['height'], 1, '.', ''),
        number_format($entry['weight'], 1, '.', ''),
        quote($entry['flavor']),
        quote(IMAGE_BASE . "$id.png"),
        $stats['hp'],
        $stats['attack'],
        $stats['defense'],
        $stats['specialAttack'],
        $stats['specialDefense'],
        $stats['speed'],
    ];
    foreach (array_values($entry['types']) as $slot => $type) {
        $types[] = [$id, quote($type), $slot + 1];
    }
    foreach (array_values($entry['abilities']) as $slot => $ability) {
        $label = $ability['name'];
        if (!isset($abilityKeys[$label])) {
            $key = slug($label);
            for ($suffix = 2; isset($usedKeys[$key]); $suffix++) {
                $key = slug($label) . "-$suffix";
            }
            $abilityKeys[$label] = $key;
            $usedKeys[$key] = $label;
        }
        $abilities[$abilityKeys[$label]] = [quote($abilityKeys[$label]), quote($label)];
        $pokemonAbilities[] = [$id, quote($abilityKeys[$label]), $slot + 1];
    }
}
ksort($abilities);

$extraTypes = [];
foreach (EXTRA_TYPES as $key => $label) {
    $extraTypes[] = [quote($key), quote($label)];
}

$columns = ['id', 'name', 'height_m', 'weight_kg', 'description', 'image', 'hp', 'attack', 'defense',
    'special_attack', 'special_defense', 'speed'];
$course = COURSE_LAST_ID;
$sql = "-- Generated by database/full/generate.php from pokemon.json of the showcase: do not edit by hand.\n"
    . "-- Loads the Pokemon after the first $course on top of database/pokedex.sql. Safe to run again, teams are kept.\n"
    . "-- total: " . count($all) . "\n\n"
    . "SET NAMES utf8mb4;\nUSE pokedex;\nSTART TRANSACTION;\n\n"
    . insert('type', ['type_key', 'label'], $extraTypes, ['label']) . "\n"
    . insert('ability', ['ability_key', 'label'], array_values($abilities), ['label']) . "\n"
    . insert('pokemon', $columns, $pokemons, array_slice($columns, 1)) . "\n"
    . "DELETE FROM pokemon_type WHERE pokemon_id > $course;\n"
    . insert('pokemon_type', ['pokemon_id', 'type_key', 'slot'], $types) . "\n"
    . "DELETE FROM pokemon_ability WHERE pokemon_id > $course;\n"
    . insert('pokemon_ability', ['pokemon_id', 'ability_key', 'slot'], $pokemonAbilities) . "\n"
    . "COMMIT;\n";

$php = "<?php\n\n// Generated by database/full/generate.php from pokemon.json of the showcase: do not edit by hand\n\n"
    . "// Legendary and mythical Pokemon\nconst LEGENDARY_IDS = " . idList($legendary) . ";\n\n"
    . "// Baby Pokemon, never suggested for a team\nconst BABY_IDS = " . idList($babies) . ";\n\n"
    . "// Pokemon one evolution away from the first of their line\nconst SECOND_STAGE_IDS = " . idList($middle) . ";\n\n"
    . "// Pokemon two evolutions away from the first of their line\nconst THIRD_STAGE_IDS = " . idList($final) . ";\n\n"
    . "// Base stat total of every Pokemon, the first one is number 1\nconst STAT_TOTALS = " . totalList($totals) . ";\n";

file_put_contents("$root/database/full/pokedex-1025.sql", $sql);
file_put_contents("$root/src/rarity.php", $php);

echo count($pokemons), ' Pokemon, ', count($abilities), ' abilities, ', count($legendary), ' legendary, ',
    count($babies), " babies, ", count($middle), " and ", count($final), " evolved\n";
