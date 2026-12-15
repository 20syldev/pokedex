import { useCallback, useMemo } from "react";

import { collectionStore, useCollection } from "@/hooks/useCollection";
import { useHydrated } from "@/hooks/useHydrated";
import { usePersistentStore } from "@/hooks/usePersistentStore";
import {
    type BoosterGuarantee,
    type BoosterPool,
    type BoosterState,
    drawPack,
    EMPTY_BOOSTER_STATE,
    openCards,
    type OpenedCard,
    packsUntilPity,
    sanitizeBoosterState,
} from "@/lib/boosters";
import { BOOSTER_PRICE } from "@/lib/constants";
import { createPersistentStore } from "@/lib/store";

export interface BoosterOpening {
    cards: OpenedCard[];
    guarantee: BoosterGuarantee;
}

// Booster store, persisted under "pokedex:boosters:v1": the pity counter and the packs opened
export const boosterStore = createPersistentStore<BoosterState>({
    name: "boosters",
    version: 1,
    initial: EMPTY_BOOSTER_STATE,
    sanitize: sanitizeBoosterState,
});

/**
 * Opens booster packs: pays the price, draws five cards, adds them to the collection and updates the pity counter.
 *
 * Everything is stored at the moment of opening, so a reload during the reveal loses nothing but
 * the animation. Until ready is true the values are the empty defaults.
 *
 * @returns state (pity counter and packs opened), ready, price, canAfford, untilPity and open(pool, rng) giving the opened cards, or null when the balance is too low
 */
export function useBoosters() {
    const state = usePersistentStore(boosterStore);
    const ready = useHydrated();
    const { coins, spendCoins, addCaughtMany } = useCollection();

    const open = useCallback(
        (pool: BoosterPool, rng: () => number = Math.random): BoosterOpening | null => {
            if (!spendCoins(BOOSTER_PRICE)) return null;

            const result = drawPack(pool, rng, boosterStore.getSnapshot());
            const cards = openCards(result.cards, collectionStore.getSnapshot().caught);

            addCaughtMany(cards.map((card) => card.entry.id));
            boosterStore.set(result.state);

            return { cards, guarantee: result.guarantee };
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
