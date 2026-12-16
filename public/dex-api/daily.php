<?php

require __DIR__ . '/../../src/dexapi.php';

apiStart(['POST']);
$account = apiAccount(true);

$db = apiGameDb();
if (!claimDailyCoins($db, (int) $account['id'])) {
    apiError('claimed', "Le bonus du jour est déjà reçu : revenez demain.");
}
sendSession($db, $account);
