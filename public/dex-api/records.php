<?php

require __DIR__ . '/../../src/dexapi.php';

apiStart(['POST']);
$account = apiAccount(true);

$mode = postString('mode');
$difficulty = postString('difficulty');
$score = postString('score');
if (!validRecord($mode, $difficulty, $score)) {
    apiError('invalid');
}

$records = saveRecord(apiGameDb(), (int) $account['id'], $mode, $difficulty, (int) $score);
if ($records === null) {
    apiError('invalid', 'Ce compte a trop de records différents.');
}
sendJson(['records' => (object) $records]);
