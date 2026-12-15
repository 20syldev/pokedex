import { Section } from "@/components/detail/Section";
import { TypeBadge } from "@/components/TypeBadge";
import { formatMultiplier } from "@/lib/format";
import { type Multiplier, MULTIPLIER_ORDER, weaknesses } from "@/lib/typechart";
import type { PokemonType } from "@/types/pokemon";

interface MatchupsProps {
    types: readonly PokemonType[];
}

// Plain-language name of each damage multiplier, shown before the number
const MATCHUP_LABELS: Record<Multiplier, string> = {
    4: "Très faible",
    2: "Faible",
    1: "Dégâts normaux",
    0.5: "Résiste",
    0.25: "Résiste fortement",
    0: "Immunisé",
};

/**
 * Describes one damage multiplier in a heading, words first and the number as text.
 *
 * @param value - Multiplier of the group
 * @returns For example "Faible, degats x2" or "Immunise, aucun degat"
 */
function matchupHeading(value: Multiplier): string {
    return value === 0
        ? `${MATCHUP_LABELS[value]}, aucun dégât`
        : `${MATCHUP_LABELS[value]}, dégâts ${formatMultiplier(value)}`;
}

/**
 * Defensive profile of a Pokemon: which attacking types hurt it, resist or cannot touch it.
 *
 * Groups are ordered from the worst weakness to the immunity and each carries the multiplier as
 * words and as a number, so the meaning never depends on color. Types dealing normal damage are
 * summed up in one sentence. The data comes from the generation 6 type chart of lib/typechart.
 *
 * @param types - One or two defending types of the Pokemon
 */
export function Matchups({ types }: MatchupsProps) {
    const groups = weaknesses(types);
    const shown = MULTIPLIER_ORDER.filter((value) => value !== 1 && groups[value].length > 0);

    return (
        <Section title="Faiblesses et résistances">
            <p className="px-1 text-sm text-muted-foreground">
                Multiplicateur des dégâts reçus, selon le type de l’attaque.
            </p>
            <dl className="grid gap-2.5">
                {shown.map((value) => (
                    <div
                        key={value}
                        data-multiplier={value}
                        className="grid gap-2 rounded-2xl border-2 bg-card p-3"
                    >
                        <dt className="text-sm font-bold">{matchupHeading(value)}</dt>
                        <dd>
                            <ul className="flex flex-wrap gap-2">
                                {groups[value].map((type) => (
                                    <li key={type}>
                                        <TypeBadge type={type} size="lg" />
                                    </li>
                                ))}
                            </ul>
                        </dd>
                    </div>
                ))}
            </dl>
            <p className="px-1 text-sm text-muted-foreground">
                Les {groups[1].length} autres types infligent des dégâts normaux (×1).
            </p>
        </Section>
    );
}
