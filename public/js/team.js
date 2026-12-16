// Mardi : l'équipe vit sur le serveur (api/team.php, dans la session).
// Ce fichier ne fait que l'afficher et envoyer les clics à PHP.

const TEAM_MAX = 6;

/** Les id des membres de l'équipe, dans l'ordre où ils ont été ajoutés. */
let team = [];

// File a change of the team is sent to, showAccount() points it under the rate limited path
let teamWrites = 'team.php';

// First reading of the team: a change sent before its answer would not know where to go
let teamRequest = Promise.resolve();

/**
 * @param {number} id
 * @returns {boolean} true si le Pokémon est déjà dans l'équipe
 */
function isInTeam(id) {
  return team.includes(id);
}

/**
 * Demande au serveur d'ajouter un Pokémon : les règles sont maintenant vérifiées en PHP (api/team.php).
 * @param {number} id
 * @returns {Promise<{ok: boolean, message: string}>}
 */
async function addToTeam(id) {
  return sendTeamAction('add', id);
}

/**
 * Demande au serveur de retirer un Pokémon de l'équipe.
 * @param {number} id
 * @returns {Promise<{ok: boolean, message: string}>}
 */
async function removeFromTeam(id) {
  return sendTeamAction('remove', id);
}

/**
 * Envoie une action à api/team.php, comme le ferait un formulaire, et garde l'équipe que le serveur renvoie.
 * @param {"add" | "remove"} action
 * @param {number} id
 * @returns {Promise<{ok: boolean, message: string}>}
 */
async function sendTeamAction(action, id) {
  const body = new FormData();
  body.append('action', action);
  body.append('id', id);
  await teamRequest;
  try {
    const data = await fetchJson(teamWrites, { method: 'POST', body });
    if (Array.isArray(data.team)) {
      team = data.team;
    }
    // The first change creates the session: its token is for the save form
    if (data.account) showAccount(data);
    return { ok: data.ok !== false && Array.isArray(data.team), message: data.message ?? '' };
  } catch (error) {
    console.error(error);
    return { ok: false, message: error.message };
  }
}

/** Charge l'équipe gardée dans la session du serveur (elle survit au rechargement de la page). */
async function loadTeam() {
  try {
    const data = await fetchJson('team.php');
    team = Array.isArray(data.team) ? data.team : [];
    if (data.account) showAccount(data);
  } catch (error) {
    console.error(error);
    team = [];
  }
}

/**
 * Adds the account tab and the CSRF token of the save form, when accounts are on.
 *
 * @param data - Account, CSRF token and draft team name sent by api/team.php
 */
function showAccount({ account, csrf, draftName }) {
  const loggedIn = account.username !== null;

  let link = document.querySelector('#account-link');
  if (!link) {
    const item = document.createElement('li');
    item.innerHTML = `<a id="account-link" class="dock-link">
      <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"></circle><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"></path></svg>
      <span class="dock-label"></span>
    </a>`;
    document.querySelector('.dock-list').append(item);
    link = item.firstElementChild;
  }
  link.href = loggedIn ? 'account' : 'login';
  link.querySelector('.dock-label').innerHTML = loggedIn
    ? '<span class="dock-long">Mon compte</span><span class="dock-short">Compte</span>'
    : 'Connexion';

  const form = document.querySelector('#team-form');
  form.setAttribute('action', 'dex-api/site/save-team.php');
  teamWrites = '../dex-api/site/team.php';
  let token = form.querySelector('input[name="csrf"]');
  if (!token) {
    token = document.createElement('input');
    token.type = 'hidden';
    token.name = 'csrf';
    form.append(token);

    // The back button can bring the page back as it was before a login: the token has changed since.
    window.addEventListener('pageshow', async (event) => {
      if (!event.persisted) return;
      await loadTeam();
      renderTeam();
    });
  }
  token.value = csrf;

  let notice = form.querySelector('#team-account-hint');
  if (!notice) {
    notice = document.createElement('p');
    notice.id = 'team-account-hint';
    notice.className = 'hint';
    notice.textContent = 'Il faut être connecté pour enregistrer : « Enregistrer » ouvre la connexion et votre équipe est conservée.';
    form.querySelector('button').before(notice);
  }
  notice.hidden = loggedIn;

  // A hidden element that is still referenced would be read out: the field only points to the notice while it applies.
  const name = form.querySelector('#team-name');
  name.setAttribute('aria-describedby', loggedIn ? 'team-hint' : 'team-hint team-account-hint');

  // The name typed before logging in.
  if (draftName && !name.value) name.value = draftName;
}

/**
 * Affiche un message sous le bouton de la fiche (caché quand il est vide).
 * @param {string} text
 */
