import { describe, expect, it } from "vitest";

import { isPokemonId, POKEMON_COUNT } from "../constants";

describe("isPokemonId", () => {
    it("accepts integers from 1 to the dataset size", () => {
        expect(isPokemonId(1)).toBe(true);
        expect(isPokemonId(POKEMON_COUNT)).toBe(true);
    });

    it("refuses everything else", () => {
        expect(isPokemonId(0)).toBe(false);
        expect(isPokemonId(1.5)).toBe(false);
        expect(isPokemonId("7")).toBe(false);
        expect(isPokemonId(POKEMON_COUNT + 1)).toBe(false);
    });
});
