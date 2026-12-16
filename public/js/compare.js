// Comparison page: the dialog that picks a Pokemon and the share button. PHP draws everything else.

(() => {
  // Rows drawn at once, a longer list is narrowed by typing
  const MAX_RESULTS = 30;

  const page = document.querySelector('.compare');
  const dialog = document.querySelector('#picker');
  const input = document.querySelector('#picker-search');
  const list = document.querySelector('#picker-list');
  const status = document.querySelector('#picker-status');
  const chosen = page.dataset.chosen.split(',').map(Number);

  let slot = 0;
  let loading = null;
  let pokemons = [];

  /**
   * Builds the address of the page with one slot changed.
   *
   * @param id - Pokemon put in the slot being picked
   * @returns The address, pointing back at the "Changer" button of that slot
   */
  function addressWith(id) {
    const params = new URLSearchParams();
    ['a', 'b', 'c'].forEach((key, index) => {
      const value = index === slot ? id : chosen[index];
      if (value) params.set(key, value);
    });
    return `compare?${params}#change-${slot}`;
  }

  /**
   * One result of the search.
   *
   * @param pokemon - Pokemon sent by the API
   * @returns A list item with a button
   */
  function createResult(pokemon) {
    const image = document.createElement('img');
    image.src = pokemon.image;
    image.alt = '';
    image.width = 48;
    image.height = 48;
    image.loading = 'lazy';

    const name = document.createElement('strong');
    name.textContent = pokemon.name;
    const detail = document.createElement('span');
    detail.textContent = `#${pokemon.number}, ${pokemon.types.map((type) => type.label).join(t('list.and'))}`;
    const text = document.createElement('span');
    text.append(name, detail);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'picker-result';
    button.append(image, text);
    button.addEventListener('click', () => location.assign(addressWith(pokemon.id)));

    const item = document.createElement('li');
    item.append(button);
    return item;
  }

  /**
   * Draws the results of the typed text, the compared Pokemon left out.
   */
  function showResults() {
    const matches = searchPokemons(pokemons, input.value).filter((pokemon) => !chosen.includes(pokemon.id));
    const shown = matches.slice(0, MAX_RESULTS);
    list.replaceChildren(...shown.map(createResult));

    const results = tn('picker.results', matches.length);
    const summary = matches.length > shown.length ? t('picker.shown', { results, count: shown.length }) : `${results}.`;
    status.textContent = matches.length === 0 ? t('picker.none') : summary;
  }

  /**
   * Opens the dialog for a slot, the list is fetched the first time.
   *
   * @param index - 0 to 2
   */
  async function openPicker(index) {
    slot = index;
    document.querySelector('#picker-title').textContent = t('compare.choose', { letter: 'ABC'[index] });
    input.value = '';
    list.replaceChildren();
    status.textContent = t('dex.loading');
    dialog.showModal();
    input.focus();
    try {
      loading ??= loadPokedex();
      pokemons = await loading;
      showResults();
    } catch (error) {
      console.error(error);
      loading = null;
      status.textContent = t('error.load', { message: error.message });
    }
  }

  document.querySelectorAll('[data-pick]').forEach((button) => {
    button.addEventListener('click', () => openPicker(Number(button.dataset.pick)));
  });
  input.addEventListener('input', () => {
    if (pokemons.length > 0) showResults();
  });

  // A click on the backdrop lands on the dialog itself
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('.drawer-close')) dialog.close();
  });

  document.querySelector('#share')?.addEventListener('click', async () => {
    const message = document.querySelector('#share-status');
    const url = location.href.split('#')[0];
    try {
      if (navigator.share) {
        await navigator.share({ title: t('compare.shareTitle'), url });
        return;
      }
      await navigator.clipboard.writeText(url);
      message.textContent = t('compare.copied');
    } catch (error) {
      if (error.name !== 'AbortError') message.textContent = t('compare.copyThis', { url });
    }
  });

  // After a choice or a removal the page is new: the focus returns to the button of that slot
  if (location.hash) document.getElementById(location.hash.slice(1))?.focus();
})();
