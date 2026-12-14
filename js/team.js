// Étape 3 : mon équipe (6 au maximum, sans doublon, avec des messages clairs).
// Niveaux : ★ facile, ★★ moyen, ★★★ difficile. Les fonctions à écrire sont rangées dans cet ordre.
// Chaque fonction a sa spécification juste au-dessus d'elle : ce qu'elle reçoit, ce qu'elle renvoie
// ou ce qu'elle fait, et ses règles. La page de l'étape 3 dit pourquoi elle existe, comment la découper
// et comment vérifier qu'elle marche.
// Comme à l'étape 2, tu peux utiliser les variables globales des autres fichiers : allPokemons (les 151)
// et currentPokemon (le Pokémon de la fiche ouverte, rangé par showDetail).

/** Le nombre maximum de Pokémon dans l'équipe. */
const TEAM_MAX = 6;

/**
 * L'équipe : les id de ses membres, dans l'ordre où ils ont été ajoutés. Par exemple [7, 25, 133].
 * C'est la seule vérité sur l'équipe : le compteur, les cartes, le bouton de la fiche et l'écran
 * « Mon équipe » s'en déduisent tous, avec renderTeam().
 */
let team = [];

/**
 * ★ isInTeam : ce Pokémon est-il dans l'équipe ?
 *
 * Reçoit : l'identifiant d'un Pokémon, un nombre.
 *   25
 * Renvoie : true s'il est dans team, false sinon.
 *   team = [7, 25] : isInTeam(25) renvoie true, isInTeam(1) renvoie false.
 *
 * @param {number} id
 * @returns {boolean}
 */
function isInTeam(id) {
  return team.includes(id);
}

/**
 * ★ removeFromTeam : retire un Pokémon de l'équipe.
 *
 * Reçoit : l'identifiant d'un Pokémon, un nombre.
 *   25
 * Fait : retire ce Pokémon de team, sans changer l'ordre des autres.
 *   team = [7, 25, 133] devient [7, 133].
 * Règles :
 *   - un Pokémon absent de l'équipe ne change rien ;
 *   - elle ne touche pas au DOM : c'est renderTeam() qui mettra l'écran à jour.
 *
 * @param {number} id
 */
function removeFromTeam(id) {
  team = team.filter((teamId) => teamId !== id);
}

/**
 * ★★ addToTeam : ajoute un Pokémon à l'équipe, si les règles le permettent.
 *
 * Reçoit : l'identifiant d'un Pokémon, un nombre.
 *   7
 * Renvoie : un résultat { ok, message }, pour dire si l'ajout a eu lieu et quoi afficher.
 *   - déjà dans l'équipe : { ok: false, message: "Carapuce est déjà dans votre équipe." } ;
 *   - équipe pleine (TEAM_MAX) : { ok: false, message: "Équipe complète (6/6) : retirez un Pokémon depuis Mon équipe." } ;
 *   - sinon : ajoute l'id à la fin de team et renvoie { ok: true, message: "Carapuce rejoint votre équipe !" }.
 * Règles :
 *   - team ne change que si l'ajout réussit ;
 *   - elle décide, elle n'affiche rien : pas de DOM ici (c'est ce qui la rend testable dans tests.html).
 *
 * @param {number} id
 * @returns {{ok: boolean, message: string}}
 */
function addToTeam(id) {
  const pokemon = allPokemons.find((item) => item.id === id);
  if (isInTeam(id)) {
    return { ok: false, message: `${pokemon.name} est déjà dans votre équipe.` };
  }
  if (team.length >= TEAM_MAX) {
    return {
      ok: false,
      message: `Équipe complète (${TEAM_MAX}/${TEAM_MAX}) : retirez un Pokémon depuis Mon équipe.`,
    };
  }
  team.push(id);
  return { ok: true, message: `${pokemon.name} rejoint votre équipe !` };
}

/**
 * Fourni : affiche un message sous le bouton de la fiche (caché quand il est vide).
 *   showDetailMessage("Carapuce rejoint votre équipe !") l'affiche, showDetailMessage("") le cache.
 * @param {string} text
 */
function showDetailMessage(text) {
  const message = document.querySelector('#detail-message');
  message.textContent = text;
  message.hidden = text === '';
}

