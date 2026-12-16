// Translations shared by every script of a page, the texts come from api/lang.php, loaded just before this file

const LANGUAGE = window.I18N?.language ?? 'fr';
const pluralRules = new Intl.PluralRules(LANGUAGE);

/**
 * A text of the interface in the current language.
 *
 * @param key - Key of lang/fr.json
 * @param values - Values of the {placeholders}
 * @returns The text, or the key itself when it does not exist
 */
function t(key, values = {}) {
  return (window.I18N?.messages[key] ?? key).replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
}

/**
 * Writes a count with the thousands separator of the language.
 *
 * @param count - A positive integer
 * @returns "1 025" in French, "1,025" in English
 */
function formatCount(count) {
  return String(count).replace(/\B(?=(\d{3})+(?!\d))/g, t('number.group'));
}

/**
 * A text that counts something: the key followed by ".one" or ".other", with {count} filled in.
 *
 * @param key - Key without its ending
 * @param count - Number of things
 * @param values - Values of the other placeholders
 * @returns The text
 */
function tn(key, count, values = {}) {
  const form = pluralRules.select(count) === 'one' ? 'one' : 'other';
  return t(`${key}.${form}`, { count: formatCount(count), ...values });
}

/**
 * Reads the choice kept in the cookie, the one the server will follow.
 *
 * @returns "fr" or "en"
 */
function savedLanguage() {
  return document.cookie.match(/(?:^|; )pokedex_lang=(en|fr)(?:;|$)/)?.[1] ?? 'fr';
}

/**
 * Keeps the choice of the visitor for a year. Same cookie as src/i18n.php.
 *
 * @param language - "fr" or "en"
 */
function saveLanguage(language) {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `pokedex_lang=${language}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}

/**
 * Writes the texts of the current language in the elements marked data-i18n, data-i18n-html and data-i18n-attr
 * ("aria-label:key placeholder:key"). The HTML is written in French: nothing to do then.
 */
function translatePage() {
  if (LANGUAGE !== 'fr') {
    document.querySelectorAll('[data-i18n]').forEach((element) => {
      element.textContent = t(element.dataset.i18n);
    });

    // Only the texts of lang/*.json, which may hold links, never anything typed by a visitor
    document.querySelectorAll('[data-i18n-html]').forEach((element) => {
      element.innerHTML = t(element.dataset.i18nHtml);
    });
    document.querySelectorAll('[data-i18n-attr]').forEach((element) => {
      for (const pair of element.dataset.i18nAttr.split(' ')) {
        const [attribute, key] = pair.split(':');
        element.setAttribute(attribute, t(key));
      }
    });
  }
  document.querySelectorAll('[data-lang]').forEach((link) => {
    if (link.dataset.lang === LANGUAGE) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  document.documentElement.classList.remove('translating');
}

translatePage();

// The language switch: the page is loaded again, so that the server and the scripts answer in that language
document.querySelectorAll('[data-lang]').forEach((link) => {
  link.addEventListener('click', (event) => {
    // A new tab follows the link itself
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (link.dataset.lang === LANGUAGE) return;
    saveLanguage(link.dataset.lang);
    location.reload();
  });
});

// index.html opened by such a link in a new tab, the PHP pages are redirected by the server before
const askedLanguage = new URLSearchParams(location.search).get('lang');
if (askedLanguage === 'fr' || askedLanguage === 'en') {
  saveLanguage(askedLanguage);
  const address = new URL(location.href);
  address.searchParams.delete('lang');
  location.replace(address);
}

// A page brought back by the back button keeps its old language
window.addEventListener('pageshow', (event) => {
  if (event.persisted && savedLanguage() !== LANGUAGE) location.reload();
});
