import { describe, expect, it } from "vitest";

import { bestIndexes, compareVerdict, statRows } from "../compare";
import { getById } from "../pokemon";

// Three final forms used across the comparisons
const CHARIZARD = getById(6)!;
const BLASTOISE = getById(9)!;
const VENUSAUR = getById(3)!;

describe("bestIndexes", () => {
    it("marks the maximum and every tie for it", () => {
        expect(bestIndexes([50, 80, 60])).toEqual([1]);
        expect(bestIndexes([80, 80, 60])).toEqual([0, 1]);
    });

    it("marks nothing when all values are level or there is nothing to compare", () => {
        expect(bestIndexes([70, 70])).toEqual([]);
        expect(bestIndexes([70])).toEqual([]);
        expect(bestIndexes([])).toEqual([]);
    });
});

describe("statRows", () => {
    it("gives six stats and a total with the best positions", () => {
        const rows = statRows([CHARIZARD, BLASTOISE]);
        const speed = rows.find((row) => row.key === "speed");

        expect(rows.map((row) => row.key)).toEqual([
            "hp",
            "attack",
            "defense",
            "specialAttack",
            "specialDefense",
            "speed",
            "total",
        ]);
        expect(speed?.values).toEqual([100, 78]);
        expect(speed?.best).toEqual([0]);
        expect(rows[rows.length - 1].values).toEqual([534, 530]);
        expect(rows[rows.length - 1].best).toEqual([0]);
    });
});

describe("compareVerdict", () => {
    it("asks for two Pokemon when there is one or none", () => {
        expect(compareVerdict([])).toContain("au moins deux");
        expect(compareVerdict([CHARIZARD])).toContain("au moins deux");
    });

    it("names the faster and the sturdier of two", () => {
        expect(compareVerdict([CHARIZARD, BLASTOISE])).toBe(
            "Dracaufeu est plus rapide, Tortank est plus résistant et Dracaufeu frappe plus fort.",
        );
    });

    it("uses superlatives for three", () => {
        const text = compareVerdict([CHARIZARD, BLASTOISE, VENUSAUR]);

        expect(text).toContain("est le plus rapide");
        expect(text.endsWith(".")).toBe(true);
    });

    it("says so when the two are level", () => {
        expect(compareVerdict([CHARIZARD, CHARIZARD])).toContain("à égalité");
    });
});
