// Provided: helpers for Tuesday's tests, which call your PHP files like a browser would.

/** GET a page and return its text. */
async function getText(path) {
  const response = await fetch(path, { cache: 'no-store' });
  const text = await response.text();
  rememberCsrf(text);
  return { status: response.status, text, url: response.url };
}

/**
 * The CSRF token of the ★★★★ challenge, if your PHP exposes one: in the "csrf" key of a JSON answer,
 * or in an <input name="csrf"> of a page. The tests then send it back with every POST, like your page does.
 */
let csrfToken = null;

function rememberCsrf(source) {
  const token = typeof source === 'string'
    ? parseHtml(source).querySelector('input[name="csrf"]')?.value
    : source?.csrf;
  if (token) csrfToken = token;
}

/** Builds the body of a POST, with the CSRF token when there is one. */
function formBody(fields) {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.append(key, value);
  if (csrfToken && !('csrf' in fields)) body.append('csrf', csrfToken);
  return body;
}

/** GET or POST a JSON endpoint and return its status and parsed body. */
async function callJson(path, fields) {
  const options = { cache: 'no-store' };
  if (fields) {
    options.method = 'POST';
    options.body = formBody(fields);
  }
  const response = await fetch(path, options);
  const text = await response.text();
  try {
    const body = JSON.parse(text);
    rememberCsrf(body);
    return { status: response.status, body };
  } catch {
    throw new Error(`${path} n'a pas renvoyé du JSON. Ouvre-le dans le navigateur pour lire l'erreur PHP. Début de la réponse : ${text.slice(0, 120)}`);
  }
}

/** Parses an HTML page into a document, to look for elements in it. */
function parseHtml(text) {
  return new DOMParser().parseFromString(text, 'text/html');
}
