// Étape 2 : la liste, la recherche, le tri et la fiche détaillée.
// Niveaux : ★ facile, ★★ moyen, ★★★ difficile. Les fonctions à écrire sont rangées dans cet ordre.
// Chaque fonction a sa spécification juste au-dessus d'elle : ce qu'elle reçoit, ce qu'elle renvoie
// ou ce qu'elle fait (avec le HTML à fabriquer) et ses règles. La page de l'étape 2 dit pourquoi elle
// existe, comment la découper et comment vérifier qu'elle marche. Le CSS est déjà écrit : avec les
// bonnes balises et les bonnes classes, tes éléments sont stylés tout seuls.

/**
 * Les 151 Pokémon propres de l'étape 1.
 * Ici, le tableau est vide : c'est main.js qui le remplit au démarrage, avec
 *   allPokemons = await loadPokedex();
 * Les fichiers JavaScript d'une même page partagent leurs variables globales : main.js peut donc
 * remplir cette variable, et tes fonctions la lisent une fois la page chargée.
 * Vérifie-le : dans la console de index.html, tape allPokemons.length (151).
 */
let allPokemons = [];

/**
 * Les critères choisis par l'utilisateur : ce qu'il cherche, et comment il trie.
 * setupList les met à jour, getVisiblePokemons s'en sert pour calculer la liste à afficher.
 */
const criteria = {
  ...DEFAULT_CRITERIA,
  query: '', // le texte tapé dans la recherche, "" au départ
  sort: 'number', // 'number' (par numéro) ou 'name' (par nom)
};

/** Le Pokémon affiché dans la fiche détaillée (null tant qu'aucune fiche n'est ouverte). */
let currentPokemon = null;

// Les éléments de la page dont tu as besoin, déjà récupérés une fois pour toutes : utilise-les.
const listElement = document.querySelector('#pokemon-list'); // la liste des cartes (<ul>)
const listStatus = document.querySelector('#list-status'); // le message sous la liste
const searchInput = document.querySelector('#search'); // le champ de recherche

// Cards are built once, then only reordered: 1025 of them would be too slow to rebuild at each key
const cards = new Map();

/**
 * ★ createCard : la carte d'un Pokémon, prête à être ajoutée à la liste.
 *
 * Reçoit : un Pokémon propre (le format de l'étape 1).
 *   { id: 7, number: "007", name: "Carapuce", image: "https://…/7.png", … }
 * Renvoie : un <li> qui contient sa carte.
 *   <li>
 *     <button type="button" class="card" data-id="7">
 *       <span class="card-number">#007</span>
 *       <img class="card-image" src="https://…/7.png" alt="" width="72" height="72">
 *       <span class="card-name">Carapuce</span>
 *     </button>
 *   </li>
 * Règles :
 *   - elle fabrique l'élément et le renvoie, elle ne l'ajoute pas à la page (c'est le travail de renderList) ;
 *   - les textes se remplissent avec textContent, jamais avec innerHTML ;
 *   - l'image est décorative (le nom est écrit juste en dessous) : son alt reste vide ;
 *   - data-id contient l'identifiant du Pokémon : il dira plus tard sur quelle carte on a cliqué.
 *
 * @param {Pokemon} pokemon
 * @returns {HTMLLIElement}
 */
function createCard(pokemon) {
  const number = document.createElement('span');
  number.className = 'card-number';
  number.textContent = `#${pokemon.number}`;

  const image = document.createElement('img');
  image.className = 'card-image';
  image.loading = 'lazy';
  image.decoding = 'async';
  image.src = pokemon.image;
  image.alt = '';
  image.width = 72;
  image.height = 72;

  const name = document.createElement('span');
  name.className = 'card-name';
  name.textContent = pokemon.name;

  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card';
  card.dataset.id = pokemon.id;
  card.append(number, image, name);
  // Étape 3 : une carte déjà dans l'équipe garde sa marque.
  card.classList.toggle('card-in-team', isInTeam(pokemon.id));

  const item = document.createElement('li');
  item.append(card);
  return item;
}

/**
 * The card of a Pokemon, built the first time it is shown.
 *
 * @param pokemon - Pokemon sent by the API
 * @returns Its list item, up to date with the team
 */
function cardFor(pokemon) {
  let item = cards.get(pokemon.id);
  if (!item) {
    item = createCard(pokemon);
    cards.set(pokemon.id, item);
  }
  item.firstElementChild.classList.toggle('card-in-team', isInTeam(pokemon.id));
  return item;
}

