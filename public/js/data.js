// Mardi : les données viennent maintenant de TON serveur (api/pokemons.php).
// Lundi, ce fichier chargeait trois fichiers bruts et les nettoyait avec toPokemon().
// Aujourd'hui, c'est PHP qui fait ce travail : l'API envoie des Pokémon déjà propres.

const API_URL = 'api/';

/**
 * Appelle l'API et renvoie sa réponse JSON.
 * @param {string} path par exemple "pokemons.php"
 * @param {RequestInit} [options] les options de fetch (method, body…)
 * @returns {Promise<any>}
 */
async function fetchJson(path, options) {
  // A fetch is answered in French unless the address asks for another language
  const lang = LANGUAGE === 'fr' ? '' : `${path.includes('?') ? '&' : '?'}lang=${LANGUAGE}`;
  const response = await fetch(API_URL + path + lang, options);
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    // Le plus souvent, une erreur ou un avertissement PHP affiché avant le JSON : ouvre l'adresse pour le lire.
    throw new Error(t('error.notJson', { path, url: API_URL + path }));
  }
  if (!response.ok && !(data && data.message)) {
    throw new Error(t('error.status', { path, status: response.status }));
  }
  return data;
}

/**
 * Charge les 151 Pokémon propres depuis l'API.
 * @returns {Promise<Pokemon[]>}
 */
async function loadPokedex() {
  return fetchJson('pokemons.php');
}

/**
 * @typedef {object} Pokemon
 * @property {number} id 7
 * @property {string} number "007"
 * @property {string} name "Carapuce"
 * @property {{key: string, label: string}[]} types [{ key: "water", label: "Eau" }]
 * @property {string} height "0,5 m"
 * @property {string} weight "9,0 kg"
 * @property {string[]} abilities ["Torrent", "Cuvette"]
 * @property {string} description
 * @property {string} image l'adresse de l'illustration officielle
 * @property {string[]} [untranslated] in another language than French, the texts above that are still in French
 * @property {{key: string, label: string, value: number}[]} stats
 */

// Plain loading of the list: everything, by number
const DEFAULT_CRITERIA = Object.freeze({
  query: '',
  sort: 'number',
  direction: 'asc',
  types: [],
  typeMatch: 'any',
  generations: [],
  legendary: false,
});

const nameCollator = new Intl.Collator(LANGUAGE, { sensitivity: 'base' });
const foldedNames = new WeakMap();

/**
 * Prepares a text for matching: no accents, lower case, letters and digits separated by single spaces.
 *
 * @param text - A name, or what the user typed
 * @returns The folded text, "M. Mime" gives "m mime"
 */
function foldText(text) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/**
 * Keeps the Pokemon that match a name or a number, the best matches first.
 *
 * A number finds that Pokemon, then the numbers that start with it. A name is matched whole, by its
 * beginning, by the beginning of a word, then anywhere.
 *
 * @param pokemons - Pokemon to search, in number order
 * @param query - Text typed by the user
 * @returns A new list, the whole one for an empty query
 */
function searchPokemons(pokemons, query) {
  const needle = foldText(query);
  if (needle === '') return pokemons.slice();
  const digits = /^\d+$/.test(needle) ? String(Number(needle)) : null;
  const compact = needle.replaceAll(' ', '');

  // Lower is better, -1 does not match
  const score = (pokemon) => {
    if (!foldedNames.has(pokemon)) foldedNames.set(pokemon, foldText(pokemon.name));
    const name = foldedNames.get(pokemon);
    const joined = name.replaceAll(' ', '');
    if (digits !== null && String(pokemon.id) === digits) return 0;
    if (joined === compact) return 1;
    if (joined.startsWith(compact)) return 2;
    if (name.split(' ').some((word) => word.startsWith(needle))) return 3;
    if (joined.includes(compact)) return 4;
    if (digits !== null && String(pokemon.id).startsWith(digits)) return 5;
    return -1;
  };

  return pokemons
    .map((pokemon) => ({ pokemon, rank: score(pokemon) }))
    .filter((entry) => entry.rank >= 0)
    .sort((a, b) => a.rank - b.rank || a.pokemon.id - b.pokemon.id)
    .map((entry) => entry.pokemon);
}

/**
 * Reads the value a sort compares, other than the name.
 *
 * @param pokemon - Pokemon sent by the API
 * @param sort - "number", "total", "height" or "weight"
 * @returns A number
 */
function sortValue(pokemon, sort) {
  if (sort === 'total') return pokemon.stats.reduce((sum, stat) => sum + stat.value, 0);

  // Measures arrive written in the language of the page, "1 000,5 kg" or "1,000.5 kg"
  if (sort === 'height' || sort === 'weight') {
    const other = LANGUAGE === 'fr' ? /[^\d,]/g : /[^\d.]/g;
    return Number(pokemon[sort].replace(other, '').replace(',', '.'));
  }
  return pokemon.id;
}

/**
 * Filters, searches and sorts the list.
 *
 * Without another sort than the number, a search keeps its best matches first.
 *
 * @param pokemons - Every Pokemon, in number order
 * @param criteria - Same shape as DEFAULT_CRITERIA
 * @returns A new list
 */
function queryPokemons(pokemons, criteria) {
  const { types, typeMatch, generations, legendary, sort, direction } = criteria;

  const filtered = pokemons.filter((pokemon) => {
    if (types.length > 0) {
      const has = (key) => pokemon.types.some((type) => type.key === key);
      if (!(typeMatch === 'all' ? types.every(has) : types.some(has))) return false;
    }
    if (generations.length > 0 && !generations.includes(pokemon.generation)) return false;
    return !legendary || pokemon.legendary;
  });

  const found = searchPokemons(filtered, criteria.query);
  if (sort === 'number' && direction === 'asc') return found;

  const sign = direction === 'asc' ? 1 : -1;
  return found.sort((a, b) => {
    const order = sort === 'name' ? nameCollator.compare(a.name, b.name) : sortValue(a, sort) - sortValue(b, sort);
    return order * sign || a.id - b.id;
  });
}
