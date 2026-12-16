import type { PokemonType } from "@/types/pokemon";

import { plural } from "./progress";
import type { Random } from "./random";

export type Habitat = "meadow" | "forest" | "water" | "rocks";

export type LootKind = "plain" | "peek" | "rare";

export interface MeadowSpot {
    id: number;
    x: number;
    y: number;
    habitat: Habitat;
}

export interface ActiveSpot {
    id: number;
    seed: number;
}

export interface MeadowState {
    day: string;
    earned: number;
    active: ActiveSpot[];
    queue: number[];
    recent: number[];
}

export interface Chain {
    count: number;
    at: number;
}

export interface Loot {
    kind: LootKind;
    pick: number;
}

export interface Find {
    state: MeadowState;
    chain: Chain;
    kind: LootKind;
    coins: number;
    bonus: number;
    capped: boolean;
}

export interface Dweller {
    id: number;
    name: string;
}

export type Dwellers = Record<Habitat, Dweller[]>;

// Coins of one search by what was in the spot
export const LOOT_COINS: Record<LootKind, number> = { plain: 1, peek: 6, rare: 12 };

// Share of the spots where a Pokemon peeks out
export const PEEK_CHANCE = 1 / 8;

// Share of the golden spots
export const RARE_CHANCE = 1 / 20;

// Searches in a row that earn the chain bonus
export const CHAIN_LENGTH = 5;

// Coins added to every CHAIN_LENGTH-th search of a chain
export const CHAIN_BONUS = 3;

// Longest pause between two searches of the same chain, in milliseconds
export const CHAIN_MS = 8000;

// Spots rustling at the same time on the whole map
export const ACTIVE_SPOTS = 20;

// Shortest time between two new spots, it sets the pace of the game
export const SPROUT_MS = 5000;

// Searched spots that cannot sprout again straight away
export const RECENT_SPOTS = 24;

// Most coins this game gives per day, the cap of the shared back end
export const MEADOW_DAY_LIMIT = 400;

// Types of the Pokemon living in each habitat, by their first type
export const HABITAT_TYPES: Record<Habitat, readonly PokemonType[]> = {
    meadow: ["normal", "flying", "electric", "fire", "psychic", "fighting"],
    forest: ["bug", "grass", "poison", "fairy", "dark", "ghost"],
    water: ["water"],
    rocks: ["rock", "ground", "steel", "ice", "dragon"],
};

// French name of the plant of each habitat
export const PLANT_NAMES: Record<Habitat, string> = {
    meadow: "hautes herbes",
    forest: "fougères",
    water: "roseaux",
    rocks: "buisson sec",
};

// French name of each habitat
export const HABITAT_NAMES: Record<Habitat, string> = {
    meadow: "prairie",
    forest: "forêt",
    water: "bord de l’eau",
    rocks: "collines",
};

// State of a new visitor: no day yet, nothing sprouted
export const EMPTY_MEADOW: MeadowState = {
    day: "",
    earned: 0,
    active: [],
    queue: [],
    recent: [],
};

// Chain before the first search
export const EMPTY_CHAIN: Chain = { count: 0, at: 0 };

/**
 * Validates the meadow read from storage.
 *
 * @param raw - Parsed JSON of any shape
 * @returns A usable state, anything unusable is dropped
 */
export function sanitizeMeadow(raw: unknown): MeadowState {
    if (typeof raw !== "object" || raw === null) return EMPTY_MEADOW;

    const value = raw as Record<string, unknown>;
    const isCount = (input: unknown): input is number =>
        typeof input === "number" && Number.isSafeInteger(input) && input >= 0;
    const list = (input: unknown): unknown[] => (Array.isArray(input) ? input : []);
    const active: ActiveSpot[] = [];

    for (const entry of list(value.active)) {
        const spot = entry as Partial<ActiveSpot> | null;

        if (!spot || !isCount(spot.id) || !isCount(spot.seed)) continue;
        if (active.length >= ACTIVE_SPOTS || active.some((other) => other.id === spot.id)) continue;

        active.push({ id: spot.id, seed: spot.seed });
    }

    return {
        day: typeof value.day === "string" ? value.day : "",
        earned: isCount(value.earned) ? Math.min(value.earned, MEADOW_DAY_LIMIT) : 0,
        active,
        queue: list(value.queue)
            .filter(isCount)
            .slice(0, ACTIVE_SPOTS - active.length),
        recent: list(value.recent).filter(isCount).slice(-RECENT_SPOTS),
    };
}

