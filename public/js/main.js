// Point d'entrée (fourni) : charge les données depuis l'API, puis lance la liste et l'équipe.

/**
 * Affiche une vue et cache les autres.
 * @param {"list" | "detail" | "team"} name
 */
function showView(name) {
  const swap = () => {
    document.querySelectorAll('.view').forEach((view) => {
      view.hidden = view.id !== `view-${name}`;
    });
    window.scrollTo(0, 0);
  };
  // Animation (voir la fin de css/style.css) : en avant vers une fiche ou l'équipe, en arrière vers la liste.
  const current = document.querySelector('.view:not([hidden])');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduceMotion || !current) {
    swap();
    return;
  }
  const same = current.id === `view-${name}`;
  document.documentElement.dataset.direction = same ? 'same' : name === 'list' ? 'back' : 'forward';
  document.startViewTransition(swap);
}

document.querySelectorAll('[data-back]').forEach((button) => {
  button.addEventListener('click', () => showView('list'));
});

document.querySelector('#open-team').addEventListener('click', () => showView('team'));

async function start() {
  const status = document.querySelector('#list-status');
  try {
    allPokemons = await loadPokedex();
    console.table(allPokemons.slice(0, 5));
    status.textContent = allPokemons.length === 0
      ? "Aucun Pokémon chargé pour l'instant : c'est l'étape 5, dans src/pokemon.php."
      : '';
  } catch (error) {
    console.error(error);
    status.textContent = `Impossible de charger les Pokémon : ${error.message}`;
    status.classList.add('status-error');
    return;
  }
  setupList();
  setupTeam();
  // Au premier affichage seulement : les cartes arrivent l'une après l'autre (css/style.css).
  const list = document.querySelector('#pokemon-list');
  list.classList.add('grid-enter');
  setTimeout(() => list.classList.remove('grid-enter'), 1000);
  refreshList();
  document.dispatchEvent(new Event('pokedex:ready'));
}

start();
