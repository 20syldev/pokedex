import pokemonData from "@/data/pokemon.json";
import type { Generation, Pokemon, PokemonType } from "@/types/pokemon";

import { statTotal } from "./format";

export type PokemonSummary = Pick<Pokemon, "id" | "slug" | "name" | "types">;

export type Searchable = Pick<Pokemon, "id" | "name" | "slug"> & { alias?: string };

export type SortKey =
    | "id"
    | "name"
    | "total"
    | "hp"
    | "attack"
    | "defense"
    | "specialAttack"
    | "specialDefense"
    | "speed"
    | "height"
    | "weight";

export type SortDirection = "asc" | "desc";

export interface PokemonFilters {
    types?: readonly PokemonType[];
    typeMatch?: "any" | "all";
    generations?: readonly Generation[];
    legendary?: boolean;
}

export interface PokemonQuery {
    query?: string;
    filters?: PokemonFilters;
    sort?: { key: SortKey; direction?: SortDirection };
}

// Shortest query that also looks up the French name behind an English one
const ALIAS_LENGTH = 3;

// Full dataset, sorted by id. Importing this module puts the whole JSON (about 660 KB) in the bundle
const ALL = pokemonData as unknown as readonly Pokemon[];

// Slug index, built on first use
let slugIndex: Map<string, Pokemon> | undefined;

// French collation ignoring case and accents, so "Evoli" with an accent sorts next to the plain spelling
const COLLATOR = new Intl.Collator("fr", { sensitivity: "base" });

/**
 * Returns every Pokemon of the dataset.
 *
 * @returns A read-only list sorted by national dex number, the same array on every call
 */
export function getAll(): readonly Pokemon[] {
    return ALL;
}

/**
 * Finds a Pokemon by national dex number.
 *
 * @param id - National dex number, 1 to POKEMON_COUNT
 * @returns The Pokemon, or undefined when the id is outside the dataset
 */
export function getById(id: number): Pokemon | undefined {
    return Number.isInteger(id) ? ALL[id - 1] : undefined;
}

/**
 * Finds a Pokemon by its English slug.
 *
 * @param slug - PokeAPI slug, for example "squirtle"
 * @returns The Pokemon, or undefined when no Pokemon has this slug
 */
export function getBySlug(slug: string): Pokemon | undefined {
    slugIndex ??= new Map(ALL.map((pokemon) => [pokemon.slug, pokemon]));

    return slugIndex.get(slug);
}

/**
 * Resolves several ids at once, for example the members of a team.
 *
 * @param ids - National dex numbers, in the wanted order
 * @returns The matching Pokemon in the same order, unknown ids are skipped
 */
export function getMany(ids: readonly number[]): Pokemon[] {
    return ids.flatMap((id) => {
        const pokemon = getById(id);

        return pokemon ? [pokemon] : [];
    });
}

/**
 * Reduces a Pokemon to the few fields a card needs, so a client component receives little data.
 *
 * @param pokemon - Full record
 * @returns The id, slug, French name and types
 */
export function summarize(pokemon: Pokemon): PokemonSummary {
    return { id: pokemon.id, slug: pokemon.slug, name: pokemon.name, types: pokemon.types };
}

/**
 * Normalises text for matching: no accents, lower case, letters and digits separated by single spaces.
 *
 * @param text - Any text, such as a name or what the user typed
 * @returns The folded text, for example "M. Mime" becomes "m mime"
 */