/**
 * Gives the daily allowance back when the day has changed.
 *
 * Comparing day keys as text keeps a clock turned back from resetting the allowance.
 *
 * @param state - Current meadow
 * @param today - Day key of today, "YYYY-MM-DD"
 * @returns The same state on the same day, otherwise one with nothing earned yet
 */
export function startDay(state: MeadowState, today: string): MeadowState {
    if (today <= state.day) return state;

    return { ...state, day: today, earned: 0 };
}

/**
 * Makes quiet spots rustle: those whose waiting time is over, and any that is missing.
 *
 * A new visitor starts with every place taken, the spots near home first. A waiting time further
 * away than the queue can ever be, after a change of the device clock, is brought back.
 *
 * @param state - Current meadow
 * @param spots - Number of spots on the map, ids go from 0 to spots - 1
 * @param now - Current time in milliseconds
 * @param rng - Random source
 * @param home - Spots that rustle first on an untouched map
 * @returns The same state when nothing sprouts, otherwise the new one
 */
export function sprout(
    state: MeadowState,
    spots: number,
    now: number,
    rng: Random,
    home: readonly number[] = [],
): MeadowState {
    const horizon = now + ACTIVE_SPOTS * SPROUT_MS;
    const stale = state.queue.some((time) => time > horizon);
    const waiting = state.queue.filter((time) => time > now).map((time) => Math.min(time, horizon));
    const due = ACTIVE_SPOTS - state.active.length - waiting.length;

    if (due <= 0 && !stale) return state;

    const taken = new Set([...state.active.map((spot) => spot.id), ...state.recent]);
    const free = Array.from({ length: spots }, (_, id) => id).filter((id) => !taken.has(id));
    const active = [...state.active];
    const untouched = active.length === 0 && state.queue.length === 0 && state.recent.length === 0;
    const first = untouched ? home.filter((id) => free.includes(id)) : [];

    for (let index = 0; index < due && free.length > 0; index++) {
        const at =
            first.length > 0 ? free.indexOf(first.shift()!) : Math.floor(rng() * free.length);
        const [id] = free.splice(at, 1);

        active.push({ id, seed: Math.floor(rng() * 1_000_000_000) });
    }

    return { ...state, active, queue: waiting };
}

/**
 * Tells what a rustling spot holds.
 *
 * @param seed - Seed drawn when the spot sprouted
 * @returns The kind of find and a number from 0 to 1 that picks the Pokemon of a peeking spot
 */
export function lootOf(seed: number): Loot {
    const mixed = Math.imul(seed ^ 0x5f356495, 0x2c1b3c6d) >>> 0;
    const roll = mixed / 4294967296;
    const pick = (Math.imul(mixed ^ (mixed >>> 15), 0x297a2d39) >>> 0) / 4294967296;

    if (roll < RARE_CHANCE) return { kind: "rare", pick };

    return { kind: roll < RARE_CHANCE + PEEK_CHANCE ? "peek" : "plain", pick };
}

/**
 * Adds a search to the chain, which restarts after too long a pause.
 *
 * @param chain - Chain before the search
 * @param now - Current time in milliseconds
 * @returns The new chain
 */
export function extendChain(chain: Chain, now: number): Chain {
    const alive = chain.count > 0 && now >= chain.at && now - chain.at <= CHAIN_MS;

    return { count: alive ? chain.count + 1 : 1, at: now };
}

/**
 * Searches a rustling spot: counts the coins up to the daily limit and plans the next sprout.
 *
 * Once the limit is reached the spots can still be searched, they give no coins.
 *
 * @param state - Meadow of today, see startDay
 * @param id - Spot searched
 * @param chain - Chain before the search
 * @param now - Current time in milliseconds
 * @returns The new state and chain, the kind of find, the coins to credit with the bonus among them, and whether the limit cut them, or null when the spot was not rustling
 */
