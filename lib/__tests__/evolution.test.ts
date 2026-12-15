import { describe, expect, it } from "vitest";

import { chainIds, getChainOf } from "../evolution";

describe("evolution chains", () => {
    it("finds the chain of a Pokemon and lists its members", () => {
        const chain = getChainOf(7);

        expect(chain).toBeDefined();
        expect(chainIds(chain!.chain)).toEqual([7, 8, 9]);
        expect(getChainOf(9)).toBe(chain);
    });

    it("handles branching chains", () => {
        const eevee = getChainOf(133);

        expect(eevee?.chain.children.length).toBeGreaterThanOrEqual(8);
    });

    it("returns undefined for an unknown Pokemon", () => {
        expect(getChainOf(0)).toBeUndefined();
    });
});
