import { Section } from "@/components/detail/Section";
import { TypeBadge } from "@/components/TypeBadge";
import { formatHeight, formatWeight } from "@/lib/format";
import { GENERATIONS } from "@/lib/listQuery";
import type { Pokemon } from "@/types/pokemon";

interface FactsProps {
    pokemon: Pokemon;
}

/**
 * Describes the special status of a Pokemon in words.
 *
 * @param pokemon - Full record
 * @returns Labels such as "Legendaire", "Fabuleux" or "Bebe", empty for an ordinary Pokemon
 */
function statusLabels(pokemon: Pokemon): string[] {
    const labels: string[] = [];

    if (pokemon.isLegendary) labels.push("Légendaire");
    if (pokemon.isMythical) labels.push("Fabuleux");
    if (pokemon.isBaby) labels.push("Bébé");

    return labels;
}

/**
 * Types and key facts of a Pokemon: weight, height, abilities, generation and special status.
 *
 * Types are badges with their French name as text. The facts are a description list inside a
 * rounded table look, one cell per fact, abilities in a nested list where a hidden one carries
 * the word "cachee" in text (not only a style).
 *
 * @param pokemon - Full record of the Pokemon
 */
export function Facts({ pokemon }: FactsProps) {
    const region = GENERATIONS.find((entry) => entry.id === pokemon.generation)?.region;
    const labels = statusLabels(pokemon);

    return (
        <Section title="À propos">
            <div className="grid gap-3">
                <ul aria-label="Types" className="flex flex-wrap justify-center gap-2">
                    {pokemon.types.map((type) => (
                        <li key={type}>
                            <TypeBadge type={type} size="lg" />
                        </li>
                    ))}
                </ul>
                <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border-2 bg-card text-center sm:grid-cols-3">
                    <div className="grid content-center gap-0.5 border-r-2 p-3">
                        <dd className="text-xl font-extrabold max-[14rem]:text-sm">
                            {formatWeight(pokemon.weight)}
                        </dd>
                        <dt className="text-sm font-semibold text-muted-foreground">Poids</dt>
                    </div>
                    <div className="grid content-center gap-0.5 p-3 sm:border-r-2">
                        <dd className="text-xl font-extrabold max-[14rem]:text-sm">
                            {formatHeight(pokemon.height)}
                        </dd>
                        <dt className="text-sm font-semibold text-muted-foreground">Taille</dt>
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
                                                (cachée)
                                            </span>
                                        ) : null}
                                    </li>
                                ))}
                            </ul>
                        </dd>
                        <dt className="text-sm font-semibold text-muted-foreground">Capacités</dt>
                    </div>
                </dl>
                <ul className="flex flex-wrap justify-center gap-2 text-sm font-semibold">
                    <li className="inline-flex min-h-8 items-center rounded-full border-2 px-3">
                        Génération {pokemon.generation}, {region}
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
