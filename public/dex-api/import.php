<?php

require __DIR__ . '/../../src/dexapi.php';

apiStart(['POST']);
$account = apiAccount(true);

$values = [
    'coins' => apiNumber('coins', 999999999999),
    'lastDaily' => postString('lastDaily'),
    'sinceRare' => apiNumber('sinceRare', COINS_MAX),
    'opened' => apiNumber('opened', COINS_MAX),
    'cards' => parseCards(postString('cards')),
    'records' => parseRecords(postString('records')),
];
if ($values['cards'] === null || $values['records'] === null || !validDay($values['lastDaily'])) {
    apiError('invalid');
}

$db = apiGameDb();
if (!importGame($db, (int) $account['id'], $values)) {
    apiError('notEmpty');
}
sendSession($db, $account);
