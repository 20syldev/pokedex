import { describe, expect, it, vi } from "vitest";

import {
    createLayeredStore,
    createPersistentStore,
    memoLast,
    type StorageEventTarget,
    type StorageLike,
    storeKey,
} from "../store";

/**
 * Creates an in-memory storage that behaves like localStorage.
 *
 * @param data - Initial content, mutated by the storage
 * @returns The storage
 */
function fakeStorage(data: Record<string, string> = {}): StorageLike {
    return {
        getItem: (key) => data[key] ?? null,
        setItem: (key, value) => {
            data[key] = value;
        },
        removeItem: (key) => {
            delete data[key];
        },
    };
}

/**
 * Creates a window-like event hub whose storage events can be fired by hand.
 *
 * @returns The hub and a function that fires an event with the given key
 */
function fakeEvents() {
    const listeners = new Set<(event: { key: string | null }) => void>();
    const target: StorageEventTarget = {
        addEventListener: (_type, listener) => listeners.add(listener),
        removeEventListener: (_type, listener) => listeners.delete(listener),
    };

    return {
        target,
        count: () => listeners.size,
        fire: (key: string | null) => listeners.forEach((listener) => listener({ key })),
    };
}

/**
 * Validates a number list, used as the sanitiser of the test store.
 *
 * @param raw - Parsed JSON of any shape
 * @returns The numbers of the list, empty for anything else
 */
function sanitizeList(raw: unknown): number[] {
    return Array.isArray(raw) ? raw.filter((item) => typeof item === "number") : [];
}

