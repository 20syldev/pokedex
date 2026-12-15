import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import type {
    Ability,
    EggGroup,
    EvolutionChain,
    EvolutionNode,
    Generation,
    Labels,
    Pokemon,
    PokemonColor,
    PokemonHabitat,
    PokemonType,
    TypeNames,
} from "../types/pokemon.ts";

interface NamedRef {
    name: string;
    url: string;
}

interface ApiName {
    name: string;
    language: NamedRef;
}

interface NamedResourceApi {
    name: string;
    names: ApiName[];
}

interface SpeciesApi {
    id: number;
    name: string;
    names: ApiName[];
    genera: { genus: string; language: NamedRef }[];
    flavor_text_entries: { flavor_text: string; language: NamedRef; version: NamedRef }[];
    generation: NamedRef;
    is_legendary: boolean;
    is_mythical: boolean;
    is_baby: boolean;
    capture_rate: number;
    color: NamedRef;
    habitat: NamedRef | null;
    egg_groups: NamedRef[];
    evolution_chain: { url: string };
    varieties: { is_default: boolean; pokemon: NamedRef }[];
}

interface PokemonApi {
    id: number;
    name: string;
    height: number;
    weight: number;
    base_experience: number | null;
    stats: { base_stat: number; stat: NamedRef }[];
    types: { slot: number; type: NamedRef }[];
    abilities: { is_hidden: boolean; slot: number; ability: NamedRef }[];
}

interface EvolutionDetailApi {
    is_default?: boolean;
    item: NamedRef | null;
    trigger: NamedRef;
    gender: number | null;
    held_item: NamedRef | null;
    known_move: NamedRef | null;
    known_move_type: NamedRef | null;
    location: NamedRef | null;
    min_level: number | null;
    min_happiness: number | null;
    min_beauty: number | null;
    min_affection: number | null;
    near_special_rock?: boolean;
    needs_multiplayer?: boolean;
    needs_overworld_rain: boolean;
    party_species: NamedRef | null;
    party_type: NamedRef | null;
    relative_physical_stats: number | null;
    time_of_day: string;
    trade_species: NamedRef | null;
    turn_upside_down: boolean;
    used_move?: NamedRef | null;
    min_move_count?: number | null;
    min_steps?: number | null;
    min_damage_taken?: number | null;
    allowed_natures?: NamedRef[] | null;
    region?: NamedRef | null;
    required_pokemon_form?: NamedRef | null;
    evolved_pokemon_form?: NamedRef | null;
}

interface ChainLinkApi {
    species: NamedRef;
    evolution_details: EvolutionDetailApi[];
    evolves_to: ChainLinkApi[];
}

interface EvolutionChainApi {
    id: number;
    chain: ChainLinkApi;
}

interface NameLookup {
    items: Map<string, string>;
    moves: Map<string, string>;
    locations: Map<string, string>;
    types: Map<string, string>;
    species: Map<number, string>;
}

interface FrenchNames {
    abilities: Map<string, string>;
    types: Map<string, string>;
    colors: Map<string, string>;
    habitats: Map<string, string>;
    eggGroups: Map<string, string>;
    lookup: NameLookup;
}

// Last national dex number covered by the dataset (generation 9 ends at Pecharunt)
const LAST_ID = 1025;

// Politeness limits towards PokeAPI: parallel requests and retries with exponential backoff
const CONCURRENCY = 8;
const MAX_ATTEMPTS = 6;
const API_ROOT = "https://pokeapi.co/api/v2/";

// The 18 types in the canonical in-game order, used as the key order of types.json
const TYPE_IDS: PokemonType[] = [
    "normal",
    "fire",
    "water",
    "electric",
    "grass",
    "ice",
    "fighting",
    "poison",
    "ground",
    "flying",
    "psychic",
    "bug",
    "rock",
    "ghost",
    "dragon",
    "dark",
    "steel",
    "fairy",
];

const COLOR_IDS: PokemonColor[] = [
    "black",
    "blue",
    "brown",
    "gray",
    "green",
    "pink",
    "purple",
    "red",
    "white",
    "yellow",
];

const HABITAT_IDS: PokemonHabitat[] = [
    "cave",
    "forest",
    "grassland",
    "mountain",
    "rare",
    "rough-terrain",
    "sea",
    "urban",
    "waters-edge",
];

const EGG_GROUP_IDS: EggGroup[] = [
    "monster",
    "water1",
    "bug",
    "flying",
    "ground",
    "fairy",
    "plant",
    "humanshape",
    "water3",
    "mineral",
    "indeterminate",
    "water2",
    "ditto",
    "dragon",
    "no-eggs",
];

const GENERATION_NUMBERS: Record<string, Generation> = {
    "generation-i": 1,
    "generation-ii": 2,
    "generation-iii": 3,
    "generation-iv": 4,
    "generation-v": 5,
    "generation-vi": 6,
    "generation-vii": 7,
    "generation-viii": 8,
    "generation-ix": 9,
};

// Inclusive national dex ranges of each generation, used to cross-check the API value
const GENERATION_RANGES: [Generation, number, number][] = [
    [1, 1, 151],
    [2, 152, 251],
    [3, 252, 386],
    [4, 387, 493],
    [5, 494, 649],
    [6, 650, 721],
    [7, 722, 809],
    [8, 810, 905],
    [9, 906, 1025],
];

const STAT_KEYS = [
    ["hp", "hp"],
    ["attack", "attack"],
    ["defense", "defense"],
    ["specialAttack", "special-attack"],
    ["specialDefense", "special-defense"],
    ["speed", "speed"],
] as const;

