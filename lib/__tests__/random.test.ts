import { describe, expect, it } from "vitest";

import { createRandom } from "../random";

describe("createRandom", () => {
    it("replays the same sequence for the same seed", () => {
        const a = createRandom(42);
        const b = createRandom(42);

        expect([a(), a(), a()]).toEqual([b(), b(), b()]);
        expect(createRandom(1)()).not.toBe(createRandom(2)());
    });

    it("returns floats in [0, 1)", () => {
        const random = createRandom(7);
        const values = Array.from({ length: 500 }, () => random());

        expect(values.every((value) => value >= 0 && value < 1)).toBe(true);
    });
});
