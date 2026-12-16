import { describe, expect, it, vi } from "vitest";

import { EMPTY_ACCOUNT_MEMORY, sanitizeAccountMemory } from "../account";
import { type Api, type ApiFields, type ApiResult, failure } from "../api";
import { pendingCoins } from "../outbox";
import { createAccountSession, SWITCHED_MESSAGE } from "../session";
import { createPersistentStore } from "../store";

/**
 * Builds a session answer of the server.
 *
 * @param state - Fields of the state that differ from a new account
 * @param extra - Keys next to the session
 * @returns The successful result
 */
function session(state: object = {}, extra: object = {}): ApiResult {
    return {
        ok: true,
        data: {
            account: { username: "Sacha" },
            csrf: "token",
            state: {
                coins: 0,
                day: "2026-12-16",
                limits: { quiz: 600, explore: 400 },
                cards: {},
                records: {},
                ...state,
            },
            ...extra,
        },
    };
}

// Answer of me.php when nobody is logged in
const GUEST: ApiResult = { ok: true, data: { account: null } };

/**
 * Creates a session on a scripted server, with a clock moved by hand.
 *
 * @param answers - Answers of each file, in order, the last one repeats
 * @param member - Username remembered from an earlier visit
 * @returns The session, the calls made, the notices and the clock
 */
function start(answers: Record<string, ApiResult[]>, member = "") {
    const calls: { file: string; fields: ApiFields; keepalive: boolean }[] = [];
    const notices: string[] = [];
    const clock = { now: 1_000_000 };
    const answer = (file: string): ApiResult => {
        const list = answers[file];

        if (!list) return failure("network");

        return list.length > 1 ? list.shift()! : list[0];
    };
    const api: Api = {
        get: async (file) => {
            calls.push({ file, fields: {}, keepalive: false });

            return answer(file);
        },
        post: async (file, fields, keepalive = false) => {
            calls.push({ file, fields, keepalive });

            return answer(file);
        },
    };
    const memory = createPersistentStore({
        name: "account",
        version: 1,
        initial: { ...EMPTY_ACCOUNT_MEMORY, member },
        sanitize: sanitizeAccountMemory,
        storage: null,
        events: null,
    });
    const account = createAccountSession({ api, memory, enabled: true, now: () => clock.now });

    account.onNotice((notice) => notices.push(notice));

    return { account, calls, clock, memory, notices };
}

describe("first look", () => {
    it("stays a guest when nobody is logged in", async () => {
        const { account, notices } = start({ "me.php": [GUEST] });

        await account.check();

        expect(account.getSnapshot().status).toBe("guest");
        expect(notices).toEqual([]);
    });

    it("does nothing without a back end", async () => {
        const get = vi.fn();
        const memory = start({}).memory;
        const account = createAccountSession({
            api: { get, post: get },
            memory,
            enabled: false,
        });

        await account.check();

        expect(get).not.toHaveBeenCalled();
        expect(account.getSnapshot().status).toBe("off");
    });

    it("says nothing to a guest when the server cannot be reached", async () => {
        const { account, notices } = start({});

        await account.check();

        expect(account.getSnapshot().status).toBe("unreachable");
        expect(notices).toEqual([]);
    });

    it("holds the writes of a former member until the answer", async () => {
        const { account, notices } = start({}, "Sacha");
        const task = vi.fn();

        account.whenResolved(task);

        expect(task).not.toHaveBeenCalled();

        await account.check();

        expect(task).toHaveBeenCalledOnce();
        expect(notices).toEqual(["unreachable"]);
    });

    it("says when a session has expired", async () => {
        const { account, memory, notices } = start({ "me.php": [GUEST] }, "Sacha");

        await account.check();

        expect(notices).toEqual(["expired"]);
        expect(memory.getSnapshot().member).toBe("");
    });
});

