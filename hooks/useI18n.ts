"use client";

import { createContext, useContext } from "react";

import { FRENCH, type Translator } from "@/lib/i18n";

// Translator of the page, provided by LanguageProvider
export const I18nContext = createContext<Translator>(FRENCH);

/**
 * Gives the translator of the language on screen.
 *
 * The server render and hydration always speak French, then the page is drawn again in the chosen
 * language, so nothing differs from the static HTML while React attaches to it.
 *
 * @returns The translator, with t(key, values) and the localised Pokemon texts
 */
export function useI18n(): Translator {
    return useContext(I18nContext);
}
