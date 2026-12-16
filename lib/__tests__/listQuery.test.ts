import { describe, expect, it } from "vitest";

import {
    activeFilters,
    applyListState,
    clearFilters,
    countFilters,
    DEFAULT_LIST_STATE,
    describeSort,
    filterByStatus,
    isCustomized,
    parseListState,
    serializeListState,
} from "@/lib/listQuery";
import { getAll } from "@/lib/pokemon";

// Predicate that keeps nothing out
const never = () => false;

describe("parseListState", () => {
    it("returns the default state for an empty query string", () => {
        expect(parseListState("")).toEqual(DEFAULT_LIST_STATE);
    });

    it("reads every field", () => {
        const state = parseListState(
            "q=pika&types=water,fire&types_tous=1&gen=2,1&rares=1&statut=vus&tri=poids&ordre=desc",
        );

        expect(state).toEqual({
            query: "pika",
            types: ["fire", "water"],
            typeMatch: "all",
            generations: [1, 2],
            legendary: true,
            status: "seen",
            sort: "weight",
            direction: "desc",
        });
    });

    it("ignores unknown and malformed values", () => {
        const state = parseListState("types=fire,nope&gen=0,10,x,3&statut=zzz&tri=speed&ordre=up");

        expect(state.types).toEqual(["fire"]);
        expect(state.generations).toEqual([3]);
        expect(state.status).toBe("all");
        expect(state.sort).toBe("id");
        expect(state.direction).toBe("asc");
    });

    it("caps the search text length", () => {
        expect(parseListState(`q=${"a".repeat(200)}`).query).toHaveLength(60);
    });
});

describe("serializeListState", () => {
    it("writes nothing for the default state", () => {
        expect(serializeListState(DEFAULT_LIST_STATE)).toBe("");
    });

    it("round trips a customised state", () => {
        const state = {
            ...DEFAULT_LIST_STATE,
            query: "é m",
            types: ["grass" as const, "poison" as const],
            typeMatch: "all" as const,
            generations: [1 as const, 9 as const],
            legendary: true,
            status: "unseen" as const,
            sort: "total" as const,
            direction: "desc" as const,
        };

        expect(parseListState(serializeListState(state))).toEqual(state);
    });

    it("drops the match mode when fewer than two types are selected", () => {
        const state = {
            ...DEFAULT_LIST_STATE,
            types: ["fire" as const],
            typeMatch: "all" as const,
        };

        expect(serializeListState(state)).toBe("types=fire");
    });
});

describe("filters helpers", () => {
    it("counts and describes the active filters", () => {
        const state = parseListState("types=fire,water&gen=1&rares=1&statut=captures");

        expect(countFilters(state)).toBe(5);
        expect(activeFilters(state).map((entry) => entry.label)).toEqual([
            "Feu",
            "Eau",
            "Génération 1, Kanto",
            "Légendaires et fabuleux",
            "Capturés",
        ]);
    });

    it("removes one filter at a time", () => {
        const state = parseListState("types=fire,water&gen=1");
        const [first] = activeFilters(state);

        expect(first.remove(state).types).toEqual(["water"]);
    });

    it("clears the filters but keeps the search text", () => {
        const state = parseListState("q=eau&types=water&tri=nom");

        expect(clearFilters(state)).toEqual({ ...DEFAULT_LIST_STATE, query: "eau" });
        expect(isCustomized(clearFilters(state))).toBe(true);
        expect(isCustomized(DEFAULT_LIST_STATE)).toBe(false);
    });

    it("describes the sort in French", () => {
        expect(describeSort(DEFAULT_LIST_STATE)).toBe("Numéro, croissant");
        expect(describeSort({ ...DEFAULT_LIST_STATE, sort: "name", direction: "desc" })).toBe(
            "Nom, de Z à A",
        );
    });
});

describe("filterByStatus", () => {
    const list = [{ id: 1 }, { id: 2 }, { id: 3 }];
    const isCaught = (id: number) => id === 1;
    const isSeen = (id: number) => id === 1 || id === 2;

    it("keeps everything for all", () => {
        expect(filterByStatus(list, "all", isCaught, isSeen)).toBe(list);
    });

    it("splits caught, seen only and unseen", () => {
        expect(filterByStatus(list, "caught", isCaught, isSeen)).toEqual([{ id: 1 }]);
        expect(filterByStatus(list, "seen", isCaught, isSeen)).toEqual([{ id: 2 }]);
        expect(filterByStatus(list, "unseen", isCaught, isSeen)).toEqual([{ id: 3 }]);
    });
});

describe("applyListState", () => {
    const all = getAll();

    it("returns the whole dex by default", () => {
        expect(applyListState(all, DEFAULT_LIST_STATE, never, never)).toHaveLength(all.length);
    });

    it("combines search, filters and sort", () => {
        const state = parseListState("types=fire&gen=1&tri=nom");
        const result = applyListState(all, state, never, never);

        expect(result.length).toBeGreaterThan(5);
        expect(result.every((p) => p.types.includes("fire") && p.generation === 1)).toBe(true);
        expect(result.map((p) => p.name)).toEqual(
            result.map((p) => p.name).sort((a, b) => a.localeCompare(b, "fr")),
        );
    });

    it("finds a Pokemon by number or by accent-free name", () => {
        expect(applyListState(all, parseListState("q=7"), never, never)[0].name).toBe("Carapuce");
        expect(applyListState(all, parseListState("q=salameche"), never, never)[0].id).toBe(4);
    });

    it("keeps legendary and mythical Pokemon only on request", () => {
        const result = applyListState(all, parseListState("rares=1"), never, never);

        expect(result.length).toBeGreaterThan(0);
        expect(result.every((p) => p.isLegendary || p.isMythical)).toBe(true);
    });
});
