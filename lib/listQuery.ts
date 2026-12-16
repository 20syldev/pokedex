import { typeName } from "@/lib/format";
import { queryPokemon, type SortDirection, type SortKey } from "@/lib/pokemon";
import { POKEMON_TYPES } from "@/lib/typechart";
import type { Generation, Pokemon, PokemonType } from "@/types/pokemon";

export type ListSortKey = Extract<SortKey, "id" | "name" | "total" | "height" | "weight">;

export type StatusFilter = "all" | "caught" | "seen" | "unseen";

export type TypeMatch = "any" | "all";

export interface ListState {
    query: string;
    types: PokemonType[];
    typeMatch: TypeMatch;
    generations: Generation[];
    legendary: boolean;
    status: StatusFilter;
    sort: ListSortKey;
    direction: SortDirection;
}

export interface ActiveFilter {
    id: string;
    label: string;
    type?: PokemonType;
    remove: (state: ListState) => ListState;
}

// Starting point of the list: everything, in national dex order
export const DEFAULT_LIST_STATE: ListState = {
    query: "",
    types: [],
    typeMatch: "any",
    generations: [],
    legendary: false,
    status: "all",
    sort: "id",
    direction: "asc",
};

// Generations with the region they introduced, in French
export const GENERATIONS: readonly { id: Generation; region: string }[] = [
    { id: 1, region: "Kanto" },
    { id: 2, region: "Johto" },
    { id: 3, region: "Hoenn" },
    { id: 4, region: "Sinnoh" },
    { id: 5, region: "Unys" },
    { id: 6, region: "Kalos" },
    { id: 7, region: "Alola" },
    { id: 8, region: "Galar" },
    { id: 9, region: "Paldea" },
];

// Sort criteria offered in the filter panel, with their French label
export const SORT_OPTIONS: readonly { key: ListSortKey; label: string }[] = [
    { key: "id", label: "Numéro" },
    { key: "name", label: "Nom" },
    { key: "total", label: "Total des statistiques" },
    { key: "height", label: "Taille" },
    { key: "weight", label: "Poids" },
];

// Collection filter choices with their French label
export const STATUS_OPTIONS: readonly { value: StatusFilter; label: string }[] = [
    { value: "all", label: "Tous" },
    { value: "caught", label: "Capturés" },
    { value: "seen", label: "Vus, non capturés" },
    { value: "unseen", label: "Jamais vus" },
];

// Value written in the URL for each sort key, French like the rest of the interface
const SORT_PARAM: Record<ListSortKey, string> = {
    id: "numero",
    name: "nom",
    total: "total",
    height: "taille",
    weight: "poids",
};

// Value written in the URL for each collection filter
const STATUS_PARAM: Record<Exclude<StatusFilter, "all">, string> = {
    caught: "captures",
    seen: "vus",
    unseen: "inconnus",
};

/**
 * Looks up the key of a record from its value.
 *
 * @param record - Map from key to URL value
 * @param value - URL value to look for
 * @returns The key, or undefined when no entry has this value
 */
function keyOfValue<K extends string>(
    record: Record<K, string>,
    value: string | null,
): K | undefined {
    return (Object.keys(record) as K[]).find((key) => record[key] === value);
}

/**
 * Reads the list state from URL search parameters, ignoring every invalid or unknown value.
 *
 * @param input - Query string (with or without the leading question mark) or parsed parameters
 * @returns A complete state, the default one for an empty or unusable query string
 */
export function parseListState(input: string | URLSearchParams): ListState {
    const params = typeof input === "string" ? new URLSearchParams(input) : input;
    const types = (params.get("types") ?? "")
        .split(",")
        .filter((value): value is PokemonType => POKEMON_TYPES.includes(value as PokemonType));
    const generations = (params.get("gen") ?? "")
        .split(",")
        .map(Number)
        .filter((value): value is Generation => GENERATIONS.some((entry) => entry.id === value));
    const status = keyOfValue(STATUS_PARAM, params.get("statut"));

    return {
        query: (params.get("q") ?? "").slice(0, 60),
        types: POKEMON_TYPES.filter((type) => types.includes(type)),
        typeMatch: params.get("types_tous") === "1" ? "all" : "any",
        generations: GENERATIONS.map((entry) => entry.id).filter((id) => generations.includes(id)),
        legendary: params.get("rares") === "1",
        status: status ?? "all",
        sort: keyOfValue(SORT_PARAM, params.get("tri")) ?? DEFAULT_LIST_STATE.sort,
        direction: params.get("ordre") === "desc" ? "desc" : "asc",
    };
}

/**
 * Writes a list state as a query string, leaving out everything that equals the default.
 *
 * @param state - State to write
 * @returns The query string without the leading question mark, empty for the default state
 */
export function serializeListState(state: ListState): string {
    const params = new URLSearchParams();

    if (state.query.trim() !== "") params.set("q", state.query);
    if (state.types.length > 0) params.set("types", state.types.join(","));
    if (state.types.length > 1 && state.typeMatch === "all") params.set("types_tous", "1");
    if (state.generations.length > 0) params.set("gen", state.generations.join(","));
    if (state.legendary) params.set("rares", "1");
    if (state.status !== "all") params.set("statut", STATUS_PARAM[state.status]);
    if (state.sort !== DEFAULT_LIST_STATE.sort) params.set("tri", SORT_PARAM[state.sort]);
    if (state.direction !== DEFAULT_LIST_STATE.direction) params.set("ordre", state.direction);

    return params.toString();
}

