import { describe, expect, it } from "vitest";

import {
    formatCount,
    formatHeight,
    formatMultiplier,
    formatNumber,
    formatWeight,
    statLabel,
    statTotal,
    typeName,
} from "../format";

describe("format", () => {
    it("pads the dex number to three digits", () => {
        expect(formatNumber(7)).toBe("#007");
        expect(formatNumber(151)).toBe("#151");
        expect(formatNumber(1025)).toBe("#1025");
    });

    it("uses a decimal comma and a non-breaking space for measures", () => {
        expect(formatWeight(9)).toBe("9,0 kg");
        expect(formatWeight(6.9)).toBe("6,9 kg");
        expect(formatWeight(999.9)).toBe("999,9 kg");
        expect(formatHeight(0.5)).toBe("0,5 m");
        expect(formatHeight(20)).toBe("20,0 m");
    });

    it("groups thousands with a non-breaking space", () => {
        expect(formatCount(1025)).toBe("1 025");
        expect(formatCount(314)).toBe("314");
        expect(formatCount(1234567)).toBe("1 234 567");
    });

    it("returns French type names", () => {
        expect(typeName("electric")).toBe("Électrik");
        expect(typeName("fairy")).toBe("Fée");
        expect(typeName("dark")).toBe("Ténèbres");
    });

    it("returns stat labels in both lengths", () => {
        expect(statLabel("hp")).toBe("PV");
        expect(statLabel("specialAttack")).toBe("Att. spé.");
        expect(statLabel("specialAttack", "long")).toBe("Attaque spéciale");
    });

    it("totals the base stats", () => {
        const stats = {
            hp: 44,
            attack: 48,
            defense: 65,
            specialAttack: 50,
            specialDefense: 64,
            speed: 43,
        };

        expect(statTotal(stats)).toBe(314);
    });

    it("formats multipliers", () => {
        expect(formatMultiplier(4)).toBe("×4");
        expect(formatMultiplier(0.5)).toBe("×0,5");
        expect(formatMultiplier(0.25)).toBe("×0,25");
        expect(formatMultiplier(0)).toBe("0");
    });
});