/**
 * ★ renderList : affiche la liste de Pokémon qu'on lui donne, une carte par Pokémon.
 *
 * Reçoit : une liste de Pokémon propres (les 151, ou le résultat d'une recherche).
 *   [{ id: 1, name: "Bulbizarre", … }, { id: 2, name: "Herbizarre", … }]
 * Fait :
 *   - vide listElement (la liste #pokemon-list), puis y ajoute une carte par Pokémon (createCard) ;
 *   - si la liste reçue est vide, écrit « Aucun Pokémon ne correspond à votre recherche. » dans listStatus ;
 *   - sinon, vide ce message.
 * Règles :
 *   - elle ne sait pas d'où viennent les Pokémon, ni pourquoi la liste a changé : elle affiche ce qu'on lui donne ;
 *   - les anciennes cartes disparaissent : après une recherche, il ne reste que les nouvelles.
 *
 * @param {Pokemon[]} pokemons
 */
function renderList(pokemons) {
  // 1. Vider la liste.
  listElement.replaceChildren();

  // 2. Une carte par Pokémon.
  const fragment = document.createDocumentFragment();
  for (const pokemon of pokemons) {
    fragment.append(cardFor(pokemon));
  }
  listElement.append(fragment);

  // 3. Le message, seulement si aucun Pokémon ne correspond.
  if (pokemons.length === 0) {
    listStatus.textContent = t('dex.noMatch');
  } else {
    listStatus.textContent = '';
  }
}

/**
 * Fourni : met un texte en minuscules et sans accents, pour comparer ce que l'utilisateur tape
 * avec nos données. "Évoli", "EVOLI" et "evoli" deviennent tous "evoli".
 * @param {string} text
 * @returns {string}
 */
