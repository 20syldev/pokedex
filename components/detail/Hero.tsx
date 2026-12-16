import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { PokemonImage } from "@/components/PokemonImage";
import { formatNumber } from "@/lib/format";
import type { PokemonSummary } from "@/lib/pokemon";
import { cn } from "@/lib/utils";
import type { Pokemon } from "@/types/pokemon";

interface HeroProps {
    pokemon: Pokemon;
    previous?: PokemonSummary;
    next?: PokemonSummary;
    className?: string;
}

interface NeighbourProps {
    pokemon?: PokemonSummary;
    direction: "previous" | "next";
}

/**
 * Link to the previous or next Pokemon, a 56 px tall pill with the number and the name.
 *
 * The visible number and name are the accessible name, prefixed by a hidden word telling the
 * direction. An empty cell keeps the other link on its side when there is no neighbour.
 *
 * @param pokemon - Neighbour to link to, undefined at the ends of the dex
 * @param direction - "previous" puts the chevron first, "next" last
 */
function Neighbour({ pokemon, direction }: NeighbourProps) {
    if (!pokemon) return <span aria-hidden="true" />;

    const isPrevious = direction === "previous";

    return (
        <Link
            href={`/pokemon/${pokemon.id}/`}
            rel={isPrevious ? "prev" : "next"}
            className={cn(
                "press group flex min-h-14 min-w-0 items-center gap-1.5 rounded-full border-2 border-on-type/70 bg-on-type/15 py-1.5 hover:border-on-type hover:bg-on-type/25 active:bg-on-type/35",
                isPrevious ? "justify-start pr-3 pl-2" : "flex-row-reverse justify-start pr-2 pl-3",
            )}
        >
            {isPrevious ? (
                <ChevronLeft
                    aria-hidden="true"
                    className="size-6 shrink-0 transition-[translate] group-hover:nudge-left group-focus-visible:nudge-left"
                />
            ) : (
                <ChevronRight
                    aria-hidden="true"
                    className="size-6 shrink-0 transition-[translate] group-hover:nudge-right group-focus-visible:nudge-right"
                />
            )}
            <span className={cn("grid min-w-0 leading-tight", !isPrevious && "text-right")}>
                <span className="sr-only">{isPrevious ? "Précédent : " : "Suivant : "}</span>
                <span className="text-sm font-extrabold">{formatNumber(pokemon.id)}</span>
                <span className="text-xs font-semibold [overflow-wrap:anywhere]">
                    {pokemon.name}
                </span>
            </span>
        </Link>
    );
}

/**
 * Colored top of the detail page: back link, number, name, category, artwork and neighbours.
 *
 * The gradient and the text pair come from the primary type tokens (dex-hero), so contrast holds
 * for every type in both themes. The name is drawn here and hidden from assistive technology
 * because the page already exposes it as the h1. Decorative circles echo a Poke Ball.
 *
 * @param pokemon - Full record of the Pokemon
 * @param previous - Summary of the previous Pokemon in dex order, if any
 * @param next - Summary of the next Pokemon in dex order, if any
 * @param className - Extra classes for the hero, used to make it sticky beside the details on large screens
 */
export function Hero({ pokemon, previous, next, className }: HeroProps) {
    return (
        <div
            data-type={pokemon.types[0]}
            className={cn(
                "dex-hero focus-on-type relative grid gap-3 overflow-hidden rounded-3xl px-4 pt-4 pb-4",
                className,
            )}
        >
            <span
                aria-hidden="true"
                className="absolute -top-16 -right-16 size-64 rounded-full border-28 border-on-type/10"
            />
            <span
                aria-hidden="true"
                className="absolute top-12 right-1 size-12 rounded-full border-8 border-on-type/10"
            />

            <div className="relative flex items-center justify-between gap-3">
                <Link
                    href="/"
                    className="press group -ml-1.5 grid size-11 place-items-center rounded-lg hover:bg-on-type/20 active:bg-on-type/35"
                >
                    <ArrowLeft
                        aria-hidden="true"
                        className="size-7 transition-[scale] group-hover:zoom-art group-focus-visible:zoom-art"
                    />
                    <span className="sr-only">Retour au Pokédex</span>
                </Link>
                <p className="inline-flex min-h-8 items-center rounded-full border-2 border-on-type/70 bg-on-type/15 px-3 text-base font-extrabold tabular-nums">
                    {formatNumber(pokemon.id)}
                </p>
            </div>

            <div className="relative px-1">
                <p
                    aria-hidden="true"
                    className="font-heading text-4xl leading-tight font-extrabold [overflow-wrap:anywhere] max-[14rem]:text-xl"
                >
                    {pokemon.name}
                </p>
                <p lang={pokemon.genusLang} className="text-sm font-semibold">
                    {pokemon.genus}
                </p>
            </div>

            <div className="relative grid justify-items-center">
                <PokemonImage
                    id={pokemon.id}
                    name={pokemon.name}
                    priority
                    className="size-56 animate-in drop-shadow-2xl duration-200 zoom-in-90 min-[400px]:size-64 lg:size-72"
                />
            </div>

            <nav
                aria-label="Pokémon précédent et suivant"
                className="relative grid grid-cols-2 gap-3 max-[22rem]:grid-cols-1"
            >
                <Neighbour pokemon={previous} direction="previous" />
                <Neighbour pokemon={next} direction="next" />
            </nav>
        </div>
    );
}
