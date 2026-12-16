<?php

require __DIR__ . '/../src/db.php';
require __DIR__ . '/../src/account.php';

// Day the texts of this page last changed: to move with any edit of the policy.* keys
const PRIVACY_UPDATED = '2026-12-17';

$pageTitle = t('title.privacy');
require __DIR__ . '/../partials/header.php';
?>
<!-- The texts that hold links or tags come from lang/*.json only, and are printed as they are -->
<div class="account stack policy">
  <nav class="policy-toc" aria-labelledby="policy-toc-title">
    <h2 id="policy-toc-title" class="box-title"><?= te('policy.toc') ?></h2>
    <ul>
<?php foreach (['controller', 'data', 'cookies', 'purposes', 'retention', 'recipients', 'rights', 'contact'] as $section): ?>
      <li><a href="#policy-<?= $section ?>"><?= te("policy.$section.title") ?></a></li>
<?php endforeach; ?>
    </ul>
  </nav>

  <div class="card-box">
    <p><?= te('policy.intro') ?></p>
    <p class="hint"><?= te('policy.updated', ['date' => formatDate(PRIVACY_UPDATED)]) ?></p>
  </div>

  <section class="card-box" id="policy-controller">
    <h2 class="box-title"><?= te('policy.controller.title') ?></h2>
    <p><?= t('policy.controller') ?></p>
  </section>

  <section class="card-box" id="policy-data">
    <h2 class="box-title"><?= te('policy.data.title') ?></h2>
    <p><?= te('policy.data.anonymous') ?></p>
    <p><?= te('policy.data.account') ?></p>
    <ul>
      <li><?= te('policy.data.username') ?></li>
      <li><?= te('policy.data.hash') ?></li>
      <li><?= te('policy.data.teams') ?></li>
      <li><?= te('policy.data.game') ?></li>
    </ul>
    <p><?= te('policy.data.none') ?></p>
    <p><?= te('policy.data.logs') ?></p>
  </section>

  <section class="card-box" id="policy-cookies">
    <h2 class="box-title"><?= te('policy.cookies.title') ?></h2>
    <ul>
      <li><?= t('policy.cookies.session') ?></li>
      <li><?= t('policy.cookies.language') ?></li>
    </ul>
    <p><?= te('policy.cookies.consent') ?></p>
  </section>

  <section class="card-box" id="policy-purposes">
    <h2 class="box-title"><?= te('policy.purposes.title') ?></h2>
    <ul>
      <li><?= te('policy.purposes.service') ?></li>
      <li><?= te('policy.purposes.security') ?></li>
    </ul>
  </section>

  <section class="card-box" id="policy-retention">
    <h2 class="box-title"><?= te('policy.retention.title') ?></h2>
    <ul>
      <li><?= te('policy.retention.account') ?></li>
      <li><?= te('policy.retention.anonymous') ?></li>
      <li><?= te('policy.retention.login') ?></li>
      <li><?= te('policy.retention.nightly') ?></li>
      <li><?= te('policy.retention.attempts') ?></li>
      <li><?= te('policy.retention.logs') ?></li>
      <li><?= te('policy.retention.backups') ?></li>
      <li><?= te('policy.retention.copies') ?></li>
    </ul>
  </section>

  <section class="card-box" id="policy-recipients">
    <h2 class="box-title"><?= te('policy.recipients.title') ?></h2>
    <p><?= te('policy.recipients.host') ?></p>
    <ul>
      <li><?= t('policy.recipients.cloudflare') ?></li>
      <li><?= t('policy.recipients.github') ?></li>
      <li><?= te('policy.recipients.backups') ?></li>
    </ul>
    <p><?= te('policy.recipients.transfer') ?></p>
    <p><?= te('policy.recipients.admin') ?></p>
  </section>

  <section class="card-box" id="policy-rights">
    <h2 class="box-title"><?= te('policy.rights.title') ?></h2>
    <p><?= te('policy.rights.list') ?></p>
    <ul>
      <li><?= te('policy.rights.account') ?></li>
      <li><?= te('policy.rights.team') ?></li>
      <li><?= te('policy.rights.password') ?></li>
    </ul>
    <p><?= t('policy.rights.ask') ?></p>
    <p><?= t('policy.rights.cnil') ?></p>
  </section>

  <section class="card-box" id="policy-contact">
    <h2 class="box-title"><?= te('policy.contact.title') ?></h2>
    <p><?= t('policy.contact') ?></p>
  </section>
</div>
<?php require __DIR__ . '/../partials/footer.php'; ?>
