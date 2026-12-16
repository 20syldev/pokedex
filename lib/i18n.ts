import { createElement, Fragment, type ReactNode } from "react";

import fr from "@/i18n/fr.json";
import type { EnglishPokemon, Pokemon } from "@/types/pokemon";

import { frenchSpacing } from "./typography";

export type Language = "fr" | "en";

export interface Plural {
    one: string;
    other: string;
}

export type Messages = typeof fr;

type Paths<T, P extends string = ""> = {
    [K in keyof T & string]: T[K] extends string | Plural ? `${P}${K}` : Paths<T[K], `${P}${K}.`>;
}[keyof T & string];

export type MessageKey = Paths<Messages>;

export type Values = Record<string, string | number>;

export interface Message {
    key: MessageKey;
    values?: Values;
}

export type Sentence = (i18n: Translator) => string;

export interface EnglishTexts {
    pokemon: readonly EnglishPokemon[];
    triggers: Readonly<Record<string, string>>;
}

export interface Named {
    id: number;
    name: string;
    alias?: string;
}

export interface Translator {
    lang: Language;
    t: (key: MessageKey, values?: Values) => string;
    rich: (key: MessageKey, nodes: Record<string, ReactNode>) => ReactNode[];
    has: (key: string) => boolean;
    list: (items: readonly string[]) => string;
    name: (entry: Named) => string;
    localize: <T extends Named>(entries: readonly T[]) => readonly T[];
    pokemon: (entry: Pokemon) => Pokemon;
    texts: EnglishTexts | null;
}

// Language of the server render and of new visitors
export const DEFAULT_LANGUAGE: Language = "fr";

// Every language the site speaks, in the order of the switch
export const LANGUAGES: readonly Language[] = ["fr", "en"];

// Non-breaking space, the French digit grouping
const NBSP = "\u00a0";

/**
 * Formats an integer with the digit grouping of a language.
 *
 * @param value - Integer to format
 * @param lang - Language of the text, French by default
 * @returns The text, "1 025" with a non-breaking space in French and "1,025" in English
 */
export function formatCount(value: number, lang: Language = DEFAULT_LANGUAGE): string {
    const separator = lang === "fr" ? NBSP : ",";

    return String(Math.trunc(value)).replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/**
 * Looks a dotted key up in a dictionary.
 *
 * @param messages - Dictionary of one language
 * @param key - Dotted path, such as "nav.team"
 * @returns The sentence, the plural pair or the branch found there, undefined when there is none
 */
function lookup(messages: unknown, key: string): unknown {
    return key
        .split(".")
        .reduce<unknown>(
            (node, part) =>
                typeof node === "object" && node !== null
                    ? (node as Record<string, unknown>)[part]
                    : undefined,
            messages,
        );
}

/**
 * Builds everything a page needs to speak one language.
 *
 * A sentence with a plural pair picks its form from the "count" value. Numbers are written with the
 * digit grouping of the language, except a dex number "id". Text values are written as given.
 * French sentences get non-breaking spaces around their punctuation. An English list of Pokemon
 * keeps the French name of each as its alias, so that a search finds both. A key that cannot be
 * found comes back as itself, which the dictionary test makes impossible in practice.
 *
 * @param lang - Language of the dictionary
 * @param messages - Sentences of that language, shaped like the French ones
 * @param texts - Names and Pokedex texts overlaid on the French dataset, null for French
 * @returns The translator
 */
export function createTranslator(
    lang: Language,
    messages: Messages,
    texts: EnglishTexts | null = null,
): Translator {
    const rules = new Intl.PluralRules(lang);
    const cache = new WeakMap<readonly Named[], readonly Named[]>();

    // Finds the sentence of a key, choosing the plural form of the count
    const pick = (key: string, count?: string | number): string => {
        const found = lookup(messages, key);

        if (typeof found === "string") return found;

        const pair = found as Plural | undefined;

        if (!pair) return key;

        return rules.select(Number(count)) === "one" ? pair.one : pair.other;
    };

    const template = (key: string, count?: string | number): string =>
        lang === "fr" ? frenchSpacing(pick(key, count)) : pick(key, count);

    const t = (key: MessageKey, values: Values = {}): string =>
        template(key, values.count).replace(/\{(\w+)\}/g, (match, name: string) => {
            const value = values[name];

            if (value === undefined) return match;

            const grouped = name === "count" || (typeof value === "number" && name !== "id");

            return grouped ? formatCount(Number(value), lang) : String(value);
        });

    const rich = (key: MessageKey, nodes: Record<string, ReactNode>): ReactNode[] =>
        template(key)
            .split(/\{(\w+)\}/)
            .map((part, index) =>
                createElement(Fragment, { key: index }, index % 2 === 1 ? nodes[part] : part),
            );

    const name = (entry: Named): string => texts?.pokemon[entry.id - 1]?.[0] ?? entry.name;

    const localize = <T extends Named>(entries: readonly T[]): readonly T[] => {
        if (!texts) return entries;

        let found = cache.get(entries) as readonly T[] | undefined;

        if (!found) {
            found = entries.map((entry) => ({ ...entry, name: name(entry), alias: entry.name }));
            cache.set(entries, found);
        }

        return found;
    };

    const pokemon = (entry: Pokemon): Pokemon => {
        const text = texts?.pokemon[entry.id - 1];

        if (!text) return entry;

        const [english, genus, flavor, abilities] = text;

        return {
            ...entry,
            name: english,
            genus,
            genusLang: undefined,
            flavor,
            flavorLang: undefined,
            abilities: entry.abilities.map((ability, index) => ({
                ...ability,
                name: abilities[index] ?? ability.name,
            })),
        };
    };

    return {
        lang,
        t,
        rich,
        has: (key) => lookup(messages, key) !== undefined,
        list: (items) => {
            if (items.length <= 1) return items.join("");

            const last = items[items.length - 1];

            return t("common.and", { first: items.slice(0, -1).join(", "), last: last! });
        },
        name,
        localize,
        pokemon,
        texts,
    };
}

// Translator of the server render, and the default of every pure function that writes text
export const FRENCH: Translator = createTranslator("fr", fr);