const TIME_OF_DAY_LABELS: Record<string, string> = {
    day: "de jour",
    night: "de nuit",
    dusk: "au cr\u00e9puscule",
    "full-moon": "avec la pleine lune",
};

const TRIGGER_LABELS: Record<string, string> = {
    trade: "\u00c9change",
    shed: "Mue avec une place libre et une Pok\u00e9 Ball",
    spin: "Tourner sur soi-m\u00eame avec une confiserie",
    "tower-of-darkness": "Tour des T\u00e9n\u00e8bres",
    "tower-of-waters": "Tour des Eaux",
    "three-critical-hits": "3 coups critiques en un combat",
    "meltan-candies": "400 Bonbons Meltan (Pok\u00e9mon GO)",
};

// Forms tied to a region, whose evolution rules differ from the base species
const REGIONAL_FORM = /-(alola|galar|hisui|paldea)$/;

// Evolution rules and names that fell back to English or to a default value, reported at the end
const fallbacks: string[] = [];

/**
 * Reads the cache directory from the environment, defaulting to a folder in the system temp dir.
 *
 * @returns Absolute path of the folder holding the raw PokeAPI responses
 */
function cacheDir(): string {
    return process.env["POKEAPI_CACHE"] ?? join(tmpdir(), "pokeapi-cache");
}

/**
 * Pauses the current task.
 *
 * @param ms - Duration in milliseconds
 * @returns A promise resolved once the delay elapsed
 */
function sleep(ms: number): Promise<void> {
    return new Promise((done) => setTimeout(done, ms));
}

/**
 * Fetches one PokeAPI resource as JSON, going through the on-disk cache and retrying with backoff.
 *
 * Responses are stored raw, one file per resource, so a rerun only hits the network for what is
 * missing. A 404 is not retried and throws immediately.
 *
 * @param path - Resource path relative to the API root, such as "pokemon-species/7"
 * @returns The parsed JSON body, typed by the caller
 */
async function getJson<T>(path: string): Promise<T> {
    const file = join(cacheDir(), `${path.replaceAll("/", "_")}.json`);

    try {
        return JSON.parse(await readFile(file, "utf8")) as T;
    } catch {
        // Cache miss or unreadable file: fall through to the network
    }

    let lastError = "";

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
        try {
            const response = await fetch(`${API_ROOT}${path}`, {
                signal: AbortSignal.timeout(30000),
                headers: { Accept: "application/json" },
            });

            if (response.status === 404) {
                throw new Error(`404 Not Found: ${path}`);
            }

            if (!response.ok) {
                lastError = `HTTP ${response.status}`;
            } else {
                const body = await response.text();
                JSON.parse(body);

                await mkdir(cacheDir(), { recursive: true });
                const temp = `${file}.${process.pid}.tmp`;
                await writeFile(temp, body);
                await rename(temp, file);

                return JSON.parse(body) as T;
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);

            if (message.startsWith("404")) {
                throw error;
            }

            lastError = message;
        }

        await sleep(500 * 2 ** attempt + Math.floor(Math.random() * 250));
    }

    throw new Error(`Giving up on ${path} after ${MAX_ATTEMPTS} attempts (${lastError})`);
}

/**
 * Maps items through an async function with a bounded number of tasks in flight.
 *
 * @param items - Inputs to process
 * @param limit - Maximum number of concurrent tasks
 * @param task - Async worker, receiving the item and its index
 * @returns The results in the same order as the inputs
 */
async function mapPool<T, R>(
    items: T[],
    limit: number,
    task: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
    const results = new Array<R>(items.length);
    let next = 0;

    // Each worker pulls the next index until the queue is empty
    const worker = async (): Promise<void> => {
        while (next < items.length) {
            const index = next;
            next += 1;
            results[index] = await task(items[index] as T, index);
        }
    };

    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));

    return results;
}

/**
 * Turns an English API identifier into a readable label, used only when no French name exists.
 *
 * @param slug - Identifier such as "fire-stone"
 * @returns The capitalised words, such as "Fire Stone"
 */