export function normalize(text: string): string {
    return text
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

/**
 * Scores how well a Pokemon matches a query, lower is better.
 *
 * @param pokemon - Candidate
 * @param needle - Normalised query, never empty
 * @param digits - The query as a number without leading zeros when it is only digits, otherwise null
 * @returns A rank from 0 to 7, or -1 when the Pokemon does not match
 */
function scoreMatch(pokemon: Searchable, needle: string, digits: string | null): number {
    const name = normalize(pokemon.name);
    const compactName = name.replaceAll(" ", "");
    const compactNeedle = needle.replaceAll(" ", "");

    if (digits !== null && String(pokemon.id) === digits) return 0;
    if (compactName === compactNeedle) return 1;
    if (compactName.startsWith(compactNeedle)) return 2;
    if (name.split(" ").some((word) => word.startsWith(needle))) return 3;
    if (compactName.includes(compactNeedle)) return 4;
    if (digits !== null && String(pokemon.id).startsWith(digits)) return 5;
    if (normalize(pokemon.slug).replaceAll(" ", "").includes(compactNeedle)) return 6;

    const alias = normalize(pokemon.alias ?? "").replaceAll(" ", "");

    if (compactNeedle.length >= ALIAS_LENGTH && alias.startsWith(compactNeedle)) return 7;

    return -1;
}

/**
 * Searches Pokemon by name or by number, ignoring case and accents.
 *
 * A query made of digits (with an optional leading "#") matches the number first, then numbers
 * that start with it. Names are matched whole, by prefix, by word start and by substring, then the
 * English slug, and last the start of the French name that an English list keeps as alias. Results
 * are ranked by match quality, then by number.
 *
 * @param list - Pokemon to search in
 * @param query - Text typed by the user, an empty query returns the whole list
 * @returns The matching Pokemon, best matches first
 */
export function search<T extends Searchable>(list: readonly T[], query: string): T[] {
    const needle = normalize(query);

    if (needle === "") return list.slice();

    const digits = /^\d+$/.test(needle) ? String(Number(needle)) : null;

    return list
        .map((pokemon) => ({ pokemon, score: scoreMatch(pokemon, needle, digits) }))
        .filter((entry) => entry.score >= 0)
        .sort((a, b) => a.score - b.score || a.pokemon.id - b.pokemon.id)
        .map((entry) => entry.pokemon);
}

/**
 * Filters Pokemon by type, generation and legendary status.
 *
 * Every filter left empty or undefined is ignored. Legendary means legendary or mythical.
 *
 * @param list - Pokemon to filter
 * @param filters - Wanted types (any of them by default, or all of them with typeMatch "all"), generations and legendary flag
 * @returns A new list in the original order
 */
export function filterPokemon<T extends Pokemon>(list: readonly T[], filters: PokemonFilters): T[] {
    const { types = [], typeMatch = "any", generations = [], legendary } = filters;

    return list.filter((pokemon) => {
        if (types.length > 0) {
            const hasType = (type: PokemonType) => pokemon.types.includes(type);

            if (!(typeMatch === "all" ? types.every(hasType) : types.some(hasType))) return false;
        }

        if (generations.length > 0 && !generations.includes(pokemon.generation)) return false;

        if (legendary !== undefined) {
            if ((pokemon.isLegendary || pokemon.isMythical) !== legendary) return false;
        }

        return true;
    });
}

/**
 * Reads the numeric or text value a sort key stands for.
 *
 * @param pokemon - Pokemon to read
 * @param key - Sort key
 * @returns The French name for "name", otherwise a number
 */
function sortValue(pokemon: Pokemon, key: SortKey): string | number {
    if (key === "id" || key === "name" || key === "height" || key === "weight") return pokemon[key];
    if (key === "total") return statTotal(pokemon.stats);

    return pokemon.stats[key];
}

/**
 * Sorts Pokemon without touching the input list.
 *
 * Names use French collation (accents and case ignored). Ties are always broken by ascending
 * number, whatever the direction, so the order is stable and predictable.
 *
 * @param list - Pokemon to sort
 * @param key - What to sort by
 * @param direction - "asc" by default
 * @returns A new sorted list
 */
export function sortPokemon<T extends Pokemon>(
    list: readonly T[],
    key: SortKey,
    direction: SortDirection = "asc",
): T[] {
    const sign = direction === "asc" ? 1 : -1;

    return list.slice().sort((a, b) => {
        const left = sortValue(a, key);
        const right = sortValue(b, key);
        const order =
            typeof left === "string" && typeof right === "string"
                ? COLLATOR.compare(left, right)
                : Number(left) - Number(right);

        return order * sign || a.id - b.id;
    });
}

/**
 * Runs the usual list pipeline: filters, then search, then an optional explicit sort.
 *
 * Without a sort, a search keeps its relevance order and a plain list keeps the dex order.
 *
 * @param list - Pokemon to query, normally getAll()
 * @param options - Search text, filters and sort
 * @returns A new list
 */
export function queryPokemon<T extends Pokemon>(list: readonly T[], options: PokemonQuery): T[] {
    const { query = "", filters = {}, sort } = options;
    const found = search(filterPokemon(list, filters), query);

    return sort ? sortPokemon(found, sort.key, sort.direction) : found;
}
