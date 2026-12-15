// Step 8 tests: the database in a container (api/db-info.php is provided).

describe('Étape 8 · La base en conteneur (config.php)', () => {
  test('★ la base de données tourne dans un conteneur Docker', async () => {
    const { status, body } = await callJson('api/db-info.php');
    expect(status).toBe(200);
    // In a container, the name of the machine is the short id of the container: 12 hexadecimal characters.
    expect(/^[0-9a-f]{12}$/.test(body.database.hostname)).toBe(true);
  }, { section: 'config', where: 'config.php (port 3307 et mot de passe du conteneur)', hint: 'Ouvre api/db-info.php : « hostname » doit ressembler à 3f9c2a7b1d0e. Un nom d’ordinateur à la place ? Ton application parle encore à la base de XAMPP ou MAMP : vérifie dans config.php le port (3307), le mot de passe, et l’hôte : 127.0.0.1, jamais localhost.' });
  test('★ la base du conteneur contient les 151 Pokémon', async () => {
    const info = await callJson('api/db-info.php');
    expect(/^[0-9a-f]{12}$/.test(info.body.database.hostname)).toBe(true);
    const { body } = await callJson('api/pokemons.php');
    expect(body).toHaveLength(151);
  }, { section: 'import', where: 'l’import de database/pokedex.sql dans le conteneur', hint: 'SQLSTATE[HY000] [1049] Unknown database ? La base est vide : refais les deux commandes de la section « Importer la base » (docker cp, puis docker exec), après avoir attendu que le conteneur ait fini de démarrer.' });
});
