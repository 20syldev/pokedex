<?php

require __DIR__ . '/../../src/dexapi.php';

apiStart(['POST']);
apiAccount(false);

$username = trim(postString('username'));

// Counted before the password is checked, known username or not
if (preg_match(USERNAME_PATTERN, $username) && countLoginAttempts($username, 1) > LOGIN_ATTEMPTS_MAX) {
    apiError('throttled');
}
$db = apiGameDb();
$id = checkCredentials($db, $username, postString('password'));
if ($id === null) {
    // One message for an unknown username and for a wrong password
    apiError('auth', "Nom d'utilisateur ou mot de passe incorrect.");
}

// A right password does not count, the earlier wrong ones stay
countLoginAttempts($username, -1);
openSession();
signIn($id);
sendSession($db, currentAccount());
