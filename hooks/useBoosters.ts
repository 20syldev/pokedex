import { useCallback, useMemo, useRef } from "react";

import { account, useAccount } from "@/hooks/useAccount";
import { collectionStore, useCollection } from "@/hooks/useCollection";
import { useHydrated } from "@/hooks/useHydrated";
import { usePersistentStore } from "@/hooks/usePersistentStore";
import { accountBoosters, type ServerPack } from "@/lib/account";
import {
    type BoosterGuarantee,
    type BoosterPool,
    type BoosterState,
    drawPack,
    EMPTY_BOOSTER_STATE,
    openCards,
    type OpenedCard,
    packsUntilPity,
    RARITIES,
    sanitizeBoosterState,
} from "@/lib/boosters";
import { BOOSTER_PRICE } from "@/lib/constants";
import { createLayeredStore, createPersistentStore, memoLast } from "@/lib/store";

export interface BoosterOpening {
    cards: OpenedCard[];
    guarantee: BoosterGuarantee;
}

// Booster counters of the device, persisted under "pokedex:boosters:v1", those of a guest
export const localBoosterStore = createPersistentStore<BoosterState>({
    name: "boosters",
    version: 1,
    initial: EMPTY_BOOSTER_STATE,
    sanitize: sanitizeBoosterState,
});

// Booster counters of a member, rebuilt only when the server state changes
const memberBoosters = memoLast(accountBoosters);

// Booster counters in use: those of the account when logged in, the server updates them itself
export const boosterStore = createLayeredStore(localBoosterStore, {
    active: () => account.isMember(),
    read: () => memberBoosters(account.getSnapshot().server!),
    write: () => {},
    subscribe: (listener) => account.subscribe(listener),
});

/**
 * Turns the pack drawn by the server into the cards the game shows.
 *
 * @param pack - Cards of the server, in reveal order
 * @param pool - Entries grouped by rarity, which name the Pokemon
 * @returns The opening, a card of an unknown Pokemon is left out
 */
function serverOpening(pack: ServerPack, pool: BoosterPool): BoosterOpening {
    const entries = new Map(RARITIES.flatMap((rarity) => pool[rarity]).map((e) => [e.id, e]));
    const cards = pack.cards.flatMap(({ id, rarity, holo, isNew, copies }) => {
        const entry = entries.get(id);

        return entry ? [{ entry: { ...entry, rarity }, holo, isNew, copies }] : [];
    });

    return { cards, guarantee: pack.guarantee };
}

/**
 * Opens booster packs: pays the price, draws five cards, adds them to the collection and updates the pity counter.
 *
 * Everything is stored at the moment of opening, so a reload during the reveal loses nothing but
 * the animation. A guest draws here, the pack of a member is paid, drawn and stored by the server.
 * A call made while a draw is still running gets the same promise, so one press never pays twice.
 * Until ready is true the values are the empty defaults.
 *
 * @returns state (pity counter and packs opened), ready, price, canAfford, untilPity and open(pool, rng) resolving to the opened cards, or to null when the balance is too low, and rejected with the error code as cause when the server draw fails
 */
export function useBoosters() {
    const state = usePersistentStore(boosterStore);
    const { resolving } = useAccount();
    const ready = useHydrated() && !resolving;
    const { coins, spendCoins, addCaughtMany } = useCollection();

    const running = useRef<Promise<BoosterOpening | null> | null>(null);

    const open = useCallback(
        (pool: BoosterPool, rng: () => number = Math.random): Promise<BoosterOpening | null> => {
            // The local draw pays, draws and stores before its first pause
            const draw = async (): Promise<BoosterOpening | null> => {
                if (account.isMember()) {
                    const answer = await account.openBooster(BOOSTER_PRICE);

                    if (!answer.ok) throw new Error(answer.code, { cause: answer.code });

                    return serverOpening(answer.pack, pool);
                }

                if (!spendCoins(BOOSTER_PRICE)) return null;

                const result = drawPack(pool, rng, boosterStore.getSnapshot());
                const cards = openCards(result.cards, collectionStore.getSnapshot().caught);

                addCaughtMany(cards.map((card) => card.entry.id));
                boosterStore.set(result.state);

                return { cards, guarantee: result.guarantee };
            };

            running.current ??= draw().finally(() => {
                running.current = null;
            });

            return running.current;
        },
        [spendCoins, addCaughtMany],
    );

    return useMemo(
        () => ({
            state,
            ready,
            price: BOOSTER_PRICE,
            canAfford: coins >= BOOSTER_PRICE,
            untilPity: packsUntilPity(state),
            open,
        }),
        [state, ready, coins, open],
    );
}
