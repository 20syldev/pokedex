<?php
// Étape 4 : une première page PHP. Le serveur fabrique le HTML, le navigateur ne reçoit que le résultat.
// Niveaux : ★ facile, ★★ moyen. Fais les TODO dans l'ordre de leurs numéros : 1, 2 et 3 (★), puis 4 et 5 (★★).

$pageTitle = 'Catalogue';

// Écrits à la main pour l'instant : à l'étape 5, les Pokémon viendront de la base de données.
$pokemons = [
    ['id' => 1, 'name' => 'Bulbizarre', 'type' => 'Plante'],
    ['id' => 4, 'name' => 'Salamèche', 'type' => 'Feu'],
    ['id' => 7, 'name' => 'Carapuce', 'type' => 'Eau'],
    ['id' => 25, 'name' => 'Pikachu', 'type' => 'Électrik'],
];

// TODO 4 ★★ À toi de jouer : colle ici le haut de la page (partials/header.php). Pourquoi, découpage et indices : page de l'étape 4, section « TODO 4 ».
?>
<p class="status"><!-- TODO 1 ★ À toi de jouer : le nombre de Pokémon de $pokemons. Pourquoi, découpage et indices : page de l'étape 4, section « TODO 1 ». --> Pokémon</p>
<ul class="grid">
  <!-- TODO 2 ★ À toi de jouer : une carte par Pokémon, avec une boucle foreach autour du <li> ci-dessous. Pourquoi, découpage et indices : page de l'étape 4, section « TODO 2 ». -->
  <li>
    <div class="card">
      <!-- TODO 3 ★ À toi de jouer : le numéro sur trois chiffres, à la place de 001. Pourquoi, découpage et indices : page de l'étape 4, section « TODO 3 ». -->
      <span class="card-number">#001</span>
      <img class="card-image" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/1.png" alt="" width="72" height="72">
      <span class="card-name">Bulbizarre</span>
    </div>
  </li>
</ul>
<?php // TODO 5 ★★ À toi de jouer : colle ici le bas de la page (partials/footer.php). Pourquoi, découpage et indices : page de l'étape 4, section « TODO 5 ». ?>
