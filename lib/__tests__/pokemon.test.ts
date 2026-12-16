import { describe, expect, it } from "vitest";

import { POKEMON_COUNT } from "../constants";
import { statTotal } from "../format";
import {
    filterPokemon,
    getAll,
    getById,
    getBySlug,
    getMany,
    normalize,
    queryPokemon,
    search,
    sortPokemon,
    summarize,
} from "../pokemon";

// The whole dataset
const all = getAll();

describe("pokemon loaders", () => {
    it("loads the whole dataset", () => {
        expect(all).toHaveLength(POKEMON_COUNT);
        expect(all.every((pokemon, index) => pokemon.id === index + 1)).toBe(true);
    });

    it("finds by id and by slug", () => {
        expect(getById(7)?.name).toBe("Carapuce");
        expect(getBySlug("squirtle")?.id).toBe(7);
        expect(getById(0)).toBeUndefined();
        expect(getById(1026)).toBeUndefined();
        expect(getById(1.5)).toBeUndefined();
        expect(getBySlug("missingno")).toBeUndefined();
    });

    it("keeps the real data of Carapuce", () => {
        const squirtle = getById(7);

        expect(squirtle?.weight).toBe(9);
        expect(squirtle?.height).toBe(0.5);
    });

    it("resolves many ids in order and skips unknown ones", () => {
        expect(getMany([25, 9999, 1]).map((pokemon) => pokemon.name)).toEqual([
            "Pikachu",
            "Bulbizarre",
        ]);
    });

    it("summarises to four fields", () => {
        expect(Object.keys(summarize(all[0])).sort()).toEqual(["id", "name", "slug", "types"]);
    });
});

describe("search", () => {
    it("normalises accents, case and punctuation", () => {
        expect(normalize("Électrik")).toBe("electrik");
        expect(normalize("M. Mime")).toBe("m mime");
        expect(normalize("  Porygon-Z ")).toBe("porygon z");
    });

    it("ignores accents and case in names", () => {
        expect(search(all, "evoli")[0].name).toBe("Évoli");
        expect(search(all, "ÉVOLI")[0].name).toBe("Évoli");
        expect(search(all, "salameche")[0].id).toBe(4);
    });

    it("matches numbers in several spellings", () => {
        expect(search(all, "#007")[0].name).toBe("Carapuce");
        expect(search(all, "007")[0].name).toBe("Carapuce");
        expect(search(all, "7")[0].name).toBe("Carapuce");
        expect(search(all, "1025")[0].id).toBe(1025);
    });

    it("ranks exact, prefix and substring matches in that order", () => {
        const names = search(all, "pika").map((pokemon) => pokemon.name);

        expect(names[0]).toBe("Pikachu");
        expect(search(all, "chu").some((pokemon) => pokemon.name === "Pikachu")).toBe(true);
    });

    it("finds names with spaces or dots when typed without them", () => {
        expect(search(all, "mmime")[0].name).toBe("M. Mime");
        expect(search(all, "m mime")[0].name).toBe("M. Mime");
        expect(search(all, "mime").map((pokemon) => pokemon.name)).toEqual(["Mime Jr.", "M. Mime"]);
    });

    it("falls back to the English slug", () => {
        expect(search(all, "bulbasaur")[0].id).toBe(1);
    });

    it("returns a copy of the list for an empty query", () => {
        const result = search(all, "  ");

        expect(result).toHaveLength(POKEMON_COUNT);
        expect(result).not.toBe(all);
    });

    it("returns nothing for a query that matches nothing", () => {
        expect(search(all, "zzzzzz")).toEqual([]);
    });
});

describe("filters", () => {
    it("filters by one type", () => {
        const fire = filterPokemon(all, { types: ["fire"] });

        expect(fire.length).toBeGreaterThan(50);
        expect(fire.every((pokemon) => pokemon.types.includes("fire"))).toBe(true);
    });

    it("matches any or all of several types", () => {
        const any = filterPokemon(all, { types: ["fire", "flying"] });
        const both = filterPokemon(all, { types: ["fire", "flying"], typeMatch: "all" });

        expect(any.length).toBeGreaterThan(both.length);
        expect(both.map((pokemon) => pokemon.name)).toContain("Dracaufeu");
    });

    it("filters by generation", () => {
        const first = filterPokemon(all, { generations: [1] });

        expect(first).toHaveLength(151);
        expect(filterPokemon(all, { generations: [1, 2] })).toHaveLength(251);
    });

    it("filters legendary and mythical Pokemon", () => {
        const legendary = filterPokemon(all, { legendary: true });
        const regular = filterPokemon(all, { legendary: false });

        expect(legendary.map((pokemon) => pokemon.name)).toContain("Mew");
        expect(legendary.length + regular.length).toBe(POKEMON_COUNT);
        expect(regular.map((pokemon) => pokemon.name)).not.toContain("Mewtwo");
    });

    it("combines filters and ignores empty ones", () => {
        expect(filterPokemon(all, { types: [], generations: [] })).toHaveLength(POKEMON_COUNT);
        expect(
            filterPokemon(all, { types: ["psychic"], generations: [1], legendary: true }),
        ).toHaveLength(2);
    });
});

describe("sorters", () => {
    it("sorts by name with French collation", () => {
        const names = sortPokemon(all.slice(0, 151), "name").map((pokemon) => pokemon.name);

        expect(names[0]).toBe("Abo");
        expect(names).toEqual(
            [...names].sort((a, b) => a.localeCompare(b, "fr", { sensitivity: "base" })),
        );
    });

    it("sorts descending by base stat total", () => {
        const sorted = sortPokemon(all, "total", "desc");

        expect(sorted[0].name).toBe("Arceus");
        expect(statTotal(sorted[0].stats)).toBeGreaterThanOrEqual(statTotal(sorted[1].stats));
    });

    it("sorts by weight, heaviest first", () => {
        expect(sortPokemon(all, "weight", "desc")[0].name).toBe("Cosmovum");
    });

    it("does not mutate its input", () => {
        const input = all.slice(0, 5);
        const copy = [...input];

        sortPokemon(input, "name", "desc");

        expect(input).toEqual(copy);
    });

    it("breaks ties by ascending id in both directions", () => {
        const twins = [3, 1, 2].map((id) => ({ ...all[0], id }));

        expect(sortPokemon(twins, "name").map((pokemon) => pokemon.id)).toEqual([1, 2, 3]);
        expect(sortPokemon(twins, "name", "desc").map((pokemon) => pokemon.id)).toEqual([1, 2, 3]);
    });
});

describe("queryPokemon", () => {
    it("filters, searches and sorts in one call", () => {
        const result = queryPokemon(all, {
            query: "a",
            filters: { generations: [1], types: ["water"] },
            sort: { key: "name" },
        });

        expect(result.length).toBeGreaterThan(5);
        expect(result.every((pokemon) => pokemon.generation === 1)).toBe(true);
    });

    it("keeps relevance order without explicit sort", () => {
        expect(queryPokemon(all, { query: "pikachu" })[0].id).toBe(25);
    });
});
