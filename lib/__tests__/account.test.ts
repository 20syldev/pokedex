import { describe, expect, it } from "vitest";

import {
    accountCollection,
    accountMeadow,
    accountQuizPrefs,
    type AccountState,
    checkCredentials,
    EMPTY_LOCAL_GAME,
    hasAccountGame,
    hasGuestGame,
    importFields,
    keepMeadow,
    meadowOf,
    parsePack,
    parseSession,
    parseTeams,
    recordList,
    sanitizeAccountMemory,
    sanitizeMemberMeadows,
} from "../account";
import { EMPTY_BOOSTER_STATE } from "../boosters";
import { EMPTY_COLLECTION } from "../collection";
import { EMPTY_MEADOW } from "../meadow";
import { DEFAULT_QUIZ_PREFS } from "../quiz";

// State of a member who has not played today
const STATE: AccountState = {
    coins: 300,
    day: "2026-12-16",
    lastDaily: "",
    sinceRare: 0,
    opened: 0,
    cards: {},
    records: {},
    earned: { quiz: 0, explore: 0 },
    limits: { quiz: 600, explore: 400 },
    dailyChallenge: "",
    imported: false,
};

describe("parseSession", () => {
    it("tells a guest from a member", () => {
        expect(parseSession({ account: null })).toBe("guest");

        const session = parseSession({
            account: { username: "Sacha" },
            csrf: "abc",
            state: { ...STATE, cards: { "25": 2, "26": 0, "9999": 1 } },
        });

        expect(session).toMatchObject({ username: "Sacha", csrf: "abc" });
        expect(session !== "guest" && session?.state.cards).toEqual({ 25: 2, 26: 0 });
    });

    it("refuses an answer that is not the contract", () => {
        expect(parseSession({})).toBeNull();
        expect(parseSession({ account: { username: "Sacha" }, csrf: "a", state: {} })).toBeNull();
    });
});

describe("parsePack and parseTeams", () => {
    it("keeps the known cards", () => {
        const pack = parsePack({
            pack: {
                cards: [
                    { id: 25, rarity: "rare", holo: true, isNew: true, copies: 1 },
                    { id: 0, rarity: "rare" },
                    { id: 4, rarity: "legendary" },
                ],
                guarantee: "pity",
            },
        });

        expect(pack?.cards).toEqual([
            { id: 25, rarity: "rare", holo: true, isNew: true, copies: 1 },
        ]);
        expect(pack?.guarantee).toBe("pity");
        expect(parsePack({ pack: { cards: [] } })).toBeNull();
    });

    it("drops unknown members and empty teams", () => {
        const teams = parseTeams({
            teams: [
                { id: 3, name: "Kanto", ids: [1, 4, 5000], createdAt: "2026-12-16T10:00:00+01:00" },
                { id: 4, name: "Vide", ids: [] },
            ],
        });

        expect(teams).toEqual([
            { id: 3, name: "Kanto", ids: [1, 4], createdAt: "2026-12-16T10:00:00+01:00" },
        ]);
        expect(parseTeams({})).toBeNull();
    });
});

describe("views of a member", () => {
    it("adds what is not sent yet to the collection", () => {
        const state = { ...STATE, cards: { 25: 2, 26: 0 } };

        expect(accountCollection(state, { coins: 7, seen: [1, 26] })).toEqual({
            seen: [1, 25, 26],
            caught: { 25: 2 },
            coins: 307,
            lastDaily: "",
        });
    });

    it("takes the records of the account and the settings of the device", () => {
        const device = {
            ...DEFAULT_QUIZ_PREFS,
            difficulty: "all" as const,
            timer: true,
            best: { kanto: 10, gen3: 0, all: 0 },
        };
        const prefs = accountQuizPrefs(
            device,
            { ...STATE, records: { "classic:kanto": 6, "survival:all": 12 }, dailyChallenge: "" },
            { "survival:all": 14 },
            { ...EMPTY_LOCAL_GAME, dailyDay: "2026-12-16", capDay: "2026-12-16", capEarned: 40 },
        );

        expect(prefs.difficulty).toBe("all");
        expect(prefs.timer).toBe(true);
        expect(prefs.best.kanto).toBe(6);
        expect(prefs.records.survival.all).toBe(14);
        expect(prefs.dailyDay).toBe("2026-12-16");
        expect(prefs.capEarned).toBe(40);
    });

    it("counts the meadow with the day and the limit of the server", () => {
        const state = { ...STATE, earned: { quiz: 0, explore: 390 } };

        expect(accountMeadow({ ...EMPTY_MEADOW, earned: 3 }, state, 50)).toMatchObject({
            day: "2026-12-16",
            earned: 400,
        });
    });
});

