import { STAT_KEYS, type StatKey, statLabel, statTotal } from "@/lib/format";
import type { Pokemon } from "@/types/pokemon";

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
    two: string;
    many: string;
    tie: string;
}

// Three yardsticks of the one-line verdict: speed, bulk (hp and both defenses) and raw attack power
const DIMENSIONS: readonly Dimension[] = [
    {
        score: (entry) => entry.stats.speed,
        two: "est plus rapide",
        many: "est le plus rapide",
        tie: "sont à égalité en vitesse",
    },
    {
        score: (entry) => entry.stats.hp + entry.stats.defense + entry.stats.specialDefense,
        two: "est plus résistant",
        many: "est le plus résistant",
        tie: "sont à égalité en résistance",
    },
    {
        score: (entry) => entry.stats.attack + entry.stats.specialAttack,
        two: "frappe plus fort",
        many: "frappe le plus fort",
        tie: "sont à égalité en puissance",
    },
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
export function statRows(entries: readonly CompareEntry[]): CompareRow[] {
    const rows: CompareRow[] = STAT_KEYS.map((key) => {
        const values = entries.map((entry) => entry.stats[key]);

        return { key, label: statLabel(key, "long"), values, best: bestIndexes(values) };
    });
    const totals = entries.map((entry) => statTotal(entry.stats));

    rows.push({ key: "total", label: "Total", values: totals, best: bestIndexes(totals) });

    return rows;
}

/**
 * Joins names in a French sentence: "A", "A et B", "A, B et C".
 *
 * @param names - Names to join
 * @returns The enumeration
 */
function joinNames(names: readonly string[]): string {
    if (names.length <= 1) return names.join("");

    return `${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}`;
}

/**
 * Writes the one-line French verdict of a comparison.
 *
 * Compares speed, bulk and attack power. A dimension where every Pokemon is level is skipped, and
 * when everything is level the verdict says so.
 *
 * @param entries - The compared Pokemon, in display order
 * @returns A sentence such as "Dracaufeu est plus rapide, Tortank est plus resistant et Dracaufeu frappe plus fort."
 */
export function compareVerdict(entries: readonly CompareEntry[]): string {
    if (entries.length < 2) return "Choisissez au moins deux Pokémon pour les comparer.";

    const clauses: string[] = [];

    for (const dimension of DIMENSIONS) {
        const winners = bestIndexes(entries.map(dimension.score)).map((i) => entries[i].name);

        if (winners.length === 1) {
            clauses.push(`${winners[0]} ${entries.length === 2 ? dimension.two : dimension.many}`);
        } else if (winners.length > 1) {
            clauses.push(`${joinNames(winners)} ${dimension.tie}`);
        }
    }

    if (clauses.length === 0)
        return "Ces Pokémon sont à égalité en vitesse, en résistance et en puissance.";

    const sentence =
        clauses.length === 1
            ? clauses[0]
            : `${clauses.slice(0, -1).join(", ")} et ${clauses[clauses.length - 1]}`;

    return `${sentence}.`;
}
