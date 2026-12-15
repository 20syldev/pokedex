import { describe, expect, it } from "vitest";

import { contrastRatio, luminance, mix, parseHex, toHex } from "../contrast";

describe("parseHex", () => {
    it("parses six and three digit colours", () => {
        expect(parseHex("#dc0a2d")).toEqual({ r: 220, g: 10, b: 45 });
        expect(parseHex("#FFF")).toEqual({ r: 255, g: 255, b: 255 });
    });

    it("rejects malformed values", () => {
        expect(parseHex("dc0a2d")).toBeNull();
        expect(parseHex("#12345")).toBeNull();
        expect(parseHex("var(--x)")).toBeNull();
    });
});

describe("toHex", () => {
    it("rounds and clamps channels", () => {
        expect(toHex({ r: 220.4, g: -3, b: 300 })).toBe("#dc00ff");
    });
});

describe("luminance", () => {
    it("returns the extremes for black and white", () => {
        expect(luminance({ r: 0, g: 0, b: 0 })).toBe(0);
        expect(luminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 5);
    });
});

describe("contrastRatio", () => {
    it("gives 21 for black on white in either order", () => {
        expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
        expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 5);
    });

    it("gives 1 for identical colours", () => {
        expect(contrastRatio("#dc0a2d", "#dc0a2d")).toBeCloseTo(1, 5);
    });

    it("matches the known value for white on the Pokedex red", () => {
        expect(contrastRatio("#ffffff", "#dc0a2d")).toBeGreaterThan(4.9);
    });

    it("returns NaN for an invalid colour", () => {
        expect(contrastRatio("#fff", "red")).toBeNaN();
    });
});

describe("mix", () => {
    it("blends in sRGB", () => {
        expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
        expect(mix("#ff0000", "#ffffff", 0)).toBe("#ffffff");
        expect(mix("#ff0000", "#ffffff", 1)).toBe("#ff0000");
    });
});
