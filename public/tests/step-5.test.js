// Step 5 tests: src/db.php, src/pokemon.php, catalog.php and api/pokemon.php.

const expectedSquirtle = {
  id: 7,
  number: '007',
  name: 'Carapuce',
  types: [{ key: 'water', label: 'Eau' }],
  height: '0,5 m',
  weight: '9,0 kg',
  abilities: ['Torrent', 'Cuvette'],
};

describe('Étape 5 · La vraie base (api/pokemons.php)', () => {
  test('★ api/pokemons.php renvoie du JSON avec le statut 200', async () => {
    const { status, body } = await callJson('api/pokemons.php');
    expect(status).toBe(200);
    expect(Array.isArray(body)).toBe(true);
  }, { section: 'connection', where: 'src/db.php, TODO 1', hint: 'Ouvre api/pokemons.php dans le navigateur : le message PHP te dit ce qui coince (SQLSTATE[HY000] [2002] : mauvais port, [1045] : mauvais mot de passe, [1049] : base pas importée).' });
  test('★ il renvoie les 151 Pokémon, dans l\'ordre des numéros', async () => {
    const { body } = await callJson('api/pokemons.php');
    expect(body).toHaveLength(151);
    expect(body[0].id).toBe(1);
    expect(body[150].id).toBe(151);
  }, { section: 'pokemons', where: 'src/pokemon.php, TODO 2', hint: 'Une boucle foreach sur $db->query(…) avec ORDER BY id, et un toPokemon(…) par ligne ajouté à $pokemons.' });
  test('★ Carapuce est complet : numéro, mesures, statistiques et capacités', async () => {
    const { body } = await callJson('api/pokemons.php');
    const squirtle = body.find((pokemon) => pokemon.id === 7);
    for (const key of ['id', 'number', 'name', 'height', 'weight']) {
      expect(squirtle[key]).toBe(expectedSquirtle[key]);
    }
    expect(squirtle.stats).toHaveLength(6);
    expect(squirtle.abilities).toEqual(expectedSquirtle.abilities);
  }, { section: 'pokemons', where: 'src/pokemon.php, TODO 2', hint: 'toPokemon reçoit la ligne, puis les types et les capacités de CE Pokémon : $abilitiesById[$row[\'id\']] ?? [].' });
  test('★ catalog.php affiche les 151 Pokémon de la base', async () => {
    const doc = parseHtml((await getText('catalog.php')).text);
    const status = doc.querySelector('.status');
    expect(status && status.textContent.replace(/\s+/g, ' ').trim()).toBe('151 Pokémon');
    expect(doc.querySelectorAll('.card')).toHaveLength(151);
  }, { section: 'catalog', where: 'catalog.php, le tableau écrit à la main', hint: 'Deux require (src/db.php et src/pokemon.php), puis $pokemons = findAllPokemons(getDb()); à la place du tableau écrit à la main.' });
  test('★★ les types viennent de la jointure, avec leur libellé', async () => {
    const { body } = await callJson('api/pokemons.php');
    expect(body.find((pokemon) => pokemon.id === 7).types).toEqual(expectedSquirtle.types);
    expect(body.find((pokemon) => pokemon.id === 1).types.map((type) => type.label)).toEqual(['Plante', 'Poison']);
  }, { section: 'types', where: 'src/pokemon.php, TODO 3 (findTypesById)', hint: 'Recopie findAbilitiesById : une requête avec JOIN entre pokemon_type et type, et chaque ligne rangée par pokemon_id.' });
  test('★★★ api/pokemon.php?id=25 renvoie Pikachu, et refuse les mauvais id', async () => {
    const pikachu = await callJson('api/pokemon.php?id=25');
    expect(pikachu.status).toBe(200);
    expect(pikachu.body.name).toBe('Pikachu');
    expect((await callJson('api/pokemon.php?id=999')).status).toBe(404);
    expect((await callJson('api/pokemon.php?id=' + encodeURIComponent('1 OR 1=1'))).status).toBe(400);
  }, { section: 'one-pokemon', where: 'src/pokemon.php (TODO 4) et api/pokemon.php (TODO 5)', hint: 'prepare avec :id, execute avec le tableau [\'id\' => $id], puis fetch. Dans api/pokemon.php, filter_var(…, FILTER_VALIDATE_INT) donne false pour « abc ».' });
});
