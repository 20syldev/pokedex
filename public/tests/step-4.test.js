// Step 4 tests: catalog.php.

describe('Étape 4 · Une première page PHP (catalog.php)', () => {
  test('★ catalog.php est exécuté par PHP (pas de « <?php » dans la page reçue)', async () => {
    const page = await getText('catalog.php');
    expect(page.status).toBe(200);
    expect(page.text).not.toContain('<?php');
    expect(page.text).not.toContain('<?=');
  }, { hint: 'Ouvre la page par le serveur, avec une adresse en http://localhost, jamais en file://.' });
  test('★ la page affiche le nombre de Pokémon (« 4 Pokémon »)', async () => {
    const doc = parseHtml((await getText('catalog.php')).text);
    const status = doc.querySelector('.status');
    const cards = doc.querySelectorAll('.card').length;
    // 4 with the hand-written array, 151 once step 5 brings the database: the number must match the cards.
    expect(cards >= 4).toBe(true);
    expect(status && status.textContent.replace(/\s+/g, ' ').trim()).toBe(`${cards} Pokémon`);
  }, { where: 'catalog.php, TODO 1', hint: 'count reçoit le tableau, et <?= ?> affiche le résultat.' });
  test('★ une carte par Pokémon du tableau, chacune avec sa propre image', async () => {
    const doc = parseHtml((await getText('catalog.php')).text);
    const images = [...doc.querySelectorAll('.card-image')].map((image) => image.getAttribute('src'));
    expect(images.length >= 4).toBe(true);
    expect(new Set(images).size).toBe(images.length);
  }, { where: 'catalog.php, TODO 2', hint: 'Dans la boucle, l’adresse de l’image utilise $pokemon[\'id\'] au lieu du 1 écrit en dur.' });
  test('★ les numéros sont sur trois chiffres (#025)', async () => {
    const doc = parseHtml((await getText('catalog.php')).text);
    const numbers = [...doc.querySelectorAll('.card-number')].map((element) => element.textContent.trim());
    expect(numbers).toContain('#025');
  }, { where: 'catalog.php, TODO 3', hint: 'Garde le # dans le HTML, devant la balise PHP : #<?= str_pad(…) ?>' });
  test("★★ l'en-tête vient de partials/header.php", async () => {
    const doc = parseHtml((await getText('catalog.php')).text);
    expect(doc.querySelector('.topbar .brand-name') !== null).toBe(true);
  }, { where: "catalog.php, TODO 4", hint: 'En haut de catalog.php, dans le bloc PHP : require __DIR__ . \'/partials/header.php\';' });
  test('★★ le pied de page vient de partials/footer.php', async () => {
    const page = await getText('catalog.php');
    const doc = parseHtml(page.text);
    expect(doc.querySelector('.credits') !== null).toBe(true);
    expect(page.text).not.toContain('footer.php');
  }, { where: 'catalog.php, TODO 5', hint: 'En bas du fichier, tu es dans le HTML : garde la balise <?php … ?> et remplace seulement le commentaire.' });
});
