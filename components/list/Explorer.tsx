"use client";

import { RotateCcw, SearchX } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";

import { EmptyState } from "@/components/EmptyState";
import { ActiveFilters } from "@/components/list/ActiveFilters";
import { FilterSheet } from "@/components/list/FilterSheet";
import { SearchField } from "@/components/list/SearchField";
import { PokemonVirtualGrid } from "@/components/list/VirtualGrid";
import { Button } from "@/components/ui/button";
import { useCollection } from "@/hooks/useCollection";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useListQuery } from "@/hooks/useListQuery";
import { formatCount } from "@/lib/format";
import { activeFilters, applyListState, describeSort, isCustomized } from "@/lib/listQuery";
import { getAll } from "@/lib/pokemon";

/**
 * Builds the sentence a screen reader hears when the list changes.
 *
 * @param count - Number of Pokemon now shown
 * @returns For example "148 Pokemon affiches", "1 Pokemon affiche" or "Aucun Pokemon ne correspond"
 */
function announcement(count: number): string {
    if (count === 0) return "Aucun Pokémon ne correspond.";

    return `${formatCount(count)} Pokémon affiché${count > 1 ? "s" : ""}.`;
}

/**
 * The Pokedex list of the home page: sticky search and filters, removable chips, count and the full virtual grid.
 *
 * All 1025 Pokemon are searched and filtered in memory (the dataset is already in this route's
 * bundle). The state lives in the URL query (see useListQuery), so the back button from a detail
 * page restores the same list. The visible count is plain text, a separate visually hidden
 * polite status repeats it after typing stops, so a screen reader is not flooded by each key.
 * The search label is visible above the sticky bar, the bar keeps the field and the filter button
 * in thumb reach. Must be rendered inside a Suspense boundary.
 */
export function PokemonExplorer() {
    const { state, update, reset } = useListQuery();
    const collection = useCollection();
    const searchId = useId();
    const [filtersOpen, setFiltersOpen] = useState(false);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const all = getAll();
    const waitingForCollection = state.status !== "all" && !collection.ready;

    const results = useMemo(
        () =>
            waitingForCollection
                ? []
                : applyListState(all, state, collection.isCaught, collection.isSeen),
        [all, state, collection.isCaught, collection.isSeen, waitingForCollection],
    );
    const entries = useMemo(() => activeFilters(state), [state]);
    const live = useDebouncedValue(waitingForCollection ? "" : announcement(results.length), 600);

    const hint = state.query.trim() === "" ? describeSort(state) : "classés par pertinence";

    return (
        <div className="grid gap-3">
            <label htmlFor={searchId} className="px-1 text-sm font-semibold">
                Rechercher un Pokémon
            </label>
            <form
                role="search"
                aria-label="Recherche et filtres"
                onSubmit={(event) => event.preventDefault()}
                className="sticky top-0 z-20 -mx-3 -mt-2 flex items-center gap-2 border-b bg-background px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2.5 shadow-sticky"
            >
                <SearchField
                    id={searchId}
                    value={state.query}
                    onChange={(query) => update((current) => ({ ...current, query }))}
                />
                <FilterSheet
                    state={state}
                    onChange={update}
                    resultCount={results.length}
                    open={filtersOpen}
                    onOpenChange={setFiltersOpen}
                    triggerRef={triggerRef}
                />
            </form>

            <ActiveFilters
                entries={entries}
                onChange={update}
                onEmptied={() => requestAnimationFrame(() => triggerRef.current?.focus())}
            />

            <div className="flex flex-wrap items-baseline justify-between gap-x-4 px-1 text-sm">
                <p className="font-semibold">
                    {waitingForCollection
                        ? "Chargement…"
                        : `${formatCount(results.length)} Pokémon`}
                </p>
                <p className="text-muted-foreground">{hint}</p>
                {isCustomized(state) && entries.length === 0 ? (
                    <Button
                        type="button"
                        variant="ghost"
                        className="text-primary-text underline underline-offset-4"
                        onClick={reset}
                    >
                        <RotateCcw aria-hidden="true" />
                        Tout réinitialiser
                    </Button>
                ) : null}
            </div>
            <p role="status" className="sr-only">
                {live}
            </p>

            {waitingForCollection ? null : results.length === 0 ? (
                <EmptyState
                    icon={SearchX}
                    title="Aucun Pokémon trouvé"
                    description="Essayez une autre orthographe, un numéro, ou retirez des filtres."
                    action={
                        <Button type="button" size="lg" onClick={reset}>
                            Tout réinitialiser
                        </Button>
                    }
                />
            ) : (
                <PokemonVirtualGrid pokemon={results} label="Liste des Pokémon" />
            )}
        </div>
    );
}
