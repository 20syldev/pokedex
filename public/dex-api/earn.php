<?php

require __DIR__ . '/../../src/dexapi.php';

apiStart(['POST']);
$account = apiAccount(true);

$source = postString('source');
if ($source !== 'challenge' && !isset(EARN_DAY_LIMITS[$source])) {
    apiError('invalid');
}
$amount = apiNumber('amount', EARN_AMOUNT_MAX);

$db = apiGameDb();
$granted = earnCoins($db, (int) $account['id'], $source, $amount);
if ($granted === null) {
    apiError('claimed', "Le défi du jour est déjà récompensé : revenez demain.");
}
sendSession($db, $account, ['granted' => $granted, 'capped' => $granted < $amount]);
