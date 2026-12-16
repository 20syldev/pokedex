import { cn } from "@/lib/utils";

interface RarityMarkProps {
    rank: number;
    className?: string;
}

interface HoloMarkProps {
    className?: string;
}

// Top edge of the four bars of the rarity gauge, from the lowest to the highest
const BAR_TOPS = [9.5, 7, 4, 1];

/**
 * Gauge of four rising bars, as many of them solid as the rank of the rarity.
 *
 * The count of solid bars tells the rarities apart without color. It is decorative: the name of
 * the rarity is always written next to it.
 *
 * @param rank - Number of solid bars, 1 to 4
 * @param className - Extra classes, for example the color
 * @returns The drawn gauge
 */
export function RarityMark({ rank, className }: RarityMarkProps) {
    return (
        <svg
            viewBox="0 0 14 14"
            aria-hidden="true"
            fill="currentColor"
            className={cn("size-3.5 shrink-0", className)}
        >
            {BAR_TOPS.map((top, index) => (
                <rect
                    key={top}
                    x={0.3 + index * 3.6}
                    y={top}
                    width="2.6"
                    height={13 - top}
                    rx="0.8"
                    opacity={index < rank ? 1 : 0.25}
                />
            ))}
        </svg>
    );
}

/**
 * Card crossed by two lines of light, the mark of the holographic version.
 *
 * @param className - Extra classes, for example the color
 * @returns The drawn mark, decorative since the word "Holo" is written next to it
 */
export function HoloMark({ className }: HoloMarkProps) {
    return (
        <svg
            viewBox="0 0 14 14"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            className={cn("size-3.5 shrink-0", className)}
        >
            <rect x="2" y="1" width="10" height="12" rx="2" />
            <path d="M4.5 8 8.5 4M5.5 10.5 9.5 6.5" />
        </svg>
    );
}
