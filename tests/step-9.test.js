// Step 9 tests: the whole application in containers (Dockerfile and compose.yaml).

describe('Étape 9 · Tout en conteneurs (Dockerfile, compose.yaml)', () => {
  test('★ la page est servie par Apache, dans un conteneur', async () => {
    const { status, body } = await callJson('api/db-info.php');
    expect(status).toBe(200);
    expect(body.web.inDocker).toBe(true);
    expect(body.web.software).toContain('Apache');
  }, { section: 'up', where: 'Dockerfile et compose.yaml, puis l’adresse http://localhost:8080/tests.html', hint: 'Ouvre les tests par l’adresse de Docker (http://localhost:8080/tests.html), pas par XAMPP ou MAMP. Une erreur PDO ? Regarde l’onglet Réponse : l’extension pdo_mysql est-elle installée dans le Dockerfile ?' });
  test('★ l’application parle à la base par le nom de son service', async () => {
    const { body } = await callJson('api/db-info.php');
    expect(body.web.inDocker).toBe(true);
    expect(body.database.host).toBe('db');
    expect(/^[0-9a-f]{12}$/.test(body.database.hostname)).toBe(true);
  }, { section: 'settings', where: 'compose.yaml (les variables DB_…) et la dernière ligne du Dockerfile', hint: 'Dans un réseau compose, la base s’appelle par le nom de son service : db. « host » vaut 127.0.0.1 ? Le Dockerfile n’a pas copié config.docker.php en config.php.' });
});
