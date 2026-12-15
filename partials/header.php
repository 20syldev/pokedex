<?php
// Provided: top of every PHP page. Set $pageTitle before including this file.
?>
<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= htmlspecialchars($pageTitle) ?> · Pokédex</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;700&display=swap">
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <div class="app">
    <section class="view">
      <header class="topbar">
        <div class="topbar-row">
          <div class="brand">
            <svg class="brand-icon" aria-hidden="true" viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="3"></rect><path d="M8 8h8M8 12h8M8 16h5"></path></svg>
            <h1 class="brand-name"><?= htmlspecialchars($pageTitle) ?></h1>
          </div>
          <a class="chip" href="index.html">Retour au Pokédex</a>
        </div>
      </header>
      <main class="panel">
