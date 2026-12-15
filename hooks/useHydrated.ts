import { useSyncExternalStore } from "react";

/**
 * Subscribes to nothing, the hydration flag never changes after mount.
 *
 * @returns A no-op unsubscribe function
 */
function subscribe() {
    return () => {};
}

/**
 * Tells whether the component runs on the client after hydration.
 *
 * Use it to hold back values that come from localStorage until they are real, instead of flashing
 * the empty default.
 *
 * @returns False on the server and during hydration, true afterwards
 */
export function useHydrated(): boolean {
    return useSyncExternalStore(
        subscribe,
        () => true,
        () => false,
    );
}
