import type { PokemonType, Stats } from "@/types/pokemon";

import { DEFAULT_LANGUAGE, formatCount, FRENCH, type Language, type Translator } from "./i18n";
import type { Multiplier } from "./typechart";

export type StatKey = keyof Stats;

export type StatLabelVariant = "short" | "long";

// Non-breaking space, so a value never wraps away from its unit
const NBSP = " ";

// The six base stats in display order
export const STAT_KEYS: readonly StatKey[] = [
    "hp",
    "attack",
    "defense",
    "specialAttack",
    "specialDefense",
    "speed",
];

/**
 * Formats the national dex number with at least three digits.
 *
 * @param id - National dex number
 * @returns The number prefixed with a hash, for example "#007" or "#1025"
 */
export function formatNumber(id: number): string {
    return `#${String(id).padStart(3, "0")}`;
}

/**
 * Formats a decimal number with a fixed number of digits.
 *
 * @param value - The number to format
 * @param digits - Digits after the separator, 1 by default
 * @param lang - Language of the text, French by default
 * @returns The text, "9,0" in French and "9.0" in English
 */
export function formatDecimal(
    value: number,
    digits = 1,
    lang: Language = DEFAULT_LANGUAGE,
): string {
    const text = value.toFixed(digits);

    return lang === "fr" ? text.replace(".", ",") : text;
}

export { formatCount };

/**
 * Formats a height given in metres.
 *
 * @param metres - Height in metres, as stored in the dataset
 * @param lang - Language of the text, French by default
 * @returns The text with a non-breaking space before the unit, for example "0,5 m"
 */
export function formatHeight(metres: number, lang: Language = DEFAULT_LANGUAGE): string {
    return `${formatDecimal(metres, 1, lang)}${NBSP}m`;
}

/**
 * Formats a weight given in kilograms.
 *
 * @param kilograms - Weight in kilograms, as stored in the dataset
 * @param lang - Language of the text, French by default
 * @returns The text with one decimal, for example "9,0 kg"
 */
export function formatWeight(kilograms: number, lang: Language = DEFAULT_LANGUAGE): string {
    return `${formatDecimal(kilograms, 1, lang)}${NBSP}kg`;
}

/**
 * Returns the name of a type.
 *
 * @param type - Type id
 * @param i18n - Translator, French by default
 * @returns The name, for example "Electrik" with its accent in French
 */
export function typeName(type: PokemonType, i18n: Translator = FRENCH): string {
    return i18n.t(`types.${type}`);
}

/**
 * Returns the label of a base stat.
 *
 * @param key - Stat key
 * @param variant - "short" for compact rows, "long" for headings, "short" by default
 * @param i18n - Translator, French by default
 * @returns The label
 */
export function statLabel(
    key: StatKey,
    variant: StatLabelVariant = "short",
    i18n: Translator = FRENCH,
): string {
    return i18n.t(`stats.${variant}.${key}`);
}

/**
 * Sums the six base stats.
 *
 * @param stats - Base stats of a Pokemon
 * @returns The base stat total
 */
export function statTotal(stats: Stats): number {
    return STAT_KEYS.reduce((sum, key) => sum + stats[key], 0);
}

/**
 * Formats a damage multiplier for display.
 *
 * @param value - Multiplier from the type chart
 * @param lang - Language of the text, French by default
 * @returns The text, for example "x2", "x0,5" (with the multiplication sign) or "0" for an immunity
 */
export function formatMultiplier(value: Multiplier, lang: Language = DEFAULT_LANGUAGE): string {
    const text = lang === "fr" ? String(value).replace(".", ",") : String(value);

    return value === 0 ? "0" : `×${text}`;
}
