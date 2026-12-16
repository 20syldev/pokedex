<?php

// Asked for directly on a server without an allowlist: there is nothing here
if (!($isAdmin ?? false)) {
    http_response_code(404);
    exit;
}

$db = getDb();
$posted = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($posted && !csrfValid()) {
    rejectForm('account?admin');
}

$accounts = listAccounts($db);
$asked = $posted ? ($_POST['delete'] ?? '') : ($_GET['delete'] ?? null);
$target = null;
$form = takeForm('admin');
$error = $form['error'] ?? null;
$passwordError = $form['passwordError'] ?? null;

if ($asked !== null) {
    $target = $accounts[(int) filter_var($asked, FILTER_VALIDATE_INT)] ?? null;

    // An administrator, oneself included, cannot be deleted from here
    if ($target === null || $target['is_admin']) {
        $target = null;
        $error = 'Ce compte ne peut pas être supprimé.';
    }
}

if ($posted && $target === null) {
    keepForm('admin', ['error' => $error]);
    redirect('account?admin');
}

if ($posted && $target !== null) {
    // Its own counter: wrong passwords typed on the login page do not block this one, ":" is in no username
    $counter = 'admin:' . $account['username'];
    if (countLoginAttempts($counter, 1) > LOGIN_ATTEMPTS_MAX) {
        $passwordError = "Trop d'essais : réessayez dans 10 minutes.";
    } elseif (!verifyPassword(postString('admin_password'), $account['password_hash'])) {
        $passwordError = "Mot de passe incorrect : le compte n'a pas été supprimé.";
    } else {
        countLoginAttempts($counter, -1);
        $removed = removeAccount($db, (int) $target['id'], (int) $account['id']);
        redirect('account?admin' . ($removed ? '&deleted=1' : ''));
    }
    keepForm('admin', ['passwordError' => $passwordError]);
    redirect('account?admin&delete=' . (int) $target['id']);
}

$pageTitle = 'Administration';
require __DIR__ . '/header.php';
?>
<div class="account stack">
<?php if ($target !== null): ?>
  <form class="account-form card-box" method="post" action="dex-api/site/account.php?admin">
    <h2 class="box-title">Supprimer le compte «&nbsp;<?= htmlspecialchars($target['username']) ?>&nbsp;» ?</h2>
    <p id="delete-hint" class="hint">Compte créé le <?= date('d/m/Y', strtotime($target['created_at'])) ?>, <?= countLabel((int) $target['team_count'], 'équipe', 'équipes') ?>. Le compte et ses équipes sont effacés, cette action est définitive.</p>
    <?= csrfField() ?>
    <input type="hidden" name="delete" value="<?= (int) $target['id'] ?>">
    <!-- Lets a password manager know which account this password belongs to. -->
    <input type="text" name="username" value="<?= htmlspecialchars($account['username']) ?>" autocomplete="username" hidden>

    <div class="form-field">
      <label for="password">Votre mot de passe, pour confirmer</label>
      <!-- Not named "password": without the role, public/account.php would read it as "delete my own account". -->
      <input id="password" name="admin_password" type="password" required autocomplete="current-password" aria-describedby="delete-hint<?= $passwordError !== null ? ' password-error' : '' ?>"<?= $passwordError !== null ? ' aria-invalid="true" autofocus' : '' ?>>
      <?php if ($passwordError !== null): ?>
        <p id="password-error" class="field-error" role="alert">Erreur : <?= htmlspecialchars($passwordError) ?></p>
      <?php endif; ?>
    </div>

    <button type="submit" class="button">Supprimer</button>
  </form>

  <p class="team-saved-link"><a class="link-row" href="account?admin">Annuler</a></p>
<?php else: ?>
  <?php if ($error !== null): ?>
    <p class="toast toast-error" role="alert"><?= htmlspecialchars($error) ?></p>
  <?php elseif (isset($_GET['deleted'])): ?>
    <p class="toast" role="status">Compte supprimé, avec ses équipes.</p>
  <?php endif; ?>

  <div class="card-box">
    <h2 class="box-title">Vue d'ensemble</h2>
    <p class="hint"><?= countLabel(count($accounts), 'compte', 'comptes') ?> sur <?= number_format(ACCOUNTS_MAX, 0, ',', '&nbsp;') ?></p>
    <p class="hint"><?= countLabel((int) array_sum(array_column($accounts, 'team_count')), 'équipe enregistrée', 'équipes enregistrées') ?></p>
  </div>

  <ul class="saved-teams">
    <?php foreach ($accounts as $row): ?>
      <li class="saved-team">
        <div class="saved-team-head">
          <div>
            <h2 class="saved-team-name"><?= htmlspecialchars($row['username']) ?></h2>
            <p class="saved-team-date">Créé le <time datetime="<?= date('c', strtotime($row['created_at'])) ?>"><?= date('d/m/Y', strtotime($row['created_at'])) ?></time><?= (int) $row['id'] === (int) $account['id'] ? ', votre compte' : ($row['is_admin'] ? ', administrateur' : '') ?></p>
          </div>
          <p class="saved-team-count"><?= countLabel((int) $row['team_count'], 'équipe', 'équipes') ?></p>
        </div>
        <?php if (!$row['is_admin']): ?>
          <div class="saved-team-delete">
            <a class="button button-outline" href="account?admin&amp;delete=<?= (int) $row['id'] ?>" aria-label="Supprimer le compte <?= htmlspecialchars($row['username']) ?>">
              <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"></path></svg>
              Supprimer
            </a>
          </div>
        <?php endif; ?>
      </li>
    <?php endforeach; ?>
  </ul>

  <p class="team-saved-link"><a class="link-row" href="account">Retour à mon compte</a></p>
<?php endif; ?>
</div>
<?php require __DIR__ . '/footer.php'; ?>