export function searchSpot(state: MeadowState, id: number, chain: Chain, now: number): Find | null {
    const spot = state.active.find((entry) => entry.id === id);

    if (!spot) return null;

    const { kind } = lootOf(spot.seed);
    const next = extendChain(chain, now);
    const bonus = next.count % CHAIN_LENGTH === 0 ? CHAIN_BONUS : 0;
    const wanted = LOOT_COINS[kind] + bonus;
    const coins = Math.max(0, Math.min(wanted, MEADOW_DAY_LIMIT - state.earned));
    const last = Math.max(now, ...state.queue);

    return {
        state: {
            ...state,
            earned: state.earned + coins,
            active: state.active.filter((entry) => entry.id !== id),
            queue: [...state.queue, last + SPROUT_MS],
            recent: [...state.recent, id].slice(-RECENT_SPOTS),
        },
        chain: next,
        kind,
        coins,
        bonus: Math.min(bonus, coins),
        capped: coins < wanted,
    };
}

/**
 * Sorts the Pokemon that can peek out into their habitats, legendary and mythical ones stay away.
 *
 * @param list - Pokemon of the dataset
 * @returns The id and French name of the dwellers of each habitat
 */
export function buildDwellers(
    list: readonly (Dweller & {
        types: readonly PokemonType[];
        isLegendary: boolean;
        isMythical: boolean;
    })[],
): Dwellers {
    const dwellers: Dwellers = { meadow: [], forest: [], water: [], rocks: [] };
    const habitats = Object.keys(dwellers) as Habitat[];

    for (const { id, name, types, isLegendary, isMythical } of list) {
        if (isLegendary || isMythical) continue;

        const home = habitats.find((habitat) => HABITAT_TYPES[habitat].includes(types[0]));

        if (home) dwellers[home].push({ id, name });
    }

    return dwellers;
}

/**
 * Picks the Pokemon peeking out of a spot.
 *
 * @param dwellers - Pokemon of each habitat
 * @param habitat - Habitat of the spot
 * @param pick - Number from 0 to 1, see lootOf
 * @returns The Pokemon, or undefined when the habitat is empty
 */
export function dwellerOf(dwellers: Dwellers, habitat: Habitat, pick: number): Dweller | undefined {
    const list = dwellers[habitat];

    return list[Math.min(list.length - 1, Math.floor(pick * list.length))];
}

/**
 * Names a rustling spot for its button.
 *
 * @param habitat - Habitat of the spot
 * @param kind - What the spot holds
 * @param dweller - Pokemon peeking out, for a peek spot
 * @returns A French label with the plant and the habitat, and what shows in the spot
 */
export function spotLabel(habitat: Habitat, kind: LootKind, dweller?: Dweller): string {
    const plant = PLANT_NAMES[habitat];
    const place = HABITAT_NAMES[habitat];

    if (kind === "peek" && dweller) return `Fouiller : ${dweller.name} caché, ${plant}, ${place}`;
    if (kind === "rare") return `Fouiller : ${plant}, reflets dorés, ${place}`;

    return `Fouiller : ${plant}, ${place}`;
}

/**
 * Builds the sentence announced after a search.
 *
 * @param find - Result of the search
 * @param dweller - Pokemon that was peeking out, if any
 * @returns A French sentence with the Pokemon if any, the coins and the total of the day
 */
export function findAnnouncement(find: Find, dweller?: Dweller): string {
    const total = `${find.state.earned} sur ${MEADOW_DAY_LIMIT} aujourd’hui.`;
    const amount = `${find.coins} ${plural(find.coins, "pièce")}`;
    const parts: string[] = [];

    if (find.coins === 0) {
        if (dweller) parts.push(`${dweller.name} détale.`);

        parts.push("Plus de pièces dans les herbes pour aujourd’hui, revenez demain.");

        return parts.join(" ");
    }

    if (find.kind === "peek" && dweller) parts.push(`${dweller.name} détale et laisse ${amount}.`);
    else if (find.kind === "rare") parts.push(`Trouvaille dorée : ${amount}.`);
    else parts.push(`${amount}.`);

    if (find.bonus > 0) parts.push(`Dont ${find.bonus} de série.`);

    parts.push(total);

    return parts.join(" ");
}
