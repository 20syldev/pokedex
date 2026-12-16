<?php

require __DIR__ . '/../src/db.php';
require __DIR__ . '/../src/account.php';
require __DIR__ . '/../src/admin.php';
require __DIR__ . '/../src/teams.php';

// Teams the wide layout shows beside the identity, the others are on the page of the saved teams
const ACCOUNT_TEAMS_SHOWN = 6;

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

$teams = accountTeams(getDb(), (int) $account['id']);
$names = $teams === [] ? [] : getDb()->query('SELECT id, name FROM pokemon')->fetchAll(PDO::FETCH_KEY_PAIR);

$pageTitle = t('title.account');
require __DIR__ . '/../partials/header.php';
?>
<div class="account stack account-home<?= count($teams) < 2 ? ' account-few' : '' ?>">
  <?php if (isset($_GET['created'])): ?>
    <p class="toast" role="status"><?= te('account.created') ?></p>
  <?php endif; ?>

  <div class="stack">
    <div class="card-box">
      <h2 class="box-title"><?= htmlspecialchars($account['username']) ?></h2>
      <?php $created = '<time datetime="' . date('c', strtotime($account['created_at'])) . '">' . formatDate($account['created_at']) . '</time>'; ?>
      <p class="hint"><?= str_replace('{date}', $created, te('account.since')) ?></p>
      <p class="team-saved-link account-narrow"><a class="link-row" href="teams"><?= te('team.saved') ?></a></p>
<?php if ($isAdmin): ?>
      <p class="team-saved-link"><a class="link-row" href="account?admin"><?= te('admin.title') ?></a></p>
<?php endif; ?>
      <form class="account-form" method="post" action="dex-api/site/logout.php">
        <?= csrfField() ?>
        <button type="submit" class="button button-outline"><?= te('account.logout') ?></button>
      </form>
    </div>
    <div class="account-wide">
      <?php require __DIR__ . '/../partials/privacy.php'; ?>
    </div>
  </div>

  <section class="account-teams" aria-labelledby="account-teams-title">
    <div class="account-teams-head">
      <h2 id="account-teams-title" class="box-title"><?= te('nav.teams.long') ?></h2>
<?php if ($teams !== []): ?>
      <p class="hint"><?= htmlspecialchars(tn('teams.count', count($teams), ['max' => TEAMS_PER_ACCOUNT])) ?></p>
<?php endif; ?>
    </div>
<?php if ($teams === []): ?>
    <div class="card-box account-no-team">
      <p class="hint"><?= te('teams.none') ?></p>
      <a class="button" href="./#equipe"><?= te('teams.compose') ?></a>
    </div>
<?php else: ?>
    <ul class="account-team-list">
      <?php foreach (array_slice($teams, 0, ACCOUNT_TEAMS_SHOWN) as $team): ?>
        <li class="saved-team">
          <div class="saved-team-head">
            <div>
              <h3 class="saved-team-name"><?= htmlspecialchars($team['name']) ?></h3>
              <?php $saved = '<time datetime="' . $team['createdAt'] . '">' . htmlspecialchars(formatDate($team['createdAt'], true)) . '</time>'; ?>
              <p class="saved-team-date"><?= str_replace('{date}', $saved, te('teams.savedOn')) ?></p>
            </div>
            <p class="saved-team-count"><?= count($team['ids']) ?>/6</p>
          </div>
          <ul class="account-team-members">
            <?php foreach ($team['ids'] as $id): ?>
              <li><img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/<?= $id ?>.png" alt="<?= htmlspecialchars(localizedName($id, $names[$id])) ?>" width="56" height="56" loading="lazy"></li>
            <?php endforeach; ?>
          </ul>
        </li>
      <?php endforeach; ?>
    </ul>
    <p class="team-saved-link"><a class="link-row" href="teams"><?= te('team.saved') ?></a></p>
<?php endif; ?>
  </section>

  <form class="account-form card-box account-delete" method="post" action="dex-api/site/account.php">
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

  <div class="account-narrow">
    <?php require __DIR__ . '/../partials/privacy.php'; ?>
  </div>
</div>
<?php require __DIR__ . '/../partials/footer.php'; ?>
