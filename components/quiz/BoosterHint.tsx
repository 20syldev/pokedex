"use client";

import { useCollection } from "@/hooks/useCollection";
import { useI18n } from "@/hooks/useI18n";
import { BOOSTER_PRICE } from "@/lib/constants";

/**
 * One line telling how many booster packs the current coins can buy.
 *
 * Renders nothing until the saved collection is read, to avoid a flash of a wrong number.
 */
export function BoosterHint() {
    const i18n = useI18n();
    const { coins, ready } = useCollection();

    if (!ready) return <span className="block min-h-6" />;

    const packs = Math.floor(coins / BOOSTER_PRICE);

    return (
        <span className="block font-semibold">
            {packs > 0
                ? i18n.t("games.canOpen", { count: packs })
                : i18n.t("games.missing", { count: BOOSTER_PRICE - coins })}
        </span>
    );
}
