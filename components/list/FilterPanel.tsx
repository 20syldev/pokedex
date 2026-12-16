import { ChevronDown, RotateCcw } from "lucide-react";
import { useId } from "react";

import { ChoiceChip } from "@/components/list/ChoiceChip";
import { Button } from "@/components/ui/button";
import { typeName } from "@/lib/format";
import {
    clearFilters,
    countFilters,
    GENERATIONS,
    type ListSortKey,
    type ListState,
    SORT_OPTIONS,
    STATUS_OPTIONS,
} from "@/lib/listQuery";
import { POKEMON_TYPES } from "@/lib/typechart";
import type { Generation, PokemonType } from "@/types/pokemon";

interface FilterPanelProps {
    state: ListState;
    onChange: (updater: (current: ListState) => ListState) => void;
    resultCount: number;
    onDone: () => void;
}

/**
 * Toggles one value in a list, keeping the other values.
 *
 * @param list - Current values
 * @param value - Value to add or remove
 * @param on - True to add it, false to remove it
 * @returns A new list
 */
function toggle<T>(list: readonly T[], value: T, on: boolean): T[] {
    return on ? [...list.filter((item) => item !== value), value] : list.filter((i) => i !== value);
}

/**
 * Body of the filter sheet: type, generation, rarity, collection state and sort, in labelled fieldsets.
 *
 * Every control is a native input (checkbox, radio, select) so it works with any assistive
 * technology and the on-screen keyboard. Changes apply live to the list behind the panel. The
 * footer holds the reset and a primary button that closes the panel and states how many
 * Pokemon match, which a polite status line also announces.
 *
 * @param state - Current list state
 * @param onChange - Applies an update to the state
 * @param resultCount - Number of Pokemon the current state matches
 * @param onDone - Closes the panel
 */
