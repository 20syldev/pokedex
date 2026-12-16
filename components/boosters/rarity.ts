import type { Rarity } from "@/lib/boosters";

export interface RarityStyle {
    rank: number;
    iconClass: string;
    glow: string;
}

// Gauge rank and glow of each rarity, never the only cue since the label is always written
export const RARITY_STYLES: Record<Rarity, RarityStyle> = {
    common: {
        rank: 1,
        iconClass: "text-muted-foreground",
        glow: "#ffffff",
    },
    uncommon: {
        rank: 2,
        iconClass: "text-success",
        glow: "#5de07f",
    },
    rare: {
        rank: 3,
        iconClass: "text-chart-2",
        glow: "#6ea0ff",
    },
    ultra: {
        rank: 4,
        iconClass: "text-warning",
        glow: "#ffc928",
    },
};
