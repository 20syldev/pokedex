"use client";

import { Section } from "@/components/detail/Section";
import { TypeBadge } from "@/components/TypeBadge";
import { useI18n } from "@/hooks/useI18n";
import { formatHeight, formatWeight } from "@/lib/format";
import type { Translator } from "@/lib/i18n";
import type { Pokemon } from "@/types/pokemon";

interface FactsProps {
    pokemon: Pokemon;
}

/**
 * Describes the special status of a Pokemon in words.
 *
 * @param pokemon - Full record
 * @param i18n - Translator of the language on screen
 * @returns Labels such as "Legendary", "Mythical" or "Baby", empty for an ordinary Pokemon
 */
function statusLabels(pokemon: Pokemon, i18n: Translator): string[] {
    const labels: string[] = [];

    if (pokemon.isLegendary) labels.push(i18n.t("detail.legendary"));
    if (pokemon.isMythical) labels.push(i18n.t("detail.mythical"));
    if (pokemon.isBaby) labels.push(i18n.t("detail.baby"));

    return labels;
}

/**
 * Types and key facts of a Pokemon: weight, height, abilities, generation and special status.
 *
 * Types are badges with their name as text. The facts are a description list inside a
 * rounded table look, one cell per fact, abilities in a nested list where a hidden one carries
 * a word saying so in text (not only a style).
 *
 * @param pokemon - Full record of the Pokemon
 */
export function Facts({ pokemon: record }: FactsProps) {
    const i18n = useI18n();
    const pokemon = i18n.pokemon(record);
    const labels = statusLabels(pokemon, i18n);

    return (
        <Section title={i18n.t("detail.about")}>
            <div className="grid gap-3">
                <ul
                    aria-label={i18n.t("detail.types")}
                    className="flex flex-wrap justify-center gap-2"
                >
                    {pokemon.types.map((type) => (
                        <li key={type}>
                            <TypeBadge type={type} size="lg" />
                        </li>
                    ))}
                </ul>
                <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border-2 bg-card text-center sm:grid-cols-3">
                    <div className="grid content-center gap-0.5 border-r-2 p-3">
                        <dd className="text-xl font-extrabold max-[14rem]:text-sm">
                            {formatWeight(pokemon.weight, i18n.lang)}
                        </dd>
                        <dt className="text-sm font-semibold text-muted-foreground">
                            {i18n.t("detail.weight")}
                        </dt>
                    </div>
                    <div className="grid content-center gap-0.5 p-3 sm:border-r-2">
                        <dd className="text-xl font-extrabold max-[14rem]:text-sm">
                            {formatHeight(pokemon.height, i18n.lang)}
                        </dd>
                        <dt className="text-sm font-semibold text-muted-foreground">
                            {i18n.t("detail.height")}
                        </dt>
                    </div>
                    <div className="col-span-2 grid content-center gap-1 border-t-2 p-3 sm:col-span-1 sm:border-t-0">
                        <dd>
                            <ul className="grid gap-0.5 font-bold">
                                {pokemon.abilities.map((ability) => (
                                    <li key={ability.name}>
                                        {ability.name}
                                        {ability.hidden ? (
                                            <span className="font-medium text-muted-foreground">
                                                {" "}
                                                {i18n.t("detail.hidden")}
                                            </span>
                                        ) : null}
                                    </li>
                                ))}
                            </ul>
                        </dd>
                        <dt className="text-sm font-semibold text-muted-foreground">
                            {i18n.t("detail.abilities")}
                        </dt>
                    </div>
                </dl>
                <ul className="flex flex-wrap justify-center gap-2 text-sm font-semibold">
                    <li className="inline-flex min-h-8 items-center rounded-full border-2 px-3">
                        {i18n.t("detail.generation", {
                            id: pokemon.generation,
                            region: i18n.t(`regions.${pokemon.generation}`),
                        })}
                    </li>
                    {labels.map((label) => (
                        <li
                            key={label}
                            className="inline-flex min-h-8 items-center rounded-full border-2 border-foreground bg-secondary px-3"
                        >
                            {label}
                        </li>
                    ))}
                </ul>
            </div>
        </Section>
    );
}
