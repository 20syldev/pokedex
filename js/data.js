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
  const response = await fetch(API_URL + path, options);
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    // Le plus souvent, une erreur ou un avertissement PHP affiché avant le JSON : ouvre l'adresse pour le lire.
    throw new Error(`${path} n'a pas renvoyé du JSON. Ouvre ${API_URL + path} dans le navigateur pour lire l'erreur PHP.`);
  }
  if (!response.ok && !(data && data.message)) {
    throw new Error(`${path} a répondu avec le statut ${response.status}.`);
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
 * @property {{key: string, label: string, value: number}[]} stats
 */
