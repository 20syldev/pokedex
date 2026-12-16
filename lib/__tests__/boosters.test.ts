import { describe, expect, it } from "vitest";

import {
    buildEntries,
    cardAnnouncement,
    chanceOfAtLeast,
    drawPack,
    EMPTY_BOOSTER_STATE,
    formatPercent,
    groupPool,
    HOLO_ODDS,
    openCards,
    PACK_SIZE,
    packsUntilPity,
    pickEntry,
    pickRarity,
    PITY_LIMIT,
    RARITIES,
    type RarityInput,
    rarityOf,
    rarityRank,
    rarityShares,
    sanitizeBoosterState,
} from "../boosters";
import { getAll } from "../pokemon";
import { createRandom } from "../random";

// Pool of the whole dex
const POOL = groupPool(buildEntries(getAll()));

/**
 * Builds a minimal Pokemon description from a stat total spread on the six stats.
 *
 * @param total - Base stat total, any integer
 * @param overrides - Fields to replace
 * @returns Input accepted by rarityOf
 */
function sample(total: number, overrides: Partial<RarityInput> = {}): RarityInput {
    const each = Math.floor(total / 6);

    return {
        stats: {
            hp: total - each * 5,
            attack: each,
            defense: each,
            specialAttack: each,
            specialDefense: each,
            speed: each,
        },
        isLegendary: false,
        isMythical: false,
        isBaby: false,
        evolution: { chain: 1, index: 0, stage: 0 },
        ...overrides,
    };
}

describe("rarityOf", () => {
    it("makes legendary, mythical and 600 total Pokemon ultra rare", () => {
        expect(rarityOf(sample(300, { isLegendary: true }))).toBe("ultra");
        expect(rarityOf(sample(300, { isMythical: true }))).toBe("ultra");
        expect(rarityOf(sample(600))).toBe("ultra");
    });

    it("keeps babies common whatever their stats", () => {
        expect(rarityOf(sample(480, { isBaby: true }))).toBe("common");
    });

    it("follows the base stat total", () => {
        expect(rarityOf(sample(300))).toBe("common");
        expect(rarityOf(sample(400))).toBe("uncommon");
        expect(rarityOf(sample(500))).toBe("rare");
        expect(rarityOf(sample(594))).toBe("rare");
    });

    it("lifts evolved Pokemon", () => {
        expect(rarityOf(sample(300, { evolution: { chain: 1, index: 1, stage: 1 } }))).toBe(
            "uncommon",
        );
        expect(rarityOf(sample(456, { evolution: { chain: 1, index: 2, stage: 2 } }))).toBe("rare");
        expect(rarityOf(sample(456, { evolution: { chain: 1, index: 1, stage: 1 } }))).toBe(
            "uncommon",
        );
    });

    it("depends on the data only, not on the id", () => {
        const [first] = buildEntries(getAll().slice(0, 1));
        const moved = buildEntries([{ ...getAll()[0], id: 999 }])[0];

        expect(moved.rarity).toBe(first.rarity);
    });

    it("spreads the real dataset over every tier, ultra rare being a minority", () => {
        for (const rarity of RARITIES) expect(POOL[rarity].length).toBeGreaterThan(50);

        expect(POOL.ultra.length).toBeLessThan(POOL.common.length);

        const total = RARITIES.reduce((sum, rarity) => sum + POOL[rarity].length, 0);

        expect(total).toBe(getAll().length);
    });

    it("puts well known Pokemon in the expected tier", () => {
        const byName = (name: string) =>
            buildEntries(getAll()).find((entry) => entry.name === name)?.rarity;

        expect(byName("Mewtwo")).toBe("ultra");
        expect(byName("Mew")).toBe("ultra");
        expect(byName("Dracolosse")).toBe("ultra");
        expect(byName("Dracaufeu")).toBe("rare");
        expect(byName("Chenipan")).toBe("common");
    });
});

describe("pickRarity", () => {
    it("follows the weights", () => {
        const rng = createRandom(1);
        const counts = { common: 0, uncommon: 0, rare: 0, ultra: 0 };

        for (let i = 0; i < 20000; i++) counts[pickRarity(rng)]++;

        expect(counts.common / 20000).toBeCloseTo(0.6, 1);
        expect(counts.uncommon / 20000).toBeCloseTo(0.28, 1);
        expect(counts.rare / 20000).toBeCloseTo(0.1, 1);
        expect(counts.ultra / 20000).toBeCloseTo(0.02, 1);
    });

    it("never goes under the minimum", () => {
        const rng = createRandom(2);

        for (let i = 0; i < 500; i++) {
            expect(rarityRank(pickRarity(rng, "rare"))).toBeGreaterThanOrEqual(2);
        }
    });
});

