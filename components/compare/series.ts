export interface Series {
    letter: string;
    colorVar: string;
    dash: string | undefined;
}

// Three chart series: color from the chart tokens and a dash pattern, so no series relies on color alone
export const SERIES: readonly Series[] = [
    { letter: "A", colorVar: "var(--chart-1)", dash: undefined },
    { letter: "B", colorVar: "var(--chart-2)", dash: "7 4" },
    { letter: "C", colorVar: "var(--chart-3)", dash: "2 4" },
];

// Query parameter of each slot, in slot order
export const SLOT_KEYS = ["a", "b", "c"] as const;
