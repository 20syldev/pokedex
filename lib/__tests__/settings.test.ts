import { describe, expect, it } from "vitest";

import { DEFAULT_SETTINGS, resolveReducedMotion, sanitizeSettings } from "../settings";

describe("settings", () => {
    it("accepts the three motion values and rejects the rest", () => {
        expect(sanitizeSettings({ reducedMotion: "reduce" }).reducedMotion).toBe("reduce");
        expect(sanitizeSettings({ reducedMotion: "full" }).reducedMotion).toBe("full");
        expect(sanitizeSettings({ reducedMotion: "system" }).reducedMotion).toBe("system");
        expect(sanitizeSettings({ reducedMotion: "nope" })).toEqual(DEFAULT_SETTINGS);
        expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    });

    it("lets the user override the system", () => {
        expect(resolveReducedMotion("system", true)).toBe(true);
        expect(resolveReducedMotion("system", false)).toBe(false);
        expect(resolveReducedMotion("reduce", false)).toBe(true);
        expect(resolveReducedMotion("full", true)).toBe(false);
    });
});
