import { useCallback, useSyncExternalStore } from "react";

/**
 * Tells whether a CSS media query matches, and follows it as the window changes.
 *
 * The server and the hydration pass always see false, so the first client render matches the
 * markup of the static page.
 *
 * @param query - Media query text, for example "(min-width: 64rem)"
 * @returns True when the query currently matches
 */
export function useMediaQuery(query: string): boolean {
    const subscribe = useCallback(
        (notify: () => void) => {
            const list = window.matchMedia(query);

            list.addEventListener("change", notify);

            return () => list.removeEventListener("change", notify);
        },
        [query],
    );

    return useSyncExternalStore(
        subscribe,
        () => window.matchMedia(query).matches,
        () => false,
    );
}
