import { STAT_KEYS, type StatKey, statLabel, statTotal } from "@/lib/format";
import type { Pokemon } from "@/types/pokemon";

import { FRENCH, type Translator } from "./i18n";

export type CompareEntry = Pick<Pokemon, "id" | "name" | "types" | "stats" | "height" | "weight">;

export type CompareStatKey = StatKey | "total";

export interface CompareRow {
    key: CompareStatKey;
    label: string;
    values: number[];
    best: number[];
}

interface Dimension {
    score: (entry: CompareEntry) => number;
    name: "faster" | "bulkier" | "stronger";
}

// Speed, bulk and offensive power, in the order the verdict reports them
const DIMENSIONS: readonly Dimension[] = [
    { score: (entry) => entry.stats.speed, name: "faster" },
    {
        score: (entry) => entry.stats.hp + entry.stats.defense + entry.stats.specialDefense,
        name: "bulkier",
    },
    { score: (entry) => entry.stats.attack + entry.stats.specialAttack, name: "stronger" },
];

/**
 * Finds the positions holding the highest value.
 *
 * @param values - Numbers to compare, one per Pokemon
 * @returns Every position of the maximum, or none when all values are equal or there are fewer than two
 */
export function bestIndexes(values: readonly number[]): number[] {
    if (values.length < 2) return [];

    const max = Math.max(...values);

    if (values.every((value) => value === max)) return [];

    return values.flatMap((value, index) => (value === max ? [index] : []));
}

/**
 * Builds the stat by stat comparison, six base stats then the total.
 *
 * @param entries - The compared Pokemon, in display order
 * @returns One row per stat with a value per Pokemon and the positions of the best values
 */
export function statRows(
    entries: readonly CompareEntry[],
    i18n: Translator = FRENCH,
): CompareRow[] {
    const rows: CompareRow[] = STAT_KEYS.map((key) => {
        const values = entries.map((entry) => entry.stats[key]);

        return { key, label: statLabel(key, "long", i18n), values, best: bestIndexes(values) };
    });
    const totals = entries.map((entry) => statTotal(entry.stats));

    const label = i18n.t("stats.total");

    rows.push({ key: "total", label, values: totals, best: bestIndexes(totals) });

    return rows;
}

/**
 * Writes the verdict of a comparison: who is faster, bulkier and hits harder.
 *
 * @param entries - Compared Pokemon, their names already in the language of the translator
 * @param i18n - Translator, French by default
 * @returns One sentence, or the request for a second Pokemon
 */
export function compareVerdict(
    entries: readonly CompareEntry[],
    i18n: Translator = FRENCH,
): string {
    if (entries.length < 2) return i18n.t("compare.needTwo");

    const clauses: string[] = [];

    for (const dimension of DIMENSIONS) {
        const winners = bestIndexes(entries.map(dimension.score)).map((i) => entries[i].name);

        if (winners.length === 1) {
            const form = entries.length === 2 ? "Two" : "Many";

            clauses.push(`${winners[0]} ${i18n.t(`compare.${dimension.name}${form}`)}`);
        } else if (winners.length > 1) {
            clauses.push(`${i18n.list(winners)} ${i18n.t(`compare.${dimension.name}Tie`)}`);
        }
    }

    if (clauses.length === 0) return i18n.t("compare.allTied");

    return `${i18n.list(clauses)}.`;
}
