"use client";

import { Coins } from "lucide-react";

import { useCollection } from "@/hooks/useCollection";
import { useI18n } from "@/hooks/useI18n";
import { formatCount } from "@/lib/format";

/**
 * Coin balance chip shown next to the page title: label and amount, both as plain text.
 *
 * The amount comes from the stored collection, so it shows a dash until the page has hydrated
 * instead of flashing a wrong zero.
 */
export function CoinBalance() {
    const i18n = useI18n();
    const { coins, ready } = useCollection();

    return (
        <p className="inline-flex min-h-11 max-w-full flex-wrap items-center justify-center gap-2 rounded-full border-2 bg-card px-4 text-sm font-semibold max-[25rem]:px-3">
            <Coins className="size-5 text-warning" aria-hidden="true" />
            <span className="max-[25rem]:sr-only">{i18n.t("coins.label")}</span>
            <span className="text-base font-extrabold tabular-nums">
                {ready ? formatCount(coins, i18n.lang) : "-"}
            </span>
        </p>
    );
}
