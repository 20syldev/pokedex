<?php

require __DIR__ . '/../../src/dexapi.php';

apiStart(['POST']);
$account = apiAccount(true);

$ids = parseIds(postString('ids'));
if ($ids === null) {
    apiError('invalid', 'Numéro invalide.');
}
markSeenCards(apiGameDb(), (int) $account['id'], $ids);
sendJson(['ok' => true]);
