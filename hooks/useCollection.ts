import { useCallback, useMemo } from "react";

import { useHydrated } from "@/hooks/useHydrated";
import { usePersistentStore } from "@/hooks/usePersistentStore";
import {
    addCaught,
    addCoins,
    canClaimDaily,
    claimDaily,
    collectionCounts,
    type CollectionState,
    EMPTY_COLLECTION,
    isCaught,
    localDateKey,
    markSeen,
    sanitizeCollection,
    spendCoins,
} from "@/lib/collection";
import { createPersistentStore } from "@/lib/store";

// Collection store, persisted under "pokedex:collection:v1"
export const collectionStore = createPersistentStore<CollectionState>({
    name: "collection",
    version: 1,
    initial: EMPTY_COLLECTION,
    sanitize: sanitizeCollection,
});

/**
 * Reads and edits the seen and caught Pokemon, the coin balance and the daily reward.
 *
 * A caught Pokemon is always seen too. Coins come from claimDaily (300 coins once per local day,
 * the price of three booster packs) and are spent with spendCoins. Until ready is true every value
 * is the empty default.
 *
 * @returns seen, caught (id to number of copies), coins, lastDaily, counts, dailyAvailable, ready, isCaught(id), isSeen(id), markSeen(ids), addCaught(id) telling whether it is new, addCaughtMany(ids) returning the new ids, addCoins(n), spendCoins(n) telling whether it worked and claimDaily() returning the coins granted
 */
export function useCollection() {
    const state = usePersistentStore(collectionStore);
    const ready = useHydrated();

    const markSeenIds = useCallback((ids: number | readonly number[]) => {
        collectionStore.update((current) =>
            markSeen(current, typeof ids === "number" ? [ids] : ids),
        );
    }, []);

    const addCaughtMany = useCallback((ids: readonly number[]): number[] => {
        const { state: next, newIds } = addCaught(collectionStore.getSnapshot(), ids);

        collectionStore.set(next);

        return newIds;
    }, []);

    const addCaughtOne = useCallback(
        (id: number): boolean => addCaughtMany([id]).length > 0,
        [addCaughtMany],
    );

    const addCoinsBy = useCallback((amount: number) => {
        collectionStore.update((current) => addCoins(current, amount));
    }, []);

    const spendCoinsBy = useCallback((amount: number): boolean => {
        const { state: next, ok } = spendCoins(collectionStore.getSnapshot(), amount);

        if (ok) collectionStore.set(next);

        return ok;
    }, []);

    const claim = useCallback((): number => {
        const { state: next, granted } = claimDaily(collectionStore.getSnapshot(), localDateKey());

        if (granted > 0) collectionStore.set(next);

        return granted;
    }, []);

    const isCaughtId = useCallback((id: number) => isCaught(state, id), [state]);
    const seenSet = useMemo(() => new Set(state.seen), [state.seen]);
    const isSeenId = useCallback((id: number) => seenSet.has(id), [seenSet]);
    const counts = useMemo(() => collectionCounts(state), [state]);

    return useMemo(
        () => ({
            seen: state.seen,
            caught: state.caught,
            coins: state.coins,
            lastDaily: state.lastDaily,
            counts,
            ready,
            dailyAvailable: ready && canClaimDaily(state.lastDaily, localDateKey()),
            isCaught: isCaughtId,
            isSeen: isSeenId,
            markSeen: markSeenIds,
            addCaught: addCaughtOne,
            addCaughtMany,
            addCoins: addCoinsBy,
            spendCoins: spendCoinsBy,
            claimDaily: claim,
        }),
        [
            state,
            counts,
            ready,
            isCaughtId,
            isSeenId,
            markSeenIds,
            addCaughtOne,
            addCaughtMany,
            addCoinsBy,
            spendCoinsBy,
            claim,
        ],
    );
}
