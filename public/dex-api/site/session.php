<?php

require __DIR__ . '/../../../src/form.php';
require __DIR__ . '/../../../src/account.php';

// login.php and register.php send a visitor without a session here: the only place where one is created for them
openSession();
$page = ($_GET['page'] ?? '') === 'register' ? 'register' : 'login';
redirect(pageAddress($page, ['s' => 1] + pageFlags()));
