import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";
import type { PokemonType } from "@/types/pokemon";

interface StatBarProps {
    label: string;
    value: number;
    max?: number;
    type?: PokemonType;
    className?: string;
}

/**
 * One base stat row: label, value as text and a proportional bar.
 *
 * The number is the information and the bar is a decorative echo (hidden from assistive
 * technology). The bar width is the only computed style and goes through a CSS variable. Values
 * above max fill the bar completely.
 *
 * @param label - Visible label of the stat, for example "Attaque"
 * @param value - Base stat value
 * @param max - Value that fills the bar, 160 by default
 * @param type - Colors the bar with the darker text variant of this type, the primary color when omitted
 * @param className - Extra classes for the row
 */
export function StatBar({ label, value, max = 160, type, className }: StatBarProps) {
    const percent = Math.min(100, Math.max(0, (value / max) * 100));

    return (
        <div
            data-type={type}
            className={cn(
                "grid grid-cols-[minmax(4.5rem,6.5rem)_2.25rem_minmax(0,1fr)] items-center gap-x-3 text-sm",
                className,
            )}
        >
            <span className="font-semibold text-muted-foreground">{label}</span>
            <span className="text-right font-bold tabular-nums">{value}</span>
            <span
                aria-hidden="true"
                className="h-2.5 overflow-hidden rounded-full bg-secondary ring-1 ring-border ring-inset"
            >
                <span
                    style={{ "--stat": `${percent}%` } as CSSProperties}
                    className={cn(
                        "fill-in block h-full w-(--stat) rounded-full",
                        type ? "bg-type-text" : "bg-primary-text",
                    )}
                />
            </span>
        </div>
    );
}
