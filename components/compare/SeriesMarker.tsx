import { SERIES } from "@/components/compare/series";

interface SeriesMarkerProps {
    slot: number;
}

/**
 * Short line sample in the color and dash pattern of a chart series, a key between the chart, the legend and the table.
 *
 * It is decorative: the series is always named next to it.
 *
 * @param slot - Zero-based slot of the Pokemon, 0 for A, 1 for B, 2 for C
 */
export function SeriesMarker({ slot }: SeriesMarkerProps) {
    const series = SERIES[slot];

    return (
        <svg
            aria-hidden="true"
            width="28"
            height="10"
            viewBox="0 0 28 10"
            className="shrink-0"
            focusable="false"
        >
            <line
                x1="1"
                y1="5"
                x2="27"
                y2="5"
                stroke={series.colorVar}
                strokeWidth="3"
                strokeDasharray={series.dash}
                strokeLinecap="round"
            />
        </svg>
    );
}
