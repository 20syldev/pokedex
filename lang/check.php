<?php

/**
 * Fails when a text is missing in one language: php lang/check.php
 *
 * It also reports a placeholder or a plural form present on one side only, a key that the code asks for and no
 * dictionary has, and a French text of index.html that no longer matches lang/fr.json.
 */

require __DIR__ . '/../src/typechart.php';
require __DIR__ . '/../src/pokemon.php';

/**
 * Keys the code asks for: those written out, and those built from a list.
 *
 * @param root - Folder of the repository
 * @returns File or reason each one comes from, indexed by key
 */
function usedKeys(string $root): array
{
    $used = [];
    $files = array_merge(
        glob("$root/src/*.php"),
        glob("$root/partials/*.php"),
        glob("$root/public/{,api/,dex-api/,dex-api/site/}*.php", GLOB_BRACE),
        glob("$root/public/js/*.js"),
        ["$root/public/index.html"]
    );
    foreach ($files as $file) {
        $code = (string) file_get_contents($file);
        $name = substr($file, strlen($root) + 1);

        // t('key'), te('key') and tn('key'): a key ending with "." is completed at run time, see the lists below
        preg_match_all('/(?<![\w>:$])(tn|te|t)\(\s*(?:\$?\w+ \? )?\'([\w.]+)\'(?: : \'([\w.]+)\')?/', $code, $calls, PREG_SET_ORDER);
        foreach ($calls as $call) {
            foreach (array_filter([$call[2], $call[3] ?? '']) as $key) {
                foreach ($call[1] === 'tn' ? ["$key.one", "$key.other"] : [$key] as $wanted) {
                    if (!str_ends_with($wanted, '.')) {
                        $used[$wanted] = $name;
                    }
                }
            }
        }
        preg_match_all('/data-i18n(?:-html)?="([\w.]+)"/', $code, $marks);
        preg_match_all('/data-i18n-attr="([^"]+)"/', $code, $attributes);
        foreach ($attributes[1] as $list) {
            foreach (explode(' ', $list) as $pair) {
                $marks[1][] = explode(':', $pair)[1] ?? $pair;
            }
        }
        foreach ($marks[1] as $key) {
            $used[$key] = $name;
        }
    }

    $built = [];
    foreach (TYPES as $type) {
        $built[] = "type.$type";
    }
    foreach (STAT_COLUMNS as $stat) {
        array_push($built, "stat.short.$stat", "stat.long.$stat", "stat.axis.$stat");
    }
    foreach (range(1, count(GENERATION_LAST_IDS)) as $generation) {
        $built[] = "region.$generation";
    }
    foreach (['speed', 'bulk', 'power'] as $dimension) {
        array_push($built, "verdict.$dimension.two", "verdict.$dimension.many", "verdict.$dimension.tie");
    }
    return $used + array_fill_keys($built, 'a list');
}

/**
 * Names of the {placeholders} of a text.
 *
 * @param text - Text of a dictionary
 * @returns Sorted names, without repeats
 */
function placeholders(string $text): array
{
    preg_match_all('/\{(\w+)\}/', $text, $found);
    $names = array_unique($found[1]);
    sort($names);
    return $names;
}

/**
 * Compares the texts written in index.html with the French dictionary, which is not applied to them.
 *
 * @param path - index.html
 * @param french - French dictionary
 * @returns One line per difference
 */
function pageDifferences(string $path, array $french): array
{
    libxml_use_internal_errors(true);
    $page = new DOMDocument();
    $page->loadHTML('<?xml encoding="utf-8">' . file_get_contents($path));
    $plain = fn (string $text) => trim((string) preg_replace('/\s+/', ' ', $text));
    $errors = [];
    $xpath = new DOMXPath($page);

    foreach ($xpath->query('//*[@data-i18n or @data-i18n-html or @data-i18n-attr]') as $element) {
        $pairs = [];
        if ($element->hasAttribute('data-i18n')) {
            $key = $element->getAttribute('data-i18n');
            $pairs[] = [$key, $element->textContent, $french[$key] ?? ''];
        }
        if ($element->hasAttribute('data-i18n-html')) {
            $key = $element->getAttribute('data-i18n-html');
            $text = html_entity_decode(strip_tags($french[$key] ?? ''), ENT_QUOTES | ENT_HTML5);
            $pairs[] = [$key, $element->textContent, $text];
        }
        foreach (array_filter(explode(' ', $element->getAttribute('data-i18n-attr'))) as $pair) {
            [$attribute, $key] = explode(':', $pair);
            $pairs[] = [$key, $element->getAttribute($attribute), $french[$key] ?? ''];
        }
        foreach ($pairs as [$key, $written, $expected]) {
            if ($plain($written) !== $plain($expected)) {
                $errors[] = "public/index.html: \"$key\" reads \"{$plain($written)}\", lang/fr.json says \"{$plain($expected)}\"";
            }
        }
    }
    return $errors;
}

$root = dirname(__DIR__);
$errors = [];
$dictionaries = [];
foreach (LANGUAGES as $language) {
    $dictionaries[$language] = json_decode((string) file_get_contents("$root/lang/$language.json"), true);
    if (!is_array($dictionaries[$language])) {
        fwrite(STDERR, "lang/$language.json is not valid JSON\n");
        exit(1);
    }
}

$used = usedKeys($root);
$keys = array_keys(array_merge($used, ...array_values($dictionaries)));
sort($keys);
foreach ($keys as $key) {
    $forms = [];
    foreach ($dictionaries as $language => $texts) {
        if (trim($texts[$key] ?? '') === '') {
            $from = isset($used[$key]) ? " (asked by $used[$key])" : '';
            $errors[] = "lang/$language.json: \"$key\" is missing$from";
        } else {
            $forms[$language] = placeholders($texts[$key]);
        }
    }
    if (count(array_unique(array_map('serialize', $forms))) > 1) {
        $errors[] = "\"$key\": the placeholders differ between the languages";
    }
}
$errors = array_merge($errors, pageDifferences("$root/public/index.html", $dictionaries[LANGUAGES[0]]));

if ($errors !== []) {
    fwrite(STDERR, implode("\n", $errors) . "\n");
    exit(1);
}
echo count($dictionaries[LANGUAGES[0]]), ' texts in ', implode(' and ', LANGUAGES), ", none missing\n";
