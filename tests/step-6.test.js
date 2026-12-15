// Step 6 tests: api/team.php and src/team.php.
// They use YOUR session: your team is emptied during the tests, then put back.

/** The team as a list, even if the API sent an object like {"1":4} (array_values forgotten). */
function asList(team) {
  return Array.isArray(team) ? team : Object.values(team ?? {});
}

async function withEmptyTeam(run) {
  const saved = asList((await callJson('api/team.php')).body.team);
  for (const id of saved) await callJson('api/team.php', { action: 'remove', id });
  const left = asList((await callJson('api/team.php')).body.team);
  if (left.length > 0) {
    throw new Error('Ton équipe n’a pas pu être vidée avant le test : écris d’abord removeFromTeam (section « Le retrait »), puis relance.');
  }
  try {
    await run();
  } finally {
    const current = asList((await callJson('api/team.php')).body.team);
    for (const id of current) await callJson('api/team.php', { action: 'remove', id });
    for (const id of saved) await callJson('api/team.php', { action: 'add', id });
  }
}

describe("Étape 6 · L'équipe côté serveur (api/team.php)", () => {
  test('★ GET renvoie {"team": [...]}, une liste', async () => {
    const { status, body } = await callJson('api/team.php');
    expect(status).toBe(200);
    expect(Array.isArray(body.team)).toBe(true);
  }, { section: 'session', where: 'api/team.php, TODO 1 et 2', hint: 'Ouvre api/team.php dans le navigateur : tu dois lire une liste entre crochets, comme {"team":[]}. Des accolades, comme {"team":{"1":4}} ? array_values manque dans removeFromTeam : corrige-le, puis clique sur « Retirer » pour chaque Pokémon de ton équipe.' });
  test('★ ajouter Pikachu (25) le garde dans l\'équipe, avec un message', async () => {
    await withEmptyTeam(async () => {
      const { status, body } = await callJson('api/team.php', { action: 'add', id: 25 });
      expect(status).toBe(200);
      expect(body.message).toBe('Pikachu rejoint votre équipe !');
      expect(body.team).toEqual([25]);
      // The next request must still see it: that is the session's job.
      expect((await callJson('api/team.php')).body.team).toEqual([25]);
    });
  }, { section: 'add', where: 'api/team.php (TODO 1), puis src/team.php (TODO 3 et 4)', hint: 'Pikachu est dans la réponse mais disparaît à la requête suivante ? Il manque session_start() en haut de api/team.php.' });
  test('★ un Pokémon qui n\'existe pas (9999) est refusé (requête préparée)', async () => {
    await withEmptyTeam(async () => {
      const { status, body } = await callJson('api/team.php', { action: 'add', id: 9999 });
      expect(status).toBe(400);
      expect(body.team).toEqual([]);
      expect(body.message).toBe("Ce Pokémon n'existe pas.");
    });
  }, { section: 'pokemon-name', where: 'src/team.php, TODO 3 et 4', hint: 'fetchColumn() renvoie false quand la requête préparée ne trouve rien : findPokemonName renvoie alors null, et addToTeam refuse.' });
  test('★ retirer un Pokémon le sort de l\'équipe, qui reste une liste', async () => {
    await withEmptyTeam(async () => {
      await callJson('api/team.php', { action: 'add', id: 1 });
      await callJson('api/team.php', { action: 'add', id: 4 });
      const { body } = await callJson('api/team.php', { action: 'remove', id: 1 });
      expect(body.team).toEqual([4]);
    });
  }, { section: 'remove', where: 'src/team.php, TODO 5', hint: 'Tu obtiens {"1":4} au lieu de [4] ? array_values renumérote le tableau après array_filter.' });
  test('★★ un doublon est refusé (statut 400)', async () => {
    await withEmptyTeam(async () => {
      await callJson('api/team.php', { action: 'add', id: 25 });
      const { status, body } = await callJson('api/team.php', { action: 'add', id: 25 });
      expect(status).toBe(400);
      expect(body.team).toEqual([25]);
    });
  }, { section: 'rules', where: 'src/team.php, TODO 6', hint: 'Avant d’ajouter, cherche l’id dans getTeam() avec in_array (troisième argument : true).' });
  test('★★ un 7e Pokémon est refusé', async () => {
    await withEmptyTeam(async () => {
      for (const id of [1, 4, 7, 10, 13, 16]) await callJson('api/team.php', { action: 'add', id });
      const { status, body } = await callJson('api/team.php', { action: 'add', id: 25 });
      expect(status).toBe(400);
      expect(body.team).toHaveLength(6);
    });
  }, { section: 'rules', where: 'src/team.php, TODO 6', hint: 'Avant d’ajouter, compare count(getTeam()) avec TEAM_MAX.' });
});
