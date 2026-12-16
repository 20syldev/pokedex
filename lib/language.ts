import { DEFAULT_LANGUAGE, FRENCH, type Language, LANGUAGES, type Translator } from "./i18n";

// Storage key of the chosen language, a bare "fr" or "en" so the first paint script can read it
export const LANGUAGE_KEY = "pokedex:lang";

// Attribute of the html element that keeps the page unpainted until its language is applied
export const PENDING_ATTRIBUTE = "data-lang-pending";

// Longest wait for the English files before the French page is shown anyway, in milliseconds
const REVEAL_MS = 4000;

// Run in the head before the first paint, so a visitor who chose English never sees French flash
export const LANGUAGE_SCRIPT = `try{if(localStorage.getItem("${LANGUAGE_KEY}")==="en"){var d=document.documentElement;d.lang="en";d.setAttribute("${PENDING_ATTRIBUTE}","");setTimeout(function(){d.removeAttribute("${PENDING_ATTRIBUTE}")},${REVEAL_MS})}}catch(e){}`;

// Choice of this visit, kept in memory when storage is refused
let chosen: Language | null = null;

// Translator being loaded or already loaded, by language
const loading = new Map<Language, Promise<Translator>>();

// Callbacks of the components following the choice
const listeners = new Set<() => void>();

/**
 * Reads the language the visitor chose.
 *
 * @returns The stored language, French when there is none or storage cannot be read
 */
export function readLanguage(): Language {
    if (chosen) return chosen;

    try {
        const stored = window.localStorage.getItem(LANGUAGE_KEY);

        return LANGUAGES.find((lang) => lang === stored) ?? DEFAULT_LANGUAGE;
    } catch {
        return DEFAULT_LANGUAGE;
    }
}

/**
 * Remembers the chosen language and tells the page.
 *
 * @param lang - Language to show
 */
export function chooseLanguage(lang: Language): void {
    chosen = lang;

    try {
        window.localStorage.setItem(LANGUAGE_KEY, lang);
    } catch {
        // Storage refused: the choice lasts for this visit only
    }

    listeners.forEach((listener) => listener());
}

/**
 * Follows the choice, made on this page or in another tab.
 *
 * @param listener - Called after every change
 * @returns The function that stops following
 */
export function subscribeLanguage(listener: () => void): () => void {
    // A choice made in another tab replaces the one kept in memory
    const stored = (event: StorageEvent) => {
        if (event.key !== LANGUAGE_KEY && event.key !== null) return;

        chosen = null;
        listener();
    };

    listeners.add(listener);
    window.addEventListener("storage", stored);

    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", stored);
    };
}

/**
 * Builds the translator of a language, downloading its files the first time.
 *
 * French ships with the pages. The English sentences, names and Pokedex texts are separate files
 * that only an English visit downloads.
 *
 * @param lang - Wanted language
 * @returns The translator, rejected when the files cannot be downloaded
 */
export function loadTranslator(lang: Language): Promise<Translator> {
    if (lang === "fr") return Promise.resolve(FRENCH);

    let found = loading.get(lang);

    if (!found) {
        found = import("./english").then((module) => module.ENGLISH);
        loading.set(lang, found);
        found.catch(() => loading.delete(lang));
    }

    return found;
}

/**
 * Starts the download of the chosen language before React hydrates.
 *
 * The page of an English visit is unpainted while it waits, so its files are asked for as soon as
 * the scripts run instead of after the first render.
 */
export function preloadLanguage(): void {
    if (typeof window === "undefined") return;

    // A failed download is retried and handled by the provider
    loadTranslator(readLanguage()).catch(() => {});
}
