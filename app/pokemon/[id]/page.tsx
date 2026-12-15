import { GitCompareArrows } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Evolutions } from "@/components/detail/Evolutions";
import { Facts } from "@/components/detail/Facts";
import { Hero } from "@/components/detail/Hero";
import { Matchups } from "@/components/detail/Matchups";
import { Section } from "@/components/detail/Section";
import { SeenMarker } from "@/components/detail/SeenMarker";
import { TeamBar } from "@/components/detail/TeamBar";
import { PageShell } from "@/components/PageShell";
import { StatList } from "@/components/StatList";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import { getAll, getById, summarize } from "@/lib/pokemon";

interface PokemonPageProps {
    params: Promise<{ id: string }>;
}

export const dynamicParams = false;

/**
 * Lists the ids to pre-render: one static page per Pokemon of the dataset.
 *
 * @returns One params object per Pokemon, with the id as a string
 */
export function generateStaticParams() {
    return getAll().map((pokemon) => ({ id: String(pokemon.id) }));
}

/**
 * Builds the title and description of a detail page from the Pokemon data.
 *
 * @param props - Page props, only the route params are read
 * @returns Title "Name #007" and the Pokedex entry as description, empty when the id is unknown
 */
export async function generateMetadata({ params }: PokemonPageProps): Promise<Metadata> {
    const pokemon = getById(Number((await params).id));

    if (!pokemon) return {};

    return {
        title: `${pokemon.name} ${formatNumber(pokemon.id)}`,
        description: pokemon.flavor,
    };
}

/**
 * Pokemon detail page: colored hero, facts, Pokedex entry, stats, matchups, evolutions and team action.
 *
 * Everything is rendered at build time from the dataset; only the seen marker and the team bar are
 * client components and receive an id and a name. The page body is wrapped in the primary type so
 * the section headings take its text color. The team bar is the last child of the page grid: it is
 * sticky, so it stays above the tab bar from the first screen and rests below the content at the end.
 * Unknown ids end in the not found page.
 *
 * @param props - Page props, only the route params are read
 */
export default async function PokemonPage({ params }: PokemonPageProps) {
    const pokemon = getById(Number((await params).id));

    if (!pokemon) notFound();

    const { id, name, types } = pokemon;
    const previous = getById(id - 1);
    const next = getById(id + 1);

    return (
        <PageShell title={name} hideTitle>
            <SeenMarker id={id} />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-8">
                <Hero
                    pokemon={pokemon}
                    previous={previous ? summarize(previous) : undefined}
                    next={next ? summarize(next) : undefined}
                    className="lg:row-span-2 lg:sticky lg:top-4"
                />
                <div className="grid gap-6 lg:col-start-2 lg:row-start-1">
                    <div data-type={types[0]} className="grid gap-7">
                        <Facts pokemon={pokemon} />
                        <Section title="Entrée du Pokédex">
                            <p
                                lang={pokemon.flavorLang}
                                className="rounded-2xl border-2 border-l-8 border-type bg-card p-4 leading-relaxed"
                            >
                                {pokemon.flavor}
                            </p>
                        </Section>
                        <Section title="Statistiques de base">
                            <div className="rounded-2xl border-2 bg-card p-4">
                                <StatList stats={pokemon.stats} type={types[0]} />
                            </div>
                        </Section>
                        <Matchups types={types} />
                        <Evolutions pokemonId={id} />
                        <Button asChild variant="outline" size="lg">
                            <Link
                                href={{ pathname: "/comparer", query: { a: id } }}
                                className="scroll-mb-28"
                            >
                                <GitCompareArrows aria-hidden="true" />
                                Comparer avec…
                                <span className="sr-only">
                                    {" "}
                                    un autre Pokémon, à partir de {name}
                                </span>
                            </Link>
                        </Button>
                    </div>
                </div>
                <TeamBar id={id} name={name} />
            </div>
        </PageShell>
    );
}
