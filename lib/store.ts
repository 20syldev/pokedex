export interface StorageLike {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}

export interface StorageEventTarget {
    addEventListener(type: "storage", listener: (event: { key: string | null }) => void): void;
    removeEventListener(type: "storage", listener: (event: { key: string | null }) => void): void;
}

export interface StoreOptions<T> {
    name: string;
    version: number;
    initial: T;
    sanitize: (raw: unknown) => T;
    storage?: StorageLike | null;
    events?: StorageEventTarget | null;
}

export interface PersistentStore<T> {
    key: string;
    getSnapshot: () => T;
    getServerSnapshot: () => T;
    subscribe: (listener: () => void) => () => void;
    set: (next: T) => void;
    update: (updater: (current: T) => T) => void;
    reset: () => void;
}

/**
 * Builds the localStorage key of a store: "pokedex:<name>:v<version>".
 *
 * @param name - Store name, for example "team"
 * @param version - Schema version, bumped for a breaking change so old data is ignored
 * @returns The storage key
 */
export function storeKey(name: string, version: number): string {
    return `pokedex:${name}:v${version}`;
}

/**
 * Returns window.localStorage when the platform allows it.
 *
 * @returns The storage, or null on the server or when access throws (private mode, blocked cookies)
 */
function browserStorage(): StorageLike | null {
    if (typeof window === "undefined") return null;

    try {
        return window.localStorage;
    } catch {
        return null;
    }
}

/**
 * Creates a small observable store persisted in localStorage, shaped for useSyncExternalStore.
 *
 * The store is SSR-safe: on the server and during hydration it exposes the initial value, so the
 * first client render matches the static HTML, then it switches to the stored value. Data read
 * from storage always goes through sanitize, so corrupted or hand-edited values cannot crash the
 * UI. Other tabs are followed through the storage event. When storage is unavailable or full, the
 * value still lives in memory for the session. The snapshot keeps the same reference until the
 * content really changes, as useSyncExternalStore requires.
 *
 * @param options - name and version form the key, initial is the value for new visitors, sanitize validates anything read, storage and events can be injected for tests
 * @returns The store with getSnapshot, getServerSnapshot, subscribe, set, update and reset
 */
export function createPersistentStore<T>(options: StoreOptions<T>): PersistentStore<T> {
    const { name, version, initial, sanitize } = options;
    const key = storeKey(name, version);
    const listeners = new Set<() => void>();

    let current = initial;
    let loaded = false;
    let lastRaw: string | null = null;

    const getStorage = () => (options.storage === undefined ? browserStorage() : options.storage);

    const getEvents = (): StorageEventTarget | null => {
        if (options.events !== undefined) return options.events;

        return typeof window === "undefined" ? null : window;
    };

    const notify = () => {
        listeners.forEach((listener) => listener());
    };

    const load = () => {
        loaded = true;

        let raw: string | null = null;

        try {
            raw = getStorage()?.getItem(key) ?? null;
        } catch {
            raw = null;
        }

        if (raw === lastRaw && lastRaw !== null) return;

        lastRaw = raw;

        if (raw === null) {
            current = initial;

            return;
        }

        try {
            current = sanitize(JSON.parse(raw));
        } catch {
            current = initial;
        }
    };

    const onStorage = (event: { key: string | null }) => {
        if (event.key !== null && event.key !== key) return;

        load();
        notify();
    };

    const getSnapshot = () => {
        if (!loaded && getStorage() !== null) load();

        return current;
    };

    const set = (next: T) => {
        current = next;
        loaded = true;
        lastRaw = JSON.stringify(next);

        try {
            getStorage()?.setItem(key, lastRaw);
        } catch {
            // Quota exceeded or storage blocked: the value stays in memory for this session
        }

        notify();
    };

    const subscribe = (listener: () => void) => {
        if (listeners.size === 0) getEvents()?.addEventListener("storage", onStorage);

        listeners.add(listener);

        return () => {
            listeners.delete(listener);

            if (listeners.size === 0) getEvents()?.removeEventListener("storage", onStorage);
        };
    };

    return {
        key,
        getSnapshot,
        getServerSnapshot: () => initial,
        subscribe,
        set,
        update: (updater) => set(updater(getSnapshot())),
        reset: () => {
            current = initial;
            loaded = true;
            lastRaw = null;

            try {
                getStorage()?.removeItem(key);
            } catch {
                // Storage blocked: nothing persisted to remove
            }

            notify();
        },
    };
}

export interface StoreLayer<T> {
    active: () => boolean;
    read: (base: T) => T;
    write: (next: T, base: PersistentStore<T>) => void;
    subscribe: (listener: () => void) => () => void;
}

/**
 * Remembers the last result of a function, so a snapshot keeps its reference while its sources do.
 *
 * @param compute - Pure function of its arguments
 * @returns The same function, answering the previous result for the same arguments
 */
export function memoLast<A extends unknown[], R>(compute: (...args: A) => R): (...args: A) => R {
    let last: { args: A; result: R } | null = null;

    return (...args: A) => {
        if (!last || args.some((value, index) => !Object.is(value, last!.args[index]))) {
            last = { args, result: compute(...args) };
        }

        return last.result;
    };
}

/**
 * Puts another source of data over a persistent store, for a while.
 *
 * While the layer is active the store reads and writes through it and the stored value is left
 * alone, so it comes back untouched afterwards. The account of a logged in visitor covers the
 * guest data this way, without the components knowing.
 *
 * @param base - Store of the device
 * @param layer - active tells whether it covers, read and write replace those of the store, subscribe reports its changes
 * @returns A store with the same interface, reset does nothing while the layer is active
 */
export function createLayeredStore<T>(
    base: PersistentStore<T>,
    layer: StoreLayer<T>,
): PersistentStore<T> {
    const getSnapshot = () => {
        const value = base.getSnapshot();

        return layer.active() ? layer.read(value) : value;
    };

    const set = (next: T) => {
        if (layer.active()) layer.write(next, base);
        else base.set(next);
    };

    return {
        key: base.key,
        getSnapshot,
        getServerSnapshot: base.getServerSnapshot,
        subscribe: (listener) => {
            const stopBase = base.subscribe(listener);
            const stopLayer = layer.subscribe(listener);

            return () => {
                stopBase();
                stopLayer();
            };
        },
        set,
        update: (updater) => set(updater(getSnapshot())),
        reset: () => {
            if (!layer.active()) base.reset();
        },
    };
}
