// Accessibility and comfort helpers for index.html. Purely additive: this file never changes what the
// other scripts do, it only watches the page they build (MutationObserver) and adds what a screen
// reader or a keyboard user needs: announcements, focus after a change of view, titles, labels.
// It relies on the globals of the other scripts (allPokemons, criteria, currentPokemon, showView).

(() => {
  const $ = (selector) => document.querySelector(selector);
  const live = $('#live');
  const listElement = $('#pokemon-list');
  const views = [...document.querySelectorAll('.view')];

  // iOS Safari applies the :active styles only when the page listens for touches.
  document.addEventListener('touchstart', () => {}, { passive: true });

  /** Announces a short message to screen readers without moving the focus. */
  let liveTimer = 0;
  function announce(text) {
    window.clearTimeout(liveTimer);
    live.textContent = '';
    // The region is emptied first, so that the same sentence said twice is still announced.
    liveTimer = window.setTimeout(() => {
      live.textContent = text;
    }, 60);
  }

  // ---------- Sticky bars: measured, never guessed ----------

  // With enlarged text the tab bar is taller than its 68 px design height: the sticky action bar of the
  // detail page and the scroll-padding must follow it (WCAG 1.4.4, 2.4.11). css/style.css reads these two.
  const rootStyle = document.documentElement.style;
  if ('ResizeObserver' in window) {
    const watch = (element, property) => {
      new ResizeObserver(() => rootStyle.setProperty(property, `${Math.ceil(element.getBoundingClientRect().height)}px`)).observe(element);
    };
    watch($('.dock'), '--dock-size');
    watch($('.detail-actions'), '--actions-size');
  }

  // ---------- Team: on wide screens the save form is drawn beside the summary ----------

  // Same width as the desktop layout of css/style.css
  const wide = window.matchMedia('(min-width: 1024px)');

  /**
   * Puts the save form where the screen draws it: before the analysis on wide screens, after it
   * elsewhere, so that the keyboard and screen readers go through the page in that order (WCAG 2.4.3).
   */
  function placeTeamForm() {
    const form = $('#team-form');
    const analysis = $('#team-analysis');
    if (wide.matches === (form.nextElementSibling === analysis)) return;
    const focused = document.activeElement;
    if (wide.matches) analysis.before(form);
    else analysis.after(form);
    if (form.contains(focused)) focused.focus({ preventScroll: true });
  }

  wide.addEventListener('change', placeTeamForm);
  placeTeamForm();

  // ---------- List: data-type on cards, "in team" flag for screen readers, results count ----------

  const metaElement = $('#list-meta');
  let metaTimer = 0;

  function updateMeta() {
    window.clearTimeout(metaTimer);
    metaTimer = window.setTimeout(() => {
      const count = listElement.children.length;
      // With no result, #list-status already says it: do not announce twice.
      metaElement.textContent = count === 0 ? '' : t('dex.meta', { count: formatCount(count), order: describeList() });
    }, 350);
  }

  function decorateCards() {
    const byId = new Map(allPokemons.map((pokemon) => [pokemon.id, pokemon]));
    for (const card of listElement.querySelectorAll('.card')) {
      if (!card.dataset.type) {
        const type = byId.get(Number(card.dataset.id))?.types[0]?.key;
        if (type) card.dataset.type = type;
      }
      // The red name bar is not enough on its own (WCAG 1.4.1): say it in words too.
      const flag = card.querySelector('.card-flag');
      const inTeam = card.classList.contains('card-in-team');
      if (inTeam && !flag) {
        const text = document.createElement('span');
        text.className = 'card-flag visually-hidden';
        text.textContent = t('dex.inTeam');
        card.append(text);
      } else if (!inTeam && flag) {
        flag.remove();
      }
    }
  }

  new MutationObserver(() => {
    decorateCards();
    updateMeta();
  }).observe(listElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

  // ---------- Team: data-type on slots, announcements ----------

  const slotsElement = $('#team-slots');
  let removedIndex = null;
  slotsElement.addEventListener('click', (event) => {
    const button = event.target.closest('.slot-remove');
    if (button) removedIndex = [...slotsElement.querySelectorAll('.slot-remove')].indexOf(button);
  });
  slotsElement.addEventListener('click', (event) => {
    if (event.target.closest('.slot-pick')) showView('list');
  });
  new MutationObserver(() => {
    for (const slot of slotsElement.querySelectorAll('.slot:not(.slot-empty)')) {
      const type = slot.querySelector('.slot-type')?.dataset.type;
      if (type && slot.dataset.type !== type) slot.dataset.type = type;
    }
    // An empty slot is only text: give it a real action, so that no "+" looks tappable and does nothing.
    const slots = [...slotsElement.children];
    slots.forEach((slot, index) => {
      if (!slot.classList.contains('slot-empty') || slot.querySelector('.slot-pick')) return;
      const pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'slot-pick';
      pick.textContent = t('team.choose');
      pick.setAttribute('aria-label', t('team.pickAt', { index: index + 1, total: slots.length }));
      slot.append(pick);
    });
    // The button that was just used is gone (the slots are rebuilt): keep the focus close to it.
    if (removedIndex !== null && (document.activeElement === document.body || !document.activeElement)) {
      const buttons = slotsElement.querySelectorAll('.slot-remove');
      (buttons[Math.min(removedIndex, buttons.length - 1)] || $('#team-title')).focus();
    }
    removedIndex = null;
  }).observe(slotsElement, { childList: true });

  let lastCount = null;
  new MutationObserver(() => {
    const count = $('#team-count-badge').textContent;
    const first = lastCount === null;
    const changed = count !== lastCount;
    lastCount = count;
    // Not on first render, and not while the detail page speaks for itself (its own message).
    if (!first && changed && $('#view-detail').hidden) {
      announce(t('team.announce', { count }));
    }
  }).observe($('#team-count-badge'), { childList: true, characterData: true, subtree: true });

  // The message under "Ajouter à l'équipe" appears and disappears with [hidden]: mirror it in the always-present live region.
  new MutationObserver(() => {
    const text = $('#detail-message').textContent.trim();
    if (text) announce(text);
  }).observe($('#detail-message'), { childList: true, characterData: true, subtree: true });
  $('#detail-message').removeAttribute('role'); // the #live region speaks for it

  // ---------- Views: titles, current page in the tab bar, focus ----------

  const dockLinks = document.querySelectorAll('[data-nav]');
  function setCurrent(name) {
    const target = name === 'team' ? 'team' : 'list'; // the detail page belongs to the Pokédex tab
    dockLinks.forEach((link) => {
      if (link.dataset.nav === target) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function currentViewName() {
    const view = views.find((item) => !item.hidden);
    return view ? view.id.replace('view-', '') : 'list';
  }

  function syncTitle(name) {
    if (name === 'detail' && currentPokemon) document.title = `${currentPokemon.name} | ${t('app.name')}`;
    else if (name === 'team') document.title = `${t('title.team')} | ${t('app.name')}`;
    else document.title = t('app.name');
  }

  // ---------- History: the back button of the phone closes the page that was opened ----------

  // The views are one HTML page, so without this the system "back" would leave the whole site from a
  // Pokémon sheet. Opening a sheet or the team pushes an entry; going back to the list pops them.
  // history.state = { view, id, depth }: depth counts the entries pushed on top of the list.
  let expectedView = null; // set by popstate: the view change that follows must not touch the history
  const depthNow = () => history.state?.depth ?? 0;

  function trackHistory(name) {
    if (expectedView === name) {
      expectedView = null;
      return;
    }
    expectedView = null;
    if (name === 'list') {
      if (depthNow() > 0) history.go(-depthNow());
      else if (history.state?.view) history.replaceState({ view: 'list', depth: 0 }, '', location.pathname + location.search);
      return;
    }
    const state = { view: name, id: name === 'detail' ? currentPokemon?.id : undefined, depth: depthNow() + 1 };
    history.pushState(state, '', name === 'team' ? '#equipe' : location.pathname + location.search);
  }

  window.addEventListener('popstate', (event) => {
    const view = event.state?.view ?? 'list';
    const current = currentViewName();
    if (view !== current) expectedView = view;
    if (view === 'detail' && event.state.id) showDetail(event.state.id);
    else if (view !== current) showView(view);
  });

  let previous = currentViewName();
  new MutationObserver(() => {
    const name = currentViewName();
    if (name === previous) return;
    const from = previous;
    previous = name;
    setCurrent(name);
    syncTitle(name);
    trackHistory(name);
    // The tapped control has just disappeared: put the focus where the new page begins.
    if (name === 'list') {
      const card = currentPokemon && listElement.querySelector(`.card[data-id="${currentPokemon.id}"]`);
      if (card && from === 'detail') {
        card.focus();
        card.scrollIntoView({ block: 'center' });
      } else {
        $('#list-title').setAttribute('tabindex', '-1');
        $('#list-title').focus();
      }
    } else {
      const heading = $(name === 'detail' ? '#detail-name' : '#team-title');
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }).observe($('#content'), { attributes: true, attributeFilter: ['hidden'], subtree: true });

  // ---------- Detail: names that follow the Pokémon, focus kept on the arrows ----------

  new MutationObserver(() => {
    if (!currentPokemon) return;
    const index = allPokemons.indexOf(currentPokemon);
    const before = allPokemons[index - 1];
    const after = allPokemons[index + 1];
    $('#detail-prev').setAttribute('aria-label', before ? t('detail.previousNamed', before) : t('detail.previous'));
    $('#detail-next').setAttribute('aria-label', after ? t('detail.nextNamed', after) : t('detail.next'));
    $('#detail-image').alt = t('detail.picture', { name: currentPokemon.name });
    syncTitle(currentViewName());
    if (previous === 'detail' && history.state?.view === 'detail') {
      // An address that names a sheet follows the arrows, so that it can be shared
      const address = location.hash.startsWith('#pokemon-') ? `#pokemon-${currentPokemon.id}` : '';
      history.replaceState({ ...history.state, id: currentPokemon.id }, '', address);
    }
    // A disabled button cannot keep the focus (first and last Pokémon): hand it to the other arrow.
    const active = document.activeElement;
    if (active instanceof HTMLButtonElement && active.disabled) {
      ($('#detail-prev').disabled ? $('#detail-next') : $('#detail-prev')).focus();
    }
    // Opening a page moves the focus to its title; the arrows keep it, so say what is now shown.
    if (previous === 'detail') announce(t('detail.shown', currentPokemon));
  }).observe($('#detail-name'), { childList: true });

  // ---------- Language switch: the page is loaded again, the address names the view to come back to ----------

  // Captured, so that the address is ready before js/i18n.js reloads the page
  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-lang]') && currentViewName() === 'detail') {
      history.replaceState(history.state, '', `#pokemon-${currentPokemon.id}`);
    }
  }, true);

  // ---------- Entry from the PHP pages (/#equipe opens the team directly) ----------

  if (history.state?.view && location.hash !== '#equipe') {
    history.replaceState({ view: 'list', depth: 0 }, ''); // after a reload the page shows the list again
  }
  if (location.hash === '#equipe') {
    // The team is the first entry here: "back" returns to the page that linked to it.
    history.replaceState({ view: 'team', depth: 0 }, '');
    expectedView = 'team';
    showView('team');
  }

  // The comparison links to a sheet as /#pokemon-25, which can open once the data is there
  document.addEventListener('pokedex:ready', () => {
    const id = Number(location.hash.match(/^#pokemon-(\d+)$/)?.[1]);
    if (!allPokemons.some((pokemon) => pokemon.id === id)) return;
    history.replaceState({ view: 'detail', id, depth: 0 }, '');
    expectedView = 'detail';
    showDetail(id);
  });
})();
