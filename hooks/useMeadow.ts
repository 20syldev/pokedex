import { useCallback, useEffect, useMemo, useRef } from "react";

import { account, currentDay, useAccount } from "@/hooks/useAccount";
import { useCollection } from "@/hooks/useCollection";
import { useHydrated } from "@/hooks/useHydrated";
import { usePersistentStore } from "@/hooks/usePersistentStore";
import {
    accountMeadow,
    type AccountState,
    keepMeadow,
    meadowOf,
    type MemberMeadows,
    sanitizeMemberMeadows,
} from "@/lib/account";
import {
    type Chain,
    EMPTY_CHAIN,
    EMPTY_MEADOW,
    type Find,
    type MeadowState,
    sanitizeMeadow,
    searchSpot,
    sprout,
    startDay,
} from "@/lib/meadow";
import { pendingOf } from "@/lib/outbox";
import { createLayeredStore, createPersistentStore, memoLast } from "@/lib/store";

// Meadow of the device, persisted under "pokedex:meadow:v1": what rustles, what comes next and the day's coins
export const localMeadowStore = createPersistentStore<MeadowState>({
    name: "meadow",
    version: 1,
    initial: EMPTY_MEADOW,
    sanitize: sanitizeMeadow,
});

// Meadows of the members, persisted under "pokedex:meadows:v1": the server alone counts their coins
const memberMeadows = createPersistentStore<MemberMeadows>({
    name: "meadows",
    version: 1,
    initial: {},
    sanitize: sanitizeMemberMeadows,
});

// Meadow of a member, rebuilt only when the spots, the server state or the outbox change
const memberMeadow = memoLast((state: MeadowState, server: AccountState, pending: number) =>
    accountMeadow(state, server, pending),
);

// Meadow in use: for a member the day and the coins are those of the account
export const meadowStore = createLayeredStore(localMeadowStore, {
    active: () => account.isMember(),
    read: (device) => {
        const { username, server, outbox } = account.getSnapshot();
        const spots = meadowOf(memberMeadows.getSnapshot(), username, device);

        return memberMeadow(spots, server!, pendingOf(outbox, "explore"));
    },
    write: (next) =>
        memberMeadows.update((all) => keepMeadow(all, account.getSnapshot().username, next)),
    subscribe: (listener) => {
        const stop = account.subscribe(listener);
        const stopSpots = memberMeadows.subscribe(listener);

        return () => {
            stop();
            stopSpots();
        };
    },
});

// How often new spots and the change of day are checked, in milliseconds
const TICK_MS = 500;

/**
 * Runs the tall grass: keeps spots sprouting, searches them and credits the coins.
 *
 * The rustling spots and the coins of the day are stored, those of a member per account, so
 * reloading the page neither refills the map nor the daily allowance. The chain only lives as long as the page. Coins are credited in one
 * place, bank: a guest keeps them on the device, those of a member are sent to the server in
 * batches, and leaving the page sends what is left. Until ready is true the values are the empty
 * defaults.
 *
 * @param spots - Number of spots on the map
 * @param home - Spots that rustle first on an untouched map
 * @returns active (rustling spots with their seed), earned (coins of today), ready and search(id) giving the find, or null when the spot was quiet
 */
export function useMeadow(spots: number, home: readonly number[]) {
    const state = usePersistentStore(meadowStore);
    const { resolving } = useAccount();
    const ready = useHydrated() && !resolving;
    const { addCoins, markSeen } = useCollection();
    const chain = useRef<Chain>(EMPTY_CHAIN);

    // The one place where coins of this game are credited
    const bank = useCallback(
        (coins: number) => {
            if (account.isMember()) account.earn("explore", coins);
            else if (coins > 0) addCoins(coins);
        },
        [addCoins],
    );

    useEffect(() => {
        // Writes to storage only when something sprouted or the day changed
        const tick = () => {
            if (account.isResolving()) return;

            const current = meadowStore.getSnapshot();
            const today = startDay(current, currentDay());
            const next = sprout(today, spots, Date.now(), Math.random, home);

            if (next !== current) meadowStore.set(next);
        };

        tick();

        const timer = window.setInterval(tick, TICK_MS);

        return () => window.clearInterval(timer);
    }, [spots, home]);

    useEffect(() => () => void account.endSession(["explore", "seen"]), []);

    const search = useCallback(
        (id: number, seen?: number): Find | null => {
            if (account.isResolving()) return null;

            const current = startDay(meadowStore.getSnapshot(), currentDay());
            const find = searchSpot(current, id, chain.current, Date.now());

            if (!find) return null;

            chain.current = find.chain;
            meadowStore.set(find.state);
            bank(find.coins);

            if (seen !== undefined && find.kind === "peek") markSeen(seen);

            return find;
        },
        [bank, markSeen],
    );

    return useMemo(
        () => ({ active: state.active, earned: state.earned, ready, search }),
        [state, ready, search],
    );
}
