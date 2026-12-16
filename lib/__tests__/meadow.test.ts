import { describe, expect, it } from "vitest";

import {
    ACTIVE_SPOTS,
    buildDwellers,
    CHAIN_BONUS,
    CHAIN_LENGTH,
    CHAIN_MS,
    dwellerOf,
    EMPTY_CHAIN,
    EMPTY_MEADOW,
    extendChain,
    findAnnouncement,
    LOOT_COINS,
    lootOf,
    MEADOW_DAY_LIMIT,
    type MeadowState,
    RECENT_SPOTS,
    sanitizeMeadow,
    searchSpot,
    sprout,
    SPROUT_MS,
    startDay,
} from "@/lib/meadow";
import { createRandom } from "@/lib/random";

// Spots of the test map and a fixed clock
const SPOTS = 79;
const NOW = 1_800_000_000_000;

/**
 * Builds the meadow of a first visit.
 *
 * @returns A filled meadow of the test day
 */
function fresh(): MeadowState {
    return sprout(startDay(EMPTY_MEADOW, "2026-12-16"), SPOTS, NOW, createRandom(1));
}

/**
 * Finds a seed that gives a kind of find.
 *
 * @param kind - Wanted find
 * @returns The first such seed
 */
function seedOf(kind: string): number {
    let seed = 0;

    while (lootOf(seed).kind !== kind) seed++;

    return seed;
}

/**
 * Builds a meadow with a single rustling spot.
 *
 * @param seed - Seed of the spot
 * @param earned - Coins already earned that day
 * @returns The meadow, the spot having the id 3
 */
function withSpot(seed: number, earned = 0): MeadowState {
    return { day: "2026-12-16", earned, active: [{ id: 3, seed }], queue: [], recent: [] };
}

describe("startDay", () => {
    it("gives the allowance back on a new day only", () => {
        const state = { ...EMPTY_MEADOW, day: "2026-12-16", earned: 400 };

        expect(startDay(state, "2026-12-16")).toBe(state);
        expect(startDay(state, "2026-12-15")).toBe(state);
        expect(startDay(state, "2026-12-17")).toMatchObject({ day: "2026-12-17", earned: 0 });
    });
});

describe("sprout", () => {
    it("fills the map on a first visit with distinct spots", () => {
        const state = fresh();
        const ids = state.active.map((spot) => spot.id);

        expect(ids).toHaveLength(ACTIVE_SPOTS);
        expect(new Set(ids).size).toBe(ACTIVE_SPOTS);
        expect(ids.every((id) => id >= 0 && id < SPOTS)).toBe(true);
    });

    it("starts with the spots near home, then draws anywhere", () => {
        const state = sprout(EMPTY_MEADOW, SPOTS, NOW, createRandom(1), [70, 71, 72]);

        expect(state.active.slice(0, 3).map((spot) => spot.id)).toEqual([70, 71, 72]);
        expect(state.active).toHaveLength(ACTIVE_SPOTS);
    });

    it("changes nothing while nothing is due", () => {
        const state = fresh();

        expect(sprout(state, SPOTS, NOW + 1, createRandom(2))).toBe(state);
    });

    it("replaces a searched spot after a delay, somewhere else", () => {
        const state = fresh();
        const id = state.active[0].id;
        const after = searchSpot(state, id, EMPTY_CHAIN, NOW)!.state;

        expect(sprout(after, SPOTS, NOW + SPROUT_MS - 1, createRandom(2))).toBe(after);

        const later = sprout(after, SPOTS, NOW + SPROUT_MS, createRandom(2));

        expect(later.active).toHaveLength(ACTIVE_SPOTS);
        expect(later.active.map((spot) => spot.id)).not.toContain(id);
        expect(later.queue).toEqual([]);
    });

    it("spaces the replacements, which sets the pace", () => {
        let state = fresh();

        for (const spot of state.active) {
            state = searchSpot(state, spot.id, EMPTY_CHAIN, NOW)!.state;
        }

        expect(state.active).toEqual([]);
        expect(sprout(state, SPOTS, NOW + SPROUT_MS * 3, createRandom(2)).active).toHaveLength(3);
    });

    it("brings back waiting times left far ahead by a changed clock", () => {
        const state = { ...withSpot(1), queue: [NOW + 3_600_000] };
        const next = sprout(state, SPOTS, NOW, createRandom(2));

        expect(next.queue[0]).toBeLessThanOrEqual(NOW + ACTIVE_SPOTS * SPROUT_MS);
    });
});

describe("lootOf", () => {
    it("gives mostly plain spots, some peeking Pokemon and few golden ones", () => {
        const rng = createRandom(5);
        const counts = { plain: 0, peek: 0, rare: 0 };

        for (let index = 0; index < 20_000; index++) {
            const { kind, pick } = lootOf(Math.floor(rng() * 1_000_000_000));

            counts[kind]++;
            expect(pick).toBeGreaterThanOrEqual(0);
            expect(pick).toBeLessThan(1);
        }

        expect(counts.plain / 20_000).toBeGreaterThan(0.78);
        expect(counts.peek / 20_000).toBeCloseTo(0.125, 1);
        expect(counts.rare / 20_000).toBeCloseTo(0.05, 1);
    });
});

describe("extendChain", () => {
    it("grows within the window and restarts after it", () => {
        const first = extendChain(EMPTY_CHAIN, NOW);

        expect(first.count).toBe(1);
        expect(extendChain(first, NOW + CHAIN_MS).count).toBe(2);
        expect(extendChain(first, NOW + CHAIN_MS + 1).count).toBe(1);
        expect(extendChain(first, NOW - 1).count).toBe(1);
    });
});

