"use client";

import { PokemonCard } from "@/components/PokemonCard";
import { useCollection } from "@/hooks/useCollection";
import { useTeam } from "@/hooks/useTeam";
import type { PokemonSummary } from "@/lib/pokemon";
import { cn } from "@/lib/utils";

interface PokemonGridProps {
    pokemon: readonly PokemonSummary[];
    priorityCount?: number;
    className?: string;
}

/**
 * Responsive grid of PokemonCard with the live collection and team state wired in.
 *
 * Two columns on the narrowest phones, three from 380 px, then four, five and six, eight and ten on wide screens. Status is read
 * from the persisted collection and team, and stays empty until the client has hydrated.
 *
 * @param pokemon - Summaries to show, in order, a server component can pass the output of summarize
 * @param priorityCount - How many of the first images load eagerly, 0 by default
 * @param className - Extra classes for the list
 */
export function PokemonGrid({ pokemon, priorityCount = 0, className }: PokemonGridProps) {
    const team = useTeam();
    const collection = useCollection();

    return (
        <ul
            className={cn(
                "enter-list grid grid-cols-2 gap-2.5 min-[380px]:grid-cols-3 md:grid-cols-4 md:gap-3 lg:grid-cols-5 xl:grid-cols-6 min-[110rem]:grid-cols-8 min-[150rem]:grid-cols-10",
                className,
            )}
        >
            {pokemon.map((item, index) => (
                <li key={item.id} className="flex">
                    <PokemonCard
                        pokemon={item}
                        inTeam={team.has(item.id)}
                        status={
                            collection.isCaught(item.id)
                                ? "caught"
                                : collection.isSeen(item.id)
                                  ? "seen"
                                  : "unseen"
                        }
                        priority={index < priorityCount}
                        className="w-full"
                    />
                </li>
            ))}
        </ul>
    );
}
