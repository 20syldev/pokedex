// Step 7 tests: save-team.php, my-teams.php and the bonus delete-team.php.
// The teams they save are named "[test] …" and deleted right after (tests/cleanup.php).

async function postForm(path, fields) {
  const response = await fetch(path, { method: 'POST', body: formBody(fields) });
  // The address after the redirects, without "http://localhost/…/" (easier to read in the dashboard).
  const url = response.url.slice(new URL('.', location.href).href.length);
  const text = await response.text();
  rememberCsrf(text);
  return { url, text };
}

/** Runs a test with Pikachu alone in the team, then deletes the test teams. */
async function withTestTeam(run) {
  await withEmptyTeam(async () => {
    try {
      await callJson('api/team.php', { action: 'add', id: 25 });
      await run();
    } finally {
      await fetch('tests/cleanup.php', { method: 'POST' });
    }
  });
}

describe("Étape 7 · Enregistrer l'équipe (save-team.php, my-teams.php)", () => {
  test('★ my-teams.php affiche la page « Mes équipes » (passe dès que la connexion de l’étape 5 marche)', async () => {
    const page = await getText('my-teams.php');
    expect(page.status).toBe(200);
    expect(parseHtml(page.text).querySelector('.brand-name').textContent).toBe('Mes équipes');
  }, { section: 'how-to-work', where: 'my-teams.php', hint: 'Ouvre my-teams.php dans le navigateur pour lire l’erreur PHP.' });
  test('★ un nom fait d’espaces est refusé (my-teams.php?error=…)', async () => {
    await withTestTeam(async () => {
      const result = await postForm('save-team.php', { name: '   ' });
      expect(result.url).toContain('my-teams.php?error=');
    });
  }, { section: 'validate', where: 'save-team.php, TODO 1', hint: 'trim() le nom avant de vérifier qu’il est vide, puis header(\'Location: my-teams.php?error=1\') et exit.' });
  test('★ une équipe vide est refusée, même avec un nom', async () => {
    await withEmptyTeam(async () => {
      try {
        const result = await postForm('save-team.php', { name: '[test] Sans Pokémon' });
        expect(result.url).toContain('my-teams.php?error=');
      } finally {
        await fetch('tests/cleanup.php', { method: 'POST' });
      }
    });
  }, { section: 'validate', where: 'save-team.php, TODO 1', hint: 'count($team) === 0 fait partie des cas refusés.' });
  test('★★ une équipe enregistrée apparaît dans « Mes équipes »', async () => {
    await withTestTeam(async () => {
      const result = await postForm('save-team.php', { name: '[test] Équipe de test' });
      expect(result.url).toContain('my-teams.php?saved=');
      const team = [...parseHtml(result.text).querySelectorAll('.saved-team')]
        .find((item) => item.querySelector('.saved-team-name').textContent === '[test] Équipe de test');
      expect(team && team.textContent.includes('Pikachu')).toBe(true);
    });
  }, { section: 'save', where: 'save-team.php (TODO 2), puis my-teams.php (TODO 3)', hint: 'Les deux côtés : les INSERT préparés dans save-team.php, puis la requête avec deux JOIN dans my-teams.php. Vérifie dans phpMyAdmin que les lignes sont bien dans team et team_member.' });
  test("★★ le nom est échappé à l'affichage (pas de faille XSS)", async () => {
    await withTestTeam(async () => {
      const result = await postForm('save-team.php', { name: '[test] <b>XSS</b>' });
      expect(result.text).toContain('[test] &lt;b&gt;XSS&lt;/b&gt;');
      expect(result.text).not.toContain('<b>XSS</b>');
    });
  }, { section: 'xss', where: 'my-teams.php, TODO 4', hint: 'htmlspecialchars() sur le nom, au moment de l’afficher dans my-teams.php.' });
  test('★★★ Bonus : supprimer une équipe (delete-team.php)', async () => {
    await withTestTeam(async () => {
      const saved = await postForm('save-team.php', { name: '[test] À supprimer' });
      // The team must be saved first, otherwise there is nothing to delete.
      expect(saved.url).toContain('my-teams.php?saved=');
      expect(saved.text).toContain('[test] À supprimer');
      const id = new URL(saved.url, location.href).searchParams.get('saved');
      // An injection attempt must not delete anything. It only targets the "[test]…" teams
      // (0x5b746573745d25 is '[test]%' in hexadecimal): an injectable query never touches your own teams.
      const attack = await postForm('delete-team.php', { id: '0 OR name LIKE 0x5b746573745d25' });
      expect(attack.text).toContain('[test] À supprimer');
      const result = await postForm('delete-team.php', { id });
      expect(result.url).toContain('my-teams.php');
      expect(result.text).not.toContain('[test] À supprimer');
    });
  }, { section: 'delete', where: 'delete-team.php, TODO 5', hint: 'DELETE FROM team WHERE id = :id en requête préparée ; les membres partent avec (ON DELETE CASCADE).' });
});
