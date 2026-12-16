import { ArrowRight, CircleDot } from "lucide-react";
import Link from "next/link";

import { Section } from "@/components/detail/Section";
import { PokemonImage } from "@/components/PokemonImage";
import { getChainOf } from "@/lib/evolution";
import { formatNumber } from "@/lib/format";
import { getById } from "@/lib/pokemon";
import { cn } from "@/lib/utils";
import type { EvolutionNode } from "@/types/pokemon";

interface EvolutionsProps {
    pokemonId: number;
}

interface BranchProps {
    node: EvolutionNode;
    currentId: number;
}

/**
 * One stage of the evolution tree: a link to the Pokemon and, below it, the stages it leads to.
 *
 * The stage is a 64 px tall link with the sprite, the name, the number and, for evolved stages,
 * the French trigger (level, stone, happiness...) as text. The current Pokemon is marked with
 * aria-current="page", a thicker border and the word "Actuel", so it is told apart without color.
 * Children sit in a nested list with a rail on the left, which reads as a tree and keeps one
 * column on a 320 px screen.
 *
 * @param node - Tree node to draw
 * @param currentId - National dex number of the page being shown
 */
function Branch({ node, currentId }: BranchProps) {
    const pokemon = getById(node.id);

    if (!pokemon) return null;

    const current = node.id === currentId;

    return (
        <li className="grid gap-2">
            <Link
                href={`/pokemon/${pokemon.id}/`}
                aria-current={current ? "page" : undefined}
                className={cn(
                    "press group scroll-mb-28 flex min-h-16 flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border-2 bg-card p-2 pr-3 hover:border-type-text hover:bg-secondary active:bg-secondary-press",
                    current && "border-foreground bg-secondary",
                )}
            >
                <PokemonImage
                    id={pokemon.id}
                    name={pokemon.name}
                    variant="sprite"
                    decorative
                    className="size-14 transition-[scale] group-hover:zoom-art group-focus-visible:zoom-art"
                />
                <span className="grid min-w-20 flex-1 leading-tight [overflow-wrap:anywhere]">
                    <span className="font-bold">{pokemon.name}</span>
                    <span className="text-xs font-semibold text-muted-foreground">
                        {formatNumber(pokemon.id)}
                    </span>
                    {node.trigger ? (
                        <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-type-text">
                            <ArrowRight aria-hidden="true" className="size-3.5" />
                            {node.trigger}
                        </span>
                    ) : null}
                </span>
                {current ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border-2 border-foreground px-2.5 py-0.5 text-xs font-bold">
                        <CircleDot aria-hidden="true" className="size-3.5" />
                        Actuel
                    </span>
                ) : null}
            </Link>
            {node.children.length > 0 ? (
                <ul className="ml-2 grid gap-2 border-l-4 border-border pl-2 min-[400px]:ml-6 min-[400px]:pl-4">
                    {node.children.map((child) => (
                        <Branch key={child.id} node={child} currentId={currentId} />
                    ))}
                </ul>
            ) : null}
        </li>
    );
}

/**
 * Evolution chain of a Pokemon as nested lists, each stage a link to its own page.
 *
 * A Pokemon without evolution gets a sentence instead of a lonely card. The chain data is
 * resolved at build time, so this server component adds nothing to the client bundle.
 *
 * @param pokemonId - National dex number of the page being shown
 */
export function Evolutions({ pokemonId }: EvolutionsProps) {
    const chain = getChainOf(pokemonId);
    const single = !chain || chain.chain.children.length === 0;

    return (
        <Section title="Évolutions">
            {single ? (
                <p className="rounded-2xl border-2 border-dashed bg-card p-4 text-sm font-semibold">
                    Ce Pokémon n’a pas d’évolution.
                </p>
            ) : (
                <ul aria-label="Chaîne d’évolution" className="grid gap-2">
                    <Branch node={chain.chain} currentId={pokemonId} />
                </ul>
            )}
        </Section>
    );
}
