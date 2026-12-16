<?php

require __DIR__ . '/../src/db.php';
require __DIR__ . '/../src/account.php';

requireAccountsEnabled();
formAddress('account');
resumeSession();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    redirect('account');
}
if (currentAccount() === null) {
    redirect('login');
}
if (!csrfValid()) {
    rejectForm('account');
}

signOut();
redirect('login?bye=1');
