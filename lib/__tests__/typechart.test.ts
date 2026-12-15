import { describe, expect, it } from "vitest";

import {
    bestMultiplier,
    coverage,
    defensiveProfile,
    multiplier,
    POKEMON_TYPES,
    teamDefense,
    teamGaps,
    typeEffectiveness,
    uncovered,
    weaknesses,
} from "../typechart";

describe("type chart", () => {
    it("has 18 types", () => {
        expect(POKEMON_TYPES).toHaveLength(18);
        expect(new Set(POKEMON_TYPES).size).toBe(18);
    });

    it("keeps the generation 6 totals: 51 super effective pairs and 8 immunities", () => {
        let superEffective = 0;
        let immune = 0;

        for (const attack of POKEMON_TYPES) {
            for (const defend of POKEMON_TYPES) {
                const value = typeEffectiveness(attack, defend);

                if (value === 2) superEffective += 1;
                if (value === 0) immune += 1;
            }
        }

        expect(superEffective).toBe(51);
        expect(immune).toBe(8);
    });

    it("makes Ghost and Normal immune to each other", () => {
        expect(multiplier("normal", ["ghost"])).toBe(0);
        expect(multiplier("ghost", ["normal"])).toBe(0);
        expect(multiplier("fighting", ["ghost"])).toBe(0);
    });

    it("gives the other classic immunities", () => {
        expect(multiplier("electric", ["ground"])).toBe(0);
        expect(multiplier("ground", ["flying"])).toBe(0);
        expect(multiplier("psychic", ["dark"])).toBe(0);
        expect(multiplier("poison", ["steel"])).toBe(0);
    });

    it("handles Fairy against Dragon in both directions", () => {
        expect(multiplier("dragon", ["fairy"])).toBe(0);
        expect(multiplier("fairy", ["dragon"])).toBe(2);
        expect(multiplier("steel", ["fairy"])).toBe(2);
        expect(multiplier("poison", ["fairy"])).toBe(2);
    });

    it("multiplies for double types", () => {
        expect(multiplier("ice", ["dragon", "flying"])).toBe(4);
        expect(multiplier("rock", ["fire", "flying"])).toBe(4);
        expect(multiplier("grass", ["water", "ground"])).toBe(4);
        expect(multiplier("fire", ["water", "rock"])).toBe(0.25);
        expect(multiplier("electric", ["water", "ground"])).toBe(0);
        expect(multiplier("water", ["fire", "ground"])).toBe(4);
        expect(multiplier("fighting", ["normal", "ghost"])).toBe(0);
    });

    it("cancels a weakness with a resistance", () => {
        expect(multiplier("ground", ["flying", "water"])).toBe(0);
        expect(multiplier("grass", ["water", "fire"])).toBe(1);
        expect(multiplier("electric", ["water", "flying"])).toBe(4);
    });

    it("treats an empty defender as neutral", () => {
        expect(multiplier("fire", [])).toBe(1);
    });

    it("groups the weaknesses of Charizard", () => {
        const groups = weaknesses(["fire", "flying"]);

        expect(groups[4]).toEqual(["rock"]);
        expect(groups[2]).toEqual(["water", "electric"]);
        expect(groups[0]).toEqual(["ground"]);
        expect(groups[0.5]).toEqual(["fire", "fighting", "steel", "fairy"]);
        expect(groups[0.25]).toEqual(["grass", "bug"]);
    });

    it("puts every attacking type in exactly one group", () => {
        for (const types of [["normal"], ["water", "ground"], ["steel", "flying"]] as const) {
            const groups = weaknesses(types);
            const all = Object.values(groups).flat();

            expect(all).toHaveLength(18);
            expect(new Set(all).size).toBe(18);
        }
    });

    it("builds a defensive profile", () => {
        const profile = defensiveProfile(["ghost"]);

        expect(profile.normal).toBe(0);
        expect(profile.fighting).toBe(0);
        expect(profile.ghost).toBe(2);
        expect(profile.bug).toBe(0.5);
    });

    it("finds the best multiplier of several attack types", () => {
        expect(bestMultiplier(["normal", "fighting"], ["steel"])).toBe(2);
        expect(bestMultiplier(["normal"], ["ghost"])).toBe(0);
        expect(bestMultiplier([], ["water"])).toBe(0);
    });

    it("computes the offensive coverage of a set of types", () => {
        const groups = coverage(["fire", "ground"]);

        expect(groups[2]).toEqual([
            "fire",
            "electric",
            "grass",
            "ice",
            "poison",
            "bug",
            "rock",
            "steel",
        ]);
        expect(groups[0]).toEqual([]);
    });

    it("lists what a type set cannot hit super effectively", () => {
        expect(uncovered(["normal"])).toHaveLength(18);
        expect(uncovered(["fighting", "fire", "ground", "ice"])).not.toContain("steel");
        expect(uncovered(["ghost"])).not.toContain("psychic");
    });

    it("summarises the defence of a team", () => {
        const rows = teamDefense([["fire"], ["water"], ["grass", "poison"]]);
        const fire = rows.find((row) => row.type === "fire");

        expect(fire).toEqual({ type: "fire", weak: 1, resist: 2, immune: 0, neutral: 0 });
        expect(rows).toHaveLength(18);
        expect(rows.every((row) => row.weak + row.resist + row.immune + row.neutral === 3)).toBe(
            true,
        );
    });

    it("flags the types a team is weak to", () => {
        expect(teamGaps([["flying"], ["bug"], ["fire"]])).toContain("rock");
        expect(teamGaps([["steel"], ["steel"]])).toContain("fire");
        expect(teamGaps([["ghost"], ["normal"]])).not.toContain("normal");
    });
});