function normalize(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/**
 * ★★ getVisiblePokemons : les Pokémon à afficher, d'après les critères de l'utilisateur.
 *
 * Reçoit : rien. Elle lit allPokemons et criteria, en haut de ce fichier.
 *   criteria = { query: "evoli", sort: "number" }
 * Renvoie : les Pokémon dont le nom contient criteria.query, triés selon criteria.sort.
 *   [{ id: 133, name: "Évoli", … }]
 * Règles :
 *   - la recherche ignore les majuscules et les accents : "evoli" trouve "Évoli" (normalize est fournie) ;
 *   - une recherche vide garde les 151 Pokémon ;
 *   - criteria.sort vaut "number" (tri par id) ou "name" (tri par nom, à la française) ;
 *   - allPokemons ne doit jamais changer d'ordre : trie une copie ;
 *   - elle ne touche pas au DOM (c'est ce qui la rend facile à tester dans tests.html).
 *
 * @returns {Pokemon[]}
 */
function getVisiblePokemons() {
  return queryPokemons(allPokemons, criteria);
}

/** Fourni : affiche la liste selon les critères actuels. */
function refreshList() {
  renderList(getVisiblePokemons());
}

/**
 * ★★ setupList : branche les événements de la liste. main.js l'appelle une fois, au démarrage.
 *
 * Reçoit : rien.
 * Fait, en trois écouteurs :
 *   1. La recherche : chaque lettre tapée dans searchInput (événement input) met à jour criteria.query,
 *      puis appelle refreshList().
 *   2. Le tri : un clic sur sortButton bascule criteria.sort entre "number" et "name", le texte du bouton
 *      entre "#" et "A", et son aria-label entre "Trier par nom" et "Trier par numéro", puis appelle refreshList().
 *   3. Le clic sur une carte : ouvre sa fiche avec showDetail(id).
 * Règles :
 *   - un seul écouteur de clic pour les 151 cartes, posé sur listElement (délégation d'événements) ;
 *   - un clic entre deux cartes ne fait rien ;
 *   - l'aria-label annonce ce que fera le prochain clic (un lecteur d'écran le lit).
 * ★★★ Les flèches de la fiche (#detail-prev, #detail-next) s'écrivent ici aussi, une fois showDetail écrite :
 *   - elles affichent le Pokémon du numéro précédent ou suivant (le 006 et le 008 depuis le 007),
 *     quel que soit le tri ou la recherche ;
 *   - elles ont besoin de showDetail et de currentPokemon.
 *
 * Since the filter panel, listener 2 is setupFilters(): the sort is chosen there.
 */
function setupList() {
  // 1. La recherche : à chaque lettre, on met à jour le critère puis on réaffiche.
  let searchTimer = 0;
  searchInput.addEventListener('input', () => {
    criteria.query = searchInput.value;
    window.clearTimeout(searchTimer);

    // Rebuilding a thousand cards takes longer than a keystroke, the 151 of the course are drawn at once
    if (allPokemons.length > 151) searchTimer = window.setTimeout(applyCriteria, 150);
    else applyCriteria();
  });

  // 2. Filters and sort: the panel behind the "Filtres" button.
  setupFilters();

  // 3. Le clic sur une carte : un seul écouteur sur la liste pour les 151 cartes (délégation d'événements).
  listElement.addEventListener('click', (event) => {
    const card = event.target.closest('.card'); // la carte cliquée, ou null entre deux cartes
    if (card) {
      showDetail(Number(card.dataset.id)); // data-id est une chaîne : "7" devient 7
    }
  });

  // ★★★ Les flèches de la fiche : le numéro d'avant ou d'après.
  document.querySelector('#detail-prev').addEventListener('click', () => {
    showDetail(currentPokemon.id - 1);
  });
  document.querySelector('#detail-next').addEventListener('click', () => {
    showDetail(currentPokemon.id + 1);
  });
}

/**
 * Fourni : la pastille d'un type, pour la fiche.
 *   { key: "water", label: "Eau" } donne <li class="type-pill" data-type="water">Eau</li>
 * @param {{key: string, label: string}} type
 * @returns {HTMLLIElement}
 */
function createTypePill(type) {
  const pill = document.createElement('li');
  pill.className = 'type-pill';
  pill.dataset.type = type.key;
  pill.textContent = type.label;
  return pill;
}

/**
 * Fourni : la ligne d'une statistique, pour la fiche. La barre fait value / 255 de la largeur.
 *   { label: "PV", value: 44 } donne
 *   <li class="stat">
 *     <span class="stat-label">PV</span>
 *     <span class="stat-value">044</span>
 *     <span class="stat-bar"><span class="stat-fill" style="width: 17%"></span></span>
 *   </li>
 * @param {{label: string, value: number}} stat
 * @returns {HTMLLIElement}
 */
function createStatRow(stat) {
  const label = document.createElement('span');
  label.className = 'stat-label';
  label.textContent = stat.label;

  const value = document.createElement('span');
  value.className = 'stat-value';
  value.textContent = String(stat.value).padStart(3, '0');

  const fill = document.createElement('span');
  fill.className = 'stat-fill';
  fill.style.width = `${Math.round((stat.value / 255) * 100)}%`;
  const bar = document.createElement('span');
  bar.className = 'stat-bar';
  bar.append(fill);

  const row = document.createElement('li');
  row.className = 'stat';
  row.append(label, value, bar);
  return row;
}

/**
 * ★★★ showDetail : remplit la fiche d'un Pokémon.
 *
 * Reçoit : l'identifiant d'un Pokémon, un nombre.
 *   7
 * Déjà fourni dans la fonction : retrouver le Pokémon, le garder dans currentPokemon, et afficher la fiche.
 * Un clic sur une carte ouvre donc déjà la fiche, avec ses textes d'attente (« À remplir »).
 * Fait (à toi, au milieu de la fonction) : remplace les textes d'attente par les données du Pokémon.
 *   Les id sont déjà dans index.html :
 *   - #detail-name, #detail-number : le nom, et le numéro avec son # ("#007") ;
 *   - #detail-image : l'image, avec le nom du Pokémon en alt ;
 *   - #detail-weight, #detail-height, #detail-description : le poids, la taille et la description ;
 *   - #detail-abilities : les capacités, une par ligne, reliées par "\n" (le CSS respecte les retours à la ligne) ;
 *   - #view-detail : le type principal (types[0].key) dans l'attribut data-type, qui colore la fiche ;
 *   - #detail-types : une pastille par type, fabriquée par createTypePill(type) (fournie) ;
 *   - #detail-stats : une ligne par statistique, fabriquée par createStatRow(stat) (fournie) ;
 *   - #detail-prev, #detail-next : désactivés (disabled) sur le premier et sur le dernier Pokémon.
 * Règles :
 *   - chaque clic remplace le contenu de la fiche : vide les listes des types et des statistiques avant
 *     de les remplir, sinon les pastilles du Pokémon d'avant restent.
 *
 * @param {number} id
 */
function showDetail(id) {
  // Fourni : retrouver le Pokémon cliqué, et le garder pour les flèches.
  const pokemon = allPokemons.find((item) => item.id === id);
  if (!pokemon) {
    return;
  }
  currentPokemon = pokemon;

  // La couleur de la fiche vient du type principal.
  document.querySelector('#view-detail').dataset.type = pokemon.types[0]?.key ?? '';

  // Les textes et l'image.
  document.querySelector('#detail-name').textContent = pokemon.name;
  document.querySelector('#detail-number').textContent = `#${pokemon.number}`;
  const image = document.querySelector('#detail-image');
  image.src = pokemon.image;
  image.alt = pokemon.name;
  document.querySelector('#detail-weight').textContent = pokemon.weight;
  document.querySelector('#detail-height').textContent = pokemon.height;

  // Each ability is marked with the language it is written in
  const abilities = pokemon.abilities.flatMap((ability, index) => [index ? '\n' : '', inItsLanguage(pokemon, ability)]);
  document.querySelector('#detail-abilities').replaceChildren(...abilities); // une par ligne
  document.querySelector('#detail-description').replaceChildren(inItsLanguage(pokemon, pokemon.description));
  document.querySelector('#detail-compare').href = `compare?a=${pokemon.id}`;

  // Les types : on vide, puis une pastille par type.
  const typesList = document.querySelector('#detail-types');
  typesList.replaceChildren();
  for (const type of pokemon.types) {
    typesList.append(createTypePill(type));
  }

  // Les statistiques : on vide, puis une ligne par statistique.
  const statsList = document.querySelector('#detail-stats');
  statsList.replaceChildren();
  for (const stat of pokemon.stats) {
    statsList.append(createStatRow(stat));
  }

  // Les flèches : pas de précédent avant le n° 1, pas de suivant après le dernier.
  document.querySelector('#detail-prev').disabled = pokemon.id === 1;
  document.querySelector('#detail-next').disabled = pokemon.id === allPokemons.length;

  // Fourni : le bouton de l'équipe (étape 3), puis l'affichage de la fiche.
  updateTeamButton(pokemon);
  showView('detail');
}

/**
 * A text of a Pokemon, marked as French when it has no translation (WCAG 3.1.2).
 *
 * @param pokemon - Pokemon sent by the API
 * @param text - Its description or one of its abilities
 * @returns The text itself, or a span with lang="fr"
 */
function inItsLanguage(pokemon, text) {
  if (!pokemon.untranslated?.includes(text)) return text;
  const span = document.createElement('span');
  span.lang = 'fr';
  span.textContent = text;
  return span;
}

/* ---------- Filter panel, active filters and address ---------- */

// Order of the type chips, the types absent from the loaded database are not offered
const TYPE_ORDER = ['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground', 'flying',
  'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'];

// Region each generation introduced, the first entry is generation 1
const REGIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((generation) => t(`region.${generation}`));

// Sort keys with their label and their name in the address, the same in every language as in the web showcase
const SORTS = {
  number: { label: t('sort.number'), param: 'numero' },
  name: { label: t('sort.name'), param: 'nom' },
  total: { label: t('sort.total'), param: 'total' },
  height: { label: t('sort.height'), param: 'taille' },
  weight: { label: t('sort.weight'), param: 'poids' },
};

const typeLabels = new Map();
const filterDialog = document.querySelector('#filters');
const filterButton = document.querySelector('#filters-open');

/**
 * Says how the list is ordered.
 *
 * @returns For example "tri par nom, de Z à A"
 */
function describeList() {
  if (criteria.query.trim() !== '' && criteria.sort === 'number' && criteria.direction === 'asc') {
    return t('dex.byRelevance');
  }
  const ascending = criteria.direction === 'asc';
  let order = t(ascending ? 'order.asc' : 'order.desc');
  if (criteria.sort === 'name') order = t(ascending ? 'order.az' : 'order.za');
  return t('dex.bySort', { sort: SORTS[criteria.sort].label.toLowerCase(), order });
}

/**
 * Lists the filters in force, the search and the sort excluded.
 *
 * @returns One entry per filter, with its label, its type if any and a function that removes it
 */
function activeFilters() {
  const entries = criteria.types.map((key) => ({
    label: typeLabels.get(key),
    type: key,
    remove: () => (criteria.types = criteria.types.filter((item) => item !== key)),
  }));
  for (const generation of criteria.generations) {
    entries.push({
      label: t('filters.generationChip', { id: generation, region: REGIONS[generation - 1] }),
      remove: () => (criteria.generations = criteria.generations.filter((item) => item !== generation)),
    });
  }
  if (criteria.legendary) {
    entries.push({ label: t('filters.legendary'), remove: () => (criteria.legendary = false) });
  }
  return entries;
}

/**
 * Drops every filter and the sort, the search text stays.
 */
function clearFilters() {
  Object.assign(criteria, DEFAULT_CRITERIA, { query: criteria.query });
}

/**
 * Reads the criteria from the address, unknown values are ignored.
 */
function readAddress() {
  const params = new URLSearchParams(location.search);
  const list = (name) => (params.get(name) ?? '').split(',');
  const sort = Object.keys(SORTS).find((key) => SORTS[key].param === params.get('tri'));
  const generations = list('gen').map(Number);

  criteria.query = (params.get('q') ?? '').slice(0, 60);
  criteria.types = TYPE_ORDER.filter((key) => typeLabels.has(key) && list('types').includes(key));
  criteria.typeMatch = params.get('types_tous') === '1' ? 'all' : 'any';
  criteria.generations = REGIONS.map((region, index) => index + 1).filter((id) => generations.includes(id));
  criteria.legendary = params.get('rares') === '1';
  criteria.sort = sort ?? 'number';
  criteria.direction = params.get('ordre') === 'desc' ? 'desc' : 'asc';
  searchInput.value = criteria.query;
}

/**
 * Keeps the criteria in the address, so that a reload or a shared link shows the same list.
 */
function writeAddress() {
  const params = new URLSearchParams();
  if (criteria.query.trim() !== '') params.set('q', criteria.query);
  if (criteria.types.length > 0) params.set('types', criteria.types.join(','));
  if (criteria.types.length > 1 && criteria.typeMatch === 'all') params.set('types_tous', '1');
  if (criteria.generations.length > 0) params.set('gen', criteria.generations.join(','));
  if (criteria.legendary) params.set('rares', '1');
  if (criteria.sort !== 'number') params.set('tri', SORTS[criteria.sort].param);
  if (criteria.direction !== 'asc') params.set('ordre', criteria.direction);

  const query = params.toString();
  history.replaceState(history.state, '', `${location.pathname}${query && `?${query}`}${location.hash}`);
}

/**
 * Builds a checkbox or radio button drawn as a chip.
 *
 * @param kind - "checkbox" or "radio"
 * @param name - Name shared by the group
 * @param value - Value of this choice
 * @param label - Visible text
 * @param type - Type key, for its color and icon
 * @returns The label that holds the input
 */
function createChoice(kind, name, value, label, type) {
  const input = document.createElement('input');
  input.type = kind;
  input.name = name;
  input.value = value;
  input.className = 'choice-input';

  const face = document.createElement('span');
  face.className = 'choice-face';
  face.textContent = label;

  const choice = document.createElement('label');
  choice.className = 'choice';
  if (type) choice.dataset.type = type;
  choice.append(input, face);
  return choice;
}

/**
 * Puts the panel, the active filters and the buttons in step with the criteria.
 *
 * @param count - Number of Pokemon the criteria give
 */
function syncFilters(count) {
  const entries = activeFilters();
  const narrowed = entries.length > 0 || criteria.sort !== 'number' || criteria.direction !== 'asc';

  for (const input of filterDialog.querySelectorAll('input')) {
    if (input.name === 'types') input.checked = criteria.types.includes(input.value);
    if (input.name === 'generations') input.checked = criteria.generations.includes(Number(input.value));
    if (input.name === 'legendary') input.checked = criteria.legendary;
    if (input.name === 'match') input.checked = input.value === criteria.typeMatch;
    if (input.name === 'sort') input.checked = input.value === criteria.sort;
    if (input.name === 'direction') input.checked = input.value === criteria.direction;
  }
  const byName = criteria.sort === 'name';
  filterDialog.querySelector('[value="asc"] + .choice-face').textContent = t(byName ? 'filters.az' : 'filters.asc');
  filterDialog.querySelector('[value="desc"] + .choice-face').textContent = t(byName ? 'filters.za' : 'filters.desc');
  document.querySelector('#filters-match').hidden = criteria.types.length < 2;
  document.querySelector('#filters-reset').disabled = !narrowed;
  document.querySelector('#filters-done').textContent = t('filters.showCount', { count: formatCount(count) });
  document.querySelector('#filters-status').textContent = filterDialog.open ? tn('filters.matching', count) : '';

  const badge = document.querySelector('#filters-count');
  badge.textContent = entries.length;
  badge.hidden = entries.length === 0;
  filterButton.setAttribute('aria-label', entries.length === 0 ? t('filters.button') : tn('filters.buttonActive', entries.length));

  document.querySelector('#search-clear').hidden = searchInput.value === '';
  document.querySelector('#list-reset').hidden = count > 0;
  renderActiveFilters(entries);
}

/**
 * Draws one removable chip per filter in force.
 *
 * @param entries - Result of activeFilters()
 */
function renderActiveFilters(entries) {
  const items = entries.map((entry, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter-chip';
    if (entry.type) button.dataset.type = entry.type;
    button.setAttribute('aria-label', t('filters.remove', { label: entry.label }));

    const text = document.createElement('span');
    text.textContent = entry.label;
    button.append(text);
    button.addEventListener('click', () => {
      entry.remove();
      applyCriteria();

      // The chip is gone: the focus goes to the next one, or back to the panel button
      const chips = document.querySelectorAll('.filter-chip');
      (chips[Math.min(index, chips.length - 1)] ?? filterButton).focus();
    });

    const item = document.createElement('li');
    item.append(button);
    return item;
  });
  document.querySelector('#active-list').replaceChildren(...items);
  document.querySelector('#active-filters').hidden = entries.length === 0;
}

/**
 * Shows the list for the current criteria.
 */
function applyCriteria() {
  refreshList();
  syncFilters(listElement.children.length);
  writeAddress();
}

/**
 * Updates the texts that count the Pokemon, the page is written for the 151 of the course database.
 */
function updateDexTexts() {
  if (allPokemons.every((pokemon) => pokemon.generation === 1)) return;
  const region = REGIONS[Math.max(...allPokemons.map((pokemon) => pokemon.generation)) - 1];
  document.querySelector('[data-dex="sub"]').textContent = t('dex.range', { count: formatCount(allPokemons.length), region });
}

/**
 * Fills the filter panel from the loaded Pokemon, then listens to it.
 */
function setupFilters() {
  for (const pokemon of allPokemons) {
    for (const type of pokemon.types) typeLabels.set(type.key, type.label);
  }
  const generations = [...new Set(allPokemons.map((pokemon) => pokemon.generation))];

  document.querySelector('#filters-types').append(
    ...TYPE_ORDER.filter((key) => typeLabels.has(key)).map((key) => createChoice('checkbox', 'types', key, typeLabels.get(key), key)),
  );
  document.querySelector('#filters-generations').append(
    ...generations.map((id) => createChoice('checkbox', 'generations', id, t('filters.generationChoice', { id, region: REGIONS[id - 1] }))),
  );

  // With the 151 of the course there is only one generation: nothing to choose
  document.querySelector('#filters-generations').closest('fieldset').hidden = generations.length < 2;
  document.querySelector('#filters-sorts').append(
    ...Object.entries(SORTS).map(([key, sort]) => createChoice('radio', 'sort', key, sort.label)),
  );
  readAddress();
  updateDexTexts();

  filterDialog.addEventListener('change', (event) => {
    const { name, value, checked } = event.target;
    const checkedValues = () => [...filterDialog.querySelectorAll(`[name="${name}"]:checked`)].map((input) => input.value);
    if (name === 'types') criteria.types = checkedValues();
    if (name === 'generations') criteria.generations = checkedValues().map(Number);
    if (name === 'legendary') criteria.legendary = checked;
    if (name === 'match') criteria.typeMatch = value;
    if (name === 'sort') criteria.sort = value;
    if (name === 'direction') criteria.direction = value;
    applyCriteria();
  });

  filterButton.addEventListener('click', () => {
    filterDialog.showModal();
    syncFilters(listElement.children.length);
  });

  // A click on the backdrop lands on the dialog itself
  filterDialog.addEventListener('click', (event) => {
    if (event.target === filterDialog || event.target.closest('.drawer-close, #filters-done')) filterDialog.close();
  });
  document.querySelector('#filters-reset').addEventListener('click', () => {
    clearFilters();
    applyCriteria();
    filterDialog.querySelector('.drawer-close').focus();
  });

  document.querySelector('#filters-clear').addEventListener('click', () => {
    clearFilters();
    applyCriteria();
    filterButton.focus();
  });
  document.querySelector('#list-reset').addEventListener('click', () => {
    searchInput.value = '';
    Object.assign(criteria, DEFAULT_CRITERIA);
    applyCriteria();
    searchInput.focus();
  });
  document.querySelector('#search-clear').addEventListener('click', () => {
    searchInput.value = '';
    criteria.query = '';
    applyCriteria();
    searchInput.focus();
  });
  filterButton.disabled = false;
  syncFilters(queryPokemons(allPokemons, criteria).length);
}
