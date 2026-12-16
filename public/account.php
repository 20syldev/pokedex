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
    keepForm('account', ['error' => 'Mot de passe incorrect : le compte n\'a pas été supprimé.']);
    redirect('account');
}
$error = takeForm('account')['error'] ?? null;

$pageTitle = 'Mon compte';
require __DIR__ . '/../partials/header.php';
?>
<div class="account stack">
  <?php if (isset($_GET['created'])): ?>
    <p class="toast" role="status">Compte créé, vous êtes connecté.</p>
  <?php endif; ?>

  <div class="card-box">
    <h2 class="box-title"><?= htmlspecialchars($account['username']) ?></h2>
    <p class="hint">Compte créé le <time datetime="<?= date('c', strtotime($account['created_at'])) ?>"><?= date('d/m/Y', strtotime($account['created_at'])) ?></time>.</p>
    <p class="team-saved-link"><a class="link-row" href="teams">Voir mes équipes enregistrées</a></p>
<?php if ($isAdmin): ?>
    <p class="team-saved-link"><a class="link-row" href="account?admin">Administration</a></p>
<?php endif; ?>
    <form class="account-form" method="post" action="dex-api/site/logout.php">
      <?= csrfField() ?>
      <button type="submit" class="button button-outline">Se déconnecter</button>
    </form>
  </div>

  <form class="account-form card-box" method="post" action="dex-api/site/account.php">
    <h2 class="box-title">Supprimer mon compte</h2>
    <p id="delete-hint" class="hint">Le compte et toutes ses équipes sont effacés. Cette action est définitive.</p>
    <?= csrfField() ?>
    <!-- Lets a password manager know which account this password belongs to. -->
    <input type="text" name="username" value="<?= htmlspecialchars($account['username']) ?>" autocomplete="username" hidden>

    <div class="form-field">
      <label for="password">Votre mot de passe, pour confirmer</label>
      <input id="password" name="password" type="password" required autocomplete="current-password" aria-describedby="delete-hint<?= $error !== null ? ' password-error' : '' ?>"<?= $error !== null ? ' aria-invalid="true" autofocus' : '' ?>>
      <?php if ($error !== null): ?>
        <p id="password-error" class="field-error" role="alert">Erreur : <?= htmlspecialchars($error) ?></p>
      <?php endif; ?>
    </div>

    <button type="submit" class="button">Supprimer mon compte</button>
  </form>

  <?php require __DIR__ . '/../partials/privacy.php'; ?>
</div>
<?php require __DIR__ . '/../partials/footer.php'; ?>
