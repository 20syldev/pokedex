<?php

require __DIR__ . '/../src/db.php';
require __DIR__ . '/../src/account.php';

requireAccountsEnabled();
resumeSession();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    redirect('account.php');
}
if (currentAccount() === null) {
    redirect('login.php');
}
if (!csrfValid()) {
    rejectForm();
}

signOut();
redirect('login.php?bye=1');
