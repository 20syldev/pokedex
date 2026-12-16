<?php

require __DIR__ . '/../src/db.php';
require __DIR__ . '/../src/account.php';

requireAccountsEnabled();
openSession();

if (currentAccount() !== null) {
    redirect(afterSignIn('account.php'));
}

$username = '';
$error = null;
$badCredentials = false;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim(postString('username'));

    if (!csrfValid()) {
        http_response_code(403);
        $error = 'Le formulaire a expiré : envoyez-le de nouveau.';
    } elseif (preg_match(USERNAME_PATTERN, $username) && countLoginAttempts($username, 1) > LOGIN_ATTEMPTS_MAX) {
        // Counted before the password is checked, known username or not.
        http_response_code(429);
        $error = "Trop d'essais pour ce nom d'utilisateur : réessayez dans 10 minutes.";
    } else {
        $id = checkCredentials(getDb(), $username, postString('password'));
        if ($id !== null) {
            // A right password does not count. The earlier wrong ones stay, for whoever shares this counter.
            countLoginAttempts($username, -1);
            signIn($id);
            redirect(afterSignIn('my-teams.php'));
        }
        // One message for an unknown username and for a wrong password.
        $error = "Nom d'utilisateur ou mot de passe incorrect.";
        $badCredentials = true;
    }
}

$fieldState = $badCredentials ? ' aria-invalid="true" aria-describedby="login-error"' : '';
$pageTitle = 'Connexion';
require __DIR__ . '/../partials/header.php';
?>
<div class="account stack">
  <?php if (isset($_GET['bye'])): ?>
    <p class="toast" role="status">Vous êtes déconnecté.</p>
  <?php endif; ?>
  <?php if (isset($_SESSION['draft_name'])): ?>
    <p class="toast" role="status">Connectez-vous pour enregistrer votre équipe : elle est conservée.</p>
  <?php endif; ?>

  <form class="account-form card-box" method="post" action="login.php">
    <h2 class="box-title">Se connecter</h2>
    <?= csrfField() ?>
    <?php if ($error !== null): ?>
      <p id="login-error" class="toast toast-error" role="alert"><?= htmlspecialchars($error) ?></p>
    <?php endif; ?>

    <div class="form-field">
      <label for="username">Nom d'utilisateur</label>
      <input id="username" name="username" type="text" value="<?= htmlspecialchars($username) ?>" maxlength="20" required autocomplete="username" autocapitalize="off" spellcheck="false"<?= $fieldState ?><?= $badCredentials ? ' autofocus' : '' ?>>
    </div>

    <div class="form-field">
      <label for="password">Mot de passe</label>
      <input id="password" name="password" type="password" required autocomplete="current-password"<?= $fieldState ?>>
    </div>

    <button type="submit" class="button">Se connecter</button>
  </form>

  <p class="team-saved-link"><a class="link-row" href="register.php">Créer un compte</a></p>
  <?php require __DIR__ . '/../partials/privacy.php'; ?>
</div>
<?php require __DIR__ . '/../partials/footer.php'; ?>