/**
 * ★★ updateTeamButton : met le bouton #team-toggle de la fiche dans le bon état.
 *
 * Reçoit : le Pokémon affiché dans la fiche. showDetail l'appelle à chaque ouverture.
 *   { id: 7, name: "Carapuce", … }
 * Fait : donne au bouton l'un de ses trois états.
 *   - le Pokémon est dans l'équipe : texte « Dans l'équipe · Retirer », avec la classe button-outline ;
 *   - sinon, l'équipe est pleine : texte « Ajouter à l'équipe », bouton désactivé (disabled), et le message
 *     « Équipe complète (6/6) : retirez un Pokémon depuis Mon équipe. » avec showDetailMessage (fournie) ;
 *   - sinon : texte « Ajouter à l'équipe », bouton actif.
 * Règles :
 *   - la fiche sert pour tous les Pokémon : commence par remettre le bouton dans son état de départ
 *     (classe button-outline retirée, bouton actif, message vidé avec showDetailMessage('')).
 *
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
    showDetailMessage(
      `Équipe complète (${TEAM_MAX}/${TEAM_MAX}) : retirez un Pokémon depuis Mon équipe.`,
    );
  } else {
    button.textContent = "Ajouter à l'équipe";
  }
}

/**
 * ★★ renderTeam : redessine tout ce qui dépend de l'équipe. Appelle-la après chaque changement de team.
 *
 * Reçoit : rien. Elle lit team.
 * Fait, au niveau ★★ :
 *   - écrit le nombre de membres dans #team-count (le compteur du haut) et #team-count-badge ;
 *   - sur chaque carte de la liste (.card), met la classe card-in-team si son Pokémon est dans l'équipe,
 *     et l'enlève sinon (le data-id de la carte donne son identifiant) ;
 *   - désactive le bouton « Enregistrer l'équipe » (#team-form button) si l'équipe est vide.
 * ★★★ Puis l'écran « Mon équipe » : vide #team-slots, puis y ajoute un emplacement par membre
 *   (createSlot, fournie), et des emplacements libres (createEmptySlot, fournie) jusqu'à TEAM_MAX.
 *   team = [7, 25] donne : Carapuce, Pikachu, puis 4 emplacements libres.
 * Bonus ★★★ : à la dernière ligne, renderSummary(members), avec la liste des Pokémon de l'équipe.
 * Règles :
 *   - c'est la seule fonction qui affiche l'équipe : après elle, tout l'écran dit la même chose que team.
 */
function renderTeam() {
  document.querySelector('#team-count').textContent = team.length;
  document.querySelector('#team-count-badge').textContent = team.length;
  for (const card of document.querySelectorAll('.card')) {
    card.classList.toggle('card-in-team', isInTeam(Number(card.dataset.id)));
  }
  document.querySelector('#team-form button').disabled = team.length === 0;

  const members = team.map((id) => allPokemons.find((pokemon) => pokemon.id === id));
  const slots = document.querySelector('#team-slots');
  slots.replaceChildren();
  for (let index = 0; index < TEAM_MAX; index += 1) {
    if (index < members.length) {
      slots.append(createSlot(members[index]));
    } else {
      slots.append(createEmptySlot());
    }
  }

  renderSummary(members);
}

/**
 * ★★ setupTeam : branche les événements de l'équipe. main.js l'appelle une fois, au démarrage.
 *
 * Reçoit : rien.
 * Fait : un clic sur le bouton de la fiche (#team-toggle) ajoute ou retire currentPokemon.
 *   - s'il est dans l'équipe : removeFromTeam, puis renderTeam() et updateTeamButton(currentPokemon) ;
 *   - sinon : addToTeam, puis renderTeam(), updateTeamButton(currentPokemon), et enfin le message renvoyé
 *     par addToTeam avec showDetailMessage (après updateTeamButton, qui vide le message).
 * ★★★ Un clic sur un bouton × de « Mon équipe » (.slot-remove) retire ce Pokémon (son data-id),
 *   puis appelle renderTeam(). Un seul écouteur, sur #team-slots (délégation, comme pour les cartes).
 * Règles :
 *   - un retrait n'affiche pas de message ;
 *   - le bloc de fin (le formulaire et le premier renderTeam) est fourni : laisse-le.
 */