export function FilterPanel({ state, onChange, resultCount, onDone }: FilterPanelProps) {
    const sortId = useId();
    const nameAscending = state.sort === "name";
    const customized = countFilters(state) > 0 || state.sort !== "id" || state.direction !== "asc";

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="grid gap-6 overflow-y-auto overscroll-contain px-5 py-4">
                <fieldset className="grid gap-3">
                    <legend className="mb-3 text-base font-bold">Type</legend>
                    <div className="flex flex-wrap gap-2">
                        {POKEMON_TYPES.map((type: PokemonType) => (
                            <ChoiceChip
                                key={type}
                                kind="checkbox"
                                name="type"
                                type={type}
                                checked={state.types.includes(type)}
                                onChange={(on) =>
                                    onChange((current) => ({
                                        ...current,
                                        types: POKEMON_TYPES.filter((t) =>
                                            toggle(current.types, type, on).includes(t),
                                        ),
                                    }))
                                }
                            >
                                {typeName(type)}
                            </ChoiceChip>
                        ))}
                    </div>
                    {state.types.length > 1 ? (
                        <div className="mt-1 grid gap-2">
                            <p className="text-sm font-semibold text-muted-foreground">
                                Avec plusieurs types choisis
                            </p>
                            <div className="flex flex-wrap gap-2">
                                <ChoiceChip
                                    kind="radio"
                                    name="type-match"
                                    checked={state.typeMatch === "any"}
                                    onChange={() =>
                                        onChange((current) => ({ ...current, typeMatch: "any" }))
                                    }
                                >
                                    Au moins un des types
                                </ChoiceChip>
                                <ChoiceChip
                                    kind="radio"
                                    name="type-match"
                                    checked={state.typeMatch === "all"}
                                    onChange={() =>
                                        onChange((current) => ({ ...current, typeMatch: "all" }))
                                    }
                                >
                                    Tous les types
                                </ChoiceChip>
                            </div>
                        </div>
                    ) : null}
                </fieldset>

                <fieldset className="grid gap-3">
                    <legend className="mb-3 text-base font-bold">Génération</legend>
                    <div className="flex flex-wrap gap-2">
                        {GENERATIONS.map(({ id, region }) => (
                            <ChoiceChip
                                key={id}
                                kind="checkbox"
                                name="generation"
                                checked={state.generations.includes(id)}
                                onChange={(on) =>
                                    onChange((current) => ({
                                        ...current,
                                        generations: GENERATIONS.map((g) => g.id).filter(
                                            (g: Generation) =>
                                                toggle(current.generations, id, on).includes(g),
                                        ),
                                    }))
                                }
                            >
                                Gén. {id} <span className="font-normal">{region}</span>
                            </ChoiceChip>
                        ))}
                    </div>
                </fieldset>

                <fieldset className="grid gap-3">
                    <legend className="mb-3 text-base font-bold">Rareté</legend>
                    <div className="flex flex-wrap gap-2">
                        <ChoiceChip
                            kind="checkbox"
                            name="legendary"
                            checked={state.legendary}
                            onChange={(on) =>
                                onChange((current) => ({ ...current, legendary: on }))
                            }
                        >
                            Légendaires et fabuleux
                        </ChoiceChip>
                    </div>
                </fieldset>

                <fieldset className="grid gap-3">
                    <legend className="mb-3 text-base font-bold">Ma collection</legend>
                    <div className="flex flex-wrap gap-2">
                        {STATUS_OPTIONS.map((option) => (
                            <ChoiceChip
                                key={option.value}
                                kind="radio"
                                name="status"
                                checked={state.status === option.value}
                                onChange={() =>
                                    onChange((current) => ({ ...current, status: option.value }))
                                }
                            >
                                {option.label}
                            </ChoiceChip>
                        ))}
                    </div>
                </fieldset>

                <fieldset className="grid gap-3">
                    <legend className="mb-3 text-base font-bold">Tri</legend>
                    <div className="grid gap-1.5">
                        <label htmlFor={sortId} className="text-sm font-semibold">
                            Trier par
                        </label>
                        <div className="relative">
                            <select
                                id={sortId}
                                value={state.sort}
                                onChange={(event) =>
                                    onChange((current) => ({
                                        ...current,
                                        sort: event.target.value as ListSortKey,
                                    }))
                                }
                                className="peer h-12 w-full appearance-none rounded-xl border-[1.5px] border-input bg-card pr-11 pl-4 text-base font-medium hover:border-foreground hover:bg-secondary active:bg-secondary-press"
                            >
                                {SORT_OPTIONS.map((option) => (
                                    <option key={option.key} value={option.key}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown
                                aria-hidden="true"
                                className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 transition-colors peer-hover:text-primary-text peer-focus:text-primary-text"
                            />
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <ChoiceChip
                            kind="radio"
                            name="direction"
                            checked={state.direction === "asc"}
                            onChange={() =>
                                onChange((current) => ({ ...current, direction: "asc" }))
                            }
                        >
                            {nameAscending ? "De A à Z" : "Croissant"}
                        </ChoiceChip>
                        <ChoiceChip
                            kind="radio"
                            name="direction"
                            checked={state.direction === "desc"}
                            onChange={() =>
                                onChange((current) => ({ ...current, direction: "desc" }))
                            }
                        >
                            {nameAscending ? "De Z à A" : "Décroissant"}
                        </ChoiceChip>
                    </div>
                </fieldset>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t-2 bg-popover px-5 pt-3 min-[400px]:flex-row min-[400px]:items-center pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    disabled={!customized}
                    onClick={() => onChange(clearFilters)}
                >
                    <RotateCcw aria-hidden="true" />
                    Réinitialiser
                </Button>
                <Button
                    type="button"
                    size="lg"
                    className="min-w-0 min-[400px]:flex-1"
                    onClick={onDone}
                >
                    Afficher {resultCount} Pokémon
                </Button>
            </div>
            <p role="status" className="sr-only">
                {resultCount} Pokémon correspondent aux filtres.
            </p>
        </div>
    );
}