describe("import", () => {
    const collection = { seen: [1, 25], caught: { 25: 2 }, coins: 120, lastDaily: "2026-12-15" };
    const prefs = {
        ...DEFAULT_QUIZ_PREFS,
        best: { kanto: 8, gen3: 0, all: 0 },
        records: { ...DEFAULT_QUIZ_PREFS.records, timeAttack: { kanto: 0, gen3: 0, all: 21 } },
    };

    it("writes the fields of the contract", () => {
        expect(importFields(collection, { sinceRare: 3, opened: 4 }, prefs)).toEqual({
            coins: 120,
            lastDaily: "2026-12-15",
            sinceRare: 3,
            opened: 4,
            cards: "1.0-25.2",
            records: "classic:kanto:8,timeAttack:all:21",
        });
        expect(recordList(DEFAULT_QUIZ_PREFS)).toEqual([]);
    });

    it("asks nothing of a visitor who only browsed", () => {
        const seen = { ...EMPTY_COLLECTION, seen: [1, 2] };

        expect(hasGuestGame(seen, EMPTY_BOOSTER_STATE, DEFAULT_QUIZ_PREFS)).toBe(false);
        expect(hasGuestGame(collection, EMPTY_BOOSTER_STATE, DEFAULT_QUIZ_PREFS)).toBe(true);
    });

    it("closes once the account has a game, seen Pokemon left out", () => {
        expect(hasAccountGame({ ...STATE, coins: 0, cards: { 1: 0 } })).toBe(false);
        expect(hasAccountGame({ ...STATE, coins: 0, lastDaily: "2026-12-16" })).toBe(true);
        expect(hasAccountGame({ ...STATE, coins: 0, records: { "classic:kanto": 1 } })).toBe(true);
    });
});

describe("checkCredentials", () => {
    const fields = { username: "Sacha", password: "pikachu-2026", confirmation: "pikachu-2026" };

    it("accepts what the server accepts", () => {
        expect(checkCredentials("register", fields)).toEqual({});
        expect(checkCredentials("login", { ...fields, confirmation: "" })).toEqual({});
    });

    it("names each wrong field", () => {
        expect(
            Object.keys(checkCredentials("register", { ...fields, username: "é", password: "a" })),
        ).toEqual(["username", "password"]);
        expect(
            Object.keys(checkCredentials("register", { ...fields, confirmation: "autre" })),
        ).toEqual(["confirmation"]);
        expect(
            Object.keys(checkCredentials("login", { ...fields, username: " ", password: "" })),
        ).toEqual(["username", "password"]);
    });
});

describe("sanitizeAccountMemory", () => {
    it("keeps usable entries only", () => {
        expect(sanitizeAccountMemory(null)).toEqual({ member: "", games: {} });
        expect(
            sanitizeAccountMemory({ member: "Sacha", games: { Sacha: { capEarned: -1 } } }),
        ).toEqual({ member: "Sacha", games: { Sacha: EMPTY_LOCAL_GAME } });
    });
});

describe("member meadows", () => {
    const played = { ...EMPTY_MEADOW, recent: [3, 4] };

    it("keeps the meadow of each account", () => {
        const all = keepMeadow(keepMeadow({}, "Sacha", played), "Ondine", EMPTY_MEADOW);

        expect(meadowOf(all, "Sacha", EMPTY_MEADOW)).toBe(played);
        expect(sanitizeMemberMeadows(JSON.parse(JSON.stringify(all)))).toEqual(all);
    });

    it("falls back for an account that never played here", () => {
        expect(meadowOf({}, "constructor", played)).toBe(played);
        expect(sanitizeMemberMeadows("broken")).toEqual({});
    });

    it("forgets the accounts that played longest ago", () => {
        let all = {};

        for (let index = 0; index < 12; index++) {
            all = keepMeadow(all, `user${index}`, EMPTY_MEADOW);
        }

        expect(Object.keys(all)).toHaveLength(10);
        expect(Object.keys(all)).toContain("user11");
        expect(Object.keys(all)).not.toContain("user1");
    });
});
