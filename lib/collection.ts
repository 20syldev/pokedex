import { DAILY_COINS, isPokemonId, POKEMON_COUNT } from "./constants";

export interface CollectionState {
    seen: number[];
    caught: Record<number, number>;
    coins: number;
    lastDaily: string;
}

export interface CollectionCounts {
    seen: number;
    caught: number;
    copies: number;
    total: number;
}

// Collection of a new visitor: nothing seen, no coins, daily reward never claimed
export const EMPTY_COLLECTION: CollectionState = {
    seen: [],
    caught: {},
    coins: 0,
    lastDaily: "",
};

/**
 * Tells whether a value is a usable coin amount.
 *
 * @param value - Any value
 * @returns True for non-negative safe integers
 */
function isAmount(value: unknown): value is number {
    return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/**
 * Validates a collection read from storage.
 *
 * Every caught Pokemon is also seen. Unknown ids, bad copy counts and bad amounts are dropped, a
 * malformed value falls back to the empty collection.
 *
 * @param raw - Parsed JSON of any shape
 * @returns A consistent collection with sorted unique seen ids
 */
export function sanitizeCollection(raw: unknown): CollectionState {
    if (typeof raw !== "object" || raw === null) return EMPTY_COLLECTION;

    const value = raw as Record<string, unknown>;
    const caught: Record<number, number> = {};

    if (typeof value.caught === "object" && value.caught !== null) {
        for (const [key, copies] of Object.entries(value.caught)) {
            const id = Number(key);

            if (isPokemonId(id) && isAmount(copies) && copies > 0) caught[id] = copies;
        }
    }

    const seen = new Set<number>(Object.keys(caught).map(Number));

    if (Array.isArray(value.seen)) value.seen.filter(isPokemonId).forEach((id) => seen.add(id));

    return {
        seen: [...seen].sort((a, b) => a - b),
        caught,
        coins: isAmount(value.coins) ? value.coins : 0,
        lastDaily: typeof value.lastDaily === "string" ? value.lastDaily : "",
    };
}

/**
 * Marks Pokemon as seen.
 *
 * @param state - Current collection
 * @param ids - National dex numbers, invalid and already seen ids are ignored
 * @returns The new state, the same object when nothing was new
 */
export function markSeen(state: CollectionState, ids: readonly number[]): CollectionState {
    const fresh = [...new Set(ids)].filter((id) => isPokemonId(id) && !state.seen.includes(id));

    if (fresh.length === 0) return state;

    return { ...state, seen: [...state.seen, ...fresh].sort((a, b) => a - b) };
}

/**
 * Adds one copy of each given Pokemon to the collection and marks them as seen.
 *
 * The same id can appear several times, for example when a booster contains duplicates.
 *
 * @param state - Current collection
 * @param ids - National dex numbers of the copies, invalid ids are ignored
 * @returns The new state and the ids that were not caught before, without duplicates
 */
export function addCaught(
    state: CollectionState,
    ids: readonly number[],
): { state: CollectionState; newIds: number[] } {
    const valid = ids.filter(isPokemonId);

    if (valid.length === 0) return { state, newIds: [] };

    const caught = { ...state.caught };
    const newIds: number[] = [];

    for (const id of valid) {
        if (!caught[id] && !newIds.includes(id)) newIds.push(id);

        caught[id] = (caught[id] ?? 0) + 1;
    }

    return { state: markSeen({ ...state, caught }, valid), newIds };
}

/**
 * Tells whether a Pokemon has been caught at least once.
 *
 * @param state - Current collection
 * @param id - National dex number
 * @returns True when there is at least one copy
 */
export function isCaught(state: CollectionState, id: number): boolean {
    return (state.caught[id] ?? 0) > 0;
}

/**
 * Counts the collection for progress displays.
 *
 * @param state - Current collection
 * @returns How many Pokemon are seen (caught ones included), how many are caught, the total number of copies and the dataset size
 */
export function collectionCounts(state: CollectionState): CollectionCounts {
    const copies = Object.values(state.caught).reduce((sum, count) => sum + count, 0);

    return {
        seen: state.seen.length,
        caught: Object.keys(state.caught).length,
        copies,
        total: POKEMON_COUNT,
    };
}

/**
 * Adds coins.
 *
 * @param state - Current collection
 * @param amount - Positive integer, anything else changes nothing
 * @returns The new state
 */
export function addCoins(state: CollectionState, amount: number): CollectionState {
    if (!Number.isSafeInteger(amount) || amount <= 0) return state;

    return { ...state, coins: state.coins + amount };
}

/**
 * Spends coins when the balance allows it.
 *
 * @param state - Current collection
 * @param amount - Positive integer price
 * @returns ok false and the unchanged state when the amount is invalid or too high, otherwise the debited state
 */
export function spendCoins(
    state: CollectionState,
    amount: number,
): { state: CollectionState; ok: boolean } {
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > state.coins) {
        return { state, ok: false };
    }

    return { state: { ...state, coins: state.coins - amount }, ok: true };
}

/**
 * Formats a date as a local calendar day key.
 *
 * The key uses the device time zone, so the daily reward renews at the visitor's local midnight.
 *
 * @param date - Moment to convert, now by default
 * @returns The day as "YYYY-MM-DD"
 */
export function localDateKey(date: Date = new Date()): string {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Tells whether the daily reward can be claimed.
 *
 * Comparing keys as text keeps turning the device clock back from granting a second reward.
 *
 * @param lastDaily - Day key of the last claim, empty when never claimed
 * @param today - Day key of today
 * @returns True when today is after the last claim
 */
export function canClaimDaily(lastDaily: string, today: string): boolean {
    return today > lastDaily;
}

/**
 * Claims the daily reward: DAILY_COINS coins, once per local calendar day.
 *
 * DAILY_COINS equals the price of three booster packs, which is the "three free packs a day".
 *
 * @param state - Current collection
 * @param today - Day key of today, see localDateKey
 * @returns The new state and the coins granted, 0 and the unchanged state when already claimed today
 */
export function claimDaily(
    state: CollectionState,
    today: string,
): { state: CollectionState; granted: number } {
    if (!canClaimDaily(state.lastDaily, today)) return { state, granted: 0 };

    return {
        state: { ...state, coins: state.coins + DAILY_COINS, lastDaily: today },
        granted: DAILY_COINS,
    };
}
