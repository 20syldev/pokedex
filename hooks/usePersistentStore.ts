import { useSyncExternalStore } from "react";

import type { PersistentStore } from "@/lib/store";

/**
 * Subscribes a component to a persistent store created with createPersistentStore.
 *
 * @param store - Store to read, a module level singleton
 * @returns The current value, the initial one on the server and during hydration
 */
export function usePersistentStore<T>(store: PersistentStore<T>): T {
    return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}