describe("pickEntry", () => {
    it("skips taken ids and falls back to a lower tier when a tier is used up", () => {
        const pool = groupPool([
            { id: 1, name: "A", types: ["fire"], rarity: "common" },
            { id: 2, name: "B", types: ["fire"], rarity: "rare" },
        ]);
        const rng = createRandom(3);

        expect(pickEntry(pool, "rare", rng, new Set())?.id).toBe(2);
        expect(pickEntry(pool, "rare", rng, new Set([2]))?.id).toBe(1);
        expect(pickEntry(pool, "common", rng, new Set([1]))?.id).toBe(2);
        expect(pickEntry(pool, "common", rng, new Set([1, 2]))).toBeUndefined();
    });
});

describe("drawPack", () => {
    it("draws five distinct Pokemon, weakest first", () => {
        const rng = createRandom(11);

        for (let i = 0; i < 300; i++) {
            const { cards } = drawPack(POOL, rng, EMPTY_BOOSTER_STATE);
            const ranks = cards.map((card) => rarityRank(card.entry.rarity));

            expect(cards).toHaveLength(PACK_SIZE);
            expect(new Set(cards.map((card) => card.entry.id)).size).toBe(PACK_SIZE);
            expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
        }
    });

    it("always holds an uncommon card or better", () => {
        const rng = createRandom(5);
        let guaranteed = 0;

        for (let i = 0; i < 5000; i++) {
            const { cards, guarantee } = drawPack(POOL, rng, EMPTY_BOOSTER_STATE);

            expect(cards.some((card) => rarityRank(card.entry.rarity) >= 1)).toBe(true);

            if (guarantee === "uncommon") guaranteed++;
        }

        expect(guaranteed / 5000).toBeCloseTo(Math.pow(0.6, PACK_SIZE), 1);
    });

    it("is reproducible with the same seed", () => {
        const a = drawPack(POOL, createRandom(42), EMPTY_BOOSTER_STATE);
        const b = drawPack(POOL, createRandom(42), EMPTY_BOOSTER_STATE);

        expect(a).toEqual(b);
    });

    it("rolls the holographic variant about once in HOLO_ODDS, apart from the rarity", () => {
        const rng = createRandom(9);
        let holo = 0;
        let cards = 0;
        const holoByRarity = { common: 0, ultra: 0 };
        const seenByRarity = { common: 0, ultra: 0 };

        for (let i = 0; i < 4000; i++) {
            for (const card of drawPack(POOL, rng, EMPTY_BOOSTER_STATE).cards) {
                cards++;

                if (card.holo) holo++;

                if (card.entry.rarity === "common" || card.entry.rarity === "ultra") {
                    seenByRarity[card.entry.rarity]++;

                    if (card.holo) holoByRarity[card.entry.rarity]++;
                }
            }
        }

        expect(holo / cards).toBeCloseTo(1 / HOLO_ODDS, 2);
        expect(holoByRarity.common / seenByRarity.common).toBeCloseTo(1 / HOLO_ODDS, 1);
        expect(holoByRarity.ultra / seenByRarity.ultra).toBeCloseTo(1 / HOLO_ODDS, 1);
    });

    it("counts packs without a rare card and resets on a hit", () => {
        const rng = createRandom(21);
        let state = EMPTY_BOOSTER_STATE;

        for (let i = 0; i < 200; i++) {
            const result = drawPack(POOL, rng, state);
            const hit = result.cards.some((card) => rarityRank(card.entry.rarity) >= 2);

            expect(result.state.opened).toBe(state.opened + 1);
            expect(result.state.sinceRare).toBe(hit ? 0 : state.sinceRare + 1);

            state = result.state;
        }
    });

    it("forces a rare card once the pity limit is reached", () => {
        const rng = createRandom(77);
        const due = { sinceRare: PITY_LIMIT - 1, opened: 30 };
        let pity = 0;

        for (let i = 0; i < 2000; i++) {
            const { cards, guarantee, state } = drawPack(POOL, rng, due);

            expect(cards.some((card) => rarityRank(card.entry.rarity) >= 2)).toBe(true);
            expect(state.sinceRare).toBe(0);

            if (guarantee === "pity") pity++;
        }

        expect(pity).toBeGreaterThan(0);
    });

    it("does not force a rare card before the limit", () => {
        const rng = createRandom(78);
        const early = { sinceRare: PITY_LIMIT - 2, opened: 30 };
        let misses = 0;

        for (let i = 0; i < 2000; i++) {
            const { cards, guarantee } = drawPack(POOL, rng, early);

            expect(guarantee).not.toBe("pity");

            if (!cards.some((card) => rarityRank(card.entry.rarity) >= 2)) misses++;
        }

        expect(misses).toBeGreaterThan(0);
    });
});

