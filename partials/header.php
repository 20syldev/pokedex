<?php
// Provided: top of every PHP page. Set $pageTitle before including this file.
// Design: the red Pokédex shell and the tab bar are shared with index.html (css/style.css).
$isTeams = $pageTitle === 'Mes équipes';
?>
<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="color-scheme" content="light dark">
  <meta name="theme-color" content="#dc0a2d" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#7a0418" media="(prefers-color-scheme: dark)">
  <title><?= htmlspecialchars($pageTitle) ?> · Pokédex</title>
  <link rel="icon" href="favicon.ico" sizes="48x48">
  <link rel="preload" href="css/fonts/poppins-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="css/fonts/poppins-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="css/style.css">
  <script src="js/teams.js" defer></script>
</head>
<body>
  <a class="skip-link" href="#content">Aller au contenu</a>
  <div class="app">
    <nav class="dock" aria-label="Navigation principale">
      <ul class="dock-list">
        <li>
          <a class="dock-link" href="index.html">
            <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h5.5M15.5 12H21"></path><circle cx="12" cy="12" r="3"></circle></svg>
            <span class="dock-label">Pokédex</span>
          </a>
        </li>
        <li>
          <a class="dock-link" href="index.html#equipe">
            <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"></circle><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3.5 3.5 0 0 1 0 7M21 20c0-2.6-1.6-4.8-4-5.7"></path></svg>
            <span class="dock-label">Mon équipe</span>
          </a>
        </li>
        <li>
          <a class="dock-link" href="my-teams.php"<?= $isTeams ? ' aria-current="page"' : '' ?>>
            <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"></path></svg>
            <span class="dock-label">Mes équipes</span>
          </a>
        </li>
      </ul>
    </nav>

    <div id="content" class="content" tabindex="-1">
      <section class="view">
        <div class="shell">
          <header class="topbar topbar-team" role="banner">
            <div class="strip">
              <span class="leds" aria-hidden="true"><i class="led led-r"></i><i class="led led-y"></i><i class="led led-g"></i></span>
              <a class="byline" href="https://sylvain.sh" target="_blank" rel="noopener">Conçu par <strong>Sylvain L.</strong><span class="visually-hidden"> (nouvel onglet)</span></a>
            </div>
            <div class="brandrow">
              <a class="glass" href="index.html" aria-label="Retour au Pokédex">
                <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M19 12H5M12 19l-7-7 7-7"></path></svg>
              </a>
              <div class="brand-text"><h1 class="brand-name brand-name-small"><?= htmlspecialchars($pageTitle) ?></h1></div>
            </div>
          </header>
          <main class="panel" id="main">