function setupTeam() {
  document.querySelector('#team-toggle').addEventListener('click', () => {
    if (isInTeam(currentPokemon.id)) {
      removeFromTeam(currentPokemon.id);
      renderTeam();
      updateTeamButton(currentPokemon);
    } else {
      const result = addToTeam(currentPokemon.id);
      renderTeam();
      updateTeamButton(currentPokemon);
      showDetailMessage(result.message);
    }
  });

  document.querySelector('#team-slots').addEventListener('click', (event) => {
    const button = event.target.closest('.slot-remove');
    if (button) {
      removeFromTeam(Number(button.dataset.id));
      renderTeam();
    }
  });

  // Fourni : mardi, PHP traitera ce formulaire. Pour l'instant, on bloque l'envoi.
  document.querySelector('#team-form').addEventListener('submit', (event) => {
    event.preventDefault();
  });

  // Fourni : un premier affichage, équipe vide.
  renderTeam();
}

/**
 * Fourni : l'emplacement d'un membre de l'équipe, pour l'écran « Mon équipe ».
 *   Carapuce donne
 *   <li class="slot">
 *     <img class="slot-image" src="https://…/7.png" alt="" width="40" height="40">
 *     <span class="slot-text">
 *       <span class="slot-number">#007</span>
 *       <span class="slot-name">Carapuce</span>
 *       <span class="slot-type type-pill" data-type="water">Eau</span>
 *     </span>
 *     <button type="button" class="slot-remove" data-id="7" aria-label="Retirer Carapuce de l'équipe">×</button>
 *   </li>
 * Le data-id du bouton × dit quel Pokémon retirer.
 * @param {Pokemon} pokemon
 * @returns {HTMLLIElement}
 */
function createSlot(pokemon) {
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
  type.textContent = pokemon.types[0].label;
  type.dataset.type = pokemon.types[0].key;

  const text = document.createElement('span');
  text.className = 'slot-text';
  text.append(number, name, type);

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'slot-remove';
  remove.textContent = '×';
  remove.dataset.id = pokemon.id;
  remove.setAttribute('aria-label', `Retirer ${pokemon.name} de l'équipe`);

  const slot = document.createElement('li');
  slot.className = 'slot';
  slot.append(image, text, remove);
  return slot;
}

/** Fourni : un emplacement libre, pour l'écran « Mon équipe ». */
function createEmptySlot() {
  const slot = document.createElement('li');
  slot.className = 'slot slot-empty';
  slot.textContent = 'Emplacement libre';
  return slot;
}

/**
 * Bonus ★★★ renderSummary : le résumé de l'équipe, dans #team-summary.
 *
 * Reçoit : les Pokémon de l'équipe (les objets, pas les id).
 * Fait :
 *   - équipe vide : remet le paragraphe d'attente du départ ;
 *   - sinon : les types couverts par l'équipe, sans doublon, en pastilles, puis la moyenne du total des
 *     statistiques des membres. Le HTML attendu, pour profiter du CSS fourni :
 *       <ul class="summary-types"><li class="type-pill" data-type="water">Eau</li>…</ul>
 *       <p class="summary-empty">Moyenne du total des statistiques : <strong>314</strong></p>
 *
 * @param {Pokemon[]} members
 */
function renderSummary(members) {
  const summary = document.querySelector('#team-summary');
  const text = document.createElement('p');
  text.className = 'summary-empty';

  if (members.length === 0) {
    text.textContent = 'Ajoutez des Pokémon depuis leur fiche : le résumé apparaîtra ici.';
    summary.replaceChildren(text);
    return;
  }

  // A Map keeps only one entry per key: each type appears once.
  const types = new Map();
  let total = 0;
  for (const member of members) {
    for (const type of member.types) {
      types.set(type.key, type);
    }
    total += member.stats.reduce((sum, stat) => sum + stat.value, 0);
  }

  const list = document.createElement('ul');
  list.className = 'summary-types';
  for (const type of types.values()) {
    list.append(createTypePill(type));
  }

  const average = document.createElement('strong');
  average.textContent = Math.round(total / members.length);
  text.append('Moyenne du total des statistiques : ', average);
  summary.replaceChildren(list, text);
}
