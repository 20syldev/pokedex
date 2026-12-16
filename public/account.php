<?php

require __DIR__ . '/../src/db.php';
require __DIR__ . '/../src/account.php';
require __DIR__ . '/../src/admin.php';

requireAccountsEnabled();
formAddress(isset($_GET['admin']) ? 'account?admin' : 'account');
resumeSession();

$account = currentAccount();
if ($account === null) {
    redirect('login');
}

// For anybody else the parameter is ignored: nothing tells that an administration page exists
$isAdmin = isAdmin(getDb(), (int) $account['id']);
if ($isAdmin && isset($_GET['admin'])) {
    require __DIR__ . '/../partials/admin.php';
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!csrfValid()) {
        rejectForm('account');
    }
    if (verifyPassword(postString('password'), $account['password_hash'])) {
        deleteAccount(getDb(), (int) $account['id']);
        signOut();
        redirect('register?deleted=1');
    }
    keepForm('account', ['error' => t('account.wrongPassword')]);
    redirect('account');
}
$error = takeForm('account')['error'] ?? null;

$pageTitle = t('title.account');
require __DIR__ . '/../partials/header.php';
?>
<div class="account stack">
  <?php if (isset($_GET['created'])): ?>
    <p class="toast" role="status"><?= te('account.created') ?></p>
  <?php endif; ?>

  <div class="card-box">
    <h2 class="box-title"><?= htmlspecialchars($account['username']) ?></h2>
    <?php $created = '<time datetime="' . date('c', strtotime($account['created_at'])) . '">' . formatDate($account['created_at']) . '</time>'; ?>
    <p class="hint"><?= str_replace('{date}', $created, te('account.since')) ?></p>
    <p class="team-saved-link"><a class="link-row" href="teams"><?= te('team.saved') ?></a></p>
<?php if ($isAdmin): ?>
    <p class="team-saved-link"><a class="link-row" href="account?admin"><?= te('admin.title') ?></a></p>
<?php endif; ?>
    <form class="account-form" method="post" action="dex-api/site/logout.php">
      <?= csrfField() ?>
      <button type="submit" class="button button-outline"><?= te('account.logout') ?></button>
    </form>
  </div>

  <form class="account-form card-box" method="post" action="dex-api/site/account.php">
    <h2 class="box-title"><?= te('account.delete') ?></h2>
    <p id="delete-hint" class="hint"><?= te('account.deleteHint') ?></p>
    <?= csrfField() ?>
    <!-- Lets a password manager know which account this password belongs to. -->
    <input type="text" name="username" value="<?= htmlspecialchars($account['username']) ?>" autocomplete="username" hidden>

    <div class="form-field">
      <label for="password"><?= te('account.confirmPassword') ?></label>
      <input id="password" name="password" type="password" required autocomplete="current-password" aria-describedby="delete-hint<?= $error !== null ? ' password-error' : '' ?>"<?= $error !== null ? ' aria-invalid="true" autofocus' : '' ?>>
      <?php if ($error !== null): ?>
        <p id="password-error" class="field-error" role="alert"><?= te('common.error', ['message' => $error]) ?></p>
      <?php endif; ?>
    </div>

    <button type="submit" class="button"><?= te('account.delete') ?></button>
  </form>

  <?php require __DIR__ . '/../partials/privacy.php'; ?>
</div>
<?php require __DIR__ . '/../partials/footer.php'; ?>
