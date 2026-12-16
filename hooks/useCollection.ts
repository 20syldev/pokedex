import { useCallback, useMemo } from "react";

import { account, currentDay, useAccount } from "@/hooks/useAccount";
import { useHydrated } from "@/hooks/useHydrated";
import { usePersistentStore } from "@/hooks/usePersistentStore";
import { accountCollection, type AccountState } from "@/lib/account";
import {
    addCaught,
    addCoins,
    canClaimDaily,
    claimDaily,
    collectionCounts,
    type CollectionState,
    EMPTY_COLLECTION,
    isCaught,
    markSeen,
    sanitizeCollection,
    spendCoins,
} from "@/lib/collection";
import { DAILY_COINS } from "@/lib/constants";
import { type Outbox, pendingCoins, pendingSeen } from "@/lib/outbox";
import type { Outcome } from "@/lib/session";
import { createLayeredStore, createPersistentStore, memoLast } from "@/lib/store";

// Collection of the device, persisted under "pokedex:collection:v1", the one of a guest
export const localCollectionStore = createPersistentStore<CollectionState>({
    name: "collection",
    version: 1,
    initial: EMPTY_COLLECTION,
    sanitize: sanitizeCollection,
});

// Collection of a member, rebuilt only when the server state or the outbox change
const memberCollection = memoLast((server: AccountState, outbox: Outbox) =>
    accountCollection(server, { coins: pendingCoins(outbox), seen: pendingSeen(outbox) }),
);

// Collection in use: the one of the account when logged in, else the one of the device
export const collectionStore = createLayeredStore(localCollectionStore, {
    active: () => account.isMember(),
    read: () => memberCollection(account.getSnapshot().server!, account.getSnapshot().outbox),

    // Coins and cards only change on the server, a member only reports what was seen
    write: (next) => account.seen(next.seen),
    subscribe: (listener) => account.subscribe(listener),
});

/**
 * Reads and edits the seen and caught Pokemon, the coin balance and the daily reward.
 *
 * A caught Pokemon is always seen too. Coins come from claimDaily (300 coins once a day, the price
 * of three booster packs) and are spent with spendCoins. A logged in visitor reads the collection of
 * the account, whose day is the one of the server, and addCaught, addCoins and spendCoins are for
 * guests only since the server does these itself. Until ready is true every value is the empty
 * default.
 *
 * @returns seen, caught (id to number of copies), coins, lastDaily, counts, dailyAvailable, ready, isCaught(id), isSeen(id), markSeen(ids), addCaught(id) telling whether it is new, addCaughtMany(ids) returning the new ids, addCoins(n), spendCoins(n) telling whether it worked and claimDaily() resolving to the coins granted or to a French message
 */
export function useCollection() {
    const state = usePersistentStore(collectionStore);
    const { server, resolving } = useAccount();
    const ready = useHydrated() && !resolving;
    const serverDay = server?.day;

    const markSeenIds = useCallback((ids: number | readonly number[]) => {
        // A visit made while the account is being identified is recorded once it is known
        account.whenResolved(() =>
            collectionStore.update((current) =>
                markSeen(current, typeof ids === "number" ? [ids] : ids),
            ),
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

    const claim = useCallback(async (): Promise<Outcome<{ granted: number }>> => {
        if (account.isMember()) return account.claimDaily();

        const { state: next, granted } = claimDaily(collectionStore.getSnapshot(), currentDay());

        if (granted > 0) collectionStore.set(next);

        return { ok: true, granted: granted > 0 ? DAILY_COINS : 0 };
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
            dailyAvailable: ready && canClaimDaily(state.lastDaily, serverDay ?? currentDay()),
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
            serverDay,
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
