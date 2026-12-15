import typesData from "@/data/types.json";
import type { PokemonType, Stats, TypeNames } from "@/types/pokemon";

import type { Multiplier } from "./typechart";

export type StatKey = keyof Stats;

export type StatLabelVariant = "short" | "long";

// Non-breaking space, so a value never wraps away from its unit
const NBSP = " ";

// French names of the 18 types, straight from the dataset
const TYPE_NAMES = typesData as TypeNames;

// The six base stats in display order
export const STAT_KEYS: readonly StatKey[] = [
    "hp",
    "attack",
    "defense",
    "specialAttack",
    "specialDefense",
    "speed",
];

// Short labels fit a 320 px row, long labels are for headings and accessible names
const STAT_LABELS: Record<StatLabelVariant, Record<StatKey, string>> = {
    short: {
        hp: "PV",
        attack: "Attaque",
        defense: "Défense",
        specialAttack: "Att. spé.",
        specialDefense: "Déf. spé.",
        speed: "Vitesse",
    },
    long: {
        hp: "Points de vie",
        attack: "Attaque",
        defense: "Défense",
        specialAttack: "Attaque spéciale",
        specialDefense: "Défense spéciale",
        speed: "Vitesse",
    },
};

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
 * Formats a decimal number with a French comma and a fixed number of digits.
 *
 * @param value - The number to format
 * @param digits - Digits after the comma, 1 by default
 * @returns The text, for example "9,0"
 */
export function formatDecimal(value: number, digits = 1): string {
    return value.toFixed(digits).replace(".", ",");
}

/**
 * Formats an integer with French digit grouping.
 *
 * @param value - Integer to format
 * @returns The text with a non-breaking space between thousands, for example "1 025"
 */
export function formatCount(value: number): string {
    return String(Math.trunc(value)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

/**
 * Formats a height given in metres.
 *
 * @param metres - Height in metres, as stored in the dataset
 * @returns The text with a comma and a non-breaking space, for example "0,5 m"
 */
export function formatHeight(metres: number): string {
    return `${formatDecimal(metres)}${NBSP}m`;
}

/**
 * Formats a weight given in kilograms.
 *
 * @param kilograms - Weight in kilograms, as stored in the dataset
 * @returns The text with one decimal, for example "9,0 kg"
 */
export function formatWeight(kilograms: number): string {
    return `${formatDecimal(kilograms)}${NBSP}kg`;
}

/**
 * Returns the French name of a type.
 *
 * @param type - Type id
 * @returns The French name, for example "Electrik" with its accent
 */
export function typeName(type: PokemonType): string {
    return TYPE_NAMES[type];
}

/**
 * Returns the label of a base stat.
 *
 * @param key - Stat key
 * @param variant - "short" for compact rows, "long" for headings, "short" by default
 * @returns The French label
 */
export function statLabel(key: StatKey, variant: StatLabelVariant = "short"): string {
    return STAT_LABELS[variant][key];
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
 * @returns The text, for example "x2", "x0,5" (with the multiplication sign) or "0" for an immunity
 */
export function formatMultiplier(value: Multiplier): string {
    return value === 0 ? "0" : `×${String(value).replace(".", ",")}`;
}
