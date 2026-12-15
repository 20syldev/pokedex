import { describe, expect, it } from "vitest";

import { buildShareUrl, formatIds, parseId, parseIds } from "../share";

describe("parseId", () => {
    it("accepts ids of the dataset only", () => {
        expect(parseId("25")).toBe(25);
        expect(parseId(" 1025 ")).toBe(1025);
        expect(parseId("0")).toBeUndefined();
        expect(parseId("1026")).toBeUndefined();
        expect(parseId("abc")).toBeUndefined();
        expect(parseId("1.5")).toBeUndefined();
        expect(parseId("-3")).toBeUndefined();
        expect(parseId(null)).toBeUndefined();
    });
});

describe("parseIds", () => {
    it("keeps valid unique ids in order, capped to max", () => {
        expect(parseIds("1,4,7", 6)).toEqual([1, 4, 7]);
        expect(parseIds("7,x,7,4,9999,1", 6)).toEqual([7, 4, 1]);
        expect(parseIds("1,2,3,4,5,6,7,8", 6)).toEqual([1, 2, 3, 4, 5, 6]);
        expect(parseIds("", 6)).toEqual([]);
        expect(parseIds(null, 6)).toEqual([]);
    });
});

describe("formatIds and buildShareUrl", () => {
    it("round trips an id list through a link", () => {
        const url = buildShareUrl("https://example.org/pokedex/equipe/?old=1#top", {
            team: formatIds([1, 4, 7]),
            empty: "",
        });

        expect(url).toBe("https://example.org/pokedex/equipe/?team=1,4,7");
        expect(parseIds(new URL(url).searchParams.get("team"), 6)).toEqual([1, 4, 7]);
    });
});