function showDetailMessage(text) {
  const message = document.querySelector('#detail-message');
  message.textContent = text;
  message.hidden = text === '';
}

/**
 * Règle le bouton de la fiche : ajouter, retirer ou bloqué.
 * @param {Pokemon} pokemon
 */
function updateTeamButton(pokemon) {
  const button = document.querySelector('#team-toggle');
  button.classList.remove('button-outline');
  button.disabled = false;
  showDetailMessage('');

  if (isInTeam(pokemon.id)) {
    button.textContent = "Retirer de l'équipe";
    button.classList.add('button-outline');
  } else if (team.length >= TEAM_MAX) {
    button.textContent = "Ajouter à l'équipe";
    button.disabled = true;
    showDetailMessage(`Équipe complète (${TEAM_MAX}/${TEAM_MAX}) : retirez un Pokémon depuis Mon équipe.`);
  } else {
    button.textContent = "Ajouter à l'équipe";
  }
}

/**
 * Construit un emplacement d'équipe rempli : <li class="slot">…</li>.
 * @param {Pokemon} pokemon
 * @returns {HTMLLIElement}
 */
function createSlot(pokemon) {
  const slot = document.createElement('li');
  slot.className = 'slot';

  const image = document.createElement('img');
  image.className = 'slot-image';
  image.src = pokemon.image;
  image.alt = '';
  image.width = 40;
  image.height = 40;

  const number = document.createElement('span');
  number.className = 'slot-number';
  number.textContent = `#${pokemon.number}`;

  const name = document.createElement('span');
  name.className = 'slot-name';
  name.textContent = pokemon.name;

  const type = document.createElement('span');
  type.className = 'slot-type type-pill';
  type.textContent = pokemon.types[0]?.label ?? '';
  type.dataset.type = pokemon.types[0]?.key ?? '';

  const text = document.createElement('span');
  text.className = 'slot-text';
  text.append(number, name, type);

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'slot-remove';
  remove.textContent = '×';
  remove.dataset.id = pokemon.id;
  remove.setAttribute('aria-label', `Retirer ${pokemon.name} de l'équipe`);

  slot.append(image, text, remove);
  return slot;
}

/** Construit un emplacement vide. */
function createEmptySlot() {
  const slot = document.createElement('li');
  slot.className = 'slot slot-empty';
  slot.textContent = 'Emplacement libre';
  return slot;
}

/**
 * Bonus : le résumé de l'équipe (types couverts, moyenne du total des statistiques).
 * @param {Pokemon[]} members
 */
function renderSummary(members) {
  const container = document.querySelector('#team-summary');
  if (members.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'summary-empty';
    empty.textContent = 'Ajoutez des Pokémon depuis leur fiche : le résumé apparaîtra ici.';
    container.replaceChildren(empty);
    return;
  }

  // Les types couverts, sans doublon : une Map garde la première occurrence de chaque type.
  const coveredTypes = new Map(members.flatMap((pokemon) => pokemon.types).map((type) => [type.key, type]));
  const list = document.createElement('ul');
  list.className = 'summary-types';
  for (const type of coveredTypes.values()) {
    const pill = document.createElement('li');
    pill.className = 'type-pill';
    pill.dataset.type = type.key;
    pill.textContent = type.label;
    list.append(pill);
  }

  const totals = members.map((pokemon) => pokemon.stats.reduce((sum, stat) => sum + stat.value, 0));
  const average = Math.round(totals.reduce((sum, total) => sum + total, 0) / totals.length);
  const line = document.createElement('p');
  line.className = 'summary-empty';
  const value = document.createElement('strong');
  value.textContent = average;
  line.append('Moyenne du total des statistiques : ', value);

  container.replaceChildren(list, line);
}

/** Met à jour tout ce qui dépend de l'équipe : compteurs, emplacements, cartes, bouton d'enregistrement. */
function renderTeam() {
  const members = team.map((id) => allPokemons.find((pokemon) => pokemon.id === id));

  document.querySelector('#team-count').textContent = team.length;
  document.querySelector('#team-count-badge').textContent = team.length;

  const slots = [];
  for (let index = 0; index < TEAM_MAX; index += 1) {
    slots.push(members[index] ? createSlot(members[index]) : createEmptySlot());
  }
  document.querySelector('#team-slots').replaceChildren(...slots);

  document.querySelectorAll('.card').forEach((card) => {
    card.classList.toggle('card-in-team', isInTeam(Number(card.dataset.id)));
  });

  document.querySelector('#team-form button').disabled = team.length === 0;
  renderSummary(members);
  renderAnalysis();
}

// Ids of the team the analysis on screen was made for, and the rank of the latest request
let analysedTeam = '';
let analysisRequest = 0;

/**
 * Shows the defensive table and the suggestions of the current team, computed by api/analysis.php.
 */
