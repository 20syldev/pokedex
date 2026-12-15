import { useCallback, useMemo } from "react";

import { useHydrated } from "@/hooks/useHydrated";
import { usePersistentStore } from "@/hooks/usePersistentStore";
import { TEAM_SIZE } from "@/lib/constants";
import { createPersistentStore } from "@/lib/store";
import {
    EMPTY_TEAM,
    moveMember,
    removeMember,
    replaceTeam,
    sanitizeTeam,
    type TeamAddResult,
    type TeamState,
    tryAddMember,
} from "@/lib/team";

// Team store, persisted under "pokedex:team:v1" and shared by every component of the page
export const teamStore = createPersistentStore<TeamState>({
    name: "team",
    version: 1,
    initial: EMPTY_TEAM,
    sanitize: sanitizeTeam,
});

/**
 * Reads and edits the player's team of up to six Pokemon, persisted in localStorage.
 *
 * Until ready is true the ids are the empty default, so show a placeholder instead of an empty
 * state to avoid a flash. add reports why it refused, so the caller can toast it.
 *
 * @returns ids in slot order, count, max, isFull, ready, has(id), add(id) returning "added", "full", "duplicate" or "invalid", remove(id), move(fromIndex, toIndex), replace(ids) and clear()
 */
export function useTeam() {
    const { ids } = usePersistentStore(teamStore);
    const ready = useHydrated();

    const add = useCallback((id: number): TeamAddResult => {
        const { state, result } = tryAddMember(teamStore.getSnapshot(), id);

        if (result === "added") teamStore.set(state);

        return result;
    }, []);

    const remove = useCallback((id: number) => {
        teamStore.update((state) => removeMember(state, id));
    }, []);

    const move = useCallback((from: number, to: number) => {
        teamStore.update((state) => moveMember(state, from, to));
    }, []);

    const replace = useCallback((next: readonly number[]) => {
        teamStore.set(replaceTeam(next));
    }, []);

    const clear = useCallback(() => {
        teamStore.set(EMPTY_TEAM);
    }, []);

    const has = useCallback((id: number) => ids.includes(id), [ids]);

    return useMemo(
        () => ({
            ids,
            count: ids.length,
            max: TEAM_SIZE,
            isFull: ids.length >= TEAM_SIZE,
            ready,
            has,
            add,
            remove,
            move,
            replace,
            clear,
        }),
        [ids, ready, has, add, remove, move, replace, clear],
    );
}