describe("persistent store", () => {
    it("prefixes and versions keys", () => {
        expect(storeKey("team", 1)).toBe("pokedex:team:v1");
    });

    it("exposes the initial value on the server snapshot", () => {
        const store = createPersistentStore<number[]>({
            name: "t",
            version: 1,
            initial: [],
            sanitize: sanitizeList,
            storage: fakeStorage({ "pokedex:t:v1": "[1,2]" }),
        });

        expect(store.getServerSnapshot()).toEqual([]);
        expect(store.getSnapshot()).toEqual([1, 2]);
    });

    it("persists writes and notifies subscribers", () => {
        const data: Record<string, string> = {};
        const store = createPersistentStore<number[]>({
            name: "t",
            version: 2,
            initial: [],
            sanitize: sanitizeList,
            storage: fakeStorage(data),
            events: null,
        });
        const listener = vi.fn();

        store.subscribe(listener);
        store.set([4]);
        store.update((current) => [...current, 5]);

        expect(data["pokedex:t:v2"]).toBe("[4,5]");
        expect(listener).toHaveBeenCalledTimes(2);
        expect(store.getSnapshot()).toEqual([4, 5]);
    });

    it("keeps the same snapshot reference until something changes", () => {
        const store = createPersistentStore<number[]>({
            name: "t",
            version: 1,
            initial: [],
            sanitize: sanitizeList,
            storage: fakeStorage({ "pokedex:t:v1": "[1]" }),
            events: null,
        });

        expect(store.getSnapshot()).toBe(store.getSnapshot());
    });

    it("falls back to the initial value on corrupted data", () => {
        const store = createPersistentStore<number[]>({
            name: "t",
            version: 1,
            initial: [9],
            sanitize: sanitizeList,
            storage: fakeStorage({ "pokedex:t:v1": "{not json" }),
        });

        expect(store.getSnapshot()).toEqual([9]);
    });

    it("sanitises whatever is stored", () => {
        const store = createPersistentStore<number[]>({
            name: "t",
            version: 1,
            initial: [],
            sanitize: sanitizeList,
            storage: fakeStorage({ "pokedex:t:v1": '[1,"x",null,3]' }),
        });

        expect(store.getSnapshot()).toEqual([1, 3]);
    });

    it("ignores data of another version", () => {
        const store = createPersistentStore<number[]>({
            name: "t",
            version: 2,
            initial: [],
            sanitize: sanitizeList,
            storage: fakeStorage({ "pokedex:t:v1": "[1]" }),
        });

        expect(store.getSnapshot()).toEqual([]);
    });

    it("follows other tabs through the storage event, only for its own key", () => {
        const data: Record<string, string> = {};
        const events = fakeEvents();
        const store = createPersistentStore<number[]>({
            name: "t",
            version: 1,
            initial: [],
            sanitize: sanitizeList,
            storage: fakeStorage(data),
            events: events.target,
        });
        const listener = vi.fn();
        const unsubscribe = store.subscribe(listener);

        expect(store.getSnapshot()).toEqual([]);

        data["pokedex:t:v1"] = "[7]";
        events.fire("pokedex:other:v1");

        expect(listener).not.toHaveBeenCalled();
        expect(store.getSnapshot()).toEqual([]);

        events.fire("pokedex:t:v1");

        expect(listener).toHaveBeenCalledTimes(1);
        expect(store.getSnapshot()).toEqual([7]);

        delete data["pokedex:t:v1"];
        events.fire(null);

        expect(store.getSnapshot()).toEqual([]);

        unsubscribe();

        expect(events.count()).toBe(0);
    });

    it("listens to the event target only while there are subscribers", () => {
        const events = fakeEvents();
        const store = createPersistentStore<number[]>({
            name: "t",
            version: 1,
            initial: [],
            sanitize: sanitizeList,
            storage: fakeStorage(),
            events: events.target,
        });
        const first = store.subscribe(() => {});
        const second = store.subscribe(() => {});

        expect(events.count()).toBe(1);

        first();

        expect(events.count()).toBe(1);

        second();

        expect(events.count()).toBe(0);
    });

    it("keeps working in memory when storage is unavailable or full", () => {
        const store = createPersistentStore<number[]>({
            name: "t",
            version: 1,
            initial: [],
            sanitize: sanitizeList,
            storage: {
                getItem: () => {
                    throw new Error("blocked");
                },
                setItem: () => {
                    throw new Error("quota");
                },
                removeItem: () => {
                    throw new Error("blocked");
                },
            },
            events: null,
        });

        store.set([3]);

        expect(store.getSnapshot()).toEqual([3]);

        store.reset();

        expect(store.getSnapshot()).toEqual([]);
    });

    it("works without any storage", () => {
        const store = createPersistentStore<number[]>({
            name: "t",
            version: 1,
            initial: [],
            sanitize: sanitizeList,
            storage: null,
            events: null,
        });

        store.update((current) => [...current, 1]);

        expect(store.getSnapshot()).toEqual([1]);
    });

    it("resets to the initial value and clears the key", () => {
        const data: Record<string, string> = { "pokedex:t:v1": "[1]" };
        const store = createPersistentStore<number[]>({
            name: "t",
            version: 1,
            initial: [],
            sanitize: sanitizeList,
            storage: fakeStorage(data),
            events: null,
        });

        store.reset();

        expect(data["pokedex:t:v1"]).toBeUndefined();
        expect(store.getSnapshot()).toEqual([]);
    });
});

describe("createLayeredStore", () => {
    it("covers the stored value without touching it, then gives it back", () => {
        const data: Record<string, string> = { "pokedex:list:v1": "[1]" };
        const base = createPersistentStore<number[]>({
            name: "list",
            version: 1,
            initial: [],
            sanitize: (raw) => raw as number[],
            storage: fakeStorage(data),
            events: null,
        });
        const written: number[][] = [];
        const above = [2];
        let active = true;
        const store = createLayeredStore(base, {
            active: () => active,
            read: () => above,
            write: (next) => written.push(next),
            subscribe: () => () => {},
        });

        expect(store.getSnapshot()).toBe(above);

        store.update((value) => [...value, 3]);
        store.reset();

        expect(written).toEqual([[2, 3]]);
        expect(data["pokedex:list:v1"]).toBe("[1]");

        active = false;

        expect(store.getSnapshot()).toEqual([1]);
    });
});

describe("memoLast", () => {
    it("keeps the result while the arguments are the same", () => {
        const build = vi.fn((values: number[]) => [...values]);
        const memo = memoLast(build);
        const input = [1];

        expect(memo(input)).toBe(memo(input));
        expect(build).toHaveBeenCalledOnce();
        expect(memo([1])).toEqual([1]);
        expect(build).toHaveBeenCalledTimes(2);
    });
});
