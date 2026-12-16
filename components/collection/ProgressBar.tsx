import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

interface ProgressBarProps {
    label: string;
    value: number;
    total: number;
    under?: number;
    valueText: string;
    className?: string;
}

/**
 * Horizontal progress bar with a real progressbar role, a name and a spoken value.
 *
 * The numbers are always written next to it, so the bar is an echo and never the only signal. An
 * optional lighter layer under the main fill shows a second, larger quantity, such as the seen
 * Pokemon behind the caught ones. Widths go through CSS variables, the only computed styles.
 *
 * @param label - Accessible name of the bar, for example "Captures, generation 1"
 * @param value - Main quantity, drawn with the solid fill
 * @param total - Quantity that fills the bar, 0 draws it empty
 * @param under - Optional second quantity drawn behind the main fill, at most total
 * @param valueText - Spoken value, for example "38 captures sur 151"
 * @param className - Extra classes
 */
export function ProgressBar({
    label,
    value,
    total,
    under,
    valueText,
    className,
}: ProgressBarProps) {
    const share = (amount: number) => (total > 0 ? Math.min(100, (amount / total) * 100) : 0);

    return (
        <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={value}
            aria-valuetext={valueText}
            className={cn(
                "relative h-3 overflow-hidden rounded-full bg-secondary ring-1 ring-border ring-inset",
                className,
            )}
        >
            {under !== undefined ? (
                <span
                    style={{ "--under": `${share(under)}%` } as CSSProperties}
                    className="fill-in absolute inset-y-0 left-0 w-(--under) rounded-full bg-primary-text/35"
                />
            ) : null}
            <span
                style={{ "--value": `${share(value)}%` } as CSSProperties}
                className="fill-in absolute inset-y-0 left-0 w-(--value) rounded-full bg-primary-text"
            />
        </div>
    );
}
