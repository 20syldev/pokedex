import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import {
    DEFAULT_LIST_STATE,
    type ListState,
    parseListState,
    serializeListState,
} from "@/lib/listQuery";

/**
 * Holds the state of the Pokedex list and keeps it in the URL query, so the back button and shared links restore it.
 *
 * The state is read from the URL once, then lives in React state and is written back with
 * history.replaceState (no history entry per keystroke, no server round trip in a static export).
 * A change of the URL that this hook did not write itself, for example a click on the Pokedex tab
 * while filters are active, is adopted as the new state. Must be used under a Suspense boundary
 * because of useSearchParams.
 *
 * @returns The current state, update(updater) to change it and reset() to go back to the default list
 */
export function useListQuery() {
    const searchParams = useSearchParams();
    const urlString = searchParams.toString();
    const [state, setState] = useState<ListState>(() => parseListState(urlString));
    const stateRef = useRef(state);
    const pending = useRef(new Set<string>());

    useEffect(() => {
        stateRef.current = state;

        const query = serializeListState(state);

        if (query === window.location.search.replace(/^\?/, "")) return;

        pending.current.add(query);

        if (pending.current.size > 40) pending.current = new Set([query]);

        const url = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;

        window.history.replaceState(window.history.state, "", url);
    }, [state]);

    useEffect(() => {
        if (pending.current.delete(urlString)) return;

        if (urlString === serializeListState(stateRef.current)) return;

        setState(parseListState(urlString));
    }, [urlString]);

    const update = useCallback((updater: (current: ListState) => ListState) => {
        setState(updater);
    }, []);

    const reset = useCallback(() => {
        setState(DEFAULT_LIST_STATE);
    }, []);

    return { state, update, reset };
}
