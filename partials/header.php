<?php
// Provided: top of every PHP page. Set $pageTitle before including this file.
// Design: the red Pokédex shell and the tab bar are shared with index.html (css/style.css).
$isTeams = $pageTitle === 'Mes équipes';
$isCompare = $pageTitle === 'Comparer';
require_once __DIR__ . '/../src/account.php';
// With accounts, the tab bar gets a fourth tab. A visitor without a session does not get one from here.
if (accountsEnabled()) {
    resumeSession();
    $isLoggedIn = currentAccount() !== null;
    $isAccount = in_array($pageTitle, ['Connexion', 'Créer un compte', 'Mon compte', 'Administration'], true);
}
?>
<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="color-scheme" content="light dark">
  <meta name="theme-color" content="#dc0a2d" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#7a0418" media="(prefers-color-scheme: dark)">
  <title><?= htmlspecialchars($pageTitle) ?> | Pokédex de poche</title>
  <link rel="icon" href="favicon.ico" sizes="48x48">
  <link rel="preload" href="css/fonts/outfit-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="css/fonts/bricolage-grotesque-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="css/style.css">
  <script src="js/teams.js" defer></script>
<?php foreach ($pageScripts ?? [] as $script): ?>
  <script src="<?= htmlspecialchars($script) ?>" defer></script>
<?php endforeach; ?>
</head>
<body>
  <a class="skip-link" href="#content">Aller au contenu</a>
  <div class="app">
    <nav class="dock" aria-label="Navigation principale">
      <ul class="dock-list">
        <li>
          <a class="dock-link" href="./">
            <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h5.5M15.5 12H21"></path><circle cx="12" cy="12" r="3"></circle></svg>
            <span class="dock-label">Pokédex</span>
          </a>
        </li>
        <li>
          <a class="dock-link" href="./#equipe">
            <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"></circle><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3.5 3.5 0 0 1 0 7M21 20c0-2.6-1.6-4.8-4-5.7"></path></svg>
            <span class="dock-label"><span class="dock-long">Mon équipe</span><span class="dock-short">Équipe</span></span>
          </a>
        </li>
        <li>
          <a class="dock-link" href="compare"<?= $isCompare ? ' aria-current="page"' : '' ?>>
            <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><circle cx="5" cy="6" r="3"></circle><circle cx="19" cy="18" r="3"></circle><path d="M12 6h5a2 2 0 0 1 2 2v7M12 18H7a2 2 0 0 1-2-2V9M15 9l-3-3 3-3M9 15l3 3-3 3"></path></svg>
            <span class="dock-label">Comparer</span>
          </a>
        </li>
        <li>
          <a class="dock-link" href="teams"<?= $isTeams ? ' aria-current="page"' : '' ?>>
            <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"></path></svg>
            <span class="dock-label"><span class="dock-long">Mes équipes</span><span class="dock-short">Équipes</span></span>
          </a>
        </li>
<?php if (accountsEnabled()): ?>
        <li>
          <a class="dock-link" href="<?= $isLoggedIn ? 'account' : 'login' ?>"<?= $isAccount ? ' aria-current="page"' : '' ?>>
            <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"></circle><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"></path></svg>
<?php if ($isLoggedIn): ?>
            <span class="dock-label"><span class="dock-long">Mon compte</span><span class="dock-short">Compte</span></span>
<?php else: ?>
            <span class="dock-label">Connexion</span>
<?php endif; ?>
          </a>
        </li>
<?php endif; ?>
      </ul>
    </nav>

    <div id="content" class="content" tabindex="-1">
      <section class="view">
        <div class="shell">
          <header class="topbar topbar-team" role="banner">
            <div class="strip">
              <a class="byline" href="https://sylvain.sh" target="_blank" rel="noopener">Conçu par <strong>Sylvain L.</strong><span class="visually-hidden"> (nouvel onglet)</span></a>
            </div>
            <div class="brandrow">
              <a class="glass" href="./" aria-label="Retour au Pokédex">
                <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M19 12H5M12 19l-7-7 7-7"></path></svg>
              </a>
              <div class="brand-text"><h1 class="brand-name brand-name-small"><?= htmlspecialchars($pageTitle) ?></h1></div>
            </div>
          </header>
          <main class="panel" id="main">
<?php if (isset($_GET['expired'])): ?>
            <p class="toast toast-error" role="alert">Ce formulaire a expiré : rien n'a été modifié. Recommencez.</p>
<?php endif; ?>
