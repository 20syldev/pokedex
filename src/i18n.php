<?php

// Languages of the interface, French first: it is the default, whatever the browser asks for
const LANGUAGES = ['fr', 'en'];

// Cookie holding the choice of the visitor for one year, also written by js/i18n.js
const LANGUAGE_COOKIE = 'pokedex_lang';
const LANGUAGE_LIFETIME = 365 * 24 * 3600;

/**
 * Language of this answer: the one the address asks for with ?lang, else the choice of the switch when a browser
 * opens a page. Accept-Language is not read: without a choice, the site is in French.
 *
 * @returns "fr" or "en"
 */
function language(): string
{
    $asked = $_GET['lang'] ?? null;
    if (in_array($asked, LANGUAGES, true)) {
        return $asked;
    }

    // A fetch does not ask for HTML: the tests of the course stay in French after somebody tried English
    $follows = defined('FOLLOWS_COOKIE') || str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'text/html');
    $choice = $follows ? ($_COOKIE[LANGUAGE_COOKIE] ?? null) : null;
    return in_array($choice, LANGUAGES, true) ? $choice : LANGUAGES[0];
}

/**
 * Reads a JSON file of the lang folder, once per request.
 *
 * @param name - File name without ".json"
 * @returns Its content
 */
function langFile(string $name): array
{
    static $files = [];
    $path = __DIR__ . "/../lang/$name.json";
    return $files[$name] ??= json_decode((string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
}

/**
 * Every text of the current language, French filling a hole.
 *
 * @returns Texts indexed by key
 */
function dictionary(): array
{
    static $found = [];
    $language = language();
    return $found[$language] ??= array_replace(langFile(LANGUAGES[0]), langFile($language));
}

/**
 * A text of the interface in the current language, to be escaped before it goes into a page.
 *
 * @param key - Key of lang/fr.json
 * @param values - Values of the {placeholders}
 * @returns The text, or the key itself when it does not exist
 */
function t(string $key, array $values = []): string
{
    $pairs = [];
    foreach ($values as $name => $value) {
        $pairs['{' . $name . '}'] = (string) $value;
    }
    return strtr(dictionary()[$key] ?? $key, $pairs);
}

/**
 * The same text, escaped for HTML.
 *
 * @param key - Key of lang/fr.json
 * @param values - Values of the {placeholders}
 * @returns The escaped text
 */
function te(string $key, array $values = []): string
{
    return htmlspecialchars(t($key, $values));
}

/**
 * A text that counts something: the key followed by ".one" or ".other", with {count} filled in.
 *
 * @param key - Key without its ending
 * @param count - Number of things
 * @param values - Values of the other placeholders
 * @returns The text
 */
function tn(string $key, int $count, array $values = []): string
{
    // French keeps the singular for zero, English does not
    $one = language() === 'fr' ? $count < 2 : $count === 1;
    return t($key . ($one ? '.one' : '.other'), $values + ['count' => formatCount($count)]);
}

/**
 * Writes a count with the thousands separator of the language.
 *
 * @param count - A positive integer
 * @returns "1 025" in French, "1,025" in English
 */
function formatCount(int $count): string
{
    return number_format($count, 0, '', t('number.group'));
}

/**
 * Writes a date of the database the way the language does.
 *
 * @param stored - Date and time as MariaDB gives it
 * @param withTime - Adds the hour and the minutes
 * @returns "16/12/2026" or "16 Dec 2026", with "à 14:05" or "at 14:05"
 */
function formatDate(string $stored, bool $withTime = false): string
{
    $time = strtotime($stored);
    $date = date(t('date.format'), $time);
    return $withTime ? t('date.at', ['date' => $date, 'time' => date('H:i', $time)]) : $date;
}

/**
 * Joins words in a sentence: "A", "A et B", "A, B et C".
 *
 * @param words - At least one
 * @returns The enumeration
 */
function joinWords(array $words): string
{
    $last = (string) array_pop($words);
    return $words === [] ? $last : implode(', ', $words) . t('list.and') . $last;
}

/**
 * Name of a Pokemon in the current language, the database holds the French one.
 *
 * @param id - National dex number
 * @param name - French name of the database
 * @returns The translated name, the French one when there is none
 */
function localizedName(int $id, string $name): string
{
    return language() === 'fr' ? $name : (langFile('pokemon-' . language())['names'][$id] ?? $name);
}

/**
 * Translates a Pokemon built by toPokemon(). What has no translation stays in French and is listed in
 * "untranslated", so that the page can say which language it is in.
 *
 * @param pokemon - Pokemon in French
 * @returns The Pokemon in the current language
 */
function localizePokemon(array $pokemon): array
{
    if (language() === 'fr') {
        return $pokemon;
    }
    $texts = langFile('pokemon-' . language());
    $french = [];
    $pokemon['name'] = localizedName($pokemon['id'], $pokemon['name']);
    if (isset($texts['descriptions'][$pokemon['id']])) {
        $pokemon['description'] = $texts['descriptions'][$pokemon['id']];
    } else {
        $french[] = $pokemon['description'];
    }
    foreach ($pokemon['abilities'] as $index => $ability) {
        if (isset($texts['abilities'][$ability])) {
            $pokemon['abilities'][$index] = $texts['abilities'][$ability];
        } else {
            $french[] = $ability;
        }
    }
    foreach ($pokemon['types'] as $index => $type) {
        $pokemon['types'][$index]['label'] = t('type.' . $type['key']);
    }
    if ($french !== []) {
        $pokemon['untranslated'] = $french;
    }
    return $pokemon;
}

/**
 * Answers a link of the language switch followed without JavaScript (?lang=en): keeps the choice, then shows the
 * same page without the parameter. To be called before anything is printed.
 */
function applyLanguageRequest(): void
{
    $wanted = $_GET['lang'] ?? null;
    if ($_SERVER['REQUEST_METHOD'] !== 'GET' || !in_array($wanted, LANGUAGES, true)) {
        return;
    }
    setcookie(LANGUAGE_COOKIE, $wanted, [
        'expires' => time() + LANGUAGE_LIFETIME,
        'path' => '/',
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'samesite' => 'Lax',
    ]);
    $query = $_GET;
    unset($query['lang']);

    // Relative to the current page, only its last segment: nothing of the address can lead elsewhere
    $page = basename((string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
    header('Location: ./' . $page . ($query === [] ? '' : '?' . http_build_query($query)), true, 303);
    exit;
}
