import { describe, expect, it } from "vitest";

import {
    addCaught,
    addCoins,
    canClaimDaily,
    claimDaily,
    collectionCounts,
    EMPTY_COLLECTION,
    isCaught,
    localDateKey,
    markSeen,
    sanitizeCollection,
    spendCoins,
} from "../collection";
import { DAILY_COINS } from "../constants";

describe("collection reducers", () => {
    it("marks Pokemon as seen without duplicates, sorted", () => {
        const state = markSeen(EMPTY_COLLECTION, [25, 1, 25, 0, 99999]);

        expect(state.seen).toEqual([1, 25]);
        expect(markSeen(state, [1])).toBe(state);
    });

    it("counts copies and reports new Pokemon once", () => {
        const first = addCaught(EMPTY_COLLECTION, [25, 25, 7]);

        expect(first.newIds).toEqual([25, 7]);
        expect(first.state.caught).toEqual({ 7: 1, 25: 2 });

        const second = addCaught(first.state, [25, 1]);

        expect(second.newIds).toEqual([1]);
        expect(second.state.caught[25]).toBe(3);
    });

    it("marks caught Pokemon as seen too", () => {
        const { state } = addCaught(EMPTY_COLLECTION, [4]);

        expect(state.seen).toEqual([4]);
        expect(isCaught(state, 4)).toBe(true);
        expect(isCaught(state, 5)).toBe(false);
    });

    it("ignores invalid ids when catching", () => {
        const result = addCaught(EMPTY_COLLECTION, [0, -1, 1026]);

        expect(result.state).toBe(EMPTY_COLLECTION);
        expect(result.newIds).toEqual([]);
    });

    it("counts seen, caught and copies", () => {
        const { state } = addCaught(markSeen(EMPTY_COLLECTION, [9]), [1, 1, 2]);

        expect(collectionCounts(state)).toEqual({ seen: 3, caught: 2, copies: 3, total: 1025 });
    });

    it("adds and spends coins", () => {
        const rich = addCoins(EMPTY_COLLECTION, 250);

        expect(rich.coins).toBe(250);
        expect(addCoins(rich, -5)).toBe(rich);
        expect(addCoins(rich, 1.5)).toBe(rich);

        const spent = spendCoins(rich, 100);

        expect(spent.ok).toBe(true);
        expect(spent.state.coins).toBe(150);
    });

    it("refuses to spend more than the balance", () => {
        const poor = addCoins(EMPTY_COLLECTION, 50);
        const result = spendCoins(poor, 100);

        expect(result.ok).toBe(false);
        expect(result.state).toBe(poor);
        expect(spendCoins(poor, 0).ok).toBe(false);
        expect(spendCoins(poor, -10).ok).toBe(false);
    });
});

describe("daily reward", () => {
    it("builds local calendar day keys", () => {
        expect(localDateKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
        expect(localDateKey(new Date(2026, 11, 31, 0, 0))).toBe("2026-12-31");
    });

    it("grants the reward once per day", () => {
        const first = claimDaily(EMPTY_COLLECTION, "2026-12-15");

        expect(first.granted).toBe(DAILY_COINS);
        expect(first.state.coins).toBe(DAILY_COINS);
        expect(first.state.lastDaily).toBe("2026-12-15");

        const again = claimDaily(first.state, "2026-12-15");

        expect(again.granted).toBe(0);
        expect(again.state).toBe(first.state);

        const nextDay = claimDaily(first.state, "2026-12-16");

        expect(nextDay.granted).toBe(DAILY_COINS);
        expect(nextDay.state.coins).toBe(DAILY_COINS * 2);
    });

    it("is worth three booster packs", () => {
        expect(DAILY_COINS).toBe(300);
    });

    it("does not pay twice when the clock goes back", () => {
        expect(canClaimDaily("2026-12-15", "2026-12-14")).toBe(false);
        expect(canClaimDaily("2026-12-15", "2026-12-15")).toBe(false);
        expect(canClaimDaily("2026-12-15", "2027-01-01")).toBe(true);
        expect(canClaimDaily("", "2026-12-15")).toBe(true);
    });
});

describe("sanitizeCollection", () => {
    it("falls back to empty on garbage", () => {
        expect(sanitizeCollection(null)).toEqual(EMPTY_COLLECTION);
        expect(sanitizeCollection("x")).toEqual(EMPTY_COLLECTION);
    });

    it("drops invalid entries and keeps the valid ones", () => {
        const state = sanitizeCollection({
            seen: [3, 3, "x", 0, 2000],
            caught: { "1": 2, "2": 0, abc: 1, "5000": 1, "9": -1, "10": 1.5 },
            coins: -5,
            lastDaily: 42,
        });

        expect(state.caught).toEqual({ 1: 2 });
        expect(state.seen).toEqual([1, 3]);
        expect(state.coins).toBe(0);
        expect(state.lastDaily).toBe("");
    });

    it("round-trips a valid collection through JSON", () => {
        const { state } = addCaught(addCoins(EMPTY_COLLECTION, 40), [6, 6, 150]);

        expect(sanitizeCollection(JSON.parse(JSON.stringify(state)))).toEqual(state);
    });
});
