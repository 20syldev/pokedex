"use client";

import { Plus } from "lucide-react";
import Link from "next/link";

import { SERIES } from "@/components/compare/series";
import { SeriesMarker } from "@/components/compare/SeriesMarker";
import { PokemonImage } from "@/components/PokemonImage";
import { TypeBadge } from "@/components/TypeBadge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/useI18n";
import { formatHeight, formatMultiplier, formatNumber, formatWeight } from "@/lib/format";
import { weaknesses } from "@/lib/typechart";
import type { Pokemon } from "@/types/pokemon";

interface CompareSlotProps {
    slot: number;
    pokemon: Pokemon | undefined;
    optional?: boolean;
    onPick: () => void;
    onClear: () => void;
}

/**
 * One of the three comparison slots: a card with the Pokemon and its summary, or an invitation to pick one.
 *
 * A filled card shows the artwork, name (a link to the detail page), types, height, weight and the
 * types it is weak to with their multiplier as text ("Water x2"). Change and Remove are 44 px
 * buttons whose accessible names contain the visible word and the slot. An empty slot is one big
 * button, so the whole area is a target.
 *
 * @param slot - Zero-based slot, 0 for A, 1 for B, 2 for C
 * @param pokemon - The chosen Pokemon, undefined for an empty slot
 * @param optional - Marks the slot as optional in its invitation
 * @param onPick - Opens the picker for this slot
 * @param onClear - Empties this slot
 */
export function CompareSlot({
    slot,
    pokemon,
    optional = false,
    onPick,
    onClear,
}: CompareSlotProps) {
    const i18n = useI18n();
    const letter = SERIES[slot].letter;

    if (!pokemon) {
        return (
            <li key="empty" className="enter">
                <button
                    id={`compare-pick-${slot}`}
                    type="button"
                    onClick={onPick}
                    className="press group flex h-full min-h-40 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed bg-card p-4 text-center hover:border-primary-text hover:bg-secondary active:bg-secondary-press"
                >
                    <span className="grid size-11 place-items-center rounded-full bg-secondary text-primary-text transition-[background-color,scale,rotate] group-hover:bg-card group-hover:turn group-hover:zoom-art group-focus-visible:turn">
                        <Plus className="size-6" aria-hidden="true" />
                    </span>
                    <span className="text-base font-semibold">
                        {i18n.t("compare.pick", { letter })}
                    </span>
                    {optional ? (
                        <span className="text-sm text-muted-foreground">
                            {i18n.t("compare.optional")}
                        </span>
                    ) : null}
                </button>
            </li>
        );
    }

    const groups = weaknesses(pokemon.types);
    const weak = [
        ...groups[4].map((type) => ({ type, value: 4 as const })),
        ...groups[2].map((type) => ({ type, value: 2 as const })),
    ];

    return (
        <li
            key="filled"
            data-type={pokemon.types[0]}
            className="dex-tint enter grid content-start gap-3 rounded-2xl border p-3 shadow-card"
        >
            <div className="flex items-center gap-2 text-sm font-bold">
                <SeriesMarker slot={slot} />
                {i18n.t("compare.slot", { letter })}
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <PokemonImage
                    id={pokemon.id}
                    name={pokemon.name}
                    decorative
                    className="size-24 shrink-0"
                />
                <div className="grid min-w-0 flex-1 basis-28 gap-1">
                    <h3 className="text-lg leading-tight font-extrabold [overflow-wrap:anywhere]">
                        <Link
                            href={`/pokemon/${pokemon.id}/`}
                            className="inline-flex min-h-11 items-center active:opacity-70"
                        >
                            <span className="link-fill">{pokemon.name}</span>
                            <span className="sr-only">
                                , {i18n.t("common.number", { id: pokemon.id })}
                            </span>
                        </Link>
                    </h3>
                    <p className="text-xs font-semibold text-muted-foreground tabular-nums">
                        {formatNumber(pokemon.id)}
                    </p>
                    <p className="flex flex-wrap gap-1">
                        {pokemon.types.map((type) => (
                            <TypeBadge key={type} type={type} />
                        ))}
                    </p>
                </div>
            </div>
            <dl className="grid grid-cols-2 gap-2 text-sm">
                <div>
                    <dt className="text-xs font-semibold text-muted-foreground">
                        {i18n.t("detail.height")}
                    </dt>
                    <dd className="font-bold">{formatHeight(pokemon.height, i18n.lang)}</dd>
                </div>
                <div>
                    <dt className="text-xs font-semibold text-muted-foreground">
                        {i18n.t("detail.weight")}
                    </dt>
                    <dd className="font-bold">{formatWeight(pokemon.weight, i18n.lang)}</dd>
                </div>
            </dl>
            <div className="grid gap-1.5">
                <p className="text-xs font-semibold text-muted-foreground">
                    {i18n.t("compare.weaknesses")}
                </p>
                {weak.length > 0 ? (
                    <ul className="flex flex-wrap gap-x-3 gap-y-1.5">
                        {weak.map(({ type, value }) => (
                            <li key={type} className="inline-flex items-center gap-1">
                                <TypeBadge type={type} />
                                <span className="text-sm font-bold">
                                    {formatMultiplier(value, i18n.lang)}
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-sm font-semibold">{i18n.t("compare.noWeakness")}</p>
                )}
            </div>
            <div className="grid grid-cols-2 gap-2 max-[18rem]:grid-cols-1">
                <Button
                    id={`compare-change-${slot}`}
                    type="button"
                    variant="outline"
                    onClick={onPick}
                    aria-label={i18n.t("compare.changeLabel", { letter, name: pokemon.name })}
                >
                    {i18n.t("compare.change")}
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    onClick={onClear}
                    aria-label={i18n.t("compare.removeLabel", { letter, name: pokemon.name })}
                    className="border-2 border-input bg-card"
                >
                    {i18n.t("compare.remove")}
                </Button>
            </div>
        </li>
    );
}
