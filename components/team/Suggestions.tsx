"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { toast } from "sonner";

import { PokemonImage } from "@/components/PokemonImage";
import { TypeBadge } from "@/components/TypeBadge";
import { Button } from "@/components/ui/button";
import { useTeam } from "@/hooks/useTeam";
import { listTypes, suggestPatches, type TeamMember } from "@/lib/coverage";
import { formatNumber } from "@/lib/format";
import { getAll } from "@/lib/pokemon";

interface SuggestionsProps {
    members: readonly TeamMember[];
}

/**
 * Up to three Pokemon that best patch the biggest weakness of the team, each with a one-tap add.
 *
 * Legendary Pokemon are left out. The reason is written out ("Resiste a Eau, Sol"), and the name
 * links to the detail page. When the team is full the add buttons give way to a note, since a
 * seventh member does not exist. Adding announces itself with a toast carrying an undo action.
 *
 * @param members - The current team
 */
export function Suggestions({ members }: SuggestionsProps) {
    const team = useTeam();
    const picks = useMemo(() => suggestPatches(members, getAll()), [members]);

    const handleAdd = (id: number, name: string) => {
        if (team.add(id) !== "added") return;

        toast.success(`${name} ajouté à l’équipe.`, {
            duration: 10000,
            action: { label: "Annuler", onClick: () => team.remove(id) },
        });
    };

    return (
        <section aria-labelledby="team-suggestions-title" className="grid gap-3">
            <h2 id="team-suggestions-title" className="px-1 text-xl font-bold">
                Suggestions
            </h2>
            {picks.length === 0 ? (
                <p className="rounded-2xl border bg-card p-4 text-sm">
                    Votre équipe est bien équilibrée : aucune suggestion ne comblerait une faiblesse
                    marquée.
                </p>
            ) : (
                <>
                    <p className="px-1 text-sm text-muted-foreground">
                        Ces Pokémon comblent le mieux les faiblesses de l’équipe.
                        {team.isFull
                            ? " Elle est complète : retirez un membre pour en ajouter un autre."
                            : ""}
                    </p>
                    <ul className="enter-list grid gap-3 md:grid-cols-3">
                        {picks.map(({ pokemon, resists, hits }) => (
                            <li
                                key={pokemon.id}
                                data-type={pokemon.types[0]}
                                className="dex-tint grid gap-3 rounded-2xl border p-3 shadow-card"
                            >
                                <div className="flex flex-wrap items-center gap-3">
                                    <PokemonImage
                                        id={pokemon.id}
                                        name={pokemon.name}
                                        decorative
                                        className="size-20"
                                    />
                                    <div className="grid min-w-0 flex-1 basis-28 gap-1">
                                        <Link
                                            href={`/pokemon/${pokemon.id}/`}
                                            className="touch-target inline-flex items-center text-base font-bold active:opacity-70"
                                        >
                                            <span className="link-fill">{pokemon.name}</span>
                                            <span className="sr-only">, numéro {pokemon.id}</span>
                                        </Link>
                                        <span className="text-xs text-muted-foreground tabular-nums">
                                            {formatNumber(pokemon.id)}
                                        </span>
                                        <span className="flex flex-wrap gap-1">
                                            {pokemon.types.map((type) => (
                                                <TypeBadge key={type} type={type} />
                                            ))}
                                        </span>
                                    </div>
                                </div>
                                <p className="text-sm">
                                    {resists.length > 0
                                        ? `Résiste à ${listTypes(resists, 4)}. `
                                        : ""}
                                    {hits.length > 0
                                        ? `Touche ${listTypes(hits, 4)} en coup super efficace.`
                                        : ""}
                                </p>
                                {team.isFull ? null : (
                                    <Button
                                        type="button"
                                        size="lg"
                                        onClick={() => handleAdd(pokemon.id, pokemon.name)}
                                        aria-label={`Ajouter ${pokemon.name} à l’équipe`}
                                    >
                                        <Plus aria-hidden="true" />
                                        Ajouter
                                    </Button>
                                )}
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </section>
    );
}
