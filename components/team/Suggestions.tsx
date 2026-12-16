"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { toast } from "sonner";

import { PokemonImage } from "@/components/PokemonImage";
import { TypeBadge } from "@/components/TypeBadge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/useI18n";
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
 * Legendary Pokemon are left out. The reason is written out ("Resists Water, Ground"), and the name
 * links to the detail page. When the team is full the add buttons give way to a note, since a
 * seventh member does not exist. Adding announces itself with a toast carrying an undo action.
 *
 * @param members - The current team
 */
export function Suggestions({ members }: SuggestionsProps) {
    const team = useTeam();
    const i18n = useI18n();
    const picks = useMemo(() => suggestPatches(members, i18n.localize(getAll())), [members, i18n]);

    const handleAdd = (id: number, name: string) => {
        if (team.add(id) !== "added") return;

        toast.success(i18n.t("team.addedSentence", { name }), {
            duration: 10000,
            action: { label: i18n.t("common.undo"), onClick: () => team.remove(id) },
        });
    };

    return (
        <section aria-labelledby="team-suggestions-title" className="grid gap-3">
            <h2 id="team-suggestions-title" className="px-1 text-xl font-bold">
                {i18n.t("team.suggestions")}
            </h2>
            {picks.length === 0 ? (
                <p className="rounded-2xl border bg-card p-4 text-sm">{i18n.t("team.balanced")}</p>
            ) : (
                <>
                    <p className="px-1 text-sm text-muted-foreground">
                        {i18n.t("team.patching")}
                        {team.isFull ? ` ${i18n.t("team.patchingFull")}` : ""}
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
                                            <span className="sr-only">
                                                , {i18n.t("common.number", { id: pokemon.id })}
                                            </span>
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
                                        ? `${i18n.t("team.resists", { types: listTypes(resists, 4, i18n) })} `
                                        : ""}
                                    {hits.length > 0
                                        ? i18n.t("team.hits", { types: listTypes(hits, 4, i18n) })
                                        : ""}
                                </p>
                                {team.isFull ? null : (
                                    <Button
                                        type="button"
                                        size="lg"
                                        onClick={() => handleAdd(pokemon.id, pokemon.name)}
                                        aria-label={i18n.t("team.addName", { name: pokemon.name })}
                                    >
                                        <Plus aria-hidden="true" />
                                        {i18n.t("team.addShort")}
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