async function renderAnalysis() {
  const key = team.join(',');
  if (key === analysedTeam) return;
  analysedTeam = key;
  const request = ++analysisRequest;
  const block = document.querySelector('#team-analysis');
  if (key === '') {
    block.hidden = true;
    return;
  }

  let data;
  try {
    data = await fetchJson(`analysis.php?team=${key}`);
  } catch (error) {
    console.error(error);
    analysedTeam = '';
    block.hidden = true;
    return;
  }

  // A later change of the team has its own request
  if (request !== analysisRequest) return;

  document.querySelector('#defense-summary').textContent = data.summary;
  document.querySelector('#defense-rows').replaceChildren(...data.defense.map(createDefenseRow));

  const full = team.length >= TEAM_MAX;
  let intro = 'Ces Pokémon comblent le mieux les faiblesses de l\'équipe.';
  if (full) intro += ' Elle est complète : retirez un membre pour en ajouter un autre.';
  if (data.suggestions.length === 0) intro = 'Votre équipe est bien équilibrée : aucune suggestion ne comblerait une faiblesse marquée.';
  document.querySelector('#suggestions-intro').textContent = intro;
  document.querySelector('#suggestions').replaceChildren(
    ...data.suggestions.map((suggestion) => createSuggestion(suggestion, full)),
  );
  block.hidden = false;
}

/**
 * One attacking type of the defensive table.
 *
 * @param row - Row sent by api/analysis.php
 * @returns The table row
 */
function createDefenseRow(row) {
  const heading = document.createElement('th');
  heading.scope = 'row';
  const pill = document.createElement('span');
  pill.className = 'type-pill';
  pill.dataset.type = row.type;
  pill.textContent = row.label;
  heading.append(pill);
  if (row.danger) {
    const warning = document.createElement('span');
    warning.className = 'danger-label';
    warning.textContent = 'Menace';
    heading.append(warning);
  }

  const line = document.createElement('tr');
  line.classList.toggle('danger', row.danger);
  line.append(heading);
  for (const value of [row.weak, row.resist, row.immune]) {
    const cell = document.createElement('td');
    cell.textContent = value;
    line.append(cell);
  }
  return line;
}

/**
 * One suggested Pokemon, with a button to add it while the team has room.
 *
 * @param suggestion - "id" and "reason" sent by api/analysis.php
 * @param full - True when the team has six members
 * @returns The list item
 */
function createSuggestion({ id, reason }, full) {
  const pokemon = allPokemons.find((item) => item.id === id);
  const item = document.createElement('li');
  item.className = 'suggestion';
  item.dataset.type = pokemon.types[0]?.key ?? '';

  const image = document.createElement('img');
  image.src = pokemon.image;
  image.alt = '';
  image.width = 72;
  image.height = 72;
  image.loading = 'lazy';

  const name = document.createElement('button');
  name.type = 'button';
  name.className = 'link-row suggestion-name';
  name.textContent = pokemon.name;
  name.setAttribute('aria-label', `${pokemon.name}, voir sa fiche`);
  name.addEventListener('click', () => showDetail(id));

  const types = document.createElement('span');
  types.className = 'suggestion-types';
  for (const type of pokemon.types) {
    const pill = document.createElement('span');
    pill.className = 'type-pill';
    pill.dataset.type = type.key;
    pill.textContent = type.label;
    types.append(pill);
  }

  const text = document.createElement('div');
  text.append(name, types);

  const why = document.createElement('p');
  why.textContent = reason;
  item.append(image, text, why);

  if (!full) {
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'button button-small';
    add.textContent = 'Ajouter';
    add.setAttribute('aria-label', `Ajouter ${pokemon.name} à l'équipe`);
    add.addEventListener('click', async () => {
      add.disabled = true;
      await addToTeam(id);
      renderTeam();
      document.querySelector('#suggestions-title').focus();
    });
    item.append(add);
  }
  return item;
}

/** Branche les événements de l'équipe. */
async function setupTeam() {
  document.querySelector('#team-toggle').addEventListener('click', async () => {
    const pokemon = currentPokemon;
    const result = isInTeam(pokemon.id) ? await removeFromTeam(pokemon.id) : await addToTeam(pokemon.id);
    renderTeam();
    updateTeamButton(pokemon);
    showDetailMessage(result.message);
  });

  document.querySelector('#team-slots').addEventListener('click', async (event) => {
    const button = event.target.closest('.slot-remove');
    if (button) {
      await removeFromTeam(Number(button.dataset.id));
      renderTeam();
    }
  });

  // Le formulaire « Enregistrer l'équipe » est maintenant un formulaire classique : PHP le traite (save-team.php).

  teamRequest = loadTeam();
  await teamRequest;
  renderTeam();
}
