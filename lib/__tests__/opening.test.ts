import { describe, expect, it } from "vitest";

import { type DrawnCard, RARITIES } from "@/lib/boosters";
import {
    CARD_EFFECTS,
    cardEffect,
    isSwipe,
    LOCK_MS,
    sparkRing,
    TEAR_COMMIT,
    tearCommits,
    tearProgress,
    tiltOf,
} from "@/lib/opening";

/**
 * Builds a drawn card.
 *
 * @param rarity - Rarity of the card
 * @param holo - Holographic variant
 * @returns A Pikachu card of that rarity
 */
function card(rarity: DrawnCard["entry"]["rarity"], holo = false): DrawnCard {
    return { entry: { id: 25, name: "Pikachu", types: ["electric"], rarity }, holo };
}

describe("cardEffect", () => {
    it("gets longer and brighter with the rarity", () => {
        const effects = RARITIES.map((rarity) => cardEffect(card(rarity)));

        for (let index = 1; index < effects.length; index++) {
            expect(effects[index].wait).toBeGreaterThan(effects[index - 1].wait);
            expect(effects[index].flip).toBeGreaterThan(effects[index - 1].flip);
            expect(effects[index].sparks).toBeGreaterThan(effects[index - 1].sparks);
        }
    });

    it("gives a holographic common some sparks", () => {
        expect(cardEffect(card("common", true)).sparks).toBeGreaterThan(0);
        expect(cardEffect(card("ultra", true))).toEqual(CARD_EFFECTS.ultra);
    });

    it("keeps at most three flashes a second", () => {
        expect(1000 / LOCK_MS).toBeLessThanOrEqual(3);
    });
});

describe("tear", () => {
    it("goes from 0 to 1 in both directions", () => {
        expect(tearProgress(0, 200)).toBe(0);
        expect(tearProgress(85, 200)).toBeCloseTo(0.5);
        expect(tearProgress(-85, 200)).toBeCloseTo(0.5);
        expect(tearProgress(900, 200)).toBe(1);
        expect(tearProgress(10, 0)).toBe(0);
    });

    it("commits past the threshold or on a quick swipe", () => {
        expect(tearCommits(TEAR_COMMIT, 0)).toBe(true);
        expect(tearCommits(0.3, 0.1)).toBe(false);
        expect(tearCommits(0.3, 1.2)).toBe(true);
        expect(tearCommits(0.05, 3)).toBe(false);
    });
});

describe("pointer helpers", () => {
    it("tells a swipe from a tap or a scroll", () => {
        expect(isSwipe(-80, 10)).toBe(true);
        expect(isSwipe(10, 0)).toBe(false);
        expect(isSwipe(60, 90)).toBe(false);
    });

    it("tilts from -1 to 1 around the center", () => {
        expect(tiltOf(50, 100, 100, 200)).toEqual({ x: 0, y: 0 });
        expect(tiltOf(0, 200, 100, 200)).toEqual({ x: -1, y: 1 });
        expect(tiltOf(500, -500, 100, 200)).toEqual({ x: 1, y: -1 });
        expect(tiltOf(5, 5, 0, 0)).toEqual({ x: 0, y: 0 });
    });

    it("lays out a stable ring of sparks", () => {
        expect(sparkRing(12, 3)).toHaveLength(12);
        expect(sparkRing(12, 3)).toEqual(sparkRing(12, 3));

        for (const spark of sparkRing(30)) {
            expect(Math.hypot(spark.x, spark.y)).toBeGreaterThanOrEqual(30);
            expect(Math.hypot(spark.x, spark.y)).toBeLessThanOrEqual(58);
        }
    });
});
