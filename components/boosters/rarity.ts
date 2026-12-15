import { Circle, Crown, Diamond, type LucideIcon, Star } from "lucide-react";

import type { Rarity } from "@/lib/boosters";

export interface RarityStyle {
    icon: LucideIcon;
    iconClass: string;
    frameClass: string;
    haloClass: string;
}

// Icon, icon color and card frame of each rarity. The label is always written next to the icon,
// so the rarity is never carried by color or shape alone.
export const RARITY_STYLES: Record<Rarity, RarityStyle> = {
    common: {
        icon: Circle,
        iconClass: "text-muted-foreground",
        frameClass: "border-2 border-border",
        haloClass: "",
    },
    uncommon: {
        icon: Diamond,
        iconClass: "text-success",
        frameClass: "border-2 border-success",
        haloClass: "",
    },
    rare: {
        icon: Star,
        iconClass: "text-chart-2",
        frameClass: "border-2 border-chart-2 shadow-[0_0_22px_-4px_var(--chart-2)]",
        haloClass: "bg-[radial-gradient(circle,var(--chart-2)_0%,transparent_65%)]",
    },
    ultra: {
        icon: Crown,
        iconClass: "text-warning",
        frameClass: "border-2 border-warning shadow-[0_0_30px_-2px_var(--accent)]",
        haloClass: "bg-[radial-gradient(circle,var(--accent)_0%,transparent_65%)]",
    },
};
