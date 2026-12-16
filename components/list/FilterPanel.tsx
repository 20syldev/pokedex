import { RotateCcw } from "lucide-react";
import { useId } from "react";

import { ChipRadios, ChoiceChip } from "@/components/list/ChoiceChip";
import { SelectField } from "@/components/SelectField";
import { Button } from "@/components/ui/button";
import { formatCount, typeName } from "@/lib/format";
import {
    clearFilters,
    countFilters,
    GENERATIONS,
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
 * Chips are checkboxes or radio buttons and the sort criterion is a listbox, all reachable and
 * named for the keyboard and assistive technology. Changes apply live to the list behind the panel.
 * The footer holds the reset and a primary button that closes the panel and states how many
 * Pokemon match, which a polite status line also announces.
 *
 * @param state - Current list state
 * @param onChange - Applies an update to the state
 * @param resultCount - Number of Pokemon the current state matches
 * @param onDone - Closes the panel
 */
export function FilterPanel({ state, onChange, resultCount, onDone }: FilterPanelProps) {
    const matchId = useId();
    const statusId = useId();
    const nameAscending = state.sort === "name";
    const customized = countFilters(state) > 0 || state.sort !== "id" || state.direction !== "asc";

    return (
        <div className="flex min-h-0 flex-1 flex-col max-[18rem]:overflow-y-auto">
            <div className="grid gap-6 overflow-y-auto overscroll-contain px-5 py-4 max-[18rem]:shrink-0 max-[18rem]:overflow-visible max-[18rem]:px-3">
                <fieldset className="grid gap-3">
                    <legend className="mb-3 text-base font-bold">Type</legend>
                    <div className="flex flex-wrap gap-2">
                        {POKEMON_TYPES.map((type: PokemonType) => (
                            <ChoiceChip
                                key={type}
                                kind="checkbox"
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
                            <p id={matchId} className="text-sm font-semibold text-muted-foreground">
                                Avec plusieurs types choisis
                            </p>
                            <ChipRadios
                                labelledBy={matchId}
                                value={state.typeMatch}
                                onChange={(typeMatch) =>
                                    onChange((current) => ({ ...current, typeMatch }))
                                }
                            >
                                <ChoiceChip kind="radio" value="any">
                                    Au moins un des types
                                </ChoiceChip>
                                <ChoiceChip kind="radio" value="all">
                                    Tous les types
                                </ChoiceChip>
                            </ChipRadios>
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
                            checked={state.legendary}
                            onChange={(on) =>
                                onChange((current) => ({ ...current, legendary: on }))
                            }
                        >
                            Légendaires et fabuleux
                        </ChoiceChip>
                    </div>
                </fieldset>

                <div className="grid gap-3">
                    <p id={statusId} className="font-heading text-base font-bold">
                        Ma collection
                    </p>
                    <ChipRadios
                        labelledBy={statusId}
                        value={state.status}
                        onChange={(status) => onChange((current) => ({ ...current, status }))}
                    >
                        {STATUS_OPTIONS.map((option) => (
                            <ChoiceChip key={option.value} kind="radio" value={option.value}>
                                {option.label}
                            </ChoiceChip>
                        ))}
                    </ChipRadios>
                </div>

                <fieldset className="grid gap-3">
                    <legend className="mb-3 text-base font-bold">Tri</legend>
                    <SelectField
                        label="Trier par"
                        value={state.sort}
                        options={SORT_OPTIONS.map(({ key, label }) => ({ value: key, label }))}
                        onChange={(sort) => onChange((current) => ({ ...current, sort }))}
                    />
                    <ChipRadios
                        label="Ordre du tri"
                        value={state.direction}
                        onChange={(direction) => onChange((current) => ({ ...current, direction }))}
                    >
                        <ChoiceChip kind="radio" value="asc">
                            {nameAscending ? "De A à Z" : "Croissant"}
                        </ChoiceChip>
                        <ChoiceChip kind="radio" value="desc">
                            {nameAscending ? "De Z à A" : "Décroissant"}
                        </ChoiceChip>
                    </ChipRadios>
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
                    Afficher {formatCount(resultCount)} Pokémon
                </Button>
            </div>
            <p role="status" className="sr-only">
                {formatCount(resultCount)} Pokémon correspondent aux filtres.
            </p>
        </div>
    );
}
