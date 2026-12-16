<?php

require __DIR__ . '/../../src/dexapi.php';

apiStart(['POST']);
$account = apiAccount(true);

$db = apiGameDb();
$pack = openBooster($db, (int) $account['id']);
if ($pack === null) {
    apiError('funds', "Vous n'avez pas assez de pièces : un booster en coûte " . BOOSTER_PRICE . '.');
}
sendSession($db, $account, ['pack' => $pack]);