describe("searchSpot", () => {
    it("pays by kind, empties the spot and queues another", () => {
        const find = searchSpot(withSpot(seedOf("rare")), 3, EMPTY_CHAIN, NOW)!;

        expect(find.kind).toBe("rare");
        expect(find.coins).toBe(LOOT_COINS.rare);
        expect(find.state.earned).toBe(LOOT_COINS.rare);
        expect(find.state.active).toEqual([]);
        expect(find.state.queue).toEqual([NOW + SPROUT_MS]);
        expect(find.state.recent).toEqual([3]);
    });

    it("ignores a quiet spot, so a double press pays once", () => {
        const find = searchSpot(withSpot(1), 3, EMPTY_CHAIN, NOW)!;

        expect(searchSpot(find.state, 3, find.chain, NOW)).toBeNull();
    });

    it("adds the bonus to every fifth search in a row", () => {
        const chain = { count: CHAIN_LENGTH - 1, at: NOW };
        const find = searchSpot(withSpot(seedOf("plain")), 3, chain, NOW + 100)!;

        expect(find.bonus).toBe(CHAIN_BONUS);
        expect(find.coins).toBe(LOOT_COINS.plain + CHAIN_BONUS);
    });

    it("never goes past the daily limit", () => {
        const near = searchSpot(
            withSpot(seedOf("rare"), MEADOW_DAY_LIMIT - 5),
            3,
            EMPTY_CHAIN,
            NOW,
        )!;

        expect(near).toMatchObject({ coins: 5, capped: true });
        expect(near.state.earned).toBe(MEADOW_DAY_LIMIT);

        const over = searchSpot(withSpot(1, MEADOW_DAY_LIMIT), 3, EMPTY_CHAIN, NOW)!;

        expect(over).toMatchObject({ coins: 0, bonus: 0, capped: true });
    });

    it("keeps only the last searched spots out of the draw", () => {
        const state = { ...withSpot(1), recent: Array.from({ length: RECENT_SPOTS }, () => 9) };

        expect(searchSpot(state, 3, EMPTY_CHAIN, NOW)!.state.recent).toHaveLength(RECENT_SPOTS);
    });

    it("needs a few minutes for a booster and more than one sweep for the day", () => {
        const rng = createRandom(9);
        let state = fresh();
        let chain = EMPTY_CHAIN;
        let now = NOW;
        let coins = 0;
        let booster = 0;

        // A steady player: one search every two seconds, whenever something rustles
        while (now < NOW + 15 * 60_000) {
            state = sprout(state, SPOTS, now, rng);

            if (state.active.length > 0) {
                const find = searchSpot(state, state.active[0].id, chain, now)!;

                state = find.state;
                chain = find.chain;
                coins += find.coins;
            }

            if (!booster && coins >= 100) booster = now - NOW;

            now += 2000;
        }

        expect(booster).toBeGreaterThan(90_000);
        expect(booster).toBeLessThan(5 * 60_000);
        expect(coins).toBe(MEADOW_DAY_LIMIT);
    });
});

describe("sanitizeMeadow", () => {
    it("falls back to the empty meadow", () => {
        expect(sanitizeMeadow(null)).toEqual(EMPTY_MEADOW);
        expect(sanitizeMeadow("x")).toEqual(EMPTY_MEADOW);
    });

    it("drops bad entries and caps the earnings", () => {
        const state = sanitizeMeadow({
            day: "2026-12-16",
            earned: 9999,
            active: [{ id: 1, seed: 2 }, { id: 1, seed: 3 }, { id: -1, seed: 1 }, null],
            queue: [5, "a", -2],
            recent: [1, 2.5],
        });

        expect(state).toEqual({
            day: "2026-12-16",
            earned: MEADOW_DAY_LIMIT,
            active: [{ id: 1, seed: 2 }],
            queue: [5],
            recent: [1],
        });
    });
});

describe("dwellers", () => {
    const list = [
        { id: 1, name: "Bulbizarre", types: ["grass"], isLegendary: false, isMythical: false },
        { id: 7, name: "Carapuce", types: ["water"], isLegendary: false, isMythical: false },
        { id: 150, name: "Mewtwo", types: ["psychic"], isLegendary: true, isMythical: false },
    ] as const;
    const dwellers = buildDwellers(list.map((entry) => ({ ...entry, types: [...entry.types] })));

    it("sorts by first type and leaves legendary Pokemon out", () => {
        expect(dwellers.forest.map((entry) => entry.id)).toEqual([1]);
        expect(dwellers.water.map((entry) => entry.id)).toEqual([7]);
        expect(dwellers.meadow).toEqual([]);
    });

    it("picks inside the habitat", () => {
        expect(dwellerOf(dwellers, "water", 0.999)?.id).toBe(7);
        expect(dwellerOf(dwellers, "meadow", 0.5)).toBeUndefined();
    });
});

describe("findAnnouncement", () => {
    it("tells the coins, the Pokemon and the total", () => {
        const find = searchSpot(withSpot(seedOf("peek")), 3, EMPTY_CHAIN, NOW)!;

        expect(findAnnouncement(find, { id: 25, name: "Pikachu" })).toBe(
            "Pikachu détale et laisse 6 pièces. 6 sur 400 aujourd’hui.",
        );
    });

    it("says when the day is over", () => {
        const find = searchSpot(withSpot(1, MEADOW_DAY_LIMIT), 3, EMPTY_CHAIN, NOW)!;

        expect(findAnnouncement(find)).toContain("Plus de pièces");
    });
});
