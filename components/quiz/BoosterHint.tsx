"use client";

import { useCollection } from "@/hooks/useCollection";
import { BOOSTER_PRICE } from "@/lib/constants";

/**
 * One line telling how many booster packs the current coins can buy.
 *
 * Renders nothing until the saved collection is read, to avoid a flash of a wrong number.
 */
export function BoosterHint() {
    const { coins, ready } = useCollection();

    if (!ready) return <span className="block min-h-6" />;

    const packs = Math.floor(coins / BOOSTER_PRICE);

    return (
        <span className="block font-semibold">
            {packs > 0
                ? `Vous pouvez ouvrir ${packs} ${packs > 1 ? "boosters" : "booster"} maintenant.`
                : `Il vous manque ${BOOSTER_PRICE - coins} pièces pour un booster.`}
        </span>
    );
}
