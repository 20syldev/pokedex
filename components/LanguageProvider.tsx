"use client";

import { type ReactNode, useEffect, useState, useSyncExternalStore } from "react";

import { I18nContext } from "@/hooks/useI18n";
import { DEFAULT_LANGUAGE, FRENCH, type Translator } from "@/lib/i18n";
import {
    loadTranslator,
    PENDING_ATTRIBUTE,
    preloadLanguage,
    readLanguage,
    subscribeLanguage,
} from "@/lib/language";

preloadLanguage();

/**
 * Gives the whole page the translator of the chosen language.
 *
 * The page is prerendered in French. A stored English choice is applied after hydration, once the
 * English files are there, and the html element gets its lang attribute at the same moment. Until
 * then the script of the head keeps the page unpainted. If the download fails the page stays in
 * French and is shown.
 *
 * @param children - The whole page
 */
export function LanguageProvider({ children }: Readonly<{ children: ReactNode }>) {
    const wanted = useSyncExternalStore(subscribeLanguage, readLanguage, () => DEFAULT_LANGUAGE);
    const [translator, setTranslator] = useState<Translator>(FRENCH);

    useEffect(() => {
        let current = true;

        loadTranslator(wanted).then(
            (next) => {
                if (current) setTranslator(next);
            },
            () => document.documentElement.removeAttribute(PENDING_ATTRIBUTE),
        );

        return () => {
            current = false;
        };
    }, [wanted]);

    useEffect(() => {
        const root = document.documentElement;

        root.lang = translator.lang;

        // The first pass runs on the French render, before the stored choice is applied
        if (translator.lang === readLanguage()) root.removeAttribute(PENDING_ATTRIBUTE);
    }, [translator, wanted]);

    return <I18nContext.Provider value={translator}>{children}</I18nContext.Provider>;
}