describe("drop rates", () => {
    it("lists the four rarities, the chances adding up to 1", () => {
        const shares = rarityShares(POOL);

        expect(shares.map((share) => share.rarity)).toEqual([...RARITIES]);
        expect(shares.reduce((sum, share) => sum + share.chance, 0)).toBeCloseTo(1, 10);
        expect(shares.reduce((sum, share) => sum + share.count, 0)).toBe(getAll().length);
    });

    it("computes the pack chances exactly, matching a simulation without pity", () => {
        const rng = createRandom(2024);
        const runs = 20000;
        let rare = 0;
        let ultra = 0;

        for (let i = 0; i < runs; i++) {
            const { cards } = drawPack(POOL, rng, EMPTY_BOOSTER_STATE);

            if (cards.some((card) => rarityRank(card.entry.rarity) >= 2)) rare++;

            if (cards.some((card) => card.entry.rarity === "ultra")) ultra++;
        }

        expect(chanceOfAtLeast("common")).toBe(1);
        expect(chanceOfAtLeast("uncommon")).toBe(1);
        expect(rare / runs).toBeCloseTo(chanceOfAtLeast("rare"), 1);
        expect(Math.abs(rare / runs - chanceOfAtLeast("rare"))).toBeLessThan(0.015);
        expect(Math.abs(ultra / runs - chanceOfAtLeast("ultra"))).toBeLessThan(0.01);
        expect(chanceOfAtLeast("ultra")).toBeLessThan(chanceOfAtLeast("rare"));
    });

    it("tells how many packs remain before the pity guarantee", () => {
        expect(packsUntilPity(EMPTY_BOOSTER_STATE)).toBe(PITY_LIMIT - 1);
        expect(packsUntilPity({ sinceRare: PITY_LIMIT - 1, opened: 9 })).toBe(0);
        expect(packsUntilPity({ sinceRare: PITY_LIMIT, opened: 9 })).toBe(0);
    });

    it("formats percentages the French way", () => {
        expect(formatPercent(0.6)).toBe("60\u00a0%");
        expect(formatPercent(0.02)).toBe("2\u00a0%");
        expect(formatPercent(0.094)).toBe("9,4\u00a0%");
    });
});

describe("sanitizeBoosterState", () => {
    it("keeps valid values and repairs the rest", () => {
        expect(sanitizeBoosterState({ sinceRare: 3, opened: 12 })).toEqual({
            sinceRare: 3,
            opened: 12,
        });
        expect(sanitizeBoosterState({ sinceRare: 99, opened: 1 }).sinceRare).toBe(PITY_LIMIT);
        expect(sanitizeBoosterState({ sinceRare: -1, opened: "x" })).toEqual(EMPTY_BOOSTER_STATE);
        expect(sanitizeBoosterState(null)).toEqual(EMPTY_BOOSTER_STATE);
        expect(sanitizeBoosterState("nope")).toEqual(EMPTY_BOOSTER_STATE);
    });
});

describe("openCards and announcements", () => {
    const entry = (id: number, name: string, rarity: "common" | "ultra" = "common") => ({
        entry: { id, name, types: ["fire" as const], rarity },
        holo: false,
    });

    it("marks new cards and counts copies against the collection", () => {
        const opened = openCards([entry(6, "Dracaufeu"), entry(25, "Pikachu")], { 25: 1 });

        expect(opened[0]).toMatchObject({ isNew: true, copies: 1 });
        expect(opened[1]).toMatchObject({ isNew: false, copies: 2 });
    });

    it("builds the sentence read by screen readers", () => {
        const card = { ...entry(6, "Dracaufeu", "ultra"), holo: true };

        expect(cardAnnouncement(2, 5, entry(6, "Dracaufeu", "ultra"), true)).toBe(
            "Carte 2 sur 5\u00a0: Dracaufeu, ultra rare, nouvelle",
        );
        expect(cardAnnouncement(5, 5, card, false)).toBe(
            "Carte 5 sur 5\u00a0: Dracaufeu, ultra rare, version holographique, doublon",
        );
    });
});
