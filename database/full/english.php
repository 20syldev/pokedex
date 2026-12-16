<?php

/**
 * Builds lang/pokemon-en.json, the English names, descriptions and abilities shown over the French database.
 *
 * Run it once, with two folders of PokeAPI data: the data/ folder of the branch day-1 (the raw data of the 151, in
 * several languages) and the data folder of the web showcase (the 1025 Pokemon, in French, with their English slug):
 *   php database/full/english.php <day-1 data folder> <showcase data folder>
 * English descriptions only exist for the first 151, abilities only for those the first 151 have: the others stay
 * in French.
 */

// Names that their slug does not spell, every other one is its slug with capital letters and spaces
const SPECIAL_NAMES = [
    'nidoran-f' => 'Nidoran♀',
    'nidoran-m' => 'Nidoran♂',
    'farfetchd' => 'Farfetch’d',
    'sirfetchd' => 'Sirfetch’d',
    'mr-mime' => 'Mr. Mime',
    'mr-rime' => 'Mr. Rime',
    'mime-jr' => 'Mime Jr.',
    'type-null' => 'Type: Null',
    'ho-oh' => 'Ho-Oh',
    'porygon-z' => 'Porygon-Z',
    'jangmo-o' => 'Jangmo-o',
    'hakamo-o' => 'Hakamo-o',
    'kommo-o' => 'Kommo-o',
    'flabebe' => 'Flabébé',
    'wo-chien' => 'Wo-Chien',
    'chien-pao' => 'Chien-Pao',
    'ting-lu' => 'Ting-Lu',
    'chi-yu' => 'Chi-Yu',
];

/**
 * Reads a JSON file of one of the data folders.
 *
 * @param path - File to read
 * @returns Its content
 */
function readData(string $path): array
{
    if (!is_file($path)) {
        fwrite(STDERR, "Usage: php database/full/english.php <day-1 data folder> <showcase data folder>\n");
        exit(1);
    }
    return json_decode((string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
}

/**
 * Puts a game text on one line: it is cut for the small screens of the consoles.
 *
 * @param text - Flavor text with line and page breaks
 * @returns The same words separated by single spaces
 */
function oneLine(string $text): string
{
    return trim((string) preg_replace('/\s+/u', ' ', str_replace(["\u{00ad}\n", "\u{00ad}"], '', $text)));
}

/**
 * English description of the game version the French one of the database was taken from.
 *
 * @param entries - Flavor texts of a Pokemon, in every language and version
 * @returns The text, or the newest English one when that version has none
 */
function englishDescription(array $entries): string
{
    $byLanguage = ['fr' => [], 'en' => []];
    foreach ($entries as $entry) {
        if (isset($byLanguage[$entry['language']])) {
            $byLanguage[$entry['language']][$entry['version'] ?? ''] = oneLine($entry['flavor_text']);
        }
    }

    // The course keeps the last French text of the list
    $version = array_key_last($byLanguage['fr']);
    return $byLanguage['en'][$version] ?? end($byLanguage['en']);
}

$course = rtrim($argv[1] ?? '', '/');
$showcase = rtrim($argv[2] ?? '', '/');

$names = $descriptions = $abilities = [];
foreach (readData("$showcase/pokemon.json") as $pokemon) {
    $slug = $pokemon['slug'];
    $names[$pokemon['id']] = SPECIAL_NAMES[$slug] ?? ucwords(str_replace('-', ' ', $slug));
}
foreach (readData("$course/pokemons.json") as $pokemon) {
    $english = array_column($pokemon['names'], 'name', 'language')['en'];

    // The rule used for the other 874 must give the official names wherever they are known
    if ($names[$pokemon['id']] !== $english) {
        $names[$pokemon['id']] = $english;
        echo "Name taken from the data of day 1: $english\n";
    }
    $descriptions[$pokemon['id']] = englishDescription($pokemon['flavor_text_entries']);
}
// Indexed by French name, which is what the database gives
foreach (readData("$course/abilities.json") as $ability) {
    $abilities[$ability['names']['fr']] = $ability['names']['en'];
}
ksort($abilities);

$output = dirname(__DIR__, 2) . '/lang/pokemon-en.json';
file_put_contents($output, json_encode(
    ['names' => (object) $names, 'descriptions' => (object) $descriptions, 'abilities' => $abilities],
    JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR
) . "\n");

echo count($names), ' names, ', count($descriptions), ' descriptions, ', count($abilities), " abilities\n";
