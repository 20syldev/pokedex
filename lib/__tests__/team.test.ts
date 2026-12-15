import { describe, expect, it } from "vitest";

import {
    EMPTY_TEAM,
    moveMember,
    removeMember,
    replaceTeam,
    sanitizeTeam,
    tryAddMember,
} from "../team";

describe("team reducers", () => {
    it("adds members in order", () => {
        const first = tryAddMember(EMPTY_TEAM, 25);
        const second = tryAddMember(first.state, 1);

        expect(first.result).toBe("added");
        expect(second.state.ids).toEqual([25, 1]);
    });

    it("refuses duplicates, invalid ids and a seventh member", () => {
        const one = tryAddMember(EMPTY_TEAM, 25).state;

        expect(tryAddMember(one, 25)).toEqual({ state: one, result: "duplicate" });
        expect(tryAddMember(one, 0).result).toBe("invalid");
        expect(tryAddMember(one, 1026).result).toBe("invalid");
        expect(tryAddMember(one, 1.5).result).toBe("invalid");

        const full = { ids: [1, 2, 3, 4, 5, 6] };

        expect(tryAddMember(full, 7)).toEqual({ state: full, result: "full" });
    });

    it("removes a member and keeps the order of the others", () => {
        expect(removeMember({ ids: [1, 2, 3] }, 2).ids).toEqual([1, 3]);
    });

    it("returns the same state when removing an absent member", () => {
        const state = { ids: [1, 2] };

        expect(removeMember(state, 9)).toBe(state);
    });

    it("moves a member forward and backward", () => {
        const state = { ids: [1, 2, 3, 4] };

        expect(moveMember(state, 0, 2).ids).toEqual([2, 3, 1, 4]);
        expect(moveMember(state, 3, 0).ids).toEqual([4, 1, 2, 3]);
        expect(moveMember(state, 1, 2).ids).toEqual([1, 3, 2, 4]);
    });

    it("clamps the destination and ignores no-op or invalid moves", () => {
        const state = { ids: [1, 2, 3] };

        expect(moveMember(state, 0, 99).ids).toEqual([2, 3, 1]);
        expect(moveMember(state, 2, -5).ids).toEqual([3, 1, 2]);
        expect(moveMember(state, 1, 1)).toBe(state);
        expect(moveMember(state, 5, 0)).toBe(state);
        expect(moveMember(state, -1, 0)).toBe(state);
        expect(moveMember(EMPTY_TEAM, 0, 1)).toBe(EMPTY_TEAM);
    });

    it("does not mutate the previous state", () => {
        const state = { ids: [1, 2, 3] };

        moveMember(state, 0, 2);
        removeMember(state, 1);
        tryAddMember(state, 9);

        expect(state.ids).toEqual([1, 2, 3]);
    });

    it("sanitises stored data", () => {
        expect(sanitizeTeam(null)).toEqual(EMPTY_TEAM);
        expect(sanitizeTeam({})).toEqual(EMPTY_TEAM);
        expect(sanitizeTeam({ ids: "1,2" })).toEqual(EMPTY_TEAM);
        expect(sanitizeTeam({ ids: [1, 1, "2", 0, 9999, 3.5, 4] }).ids).toEqual([1, 4]);
        expect(sanitizeTeam({ ids: [1, 2, 3, 4, 5, 6, 7, 8] }).ids).toEqual([1, 2, 3, 4, 5, 6]);
    });

    it("replaces the whole team", () => {
        expect(replaceTeam([5, 5, 6, 0]).ids).toEqual([5, 6]);
    });
});
