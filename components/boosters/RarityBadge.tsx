"use client";

import { RARITY_STYLES } from "@/components/boosters/rarity";
import { HoloMark, RarityMark } from "@/components/boosters/RarityMark";
import { useI18n } from "@/hooks/useI18n";
import { type Rarity } from "@/lib/boosters";
import { cn } from "@/lib/utils";

interface RarityBadgeProps {
    rarity: Rarity;
    holo?: boolean;
    className?: string;
}

/**
 * Pill naming the rarity of a card, with a gauge and the word, and a second part for the holographic variant.
 *
 * The gauge and the word both tell the rarity, which never relies on color. The pill sits on the card
 * surface with the regular foreground color, which keeps the text at 4.5:1 in both themes.
 *
 * @param rarity - Rarity tier of the card
 * @param holo - Adds the holographic mention
 * @param className - Extra classes
 * @returns The pill, or the two pills of a holographic card
 */
export function RarityBadge({ rarity, holo = false, className }: RarityBadgeProps) {
    const i18n = useI18n();
    const { rank, iconClass } = RARITY_STYLES[rarity];

    return (
        <span className={cn("inline-flex flex-wrap items-center gap-1.5", className)}>
            <span className="inline-flex min-h-6 items-center gap-1 rounded-full border bg-card px-2 text-xs font-bold whitespace-nowrap text-foreground max-[14rem]:whitespace-normal">
                <RarityMark rank={rank} className={iconClass} />
                {i18n.t(`rarity.${rarity}`)}
            </span>
            {holo ? (
                <span className="inline-flex min-h-6 items-center gap-1 rounded-full border bg-card px-2 text-xs font-bold whitespace-nowrap text-foreground">
                    <HoloMark className="text-primary-text" />
                    {i18n.t("rarity.holo")}
                </span>
            ) : null}
        </span>
    );
}
