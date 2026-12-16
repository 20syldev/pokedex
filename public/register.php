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
        $errors['username'] = 'De 3 à 20 caractères : lettres sans accent, chiffres, « _ » et « - ».';
    }
    if (mb_strlen($password) < PASSWORD_MIN || mb_strlen($password) > PASSWORD_MAX) {
        $errors['password'] = 'Le mot de passe doit faire de ' . PASSWORD_MIN . ' à ' . PASSWORD_MAX . ' caractères.';
    } elseif (weakPassword($password, $username)) {
        $errors['password'] = 'Ce mot de passe est trop facile à deviner : choisissez-en un autre.';
    } elseif (postString('confirmation') !== $password) {
        $errors['confirmation'] = 'Les deux mots de passe sont différents.';
    }
    if ($errors === [] && accountsFull(getDb())) {
        $errors['form'] = 'Le nombre maximal de comptes est atteint : aucun nouveau compte ne peut être créé.';
    }
    if ($errors === []) {
        $id = createAccount(getDb(), $username, $password);
        if ($id === null) {
            $errors['username'] = "Ce nom d'utilisateur est déjà pris.";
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
$pageTitle = 'Créer un compte';
require __DIR__ . '/../partials/header.php';
?>
<div class="account stack">
  <?php if (isset($_GET['deleted'])): ?>
    <p class="toast" role="status">Votre compte et vos équipes ont été supprimés.</p>
  <?php endif; ?>
  <?php if (session_status() !== PHP_SESSION_ACTIVE): ?>
    <p class="toast toast-error" role="alert">Votre navigateur refuse les cookies : ils sont nécessaires pour créer un compte.</p>
  <?php endif; ?>
  <?php if (isset($_SESSION['draft_name'])): ?>
    <p class="toast" role="status">Créez un compte pour enregistrer votre équipe : elle est conservée.</p>
  <?php endif; ?>
  <?php if (isset($errors['form'])): ?>
    <p class="toast toast-error" role="alert"><?= htmlspecialchars($errors['form']) ?></p>
  <?php endif; ?>

  <form class="account-form card-box" method="post" action="dex-api/site/register.php">
    <h2 class="box-title">Nouveau compte</h2>
    <?= csrfField() ?>

    <div class="form-field">
      <label for="username">Nom d'utilisateur</label>
      <input id="username" name="username" type="text" value="<?= htmlspecialchars($username) ?>" minlength="3" maxlength="20" required autocomplete="username" autocapitalize="off" spellcheck="false" aria-describedby="username-hint<?= isset($errors['username']) ? ' username-error' : '' ?>"<?= isset($errors['username']) ? ' aria-invalid="true"' : '' ?><?= $firstError === 'username' ? ' autofocus' : '' ?>>
      <p id="username-hint" class="hint">De 3 à 20 caractères : lettres sans accent, chiffres, « _ » et « - ».</p>
      <?php if (isset($errors['username'])): ?>
        <p id="username-error" class="field-error">Erreur : <?= htmlspecialchars($errors['username']) ?></p>
      <?php endif; ?>
    </div>

    <div class="form-field">
      <label for="password">Mot de passe</label>
      <!-- No maxlength: the browser would cut a long pasted password without saying so. -->
      <input id="password" name="password" type="password" minlength="<?= PASSWORD_MIN ?>" required autocomplete="new-password" aria-describedby="password-hint<?= isset($errors['password']) ? ' password-error' : '' ?>"<?= isset($errors['password']) ? ' aria-invalid="true"' : '' ?><?= $firstError === 'password' ? ' autofocus' : '' ?>>
      <p id="password-hint" class="hint">De <?= PASSWORD_MIN ?> à <?= PASSWORD_MAX ?> caractères.</p>
      <?php if (isset($errors['password'])): ?>
        <p id="password-error" class="field-error">Erreur : <?= htmlspecialchars($errors['password']) ?></p>
      <?php endif; ?>
    </div>

    <div class="form-field">
      <label for="confirmation">Confirmer le mot de passe</label>
      <input id="confirmation" name="confirmation" type="password" required autocomplete="new-password"<?= isset($errors['confirmation']) ? ' aria-invalid="true" aria-describedby="confirmation-error"' : '' ?><?= $firstError === 'confirmation' ? ' autofocus' : '' ?>>
      <?php if (isset($errors['confirmation'])): ?>
        <p id="confirmation-error" class="field-error">Erreur : <?= htmlspecialchars($errors['confirmation']) ?></p>
      <?php endif; ?>
    </div>

    <button type="submit" class="button">Créer mon compte</button>
  </form>

  <p class="team-saved-link"><a class="link-row" href="login">J'ai déjà un compte</a></p>
  <?php require __DIR__ . '/../partials/privacy.php'; ?>
</div>
<?php require __DIR__ . '/../partials/footer.php'; ?>
