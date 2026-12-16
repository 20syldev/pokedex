<?php

require __DIR__ . '/../../src/dexapi.php';

apiStart(['GET']);
$account = apiAccount(false);

if ($account === null) {
    sendJson(['account' => null]);
}
sendSession(apiGameDb(), $account);
