import { describe, expect, it } from "vitest";

import { isNavActive, NAV_ITEMS } from "../nav";

/**
 * Lists the labels of the items active for a path.
 *
 * @param pathname - Current path
 * @returns The labels of the matching items
 */
function active(pathname: string): string[] {
    return NAV_ITEMS.filter((item) => isNavActive(pathname, item)).map((item) => item.label);
}

describe("navigation", () => {
    it("has the five main destinations in order", () => {
        expect(NAV_ITEMS.map((item) => item.href)).toEqual([
            "/",
            "/equipe",
            "/comparer",
            "/jeux",
            "/collection",
        ]);
    });

    it("highlights exactly one item per page", () => {
        expect(active("/")).toEqual(["Pokédex"]);
        expect(active("/equipe/")).toEqual(["Équipe"]);
        expect(active("/comparer")).toEqual(["Comparer"]);
        expect(active("/collection/")).toEqual(["Collection"]);
    });

    it("keeps the section highlighted on sub pages", () => {
        expect(active("/pokemon/25/")).toEqual(["Pokédex"]);
        expect(active("/quiz/")).toEqual(["Jeux"]);
        expect(active("/boosters/")).toEqual(["Jeux"]);
        expect(active("/herbes/")).toEqual(["Jeux"]);
        expect(active("/jeux/")).toEqual(["Jeux"]);
    });

    it("highlights nothing on unknown pages and does not match look-alike prefixes", () => {
        expect(active("/nope/")).toEqual([]);
        expect(active("/equipement/")).toEqual([]);
    });
});
