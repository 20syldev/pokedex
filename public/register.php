<?php

require __DIR__ . '/../src/db.php';
require __DIR__ . '/../src/account.php';

requireAccountsEnabled();
formAddress('register');
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    resumeSession();
} else {
    requireFormSession('register');
}

if (currentAccount() !== null) {
    redirect('account');
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim(postString('username'));
    $password = postString('password');
    $errors = [];

    if (!csrfValid()) {
        rejectForm('register');
    }
    if (!preg_match(USERNAME_PATTERN, $username)) {
        $errors['username'] = t('register.usernameRule');
    }
    if (mb_strlen($password) < PASSWORD_MIN || mb_strlen($password) > PASSWORD_MAX) {
        $errors['password'] = t('register.passwordLength', ['min' => PASSWORD_MIN, 'max' => PASSWORD_MAX]);
    } elseif (weakPassword($password, $username)) {
        $errors['password'] = t('register.weak');
    } elseif (postString('confirmation') !== $password) {
        $errors['confirmation'] = t('register.mismatch');
    }
    if ($errors === [] && accountsFull(getDb())) {
        $errors['form'] = t('register.full');
    }
    if ($errors === []) {
        $id = createAccount(getDb(), $username, $password);
        if ($id === null) {
            $errors['username'] = t('register.taken');
        } else {
            signIn($id);
            redirect(afterSignIn('account?created=1'));
        }
    }
    keepForm('register', ['username' => mb_substr($username, 0, 20), 'errors' => $errors]);
    redirect('register');
}

$form = takeForm('register');
$username = $form['username'] ?? '';
$errors = $form['errors'] ?? [];

// The first field in error receives the focus: a screen reader then reads its label and its message.
$firstError = array_key_first($errors);
$pageTitle = t('title.register');
require __DIR__ . '/../partials/header.php';
?>
<div class="account stack account-auth">
  <?php if (isset($_GET['deleted'])): ?>
    <p class="toast" role="status"><?= te('register.deleted') ?></p>
  <?php endif; ?>
  <?php if (session_status() !== PHP_SESSION_ACTIVE): ?>
    <p class="toast toast-error" role="alert"><?= te('register.cookies') ?></p>
  <?php endif; ?>
  <?php if (isset($_SESSION['draft_name'])): ?>
    <p class="toast" role="status"><?= te('register.draft') ?></p>
  <?php endif; ?>
  <?php if (isset($errors['form'])): ?>
    <p class="toast toast-error" role="alert"><?= htmlspecialchars($errors['form']) ?></p>
  <?php endif; ?>

  <div class="stack">
    <form class="account-form card-box" method="post" action="dex-api/site/register.php">
      <h2 class="box-title"><?= te('register.heading') ?></h2>
      <?= csrfField() ?>

      <div class="form-field">
        <label for="username"><?= te('login.username') ?></label>
        <input id="username" name="username" type="text" value="<?= htmlspecialchars($username) ?>" minlength="3" maxlength="20" required autocomplete="username" autocapitalize="off" spellcheck="false" aria-describedby="username-hint<?= isset($errors['username']) ? ' username-error' : '' ?>"<?= isset($errors['username']) ? ' aria-invalid="true"' : '' ?><?= $firstError === 'username' ? ' autofocus' : '' ?>>
        <p id="username-hint" class="hint"><?= te('register.usernameRule') ?></p>
        <?php if (isset($errors['username'])): ?>
          <p id="username-error" class="field-error"><?= te('common.error', ['message' => $errors['username']]) ?></p>
        <?php endif; ?>
      </div>

      <div class="form-field">
        <label for="password"><?= te('login.password') ?></label>
        <!-- No maxlength: the browser would cut a long pasted password without saying so. -->
        <input id="password" name="password" type="password" minlength="<?= PASSWORD_MIN ?>" required autocomplete="new-password" aria-describedby="password-hint<?= isset($errors['password']) ? ' password-error' : '' ?>"<?= isset($errors['password']) ? ' aria-invalid="true"' : '' ?><?= $firstError === 'password' ? ' autofocus' : '' ?>>
        <p id="password-hint" class="hint"><?= te('register.passwordRange', ['min' => PASSWORD_MIN, 'max' => PASSWORD_MAX]) ?></p>
        <?php if (isset($errors['password'])): ?>
          <p id="password-error" class="field-error"><?= te('common.error', ['message' => $errors['password']]) ?></p>
        <?php endif; ?>
      </div>

      <div class="form-field">
        <label for="confirmation"><?= te('register.confirm') ?></label>
        <input id="confirmation" name="confirmation" type="password" required autocomplete="new-password"<?= isset($errors['confirmation']) ? ' aria-invalid="true" aria-describedby="confirmation-error"' : '' ?><?= $firstError === 'confirmation' ? ' autofocus' : '' ?>>
        <?php if (isset($errors['confirmation'])): ?>
          <p id="confirmation-error" class="field-error"><?= te('common.error', ['message' => $errors['confirmation']]) ?></p>
        <?php endif; ?>
      </div>

      <button type="submit" class="button"><?= te('register.submit') ?></button>
    </form>

    <p class="team-saved-link"><a class="link-row" href="login"><?= te('register.existing') ?></a></p>
  </div>
  <?php require __DIR__ . '/../partials/privacy.php'; ?>
</div>
<?php require __DIR__ . '/../partials/footer.php'; ?>
