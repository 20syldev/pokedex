import { Sparkles } from "lucide-react";

import { RARITY_STYLES } from "@/components/boosters/rarity";
import { type Rarity, RARITY_LABELS } from "@/lib/boosters";
import { cn } from "@/lib/utils";

interface RarityBadgeProps {
    rarity: Rarity;
    holo?: boolean;
    className?: string;
}

/**
 * Pill naming the rarity of a card, with an icon and the word, and a second "Holo" part for the holographic variant.
 *
 * The icon repeats the word, so the rarity never relies on color. The pill sits on the card
 * surface with the regular foreground color, which keeps the text at 4.5:1 in both themes.
 *
 * @param rarity - Rarity tier of the card
 * @param holo - Adds the holographic mention
 * @param className - Extra classes
 */
export function RarityBadge({ rarity, holo = false, className }: RarityBadgeProps) {
    const { icon: Icon, iconClass } = RARITY_STYLES[rarity];

    return (
        <span className={cn("inline-flex flex-wrap items-center gap-1.5", className)}>
            <span className="inline-flex min-h-6 items-center gap-1 rounded-full border bg-card px-2 text-xs font-bold whitespace-nowrap text-foreground max-[14rem]:whitespace-normal">
                <Icon className={cn("size-3.5", iconClass)} aria-hidden="true" />
                {RARITY_LABELS[rarity]}
            </span>
            {holo ? (
                <span className="inline-flex min-h-6 items-center gap-1 rounded-full border bg-card px-2 text-xs font-bold whitespace-nowrap text-foreground">
                    <Sparkles className="size-3.5 text-primary-text" aria-hidden="true" />
                    Holo
                </span>
            ) : null}
        </span>
    );
}
