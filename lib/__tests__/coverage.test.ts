import { describe, expect, it } from "vitest";

import {
    analyzeTeam,
    buildVerdict,
    DANGER_THRESHOLD,
    defenseRows,
    listTypes,
    suggestPatches,
    teamStats,
    teamTypes,
} from "../coverage";
import { getAll, getById, getMany } from "../pokemon";
import { multiplier } from "../typechart";

// Two teams whose weaknesses are well known
const FIRE_TRIO = getMany([4, 37, 58]);
const KANTO_STARTERS = getMany([1, 4, 7]);

describe("listTypes", () => {
    it("writes French enumerations", () => {
        expect(listTypes([])).toBe("");
        expect(listTypes(["fire"])).toBe("Feu");
        expect(listTypes(["fire", "water"])).toBe("Feu et Eau");
        expect(listTypes(["fire", "water", "ice"])).toBe("Feu, Eau et Glace");
        expect(listTypes(["fire", "water", "ice", "rock"], 2)).toBe("Feu, Eau et 2 autres");
        expect(listTypes(["fire", "water", "ice"], 2)).toBe("Feu, Eau et 1 autre");
    });
});

describe("teamTypes and defenseRows", () => {
    it("lists distinct types in canonical order", () => {
        expect(teamTypes(KANTO_STARTERS)).toEqual(["fire", "water", "grass", "poison"]);
    });

    it("flags the types that hit at least three members", () => {
        const rows = defenseRows(FIRE_TRIO);
        const danger = rows.filter((row) => row.danger).map((row) => row.type);

        expect(DANGER_THRESHOLD).toBe(3);
        expect(danger).toEqual(["water", "ground", "rock"]);
        expect(rows.find((row) => row.type === "water")?.weak).toBe(3);
        expect(rows.find((row) => row.type === "fire")?.resist).toBe(3);
    });

    it("has one row per attacking type whose counts add up to the team size", () => {
        const rows = defenseRows(KANTO_STARTERS);

        expect(rows).toHaveLength(18);

        for (const row of rows) {
            expect(row.weak + row.resist + row.immune + row.neutral).toBe(3);
        }
    });
});

describe("teamStats", () => {
    it("averages stats and sums totals", () => {
        const stats = teamStats(KANTO_STARTERS);
        const total = KANTO_STARTERS.reduce(
            (sum, member) => sum + Object.values(member.stats).reduce((a, b) => a + b, 0),
            0,
        );

        expect(stats.sumTotal).toBe(total);
        expect(stats.averageTotal).toBeCloseTo(total / 3);
        expect(stats.average.hp).toBeCloseTo(
            KANTO_STARTERS.reduce((sum, member) => sum + member.stats.hp, 0) / 3,
        );
    });

    it("gives zeros for an empty team", () => {
        const stats = teamStats([]);

        expect(stats.sumTotal).toBe(0);
        expect(stats.averageTotal).toBe(0);
        expect(stats.average.speed).toBe(0);
    });
});

describe("analyzeTeam", () => {
    it("computes offensive coverage from the team's own types", () => {
        const analysis = analyzeTeam(KANTO_STARTERS);

        expect(analysis.covered.length + analysis.uncovered.length).toBe(18);
        expect(analysis.covered).toContain("grass");
        expect(analysis.covered).toContain("rock");
        expect(analysis.uncovered).toContain("dragon");
    });

    it("covers nothing with a lone normal type", () => {
        const analysis = analyzeTeam([getById(19)!]);

        expect(analysis.covered).toEqual([]);
        expect(analysis.uncovered).toHaveLength(18);
    });

    it("reports everything uncovered for an empty team", () => {
        const analysis = analyzeTeam([]);

        expect(analysis.count).toBe(0);
        expect(analysis.uncovered).toHaveLength(18);
        expect(analysis.dangerTypes).toEqual([]);
    });
});

describe("buildVerdict", () => {
    it("names the dangerous types in the weaknesses", () => {
        const verdict = buildVerdict(FIRE_TRIO);
        const text = verdict.weaknesses.join(" ");

        expect(text).toContain("Eau");
        expect(text).toContain("Sol");
        expect(text).toContain("Roche");
        expect(text).toContain("Trois membres ou plus partagent le type Feu");
        expect(text).toContain("3 emplacements libres");
    });

    it("always gives at least one sentence on each side", () => {
        for (const team of [[], KANTO_STARTERS, FIRE_TRIO]) {
            const verdict = buildVerdict(team);

            expect(verdict.strengths.length).toBeGreaterThan(0);
            expect(verdict.weaknesses.length).toBeGreaterThan(0);
        }
    });

    it("praises a fast, varied six", () => {
        const verdict = buildVerdict(getMany([6, 130, 25, 94, 65, 142]));

        expect(verdict.strengths.join(" ")).toContain("rapide");
        expect(verdict.weaknesses.join(" ")).not.toContain("emplacement");
    });
});

describe("suggestPatches", () => {
    const pool = getAll();

    it("gives nothing for an empty team", () => {
        expect(suggestPatches([], pool)).toEqual([]);
    });

    it("suggests at most three eligible, distinct Pokemon that patch the biggest gaps", () => {
        const picks = suggestPatches(FIRE_TRIO, pool);
        const ids = picks.map((pick) => pick.pokemon.id);

        expect(picks.length).toBeGreaterThan(0);
        expect(picks.length).toBeLessThanOrEqual(3);
        expect(new Set(ids).size).toBe(ids.length);

        for (const pick of picks) {
            expect([4, 37, 58]).not.toContain(pick.pokemon.id);
            expect(pick.pokemon.isLegendary || pick.pokemon.isMythical).toBe(false);
            expect(pick.pokemon.isBaby).toBe(false);
            expect(pick.resists.length + pick.hits.length).toBeGreaterThan(0);
            expect(multiplier("water", pick.pokemon.types)).toBeLessThanOrEqual(1);
        }
    });

    it("honours the limit", () => {
        expect(suggestPatches(FIRE_TRIO, pool, 1)).toHaveLength(1);
    });
});
