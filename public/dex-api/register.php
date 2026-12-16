<?php

require __DIR__ . '/../../src/dexapi.php';

apiStart(['POST']);
apiAccount(false);

$username = trim(postString('username'));
$password = postString('password');
if (!preg_match(USERNAME_PATTERN, $username)) {
    apiError('invalid', "Nom d'utilisateur : de 3 à 20 caractères, lettres sans accent, chiffres, « _ » et « - ».");
}
if (mb_strlen($password) < PASSWORD_MIN || mb_strlen($password) > PASSWORD_MAX) {
    apiError('invalid', 'Le mot de passe doit faire de ' . PASSWORD_MIN . ' à ' . PASSWORD_MAX . ' caractères.');
}
if (weakPassword($password, $username)) {
    apiError('invalid', 'Ce mot de passe est trop facile à deviner : choisissez-en un autre.');
}

// Checked first: an account must not be created on a database that cannot answer its state
$db = apiGameDb();
if (accountsFull($db)) {
    apiError('full');
}
$id = createAccount($db, $username, $password);
if ($id === null) {
    apiError('taken');
}
openSession();
signIn($id);
sendSession($db, currentAccount());
