<?php

require __DIR__ . '/../../src/dexapi.php';

apiStart(['POST']);
if (apiAccount(false) !== null) {
    openSession();
    signOut();
}
sendJson(['account' => null]);