describe("member", () => {
    it("logs in and out", async () => {
        const { account, memory } = start({
            "login.php": [session({ coins: 50 })],
            "logout.php": [{ ok: true, data: { account: null } }],
        });

        await expect(account.login("Sacha", "secret")).resolves.toEqual({ ok: true });
        expect(account.getSnapshot()).toMatchObject({ status: "member", username: "Sacha" });
        expect(memory.getSnapshot().member).toBe("Sacha");

        await account.logout();

        expect(account.getSnapshot()).toMatchObject({ status: "guest", server: null });
        expect(memory.getSnapshot().member).toBe("");
    });

    it("gives the refusal of a login as its message", async () => {
        const { account } = start({ "login.php": [failure("auth", "Mot de passe incorrect.")] });

        await expect(account.login("Sacha", "x")).resolves.toEqual({
            ok: false,
            message: "Mot de passe incorrect.",
        });
    });

    it("sends the gains in batches with the token", async () => {
        const { account, calls, clock } = start({
            "me.php": [session()],
            "earn.php": [session({ coins: 4 }), session({ coins: 6 })],
        });

        await account.check();
        account.earn("quiz", 4);
        await account.tick();
        account.earn("quiz", 2);
        await account.tick();

        expect(calls.filter((call) => call.file === "earn.php")).toHaveLength(1);
        expect(calls[1].fields).toEqual({ source: "quiz", amount: 4, csrf: "token" });
        expect(pendingCoins(account.getSnapshot().outbox)).toBe(2);

        clock.now += 10_000;
        await account.tick();

        expect(account.getSnapshot().server?.coins).toBe(6);
        expect(pendingCoins(account.getSnapshot().outbox)).toBe(0);
    });

    it("keeps the gains while the server does not answer", async () => {
        const { account, clock, notices } = start({
            "me.php": [session()],
            "earn.php": [failure("network"), session({ coins: 3 })],
        });

        await account.check();
        account.earn("explore", 3);
        await account.tick();

        expect(pendingCoins(account.getSnapshot().outbox)).toBe(3);
        expect(notices).toEqual(["offline"]);

        clock.now += 10_000;
        await account.tick();

        expect(account.getSnapshot().server?.coins).toBe(3);
    });

    it("sends the daily challenge when the run ends, not by the clock", async () => {
        const { account, calls } = start({
            "me.php": [session()],
            "earn.php": [session({ coins: 5 })],
        });

        await account.check();
        account.earn("challenge", 1);
        account.earn("challenge", 4);
        await account.tick();
        account.flush(false);

        expect(calls).toHaveLength(1);

        await account.endSession(["quiz"]);

        expect(calls[1].fields).toMatchObject({ source: "challenge", amount: 5 });
    });

    it("sends everything at once with keepalive when the page is left", async () => {
        const { account, calls } = start({
            "me.php": [session()],
            "earn.php": [session()],
            "seen.php": [{ ok: true, data: { ok: true } }],
        });

        await account.check();
        account.earn("challenge", 2);
        account.earn("quiz", 3);
        account.seen([25]);
        account.flush(true);

        expect(calls.slice(1).map((call) => [call.file, call.keepalive])).toEqual([
            ["earn.php", true],
            ["earn.php", true],
            ["seen.php", true],
        ]);
    });

    it("drops to guest when the session is gone", async () => {
        const { account, notices } = start({
            "me.php": [session(), GUEST],
            "earn.php": [failure("auth")],
        });

        await account.check();
        account.earn("quiz", 1);
        await account.tick();

        expect(account.getSnapshot().status).toBe("guest");
        expect(notices).toEqual(["unsent"]);
    });

    it("renews a refused token once", async () => {
        const { account, calls } = start({
            "me.php": [session(), session()],
            "daily.php": [failure("csrf"), session({ coins: 300, lastDaily: "2026-12-16" })],
        });

        await account.check();

        await expect(account.claimDaily()).resolves.toEqual({ ok: true, granted: 300 });
        expect(calls.map((call) => call.file)).toEqual([
            "me.php",
            "daily.php",
            "me.php",
            "daily.php",
        ]);
    });

    it("does not replay a request for the account the cookie switched to", async () => {
        const ondine = session({}, { account: { username: "Ondine" } });
        const { account, calls } = start({
            "me.php": [session({ coins: 169 }), ondine],
            "booster.php": [failure("csrf")],
        });

        await account.check();

        await expect(account.openBooster(100)).resolves.toEqual({
            ok: false,
            message: SWITCHED_MESSAGE,
        });
        expect(account.getSnapshot().username).toBe("Ondine");
        expect(calls.filter((call) => call.file === "booster.php")).toHaveLength(1);
    });

    it("empties a kind over several requests before logging out", async () => {
        const { account, calls } = start({
            "me.php": [session()],
            "earn.php": [session()],
            "logout.php": [GUEST],
        });

        await account.check();
        account.earn("quiz", 250);
        await account.logout();

        expect(
            calls.filter((call) => call.file === "earn.php").map((call) => call.fields.amount),
        ).toEqual([100, 100, 50]);
    });

    it("stops emptying a kind the server does not answer for", async () => {
        const { account, calls } = start({ "me.php": [session()] });

        await account.check();
        account.earn("quiz", 250);
        await account.endSession(["quiz"]);

        expect(calls.filter((call) => call.file === "earn.php")).toHaveLength(1);
        expect(pendingCoins(account.getSnapshot().outbox)).toBe(250);
    });

    it("keeps the gains of an expired session until the next login", async () => {
        const { account, calls, clock, notices } = start({
            "me.php": [session(), GUEST],
            "earn.php": [failure("auth"), session({ coins: 8 })],
            "login.php": [session()],
        });

        await account.check();
        account.earn("quiz", 8);
        await account.tick();

        expect(notices).toEqual(["unsent"]);
        expect(pendingCoins(account.getSnapshot().outbox)).toBe(0);

        await account.login("Sacha", "secret");
        clock.now += 10_000;
        await account.tick();

        expect(calls.at(-1)?.fields).toMatchObject({ source: "quiz", amount: 8 });
        expect(account.getSnapshot().server?.coins).toBe(8);
    });

    it("never gives the gains of an account to another one", async () => {
        const { account } = start({
            "me.php": [session(), GUEST],
            "earn.php": [failure("auth")],
            "login.php": [session({}, { account: { username: "Ondine" } })],
        });

        await account.check();
        account.earn("quiz", 8);
        await account.tick();
        await account.login("Ondine", "secret");

        expect(pendingCoins(account.getSnapshot().outbox)).toBe(0);
    });

    it("sends the gains before a booster they pay for", async () => {
        const pack = {
            cards: [{ id: 25, rarity: "rare", holo: false, isNew: true, copies: 1 }],
            guarantee: "none",
        };
        const { account, calls } = start({
            "me.php": [session({ coins: 90 })],
            "earn.php": [session({ coins: 110 })],
            "booster.php": [session({ coins: 10, cards: { 25: 1 } }, { pack })],
        });

        await account.check();
        account.earn("quiz", 20);

        const result = await account.openBooster(100);

        expect(result.ok && result.pack.cards[0].id).toBe(25);
        expect(calls.map((call) => call.file)).toEqual(["me.php", "earn.php", "booster.php"]);
    });
});