/**
 * Tells whether two list states are the same.
 *
 * @param left - First state
 * @param right - Second state
 * @returns True when both serialize to the same query string
 */
export function sameListState(left: ListState, right: ListState): boolean {
    return serializeListState(left) === serializeListState(right);
}

/**
 * Removes every filter and the sort but keeps the search text.
 *
 * @param state - Current state
 * @returns A state with only the search text of the input
 */
export function clearFilters(state: ListState): ListState {
    return { ...DEFAULT_LIST_STATE, query: state.query };
}

/**
 * Counts the filters that narrow the list, the search text and the sort excluded.
 *
 * @param state - Current state
 * @returns One per selected type, generation, plus the legendary and collection filters
 */
export function countFilters(state: ListState): number {
    return (
        state.types.length +
        state.generations.length +
        (state.legendary ? 1 : 0) +
        (state.status === "all" ? 0 : 1)
    );
}

/**
 * Tells whether the list differs from the plain dex order in any way.
 *
 * @param state - Current state
 * @returns True when there is a search text, a filter or another sort than number ascending
 */
export function isCustomized(state: ListState): boolean {
    return !sameListState(state, DEFAULT_LIST_STATE);
}

/**
 * Describes the sort of a state for people, for example "Nom, de A a Z".
 *
 * @param state - Current state
 * @returns A short French sentence fragment
 */
export function describeSort(state: ListState): string {
    const label = SORT_OPTIONS.find((option) => option.key === state.sort)?.label ?? "Numéro";
    const ascending = state.direction === "asc";
    const order =
        state.sort === "name"
            ? ascending
                ? "de A à Z"
                : "de Z à A"
            : ascending
              ? "croissant"
              : "décroissant";

    return `${label}, ${order}`;
}

/**
 * Lists the filters in force as removable entries, one per type and generation.
 *
 * @param state - Current state
 * @returns The entries in display order, each with a French label and a function that drops it
 */
export function activeFilters(state: ListState): ActiveFilter[] {
    const entries: ActiveFilter[] = [];

    for (const type of state.types) {
        entries.push({
            id: `type-${type}`,
            label: typeName(type),
            type,
            remove: (current) => ({ ...current, types: current.types.filter((t) => t !== type) }),
        });
    }

    for (const generation of state.generations) {
        const region = GENERATIONS.find((entry) => entry.id === generation)?.region;

        entries.push({
            id: `gen-${generation}`,
            label: `Génération ${generation}, ${region}`,
            remove: (current) => ({
                ...current,
                generations: current.generations.filter((g) => g !== generation),
            }),
        });
    }

    if (state.legendary) {
        entries.push({
            id: "legendary",
            label: "Légendaires et fabuleux",
            remove: (current) => ({ ...current, legendary: false }),
        });
    }

    if (state.status !== "all") {
        entries.push({
            id: "status",
            label: STATUS_OPTIONS.find((option) => option.value === state.status)?.label ?? "",
            remove: (current) => ({ ...current, status: "all" }),
        });
    }

    return entries;
}

/**
 * Keeps the Pokemon whose collection state matches a filter.
 *
 * @param list - Pokemon to filter
 * @param status - Wanted state, "all" keeps everything
 * @param isCaught - Tells whether an id is caught
 * @param isSeen - Tells whether an id is seen, caught ones included
 * @returns The same list for "all", a new list otherwise
 */
export function filterByStatus<T extends Pick<Pokemon, "id">>(
    list: readonly T[],
    status: StatusFilter,
    isCaught: (id: number) => boolean,
    isSeen: (id: number) => boolean,
): readonly T[] {
    if (status === "all") return list;

    return list.filter(({ id }) => {
        if (status === "caught") return isCaught(id);
        if (status === "seen") return isSeen(id) && !isCaught(id);

        return !isSeen(id) && !isCaught(id);
    });
}

/**
 * Runs the whole list pipeline for a state: filters, search, collection filter and sort.
 *
 * Without an explicit sort a search keeps its relevance order, and the plain list keeps the dex order.
 *
 * @param all - Every Pokemon, in dex order
 * @param state - Current state
 * @param isCaught - Tells whether an id is caught
 * @param isSeen - Tells whether an id is seen
 * @returns The Pokemon to show, in order
 */
export function applyListState(
    all: readonly Pokemon[],
    state: ListState,
    isCaught: (id: number) => boolean,
    isSeen: (id: number) => boolean,
): readonly Pokemon[] {
    const defaultSort = state.sort === "id" && state.direction === "asc";
    const found = queryPokemon(all, {
        query: state.query,
        filters: {
            types: state.types,
            typeMatch: state.typeMatch,
            generations: state.generations,
            legendary: state.legendary ? true : undefined,
        },
        sort: defaultSort ? undefined : { key: state.sort, direction: state.direction },
    });

    return filterByStatus(found, state.status, isCaught, isSeen);
}