function prettifySlug(slug: string): string {
    return slug
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

/**
 * Picks the French entry of a localised name list.
 *
 * @param names - The "names" array of a PokeAPI resource
 * @returns The French name, or undefined when the resource has none
 */
function frenchName(names: ApiName[]): string | undefined {
    return names.find((entry) => entry.language.name === "fr")?.name;
}

/**
 * Extracts the numeric id at the end of a PokeAPI resource url.
 *
 * @param url - Url such as "https://pokeapi.co/api/v2/pokemon-species/7/"
 * @returns The id, or 0 when the url has no trailing number
 */
function idFromUrl(url: string): number {
    const match = /\/(\d+)\/?$/.exec(url);

    return match?.[1] ? Number(match[1]) : 0;
}

/**
 * Normalises a Pokedex text to clean French typography on a single line.
 *
 * Drops soft hyphens, form feeds and line breaks, collapses whitespace, uses typographic
 * apostrophes and ellipses, and glues the French high punctuation with a no-break space.
 *
 * @param raw - Text as served by PokeAPI
 * @returns The cleaned text, trimmed
 */
function cleanText(raw: string): string {
    return raw
        .replace(/\u00ad/g, "")
        .replace(/[\f\n\r\v\u2028\u2029]+/g, " ")
        .replace(/\s+/g, " ")
        .replace(/\.\.\./g, "\u2026")
        .replace(/'/g, "\u2019")
        .replace(/ ([?!:;\u00bb])/g, "\u00a0$1")
        .replace(/\u00ab /g, "\u00ab\u00a0")
        .trim();
}

/**
 * Resolves the French name of a referenced resource, falling back to a readable slug.
 *
 * @param table - Map of English identifier to French name, filled before the build
 * @param ref - Reference to the resource, or null
 * @param kind - Resource kind, used only to label a fallback
 * @returns The French name, or an empty string when ref is null
 */
function lookupName(table: Map<string, string>, ref: NamedRef | null, kind: string): string {
    if (!ref) {
        return "";
    }

    const found = table.get(ref.name);

    if (found) {
        return found;
    }

    fallbacks.push(`${kind} name: ${ref.name}`);

    return prettifySlug(ref.name);
}

/**
 * Builds the French label of one evolution rule, such as "Niveau 16" or "Pierre Feu".
 *
 * The trigger gives the headline (level, item, trade...), then every extra condition (time of
 * day, held item, known move, location...) is appended after a comma. Gender and time of day can
 * be left out when the caller merges rules that only differ by them.
 *
 * @param detail - One evolution_details entry of the API
 * @param lookup - French names of the items, moves, locations, types and species it may reference
 * @param parentName - French name of the species that evolves, used by a few special triggers
 * @param omit - Conditions to leave out of the label
 * @returns The readable French label of the rule
 */
function describeEvolution(
    detail: EvolutionDetailApi,
    lookup: NameLookup,
    parentName: string,
    omit: { gender: boolean; time: boolean },
): string {
    const trigger = detail.trigger.name;
    const move = lookupName(lookup.moves, detail.used_move ?? null, "move");
    const times = detail.min_move_count ? ` ${detail.min_move_count} fois` : "";
    const heads: string[] = [];
    const extras: string[] = [];

    if (trigger === "level-up" || trigger === "in-battle-level-up") {
        if (detail.min_level !== null) {
            heads.push(`Niveau ${detail.min_level}`);
        }
    } else if (trigger === "use-item") {
        heads.push(lookupName(lookup.items, detail.item, "item") || "Objet");
    } else if (trigger === "take-damage") {
        heads.push(`Subir ${detail.min_damage_taken ?? 0} points de d\u00e9g\u00e2ts`);
    } else if (trigger === "recoil-damage") {
        heads.push(`Subir ${detail.min_damage_taken ?? 0} points de recul`);
    } else if (trigger === "use-move") {
        heads.push(`Utiliser ${move}${times}`);
    } else if (trigger === "agile-style-move") {
        heads.push(`Utiliser ${move}${times} en Style Rapide`);
    } else if (trigger === "strong-style-move") {
        heads.push(`Utiliser ${move}${times} en Style Puissant`);
    } else if (trigger === "three-defeated-bisharp") {
        heads.push(`Vaincre 3 ${parentName} chefs de groupe`);
    } else if (trigger === "gimmighoul-coins") {
        heads.push(`Collecter 999 Pi\u00e8ces de ${parentName}`);
    } else {
        const label = TRIGGER_LABELS[trigger];

        if (!label) {
            fallbacks.push(`evolution trigger: ${trigger}`);
        }

        heads.push(label ?? prettifySlug(trigger));
    }

    if (detail.min_happiness !== null) {
        extras.push("Bonheur");
    }

    if (detail.min_affection !== null) {
        extras.push("Affection");
    }

    if (detail.min_beauty !== null) {
        extras.push("Beaut\u00e9");
    }

    if (detail.time_of_day && !omit.time && trigger !== "spin") {
        const label = TIME_OF_DAY_LABELS[detail.time_of_day];

        if (!label) {
            fallbacks.push(`time of day: ${detail.time_of_day}`);
        }

        extras.push(label ?? detail.time_of_day);
    }

    if (detail.known_move) {
        extras.push(`en connaissant ${lookupName(lookup.moves, detail.known_move, "move")}`);
    }

    if (detail.known_move_type) {
        const typeName = lookupName(lookup.types, detail.known_move_type, "type");
        extras.push(`en connaissant une capacit\u00e9 de type ${typeName}`);
    }

    if (detail.min_steps) {
        extras.push(`apr\u00e8s ${detail.min_steps} pas`);
    }

    if (detail.location) {
        extras.push(`lieu\u00a0: ${lookupName(lookup.locations, detail.location, "location")}`);
    }

    if (detail.held_item && trigger !== "spin") {
        extras.push(`en tenant ${lookupName(lookup.items, detail.held_item, "item")}`);
    }

    if (detail.gender === 1 && !omit.gender) {
        extras.push("femelle");
    } else if (detail.gender === 2 && !omit.gender) {
        extras.push("m\u00e2le");
    }

    if (detail.needs_overworld_rain) {
        extras.push("sous la pluie");
    }

    if (detail.turn_upside_down) {
        extras.push("console retourn\u00e9e");
    }

    if (detail.near_special_rock) {
        extras.push("pr\u00e8s d\u2019un rocher sp\u00e9cial");
    }

    if (detail.relative_physical_stats === 1) {
        extras.push("Attaque sup\u00e9rieure \u00e0 la D\u00e9fense");
    } else if (detail.relative_physical_stats === -1) {
        extras.push("Attaque inf\u00e9rieure \u00e0 la D\u00e9fense");
    } else if (detail.relative_physical_stats === 0) {
        extras.push("Attaque \u00e9gale \u00e0 la D\u00e9fense");
    }

    if (detail.party_species) {
        const partner = lookup.species.get(idFromUrl(detail.party_species.url));
        extras.push(`avec ${partner ?? detail.party_species.name} dans l\u2019\u00e9quipe`);
    }

    if (detail.party_type) {
        const typeName = lookupName(lookup.types, detail.party_type, "type");
        extras.push(`avec un Pok\u00e9mon de type ${typeName} dans l\u2019\u00e9quipe`);
    }

    if (detail.trade_species) {
        const partner = lookup.species.get(idFromUrl(detail.trade_species.url));
        extras.push(`contre ${partner ?? detail.trade_species.name}`);
    }

    if (detail.allowed_natures && detail.allowed_natures.length > 0) {
        extras.push("selon la nature");
    }

    if (heads.length === 0) {
        const happy = detail.min_happiness !== null || detail.min_affection !== null;

        return happy ? extras.join(", ") : ["Mont\u00e9e de niveau", ...extras].join(", ");
    }

    return [...heads, ...extras].join(", ");
}

/**
 * Keeps the evolution rules that apply to the base species in the current games.
 *
 * PokeAPI lists one rule per version group and per form. Only the entries flagged is_default are
 * kept, then the rules tied to a regional form (Alola, Galar, Hisui, Paldea) are dropped, unless
 * they are the only way to reach the species (Runerigus, Perrserker...).
 *
 * @param details - The evolution_details array of a chain link
 * @returns The rules to describe, in API order
 */
function selectDetails(details: EvolutionDetailApi[]): EvolutionDetailApi[] {
    const flagged = details.filter((detail) => detail.is_default === true);
    const current = flagged.length > 0 ? flagged : details;
    const base = current.filter((detail) => {
        const forms = [detail.required_pokemon_form, detail.evolved_pokemon_form];

        return !detail.region && !forms.some((form) => form && REGIONAL_FORM.test(form.name));
    });

    return base.length > 0 ? base : current;
}

/**
 * Turns the evolution rules of one chain link into a single French label.
 *
 * Identical labels are merged. Rules that only differ by gender (when both genders evolve to a
 * form of the same species) or by time of day are folded into the same sentence, and the
 * remaining distinct rules are joined with "ou".
 *
 * @param details - The evolution_details array of a chain link
 * @param lookup - French names used to build the labels
 * @param parentName - French name of the species that evolves
 * @returns The label, or undefined when the link has no rule at all
 */
function describeLink(
    details: EvolutionDetailApi[],
    lookup: NameLookup,
    parentName: string,
): string | undefined {
    if (details.length === 0) {
        return undefined;
    }

    const kept = selectDetails(details);
    const genders = new Set(kept.filter((d) => d.evolved_pokemon_form).map((d) => d.gender));
    const gender = genders.has(1) && genders.has(2);

    // Distinct labels of the kept rules, optionally ignoring the time of day
    const label = (omitTime: boolean): string[] => [
        ...new Set(
            kept.map((detail) =>
                describeEvolution(detail, lookup, parentName, { gender, time: omitTime }),
            ),
        ),
    ];

    const full = label(false);
    const withoutTime = label(true);
    const everyTimed = kept.every((detail) => detail.time_of_day !== "");

    if (everyTimed && full.length > 1 && withoutTime.length === 1) {
        return cleanText(`${withoutTime[0]}, selon l\u2019heure`);
    }

    return cleanText(full.join(" ou "));
}

/**
 * Collects every item, move and location referenced by the kept evolution rules.
 *
 * @param link - Root of an API evolution tree
 * @param refs - Sets filled in place, keyed by resource kind ("item", "move", "location")
 */
function collectReferences(link: ChainLinkApi, refs: Record<string, Set<string>>): void {
    for (const detail of selectDetails(link.evolution_details)) {
        const pairs: [string, NamedRef | null | undefined][] = [
            ["item", detail.item],
            ["item", detail.held_item],
            ["move", detail.known_move],
            ["move", detail.used_move],
            ["location", detail.location],
        ];

        for (const [kind, ref] of pairs) {
            if (ref) {
                refs[kind]?.add(ref.name);
            }
        }
    }

    for (const child of link.evolves_to) {
        collectReferences(child, refs);
    }
}

/**
 * Converts an API evolution link into a tree node, dropping species outside the dataset.
 *
 * @param link - API link whose species id must be within the national dex range
 * @param lookup - French names used to build the trigger labels
 * @param parentName - French name of the parent species, empty for the root of the chain
 * @returns The node with its descendants, or null when the species is out of range
 */
function buildNode(
    link: ChainLinkApi,
    lookup: NameLookup,
    parentName: string,
): EvolutionNode | null {
    const id = idFromUrl(link.species.url);

    if (id < 1 || id > LAST_ID) {
        fallbacks.push(`evolution species out of range: ${link.species.name}`);

        return null;
    }

    const name = lookup.species.get(id) ?? link.species.name;
    const children: EvolutionNode[] = [];

    for (const child of link.evolves_to) {
        const node = buildNode(child, lookup, name);

        if (node) {
            children.push(node);
        }
    }

    const trigger = describeLink(link.evolution_details, lookup, parentName);

    return trigger === undefined ? { id, children } : { id, trigger, children };
}

/**
 * Reverses the one chain where PokeAPI inverts the relation: Phione is listed as the base form
 * of Manaphy although Manaphy is the one that gives an egg of Phione.
 *
 * Only a chain whose single link has no rule at all is touched; every other chain is returned
 * as is.
 *
 * @param root - Root node of a chain built from the API
 * @returns The same tree, or a tree with Manaphy as the root and Phione as its offspring
 */
function fixBreedingChain(root: EvolutionNode): EvolutionNode {
    const [only] = root.children;

    if (!only || root.children.length !== 1 || only.children.length > 0 || only.trigger) {
        return root;
    }

    const offspring: EvolutionNode = { id: root.id, trigger: "Reproduction", children: [] };

    return { id: only.id, children: [offspring] };
}

/**
 * Walks an evolution tree depth first and records the position and depth of every species.
 *
 * @param node - Node to visit
 * @param depth - Depth of the node, 0 for the base form
 * @param positions - Map filled in place with species id to its index and stage
 */
function indexNode(
    node: EvolutionNode,
    depth: number,
    positions: Map<number, { index: number; stage: number }>,
): void {
    positions.set(node.id, { index: positions.size, stage: depth });

    for (const child of node.children) {
        indexNode(child, depth + 1, positions);
    }
}

/**
 * Parses one dex number of the generation table into its generation.
 *
 * @param name - API generation identifier such as "generation-iii"
 * @returns The generation number from 1 to 9
 */
function parseGeneration(name: string): Generation {
    const generation = GENERATION_NUMBERS[name];

    if (!generation) {
        throw new Error(`Unknown generation: ${name}`);
    }

    return generation;
}

/**
 * Fetches the French names of a list of resources of one kind, tolerating missing translations.
 *
 * @param kind - API endpoint, such as "item" or "ability"
 * @param slugs - English identifiers to resolve
 * @returns Map of identifier to French name, without the identifiers that have no French name
 */
async function fetchFrenchNames(kind: string, slugs: string[]): Promise<Map<string, string>> {
    const table = new Map<string, string>();

    await mapPool(slugs, CONCURRENCY, async (slug) => {
        const resource = await getJson<NamedResourceApi>(`${kind}/${slug}`);
        const name = frenchName(resource.names);

        if (name) {
            table.set(slug, name);
        }
    });

    return table;
}

/**
 * Assembles the final record of one Pokemon from its species and default-form payloads.
 *
 * @param species - Species resource (names, genus, Pokedex entries, flags)
 * @param api - Pokemon resource of the default form (stats, types, abilities, size)
 * @param names - French names of abilities
 * @param evolution - Chain id, index and stage already computed for this species
 * @returns The Pokemon record matching the Pokemon interface
 */
function buildPokemon(
    species: SpeciesApi,
    api: PokemonApi,
    names: FrenchNames,
    evolution: { chain: number; index: number; stage: number },
): Pokemon {
    const id = species.id;

    const name = frenchName(species.names) ?? species.name;

    if (!frenchName(species.names)) {
        fallbacks.push(`#${id} name: ${species.name}`);
    }

    const genusEntries = species.genera.filter((entry) => entry.language.name === "fr");
    const genusFr = genusEntries[0]?.genus;
    const genusEn = species.genera.find((entry) => entry.language.name === "en")?.genus ?? "";

    // The newest French entry wins, except Legends Arceus whose texts are first-person notes
    const flavorEntries = species.flavor_text_entries.filter(
        (entry) => entry.language.name === "fr",
    );
    const flavorMain = flavorEntries.filter((entry) => entry.version.name !== "legends-arceus");
    const flavorPick = flavorMain.length > 0 ? flavorMain : flavorEntries;
    const flavorFr = flavorPick[flavorPick.length - 1]?.flavor_text;
    const flavorEn = [...species.flavor_text_entries]
        .reverse()
        .find((entry) => entry.language.name === "en")?.flavor_text;

    if (flavorMain.length === 0 && flavorEntries.length > 0) {
        fallbacks.push(`#${id} flavor only available from Legends Arceus`);
    }

    const stats = Object.fromEntries(
        STAT_KEYS.map(([key, apiName]) => {
            const found = api.stats.find((entry) => entry.stat.name === apiName);

            if (!found) {
                throw new Error(`#${id}: missing stat ${apiName}`);
            }

            return [key, found.base_stat];
        }),
    ) as unknown as Pokemon["stats"];

    const abilities: Ability[] = [...api.abilities]
        .sort((a, b) => a.slot - b.slot)
        .map((entry) => ({
            name: lookupName(names.abilities, entry.ability, "ability"),
            hidden: entry.is_hidden,
        }));

    const types = [...api.types]
        .sort((a, b) => a.slot - b.slot)
        .map((entry) => entry.type.name as PokemonType);

    if (api.base_experience === null) {
        fallbacks.push(`#${id} base experience missing, set to 0`);
    }

    let genus = cleanText(genusFr ?? genusEn);

    if (!genusFr) {
        fallbacks.push(`#${id} genus in English`);
    } else if (!genus.startsWith("Pok\u00e9mon ")) {
        // Generation 9 categories come without the word Pokemon, unlike every earlier generation
        genus = `Pok\u00e9mon ${genus}`;
        fallbacks.push(
            "French genus lacking the word Pokemon in the API, prefixed for consistency",
        );
    }

    if (!flavorFr) {
        fallbacks.push(`#${id} flavor in English`);
    }

    return {
        id,
        slug: species.name,
        name,
        genus,
        ...(genusFr ? {} : { genusLang: "en" as const }),
        flavor: cleanText(flavorFr ?? flavorEn ?? ""),
        ...(flavorFr ? {} : { flavorLang: "en" as const }),
        types,
        height: api.height / 10,
        weight: api.weight / 10,
        stats,
        abilities,
        generation: parseGeneration(species.generation.name),
        isLegendary: species.is_legendary,
        isMythical: species.is_mythical,
        isBaby: species.is_baby,
        ...(species.egg_groups.length > 0
            ? { eggGroups: species.egg_groups.map((group) => group.name as EggGroup) }
            : {}),
        captureRate: species.capture_rate,
        baseExperience: api.base_experience ?? 0,
        color: species.color.name as PokemonColor,
        ...(species.habitat ? { habitat: species.habitat.name as PokemonHabitat } : {}),
        evolution,
    };
}

/**
 * Checks the generated dataset and returns every problem found, without throwing.
 *
 * Covers the count and contiguity of ids, the presence of French texts, the validity of types,
 * stats, generations and colours, the consistency of the evolution chains with the Pokemon that
 * point to them, and two known truths (Bulbizarre and Carapuce).
 *
 * @param pokemon - The Pokemon array, as written to pokemon.json
 * @param chains - The evolution chains, as written to evolutions.json
 * @param typeNames - The type names, as written to types.json
 * @returns The list of problems, empty when the dataset is valid
 */
function verify(pokemon: Pokemon[], chains: EvolutionChain[], typeNames: TypeNames): string[] {
    const problems: string[] = [];
    const typeIds = new Set<string>(TYPE_IDS);
    const colorIds = new Set<string>(COLOR_IDS);
    const habitatIds = new Set<string>(HABITAT_IDS);
    const eggGroupIds = new Set<string>(EGG_GROUP_IDS);
    const slugs = new Set<string>();
    const chainIndex = new Map<number, Map<number, { index: number; stage: number }>>();

    if (pokemon.length !== LAST_ID) {
        problems.push(`Expected ${LAST_ID} Pokemon, got ${pokemon.length}`);
    }

    for (const id of TYPE_IDS) {
        if (!typeNames[id]) {
            problems.push(`types.json: missing French name for ${id}`);
        }
    }

    for (const chain of chains) {
        const positions = new Map<number, { index: number; stage: number }>();
        indexNode(chain.chain, 0, positions);
        chainIndex.set(chain.id, positions);

        // Checks every node of the chain, children included
        const walk = (node: EvolutionNode): void => {
            if (node.id < 1 || node.id > LAST_ID) {
                problems.push(`Chain ${chain.id}: species ${node.id} out of range`);
            }

            for (const child of node.children) {
                if (!child.trigger) {
                    problems.push(`Chain ${chain.id}: species ${child.id} has no trigger`);
                }

                walk(child);
            }
        };

        walk(chain.chain);
    }

    const chainMembers = new Map<number, number>();

    for (const positions of chainIndex.values()) {
        for (const id of positions.keys()) {
            chainMembers.set(id, (chainMembers.get(id) ?? 0) + 1);
        }
    }

    pokemon.forEach((entry, position) => {
        const label = `#${entry.id} ${entry.slug}`;

        if (entry.id !== position + 1 && !problems.some((p) => p.includes("not contiguous"))) {
            problems.push(`${label}: id not contiguous, expected ${position + 1}`);
        }

        if (slugs.has(entry.slug)) {
            problems.push(`${label}: duplicate slug`);
        }

        slugs.add(entry.slug);

        if (!entry.name.trim()) {
            problems.push(`${label}: empty name`);
        }

        if (!entry.genus.trim()) {
            problems.push(`${label}: empty genus`);
        }

        if (!entry.flavor.trim()) {
            problems.push(`${label}: empty flavor`);
        }

        if (/[\f\n\r\u00ad]/.test(entry.flavor)) {
            problems.push(`${label}: flavor holds a control character`);
        }

        if (entry.types.length < 1 || entry.types.length > 2) {
            problems.push(`${label}: ${entry.types.length} types`);
        }

        for (const type of entry.types) {
            if (!typeIds.has(type)) {
                problems.push(`${label}: unknown type ${type}`);
            }
        }

        for (const [key, value] of Object.entries(entry.stats)) {
            if (!Number.isInteger(value) || value < 1 || value > 255) {
                problems.push(`${label}: bad stat ${key}=${value}`);
            }
        }

        if (!(entry.height > 0) || !(entry.weight > 0)) {
            problems.push(`${label}: bad size ${entry.height} m, ${entry.weight} kg`);
        }

        if (entry.abilities.length === 0 || entry.abilities.some((a) => !a.name.trim())) {
            problems.push(`${label}: missing ability`);
        }

        const range = GENERATION_RANGES.find(([, from, to]) => entry.id >= from && entry.id <= to);

        if (!range || range[0] !== entry.generation) {
            problems.push(`${label}: generation ${entry.generation} does not match its dex range`);
        }

        if (!colorIds.has(entry.color)) {
            problems.push(`${label}: unknown color ${entry.color}`);
        }

        if (entry.habitat && !habitatIds.has(entry.habitat)) {
            problems.push(`${label}: unknown habitat ${entry.habitat}`);
        }

        for (const group of entry.eggGroups ?? []) {
            if (!eggGroupIds.has(group)) {
                problems.push(`${label}: unknown egg group ${group}`);
            }
        }

        if (!Number.isInteger(entry.captureRate) || entry.captureRate < 1) {
            problems.push(`${label}: bad capture rate ${entry.captureRate}`);
        }

        if (!Number.isInteger(entry.baseExperience) || entry.baseExperience < 0) {
            problems.push(`${label}: bad base experience ${entry.baseExperience}`);
        }

        const spot = chainIndex.get(entry.evolution.chain)?.get(entry.id);

        if (!spot) {
            problems.push(`${label}: not found in evolution chain ${entry.evolution.chain}`);
        } else if (spot.index !== entry.evolution.index || spot.stage !== entry.evolution.stage) {
            problems.push(
                `${label}: evolution position differs from chain ${entry.evolution.chain}`,
            );
        }

        if (chainMembers.get(entry.id) !== 1) {
            problems.push(`${label}: appears in ${chainMembers.get(entry.id) ?? 0} chains`);
        }
    });

    const bulbasaur = pokemon[0];
    const squirtle = pokemon[6];

    if (bulbasaur?.weight !== 6.9 || bulbasaur.height !== 0.7 || bulbasaur.name !== "Bulbizarre") {
        problems.push("Known truth failed: Bulbizarre should be 0.7 m, 6.9 kg");
    }

    if (squirtle) {
        const { hp, attack, defense, specialAttack, specialDefense, speed } = squirtle.stats;
        const total = hp + attack + defense + specialAttack + specialDefense + speed;
        const expected = [44, 48, 65, 50, 64, 43].join("/");
        const actual = [hp, attack, defense, specialAttack, specialDefense, speed].join("/");

        if (squirtle.weight !== 9 || squirtle.height !== 0.5 || squirtle.name !== "Carapuce") {
            problems.push("Known truth failed: Carapuce should be 0.5 m, 9.0 kg");
        }

        if (actual !== expected || total !== 314) {
            problems.push(
                `Known truth failed: Carapuce stats ${actual} (${total}), want ${expected}`,
            );
        }
    }

    return problems;
}

/**
 * Prints the counts, file sizes, fallbacks and problems of a generation or check run.
 *
 * @param pokemon - The Pokemon array
 * @param chains - The evolution chains
 * @param sizes - File sizes in bytes keyed by file name
 * @param problems - Problems returned by verify
 */
function printSummary(
    pokemon: Pokemon[],
    chains: EvolutionChain[],
    sizes: Record<string, number>,
    problems: string[],
): void {
    // Number of Pokemon matching a predicate
    const count = (predicate: (entry: Pokemon) => boolean): number =>
        pokemon.filter(predicate).length;

    console.log("");
    console.log(`Pokemon: ${pokemon.length}, evolution chains: ${chains.length}`);
    console.log(
        `Legendary: ${count((p) => p.isLegendary)}, mythical: ${count((p) => p.isMythical)}, ` +
            `baby: ${count((p) => p.isBaby)}`,
    );
    console.log(
        `Dual type: ${count((p) => p.types.length === 2)}, ` +
            `with habitat: ${count((p) => p.habitat !== undefined)}, ` +
            `with egg groups: ${count((p) => p.eggGroups !== undefined)}`,
    );

    for (let generation = 1; generation <= 9; generation += 1) {
        console.log(`  generation ${generation}: ${count((p) => p.generation === generation)}`);
    }

    for (const [file, bytes] of Object.entries(sizes)) {
        console.log(`${file}: ${(bytes / 1024).toFixed(1)} KiB`);
    }

    const unique = [...new Set(fallbacks)];
    console.log(`Fallbacks: ${unique.length}`);

    for (const line of unique) {
        console.log(`  - ${line}`);
    }

    console.log(`Problems: ${problems.length}`);

    for (const line of problems) {
        console.log(`  - ${line}`);
    }
}

/**
 * Reads back the generated JSON files and returns their content and sizes.
 *
 * @param dataDir - Folder holding pokemon.json, evolutions.json and types.json
 * @returns The three datasets and the size in bytes of each file
 */
async function readDataset(dataDir: string): Promise<{
    pokemon: Pokemon[];
    chains: EvolutionChain[];
    typeNames: TypeNames;
    sizes: Record<string, number>;
}> {
    const sizes: Record<string, number> = {};

    // Reads and parses one data file while recording its size
    const load = async <T>(file: string): Promise<T> => {
        const text = await readFile(join(dataDir, file), "utf8");
        sizes[file] = Buffer.byteLength(text);

        return JSON.parse(text) as T;
    };

    const pokemon = await load<Pokemon[]>("pokemon.json");
    const chains = await load<EvolutionChain[]>("evolutions.json");
    const typeNames = await load<TypeNames>("types.json");

    await load<Labels>("labels.json");

    return { pokemon, chains, typeNames, sizes };
}

/**
 * Builds the whole dataset from PokeAPI and writes it, or only checks the existing files.
 *
 * Run it from the web folder, with Node 24 or later which strips TypeScript types natively and
 * needs no dependency: "node scripts/pokemon.ts" downloads everything (about 2000 requests, 8 at
 * a time, retried with backoff) and rewrites data/pokemon.json, data/evolutions.json,
 * data/types.json and data/labels.json. Raw responses are cached in the folder given by the
 * POKEAPI_CACHE environment variable (default: pokeapi-cache in the system temp dir), so a rerun
 * is cheap. "node scripts/pokemon.ts --check" skips the network and only validates the files
 * already in data/. The process exits with code 1 when the validation finds a problem.
 *
 * @returns A promise resolved once the files are written and validated
 */
async function main(): Promise<void> {
    const dataDir = resolve(import.meta.dirname, "..", "data");

    if (process.argv.includes("--check")) {
        const dataset = await readDataset(dataDir);
        const problems = verify(dataset.pokemon, dataset.chains, dataset.typeNames);
        printSummary(dataset.pokemon, dataset.chains, dataset.sizes, problems);
        process.exitCode = problems.length > 0 ? 1 : 0;

        return;
    }

    const ids = Array.from({ length: LAST_ID }, (_, index) => index + 1);
    let done = 0;

    // Logs the progress of a fetch phase every 200 items
    const tick = (label: string, total: number): void => {
        done += 1;

        if (done % 200 === 0 || done === total) {
            console.log(`  ${label}: ${done}/${total}`);
        }
    };

    console.log(`Cache: ${cacheDir()}`);
    console.log("Fetching species");
    const speciesList = await mapPool(ids, CONCURRENCY, async (id) => {
        const species = await getJson<SpeciesApi>(`pokemon-species/${id}`);
        tick("species", ids.length);

        return species;
    });

    done = 0;
    console.log("Fetching default forms");
    const apiList = await mapPool(speciesList, CONCURRENCY, async (species) => {
        const variety = species.varieties.find((entry) => entry.is_default);

        if (!variety) {
            throw new Error(`#${species.id}: no default variety`);
        }

        const api = await getJson<PokemonApi>(`pokemon/${idFromUrl(variety.pokemon.url)}`);
        tick("forms", speciesList.length);

        return api;
    });

    done = 0;
    console.log("Fetching evolution chains");
    const chainIds = [
        ...new Set(speciesList.map((species) => idFromUrl(species.evolution_chain.url))),
    ].sort((a, b) => a - b);
    const apiChains = await mapPool(chainIds, CONCURRENCY, async (id) => {
        const chain = await getJson<EvolutionChainApi>(`evolution-chain/${id}`);
        tick("chains", chainIds.length);

        return chain;
    });

    const refs: Record<string, Set<string>> = {
        item: new Set(),
        move: new Set(),
        location: new Set(),
    };

    for (const chain of apiChains) {
        collectReferences(chain.chain, refs);
    }

    const abilityNames = new Set<string>();

    for (const api of apiList) {
        for (const entry of api.abilities) {
            abilityNames.add(entry.ability.name);
        }
    }

    console.log(
        `Fetching names: ${abilityNames.size} abilities, ${refs["item"]?.size} items, ` +
            `${refs["move"]?.size} moves, ${refs["location"]?.size} locations`,
    );

    const [abilities, types, colors, habitats, eggGroups, items, moves, locations] =
        await Promise.all([
            fetchFrenchNames("ability", [...abilityNames]),
            fetchFrenchNames("type", TYPE_IDS),
            fetchFrenchNames("pokemon-color", COLOR_IDS),
            fetchFrenchNames("pokemon-habitat", HABITAT_IDS),
            fetchFrenchNames("egg-group", EGG_GROUP_IDS),
            fetchFrenchNames("item", [...(refs["item"] ?? [])]),
            fetchFrenchNames("move", [...(refs["move"] ?? [])]),
            fetchFrenchNames("location", [...(refs["location"] ?? [])]),
        ]);

    const speciesNames = new Map<number, string>();

    for (const species of speciesList) {
        speciesNames.set(species.id, frenchName(species.names) ?? species.name);
    }

    const names: FrenchNames = {
        abilities,
        types,
        colors,
        habitats,
        eggGroups,
        lookup: { items, moves, locations, types, species: speciesNames },
    };

    const chains: EvolutionChain[] = [];
    const positionsByChain = new Map<number, Map<number, { index: number; stage: number }>>();

    for (const apiChain of apiChains) {
        const built = buildNode(apiChain.chain, names.lookup, "");

        const node = built ? fixBreedingChain(built) : null;

        if (!node) {
            continue;
        }

        const positions = new Map<number, { index: number; stage: number }>();
        indexNode(node, 0, positions);
        positionsByChain.set(apiChain.id, positions);
        chains.push({ id: apiChain.id, chain: node });
    }

    const pokemon = speciesList.map((species, position) => {
        const api = apiList[position] as PokemonApi;
        const chain = idFromUrl(species.evolution_chain.url);
        const spot = positionsByChain.get(chain)?.get(species.id) ?? { index: 0, stage: 0 };

        return buildPokemon(species, api, names, { chain, ...spot });
    });

    const typeNames = Object.fromEntries(
        TYPE_IDS.map((id) => [id, lookupName(types, { name: id, url: "" }, "type")]),
    ) as TypeNames;

    // Builds an id to French name record, in the order of the ids
    const toRecord = (ids: string[], table: Map<string, string>, kind: string) =>
        Object.fromEntries(ids.map((id) => [id, lookupName(table, { name: id, url: "" }, kind)]));

    const labels = {
        colors: toRecord(COLOR_IDS, colors, "color"),
        habitats: toRecord(HABITAT_IDS, habitats, "habitat"),
        eggGroups: toRecord(EGG_GROUP_IDS, eggGroups, "egg group"),
    } as Labels;

    await mkdir(dataDir, { recursive: true });
    await writeFile(join(dataDir, "pokemon.json"), JSON.stringify(pokemon));
    await writeFile(join(dataDir, "evolutions.json"), JSON.stringify(chains));
    await writeFile(join(dataDir, "types.json"), JSON.stringify(typeNames));
    await writeFile(join(dataDir, "labels.json"), JSON.stringify(labels));

    const dataset = await readDataset(dataDir);
    const problems = verify(dataset.pokemon, dataset.chains, dataset.typeNames);
    printSummary(dataset.pokemon, dataset.chains, dataset.sizes, problems);
    process.exitCode = problems.length > 0 ? 1 : 0;
}

await main();
