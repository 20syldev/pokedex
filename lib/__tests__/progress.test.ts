import { describe, expect, it } from "vitest";

import { addCaught, EMPTY_COLLECTION, markSeen } from "../collection";
import { getAll } from "../pokemon";
import {
    createStatusLookup,
    filterEntries,
    percent,
    plural,
    progressByGeneration,
    progressByType,
    progressOf,
    statusCounts,
    type TrackEntry,
} from "../progress";

// Entries of the whole dex
const ENTRIES: TrackEntry[] = getAll().map((pokemon) => ({
    id: pokemon.id,
    slug: pokemon.slug,
    name: pokemon.name,
    types: pokemon.types,
    generation: pokemon.generation,
}));

// Collection with seen and caught Pokemon of two generations
const STATE = addCaught(markSeen(EMPTY_COLLECTION, [2, 3, 152]), [1, 1, 4, 25]).state;

describe("status lookup", () => {
    it("tells caught, seen and unseen apart", () => {
        const status = createStatusLookup(STATE);

        expect(status(1)).toBe("caught");
        expect(status(2)).toBe("seen");
        expect(status(5)).toBe("unseen");
    });
});

describe("progress", () => {
    it("counts seen with the caught ones included", () => {
        expect(progressOf(ENTRIES, STATE)).toEqual({ total: 1025, seen: 6, caught: 3 });
        expect(progressOf([], STATE)).toEqual({ total: 0, seen: 0, caught: 0 });
    });

    it("splits by generation and keeps the totals", () => {
        const rows = progressByGeneration(ENTRIES, STATE);

        expect(rows).toHaveLength(9);
        expect(rows[0]).toMatchObject({
            generation: 1,
            region: "Kanto",
            total: 151,
            seen: 5,
            caught: 3,
        });
        expect(rows[1]).toMatchObject({ generation: 2, total: 100, seen: 1, caught: 0 });
        expect(rows.reduce((sum, row) => sum + row.total, 0)).toBe(1025);
    });

    it("splits by type and counts a dual type for both", () => {
        const rows = progressByType(ENTRIES, STATE);
        const grass = rows.find((row) => row.type === "grass");
        const poison = rows.find((row) => row.type === "poison");

        expect(rows).toHaveLength(18);
        expect(grass?.caught).toBe(1);
        expect(poison?.caught).toBe(1);
        expect(grass?.seen).toBe(4);
    });

    it("rounds the percentage down so 100 means complete", () => {
        expect(percent(1024, 1025)).toBe(99);
        expect(percent(1025, 1025)).toBe(100);
        expect(percent(0, 1025)).toBe(0);
        expect(percent(5, 0)).toBe(0);
    });
});

describe("filters", () => {
    it("filters by state and generation", () => {
        const caught = filterEntries(ENTRIES, STATE, { status: "caught", generation: "all" });
        const seenJohto = filterEntries(ENTRIES, STATE, { status: "seen", generation: 2 });
        const kanto = filterEntries(ENTRIES, STATE, { status: "all", generation: 1 });

        expect(caught.map((entry) => entry.id)).toEqual([1, 4, 25]);
        expect(seenJohto.map((entry) => entry.id)).toEqual([152]);
        expect(kanto).toHaveLength(151);
    });

    it("counts every filter choice for a generation", () => {
        expect(statusCounts(ENTRIES, STATE, "all")).toEqual({
            all: 1025,
            unseen: 1019,
            seen: 3,
            caught: 3,
        });
        expect(statusCounts(ENTRIES, STATE, 1)).toEqual({
            all: 151,
            unseen: 146,
            seen: 2,
            caught: 3,
        });
    });
});

describe("plural", () => {
    it("pluralises from two upwards, as French does", () => {
        expect(plural(0, "capturé")).toBe("capturé");
        expect(plural(1, "capturé")).toBe("capturé");
        expect(plural(2, "capturé")).toBe("capturés");
    });
});
