<?php
// GET api/lang.php: the texts of the scripts in the language of the visitor, as a script that runs before them

// Loaded by a script tag, which does not ask for HTML: the choice of the visitor counts all the same
const FOLLOWS_COOKIE = true;

require __DIR__ . '/../../src/i18n.php';

header('Content-Type: text/javascript; charset=utf-8');
header('Cache-Control: no-cache');
header('Vary: Cookie');

// Only PHP reads the administration and privacy page texts, and nothing tells a visitor that an administration exists
$messages = array_filter(dictionary(), fn (string $key) => !str_starts_with($key, 'admin.') && !str_starts_with($key, 'policy.'), ARRAY_FILTER_USE_KEY);
$language = language();

echo 'window.I18N = ', json_encode(compact('language', 'messages'), JSON_UNESCAPED_UNICODE | JSON_HEX_TAG), ";\n";
echo "document.documentElement.lang = window.I18N.language;\n";

// index.html is written in French: it stays hidden until js/i18n.js has translated it
if ($language !== LANGUAGES[0]) {
    echo "document.documentElement.classList.add('translating');\n";
}
