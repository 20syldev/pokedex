"use client";

import { Section } from "@/components/detail/Section";
import { TypeBadge } from "@/components/TypeBadge";
import { useI18n } from "@/hooks/useI18n";
import { formatMultiplier } from "@/lib/format";
import type { MessageKey, Translator } from "@/lib/i18n";
import { type Multiplier, MULTIPLIER_ORDER, weaknesses } from "@/lib/typechart";
import type { PokemonType } from "@/types/pokemon";

interface MatchupsProps {
    types: readonly PokemonType[];
}

// Plain-language name of each damage multiplier, shown before the number
const MATCHUP_LABELS: Record<Multiplier, MessageKey> = {
    4: "matchups.quadruple",
    2: "matchups.double",
    1: "matchups.normal",
    0.5: "matchups.half",
    0.25: "matchups.quarter",
    0: "matchups.immune",
};

/**
 * Describes one damage multiplier in a heading, words first and the number as text.
 *
 * @param value - Multiplier of the group
 * @param i18n - Translator of the language on screen
 * @returns For example "Weak, damage x2" or "Immune, no damage"
 */
function matchupHeading(value: Multiplier, i18n: Translator): string {
    const label = i18n.t(MATCHUP_LABELS[value]);

    return value === 0
        ? i18n.t("matchups.headingNone", { label })
        : i18n.t("matchups.heading", { label, multiplier: formatMultiplier(value, i18n.lang) });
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
    const i18n = useI18n();
    const groups = weaknesses(types);
    const shown = MULTIPLIER_ORDER.filter((value) => value !== 1 && groups[value].length > 0);

    return (
        <Section title={i18n.t("matchups.title")}>
            <p className="px-1 text-sm text-muted-foreground">{i18n.t("matchups.intro")}</p>
            <dl className="grid gap-2.5">
                {shown.map((value) => (
                    <div
                        key={value}
                        data-multiplier={value}
                        className="grid gap-2 rounded-2xl border-2 bg-card p-3"
                    >
                        <dt className="text-sm font-bold">{matchupHeading(value, i18n)}</dt>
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
                {i18n.t("matchups.rest", { count: groups[1].length })}
            </p>
        </Section>
    );
}
