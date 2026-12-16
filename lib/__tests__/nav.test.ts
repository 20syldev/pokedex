import { describe, expect, it } from "vitest";

import { isNavActive, NAV_ITEMS } from "../nav";

/**
 * Lists the ids of the items active for a path.
 *
 * @param pathname - Current path
 * @returns The ids of the matching items
 */
function active(pathname: string): string[] {
    return NAV_ITEMS.filter((item) => isNavActive(pathname, item)).map((item) => item.id);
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
        expect(active("/")).toEqual(["dex"]);
        expect(active("/equipe/")).toEqual(["team"]);
        expect(active("/comparer")).toEqual(["compare"]);
        expect(active("/collection/")).toEqual(["collection"]);
    });

    it("keeps the section highlighted on sub pages", () => {
        expect(active("/pokemon/25/")).toEqual(["dex"]);
        expect(active("/quiz/")).toEqual(["games"]);
        expect(active("/boosters/")).toEqual(["games"]);
        expect(active("/herbes/")).toEqual(["games"]);
        expect(active("/jeux/")).toEqual(["games"]);
    });

    it("highlights nothing on unknown pages and does not match look-alike prefixes", () => {
        expect(active("/nope/")).toEqual([]);
        expect(active("/equipement/")).toEqual([]);
    });
});
