// Mardi : l'équipe vit sur le serveur (api/team.php, dans la session).
// Ce fichier ne fait que l'afficher et envoyer les clics à PHP.

const TEAM_MAX = 6;

/** Les id des membres de l'équipe, dans l'ordre où ils ont été ajoutés. */
let team = [];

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
  try {
    const data = await fetchJson('team.php', { method: 'POST', body });
    if (Array.isArray(data.team)) {
      team = data.team;
    }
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
  link.href = loggedIn ? 'account.php' : 'login.php';
  link.querySelector('.dock-label').textContent = loggedIn ? 'Mon compte' : 'Connexion';

  const form = document.querySelector('#team-form');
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
    button.textContent = "Dans l'équipe · Retirer";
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

  await loadTeam();
  renderTeam();
}
