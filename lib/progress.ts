import type { CollectionState } from "@/lib/collection";
import { POKEMON_TYPES } from "@/lib/typechart";
import type { Generation, PokemonType } from "@/types/pokemon";

export interface TrackEntry {
    id: number;
    slug: string;
    name: string;
    types: PokemonType[];
    generation: Generation;
}

export type TrackStatus = "unseen" | "seen" | "caught";

export type StatusFilter = "all" | TrackStatus;

export type GenerationFilter = "all" | Generation;

export interface ProgressRow {
    total: number;
    seen: number;
    caught: number;
}

export interface GenerationProgress extends ProgressRow {
    generation: Generation;
}

export interface TypeProgress extends ProgressRow {
    type: PokemonType;
}

export interface TrackFilters {
    status: StatusFilter;
    generation: GenerationFilter;
}

export type StatusCounts = Record<StatusFilter, number>;

// Generations with the region they are named after, in release order
export const GENERATIONS: readonly Generation[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * Builds a fast lookup of the collection state of any Pokemon.
 *
 * @param state - Current collection
 * @returns A function giving "caught", "seen" (seen but never caught) or "unseen" for an id
 */
export function createStatusLookup(state: CollectionState): (id: number) => TrackStatus {
    const seen = new Set(state.seen);

    return (id) => {
        if ((state.caught[id] ?? 0) > 0) return "caught";

        return seen.has(id) ? "seen" : "unseen";
    };
}

/**
 * Counts seen and caught Pokemon among some entries.
 *
 * Seen includes the caught ones, as everywhere in the collection.
 *
 * @param entries - Entries to count
 * @param state - Current collection
 * @returns The total, how many are seen at least once and how many are caught
 */
export function progressOf(entries: readonly TrackEntry[], state: CollectionState): ProgressRow {
    const status = createStatusLookup(state);

    let seen = 0;
    let caught = 0;

    for (const entry of entries) {
        const current = status(entry.id);

        if (current === "caught") caught += 1;

        if (current !== "unseen") seen += 1;
    }

    return { total: entries.length, seen, caught };
}

/**
 * Splits the progress by generation.
 *
 * @param entries - Every entry of the tracker
 * @param state - Current collection
 * @returns One row per generation in release order, generations without entries are skipped
 */
export function progressByGeneration(
    entries: readonly TrackEntry[],
    state: CollectionState,
): GenerationProgress[] {
    return GENERATIONS.map((generation) => ({
        generation,
        ...progressOf(
            entries.filter((entry) => entry.generation === generation),
            state,
        ),
    })).filter((row) => row.total > 0);
}

/**
 * Splits the progress by type, a dual type Pokemon counts for both of its types.
 *
 * @param entries - Every entry of the tracker
 * @param state - Current collection
 * @returns One row per type in the canonical type order, types without entries are skipped
 */
export function progressByType(
    entries: readonly TrackEntry[],
    state: CollectionState,
): TypeProgress[] {
    return POKEMON_TYPES.map((type) => ({
        type,
        ...progressOf(
            entries.filter((entry) => entry.types.includes(type)),
            state,
        ),
    })).filter((row) => row.total > 0);
}

/**
 * Filters the tracker list by collection state and generation.
 *
 * @param entries - Every entry of the tracker
 * @param state - Current collection
 * @param filters - Wanted state and generation, "all" keeps everything
 * @returns The matching entries in their original order
 */
export function filterEntries(
    entries: readonly TrackEntry[],
    state: CollectionState,
    filters: TrackFilters,
): TrackEntry[] {
    const status = createStatusLookup(state);

    return entries.filter(
        (entry) =>
            (filters.generation === "all" || entry.generation === filters.generation) &&
            (filters.status === "all" || status(entry.id) === filters.status),
    );
}

/**
 * Counts the entries of each state, to show the size of every filter choice.
 *
 * @param entries - Every entry of the tracker
 * @param state - Current collection
 * @param generation - Generation the counts are limited to, "all" for none
 * @returns The number of entries for all, unseen, seen (not caught) and caught
 */
export function statusCounts(
    entries: readonly TrackEntry[],
    state: CollectionState,
    generation: GenerationFilter,
): StatusCounts {
    const status = createStatusLookup(state);
    const counts: StatusCounts = { all: 0, unseen: 0, seen: 0, caught: 0 };

    for (const entry of entries) {
        if (generation !== "all" && entry.generation !== generation) continue;

        counts.all += 1;
        counts[status(entry.id)] += 1;
    }

    return counts;
}

/**
 * Converts a part of a total to a whole percentage, rounded down so that 100 means complete.
 *
 * @param part - Count reached
 * @param total - Count to reach
 * @returns An integer from 0 to 100, 0 when the total is 0
 */
export function percent(part: number, total: number): number {
    if (total <= 0) return 0;

    return Math.min(100, Math.floor((part / total) * 100));
}
